import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import {
  getPool,
  inspectDatabaseEnv,
  isDatabaseConfigured,
  resetPool,
  type DatabaseDiagnosticCode,
} from './server/db/pool.ts';
import { runMigrations } from './server/db/schema.ts';
import { runSeed, type SeedStatus } from './server/db/seed.ts';
import { ACTIVE_SALE_SECTION_SQL, fetchPublicProductsByClause } from './server/utils/catalog.ts';
import { createPublicRouter } from './server/routes/public.ts';
import { createAdminRouter } from './server/routes/admin.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

let dbReady = false;
let dbError: string | null = null;
let dbDiagnostic: DatabaseDiagnosticCode = 'MISSING';
let dbNormalizedUsed = false;
let lastSeedStatus: SeedStatus = {
  seededProductsCount: 0,
  seededDeliveryCount: 0,
  missingSeedFiles: ['products.json', 'delivery.json'],
};

async function initDatabase(): Promise<void> {
  const inspection = inspectDatabaseEnv();
  dbDiagnostic = inspection.diagnosticCode;
  dbNormalizedUsed = inspection.normalizedUsed;

  if (!inspection.configured || !inspection.connectionString) {
    dbReady = false;
    dbError = inspection.errorMessage || 'DATABASE_URL غير مضبوط في متغيرات البيئة.';
    console.warn(`[DB Config Diagnostic] code=${dbDiagnostic} configured=${inspection.configured}`);
    return;
  }

  const pool = getPool();
  if (!pool) {
    dbReady = false;
    dbError = 'تعذر تهيئة Pool لقاعدة البيانات.';
    return;
  }

  try {
    await pool.query('SELECT 1');
    await runMigrations(pool);
    lastSeedStatus = await runSeed(pool);
    dbReady = true;
    dbError = null;
    console.log(
      `[DB Connected] normalized=${dbNormalizedUsed} products=${lastSeedStatus.seededProductsCount} delivery=${lastSeedStatus.seededDeliveryCount}`
    );
  } catch (err) {
    dbReady = false;
    dbError = err instanceof Error ? err.message : 'تعذر الاتصال بقاعدة البيانات';
    resetPool();
    console.error('[DB Init Error]', err);
  }
}

async function startServer(): Promise<void> {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);

  // Baseline security & demo headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  app.use(cookieParser());
  app.use('/api/admin/images', express.json({ limit: '25mb' }));
  app.use('/api/admin/import-seed', express.json({ limit: '10mb' }));
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', async (_req, res) => {
    const configured = isDatabaseConfigured();
    res.json({
      ok: true,
      dbConfigured: configured,
      dbConnected: dbReady,
      dbDiagnostic,
      dbNormalizedUsed,
      dbError,
      ...lastSeedStatus,
    });
  });

  app.get('/api/images/:id', async (req, res) => {
    const pool = getPool();
    if (!pool || !dbReady) {
      res.status(503).json({ ok: false, error: 'DATABASE_NOT_CONFIGURED' });
      return;
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'INVALID_IMAGE_ID' });
      return;
    }

    const size = req.query.size === 'thumb' ? 'data_thumb' : 'data_full';
    const result = await pool.query<{ mime_type: string; bytes: Buffer }>(
      `SELECT mime_type, ${size} AS bytes FROM stored_images WHERE id = $1`,
      [id]
    );
    if (result.rowCount === 0) {
      res.status(404).end();
      return;
    }

    const row = result.rows[0];
    res.setHeader('Content-Type', row.mime_type || 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('ETag', `"bp-img-${id}-${req.query.size === 'thumb' ? 't' : 'f'}"`);
    res.send(row.bytes);
  });

  app.get('/api/storefront', async (_req, res) => {
    const configured = isDatabaseConfigured();
    const pool = getPool();

    if (!configured || !pool || !dbReady) {
      res.json({
        dbConfigured: configured,
        dbConnected: dbReady,
        dbDiagnostic,
        dbError,
        missingSeedFiles: lastSeedStatus.missingSeedFiles,
        categories: [],
        newArrivals: [],
        saleProducts: [],
        settings: null,
      });
      return;
    }

    try {
      const [categoriesRes, newArrivals, saleProducts, settingsRes] = await Promise.all([
        pool.query<{
          id: number;
          slug: string;
          name: string;
          image_url: string | null;
          first_stored_image_id: number | null;
          first_external_url: string | null;
        }>(`
          SELECT
            c.id,
            c.slug,
            c.name,
            c.image_url,
            (
              SELECT pi.stored_image_id
              FROM products p
              JOIN product_images pi ON pi.product_id = p.id
              WHERE p.category_id = c.id AND p.is_archived = FALSE AND p.is_hidden = FALSE AND p.sold_out = FALSE
              ORDER BY p.id ASC, pi.sort_order ASC
              LIMIT 1
            ) AS first_stored_image_id,
            (
              SELECT pi.external_url
              FROM products p
              JOIN product_images pi ON pi.product_id = p.id
              WHERE p.category_id = c.id AND p.is_archived = FALSE AND p.is_hidden = FALSE AND p.sold_out = FALSE
              ORDER BY p.id ASC, pi.sort_order ASC
              LIMIT 1
            ) AS first_external_url
          FROM categories c
          ORDER BY c.sort_order ASC, c.id ASC
        `),
        fetchPublicProductsByClause(pool, 'p.sold_out = FALSE AND p.is_new = TRUE', 6),
        fetchPublicProductsByClause(
          pool,
          `p.sold_out = FALSE AND (${ACTIVE_SALE_SECTION_SQL})`,
          8
        ),
        pool.query<{ value_json: unknown }>("SELECT value_json FROM settings WHERE key = 'storefront'"),
      ]);

      const categories = categoriesRes.rows.map((cat) => ({
        id: cat.id,
        slug: cat.slug,
        name: cat.name,
        image: cat.first_stored_image_id
          ? `/api/images/${cat.first_stored_image_id}?size=thumb`
          : cat.first_external_url || cat.image_url || null,
      }));

      res.json({
        dbConfigured: true,
        dbConnected: true,
        dbError: null,
        missingSeedFiles: lastSeedStatus.missingSeedFiles,
        categories,
        newArrivals,
        saleProducts,
        settings: settingsRes.rows[0]?.value_json ?? null,
      });
    } catch (err) {
      console.error('[/api/storefront error]', err);
      res.status(500).json({
        dbConfigured: configured,
        dbConnected: false,
        dbError: 'حدث خطأ أثناء قراءة بيانات المتجر.',
        missingSeedFiles: lastSeedStatus.missingSeedFiles,
        categories: [],
        newArrivals: [],
        saleProducts: [],
        settings: null,
      });
    }
  });

  app.use('/api', createPublicRouter(() => dbReady, () => dbError));
  app.use('/api/admin', createAdminRouter(() => dbReady));

  const httpServer = createHttpServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Boutique de Princesse server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
