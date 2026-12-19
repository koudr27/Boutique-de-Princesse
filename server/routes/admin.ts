import express, { Router } from 'express';
import { z } from 'zod';
import { getPool, isDatabaseConfigured } from '../db/pool.ts';
import { hashPassword, importDeliveryJson, importProductsJson, verifyPassword } from '../db/seed.ts';
import {
  type AuthedRequest,
  checkRateLimit,
  clearSessionCookie,
  createAdminSession,
  getClientIp,
  logAudit,
  requireAdmin,
  resetRateLimit,
  resolveAdminSession,
  setSessionCookie,
} from '../middleware/auth.ts';
import { storeCompressedImage } from '../utils/images.ts';
import { slugifyText } from '../utils/catalog.ts';
import { resolveProductPricing } from '../../shared/pricing.ts';

function parseOptionalIsoDate(val: string | null | undefined): Date | null {
  if (!val || !val.trim()) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

const LoginSchema = z.object({
  email: z.string().trim().email('صيغة البريد غير صحيحة'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

const BootstrapSchema = z.object({
  email: z.string().trim().email('صيغة البريد غير صحيحة'),
  password: z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل').max(128),
});

const AdminProductInputSchema = z
  .object({
    name: z.string().trim().min(2).max(160),
    categoryId: z.number().int().positive().nullable(),
    price: z.number().int().min(0).optional(),
    priceBefore: z.number().int().min(0).nullable().optional(),
    originalPrice: z.number().int().min(0).optional(),
    discountPrice: z.number().int().min(0).nullable().optional(),
    discountEnabled: z.boolean().default(false),
    showDiscountBadge: z.boolean().default(true),
    showDiscountedPrice: z.boolean().default(true),
    includeInSaleSection: z.boolean().default(true),
    applyDiscountAtCheckout: z.boolean().default(true),
    discountStartsAt: z.string().nullable().optional(),
    discountEndsAt: z.string().nullable().optional(),
    costPrice: z.number().int().min(0).nullable().optional(),
    isNew: z.boolean().default(false),
    soldOut: z.boolean().default(false),
    isHidden: z.boolean().default(false),
    images: z
      .array(
        z.object({
          storedImageId: z.number().int().positive().nullable().optional(),
          externalUrl: z.string().trim().nullable().optional(),
          altText: z.string().trim().max(160).optional(),
        })
      )
      .default([]),
    colors: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(60),
          hex: z.string().trim().regex(/^#[0-9a-fA-F]{3,8}$/, 'لون hex غير صالح'),
          imageIndex: z.number().int().min(0).nullable().optional(),
        })
      )
      .default([]),
    sizes: z.array(z.string().trim().min(1).max(40)).default([]),
    variants: z
      .array(
        z.object({
          colorIndex: z.number().int().min(0).nullable(),
          sizeIndex: z.number().int().min(0).nullable(),
          isAvailable: z.boolean().default(true),
          stockQty: z.number().int().min(0).nullable().optional(),
        })
      )
      .default([]),
  })
  .superRefine((data, ctx) => {
    const orig = data.originalPrice ?? data.price;
    if (orig === undefined || orig < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['originalPrice'],
        message: 'السعر الأصلي مطلوب',
      });
    }
    if (data.discountStartsAt && !parseOptionalIsoDate(data.discountStartsAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discountStartsAt'],
        message: 'تاريخ بداية التخفيض غير صالح',
      });
    }
    if (data.discountEndsAt && !parseOptionalIsoDate(data.discountEndsAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discountEndsAt'],
        message: 'تاريخ نهاية التخفيض غير صالح',
      });
    }
    const start = parseOptionalIsoDate(data.discountStartsAt);
    const end = parseOptionalIsoDate(data.discountEndsAt);
    if (start && end && end.getTime() < start.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discountEndsAt'],
        message: 'تاريخ نهاية التخفيض يجب أن يكون بعد تاريخ البداية',
      });
    }
    if (data.discountEnabled && orig !== undefined) {
      if (data.discountPrice == null || data.discountPrice >= orig) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['discountPrice'],
          message: 'عند تفعيل التخفيض، يجب أن يكون السعر بعد التخفيض أقل من السعر الأصلي',
        });
      }
    }
  });

const PatchProductSchema = z.object({
  isNew: z.boolean().optional(),
  soldOut: z.boolean().optional(),
  isHidden: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  duplicate: z.boolean().optional(),
});

const OrderUpdateSchema = z.object({
  status: z.enum(['new', 'confirmed', 'shipping', 'delivered', 'cancelled', 'returned']).optional(),
  internalNote: z.string().trim().max(1000).nullable().optional(),
});

const CategoryInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: z.string().trim().min(1).max(80).optional(),
  sortOrder: z.number().int().default(0),
  imageUrl: z.string().trim().nullable().optional(),
});

const DeliveryUpdateSchema = z.object({
  wilayas: z.array(
    z.object({
      code: z.string().trim().min(1).max(10),
      name: z.string().trim().min(1).max(80),
      homeFee: z.number().int().min(0),
      officeFee: z.number().int().min(0),
    })
  ),
});

function sanitizeCsvCell(val: unknown): string {
  const s = val == null ? '' : String(val);
  const needsQuote = /^[=+\-@\t\r]/.test(s);
  const safe = needsQuote ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function createAdminRouter(getDbReady: () => boolean): Router {
  const router = Router();

  // Public auth status check
  router.get('/status', async (req, res) => {
    const configured = isDatabaseConfigured();
    const pool = getPool();
    const envAdminConfigured = Boolean(
      process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD
    );

    if (!configured || !pool || !getDbReady()) {
      res.json({
        dbConfigured: configured,
        dbConnected: getDbReady(),
        hasAdmin: envAdminConfigured,
        envAdminConfigured,
        authenticated: false,
        adminEmail: null,
        csrfToken: null,
      });
      return;
    }

    try {
      const [countRes, session] = await Promise.all([
        pool.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM admins'),
        resolveAdminSession(req, pool),
      ]);
      const adminCount = Number(countRes.rows[0]?.count ?? 0);

      res.json({
        dbConfigured: true,
        dbConnected: true,
        hasAdmin: adminCount > 0 || envAdminConfigured,
        envAdminConfigured,
        authenticated: Boolean(session),
        adminEmail: session?.adminEmail ?? null,
        csrfToken: session?.csrfToken ?? null,
      });
    } catch (err) {
      console.error('[GET /api/admin/status error]', err);
      res.status(500).json({ ok: false, error: 'ADMIN_STATUS_FAILED' });
    }
  });

  // First-run setup (only when no admin exists and env vars are not set)
  router.post('/bootstrap', async (req, res) => {
    const pool = getPool();
    if (!isDatabaseConfigured() || !pool || !getDbReady()) {
      res.status(503).json({ ok: false, message: 'قاعدة البيانات غير مضبوطة.' });
      return;
    }

    if (process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD) {
      res.status(403).json({ ok: false, message: 'تم ضبط حساب الإدارة عبر متغيرات البيئة.' });
      return;
    }

    const parsed = BootstrapSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'بيانات غير صالحة' });
      return;
    }

    try {
      const existing = await pool.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM admins');
      if (Number(existing.rows[0]?.count ?? 0) > 0) {
        res.status(409).json({ ok: false, message: 'حساب الإدارة موجود بالفعل.' });
        return;
      }

      const passwordHash = hashPassword(parsed.data.password);
      const created = await pool.query<{ id: number; email: string }>(
        'INSERT INTO admins (email, password_hash) VALUES ($1, $2) RETURNING id, email',
        [parsed.data.email.toLowerCase(), passwordHash]
      );
      const admin = created.rows[0];
      const session = await createAdminSession(pool, admin.id);
      setSessionCookie(req, res, session.rawToken);
      await logAudit(pool, admin.id, 'ADMIN_BOOTSTRAP', 'admin', admin.id, { email: admin.email });

      res.status(201).json({
        ok: true,
        adminEmail: admin.email,
        csrfToken: session.csrfToken,
      });
    } catch (err) {
      console.error('[POST /api/admin/bootstrap error]', err);
      res.status(500).json({ ok: false, message: 'تعذر إنشاء حساب الإدارة.' });
    }
  });

  // Admin Login
  router.post('/login', async (req, res) => {
    const pool = getPool();
    if (!isDatabaseConfigured() || !pool || !getDbReady()) {
      res.status(503).json({ ok: false, message: 'قاعدة البيانات غير مضبوطة.' });
      return;
    }

    const ip = getClientIp(req);
    const rateKey = `admin_login:${ip}`;
    const rate = await checkRateLimit(pool, rateKey, 8, 15, 15);
    if (!rate.allowed) {
      res.status(429).json({
        ok: false,
        message: 'تم تجاوز عدد محاولات الدخول. يرجى المحاولة بعد 15 دقيقة.',
      });
      return;
    }

    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'بيانات غير صالحة' });
      return;
    }

    try {
      const email = parsed.data.email.toLowerCase();
      const adminRes = await pool.query<{ id: number; email: string; password_hash: string }>(
        'SELECT id, email, password_hash FROM admins WHERE LOWER(email) = $1 LIMIT 1',
        [email]
      );

      if (adminRes.rowCount === 0 || !verifyPassword(parsed.data.password, adminRes.rows[0].password_hash)) {
        res.status(401).json({ ok: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
        return;
      }

      const admin = adminRes.rows[0];
      await resetRateLimit(pool, rateKey);
      const session = await createAdminSession(pool, admin.id);
      setSessionCookie(req, res, session.rawToken);
      await logAudit(pool, admin.id, 'ADMIN_LOGIN', 'admin', admin.id);

      res.json({
        ok: true,
        adminEmail: admin.email,
        csrfToken: session.csrfToken,
      });
    } catch (err) {
      console.error('[POST /api/admin/login error]', err);
      res.status(500).json({ ok: false, message: 'حدث خطأ أثناء تسجيل الدخول.' });
    }
  });

  // Logout
  router.post('/logout', requireAdmin, async (req: AuthedRequest, res) => {
    const pool = getPool();
    if (pool && req.admin) {
      await pool.query('DELETE FROM sessions WHERE id = $1', [req.admin.sessionId]).catch(() => {});
      await logAudit(pool, req.admin.adminId, 'ADMIN_LOGOUT', 'admin', req.admin.adminId);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Everything below requires valid admin session + CSRF token on mutations
  router.use(requireAdmin);

  // KPI Overview
  router.get('/overview', async (_req: AuthedRequest, res) => {
    const pool = getPool()!;
    try {
      const [todayRes, pendingRes, revenueRes, prodCountRes, lowStockRes, recentOrdersRes] =
        await Promise.all([
          pool.query<{ count: string }>(
            `SELECT COUNT(*)::text AS count FROM orders WHERE created_at >= DATE_TRUNC('day', NOW())`
          ),
          pool.query<{ count: string }>(
            `SELECT COUNT(*)::text AS count FROM orders WHERE status = 'new'`
          ),
          pool.query<{ sum: string }>(
            `SELECT COALESCE(SUM(total), 0)::text AS sum FROM orders WHERE status = 'delivered'`
          ),
          pool.query<{ total: string; active: string; sold_out: string }>(
            `SELECT COUNT(*)::text AS total,
                    COUNT(*) FILTER (WHERE is_archived = FALSE AND is_hidden = FALSE AND sold_out = FALSE)::text AS active,
                    COUNT(*) FILTER (WHERE is_archived = FALSE AND sold_out = TRUE)::text AS sold_out
             FROM products`
          ),
          pool.query<{
            variant_id: number;
            product_id: number;
            product_name: string;
            color_name: string | null;
            size_label: string | null;
            stock_qty: number;
          }>(
            `SELECT v.id AS variant_id, p.id AS product_id, p.name AS product_name,
                    cl.name AS color_name, sz.label AS size_label, v.stock_qty
             FROM variants v
             JOIN products p ON p.id = v.product_id
             LEFT JOIN colors cl ON cl.id = v.color_id
             LEFT JOIN sizes sz ON sz.id = v.size_id
             WHERE p.is_archived = FALSE AND v.stock_qty IS NOT NULL AND v.stock_qty <= 3
             ORDER BY v.stock_qty ASC, p.id ASC
             LIMIT 20`
          ),
          pool.query<{
            id: number;
            order_code: string;
            customer_name: string;
            phone: string;
            wilaya_name: string;
            total: number;
            status: string;
            created_at: Date;
          }>(
            `SELECT id, order_code, customer_name, phone, wilaya_name, total, status, created_at
             FROM orders
             ORDER BY id DESC
             LIMIT 8`
          ),
        ]);

      res.json({
        ok: true,
        kpis: {
          todayOrders: Number(todayRes.rows[0]?.count ?? 0),
          pendingOrders: Number(pendingRes.rows[0]?.count ?? 0),
          deliveredRevenue: Number(revenueRes.rows[0]?.sum ?? 0),
          totalProducts: Number(prodCountRes.rows[0]?.total ?? 0),
          activeProducts: Number(prodCountRes.rows[0]?.active ?? 0),
          soldOutProducts: Number(prodCountRes.rows[0]?.sold_out ?? 0),
        },
        lowStock: lowStockRes.rows.map((r) => ({
          variantId: r.variant_id,
          productId: r.product_id,
          productName: r.product_name,
          colorName: r.color_name,
          sizeLabel: r.size_label,
          stockQty: r.stock_qty,
        })),
        recentOrders: recentOrdersRes.rows.map((o) => ({
          id: o.id,
          orderCode: o.order_code,
          customerName: o.customer_name,
          phone: o.phone,
          wilayaName: o.wilaya_name,
          total: o.total,
          status: o.status,
          createdAt: o.created_at,
        })),
      });
    } catch (err) {
      console.error('[GET /api/admin/overview error]', err);
      res.status(500).json({ ok: false, error: 'OVERVIEW_FAILED' });
    }
  });

  // Multi-image upload (WebP compressed & stored in BYTEA)
  router.post(
    '/images',
    express.json({ limit: '25mb' }),
    async (req: AuthedRequest, res) => {
      const pool = getPool()!;
      const bodySchema = z.object({
        images: z
          .array(
            z.object({
              dataUrl: z.string().min(20),
            })
          )
          .min(1)
          .max(8),
      });

      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ ok: false, message: 'الرجاء اختيار صور صالحة (بحد أقصى 8 صور).' });
        return;
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const uploaded: Array<{ id: number; fullUrl: string; thumbUrl: string }> = [];

        for (const img of parsed.data.images) {
          const match = /^data:(image\/(?:jpeg|jpg|png|webp|avif));base64,([A-Za-z0-9+/=]+)$/i.exec(
            img.dataUrl.trim()
          );
          if (!match) {
            await client.query('ROLLBACK');
            res.status(400).json({ ok: false, message: 'صيغة الصورة غير مدعومة (JPG/PNG/WebP/AVIF فقط).' });
            return;
          }

          const buffer = Buffer.from(match[2], 'base64');
          if (buffer.byteLength === 0 || buffer.byteLength > 5 * 1024 * 1024) {
            await client.query('ROLLBACK');
            res.status(400).json({ ok: false, message: 'حجم كل صورة يجب أن لا يتجاوز 5 ميغابايت.' });
            return;
          }

          const storedId = await storeCompressedImage(client, buffer);
          uploaded.push({
            id: storedId,
            fullUrl: `/api/images/${storedId}`,
            thumbUrl: `/api/images/${storedId}?size=thumb`,
          });
        }

        await client.query('COMMIT');
        await logAudit(pool, req.admin!.adminId, 'IMAGES_UPLOADED', 'stored_image', null, {
          count: uploaded.length,
        });
        res.status(201).json({ ok: true, images: uploaded });
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('[POST /api/admin/images error]', err);
        res.status(400).json({ ok: false, message: 'تعذر معالجة إحدى الصور. تأكدي أنها صورة صالحة.' });
      } finally {
        client.release();
      }
    }
  );

  // List all products (including hidden, archived, costPrice, stockQty)
  router.get('/products', async (_req: AuthedRequest, res) => {
    const pool = getPool()!;
    try {
      const [prodsRes, imgsRes, colorsRes, sizesRes, varsRes, catsRes] = await Promise.all([
        pool.query<{
          id: number;
          slug: string;
          name: string;
          category_id: number | null;
          category_name: string | null;
          price: number;
          price_before: number | null;
          original_price: number | null;
          discount_price: number | null;
          discount_enabled: boolean;
          show_discount_badge: boolean;
          show_discounted_price: boolean;
          include_in_sale_section: boolean;
          apply_discount_at_checkout: boolean;
          discount_starts_at: Date | null;
          discount_ends_at: Date | null;
          cost_price: number | null;
          is_new: boolean;
          sold_out: boolean;
          is_hidden: boolean;
          is_archived: boolean;
          created_at: Date;
        }>(
          `SELECT p.id, p.slug, p.name, p.category_id, c.name AS category_name,
                  p.price, p.price_before, p.original_price, p.discount_price,
                  p.discount_enabled, p.show_discount_badge, p.show_discounted_price,
                  p.include_in_sale_section, p.apply_discount_at_checkout,
                  p.discount_starts_at, p.discount_ends_at,
                  p.cost_price, p.is_new, p.sold_out,
                  p.is_hidden, p.is_archived, p.created_at
           FROM products p
           LEFT JOIN categories c ON c.id = p.category_id
           ORDER BY p.is_archived ASC, p.id DESC`
        ),
        pool.query<{
          id: number;
          product_id: number;
          stored_image_id: number | null;
          external_url: string | null;
          alt_text: string;
        }>('SELECT id, product_id, stored_image_id, external_url, alt_text FROM product_images ORDER BY sort_order ASC, id ASC'),
        pool.query<{ id: number; product_id: number; name: string; hex: string; image_index: number | null }>(
          'SELECT id, product_id, name, hex, image_index FROM colors ORDER BY sort_order ASC, id ASC'
        ),
        pool.query<{ id: number; product_id: number; label: string }>(
          'SELECT id, product_id, label FROM sizes ORDER BY sort_order ASC, id ASC'
        ),
        pool.query<{
          id: number;
          product_id: number;
          color_id: number | null;
          size_id: number | null;
          is_available: boolean;
          stock_qty: number | null;
        }>('SELECT id, product_id, color_id, size_id, is_available, stock_qty FROM variants ORDER BY id ASC'),
        pool.query<{ id: number; slug: string; name: string; sort_order: number }>(
          'SELECT id, slug, name, sort_order FROM categories ORDER BY sort_order ASC, id ASC'
        ),
      ]);

      const items = prodsRes.rows.map((p) => {
        const imgs = imgsRes.rows
          .filter((i) => i.product_id === p.id)
          .map((i) => ({
            id: i.id,
            storedImageId: i.stored_image_id,
            externalUrl: i.external_url,
            previewUrl: i.stored_image_id
              ? `/api/images/${i.stored_image_id}?size=thumb`
              : i.external_url || '',
            altText: i.alt_text,
          }));
        const cols = colorsRes.rows
          .filter((c) => c.product_id === p.id)
          .map((c) => ({ id: c.id, name: c.name, hex: c.hex, imageIndex: c.image_index }));
        const szs = sizesRes.rows
          .filter((s) => s.product_id === p.id)
          .map((s) => ({ id: s.id, label: s.label }));
        const vars = varsRes.rows
          .filter((v) => v.product_id === p.id)
          .map((v) => ({
            id: v.id,
            colorId: v.color_id,
            sizeId: v.size_id,
            isAvailable: v.is_available,
            stockQty: v.stock_qty,
          }));

        const resolvedOriginalPrice =
          p.original_price ?? (p.price_before != null && p.price_before > p.price ? p.price_before : p.price);
        const resolvedDiscountPrice =
          p.discount_price ?? (p.price_before != null && p.price_before > p.price ? p.price : null);

        return {
          id: p.id,
          slug: p.slug,
          name: p.name,
          categoryId: p.category_id,
          categoryName: p.category_name ?? 'بدون فئة',
          price: p.price,
          priceBefore: p.price_before,
          originalPrice: resolvedOriginalPrice,
          discountPrice: resolvedDiscountPrice,
          discountEnabled: p.discount_enabled,
          showDiscountBadge: p.show_discount_badge,
          showDiscountedPrice: p.show_discounted_price,
          includeInSaleSection: p.include_in_sale_section,
          applyDiscountAtCheckout: p.apply_discount_at_checkout,
          discountStartsAt: p.discount_starts_at ? p.discount_starts_at.toISOString() : null,
          discountEndsAt: p.discount_ends_at ? p.discount_ends_at.toISOString() : null,
          costPrice: p.cost_price,
          isNew: p.is_new,
          soldOut: p.sold_out,
          isHidden: p.is_hidden,
          isArchived: p.is_archived,
          createdAt: p.created_at,
          images: imgs,
          colors: cols,
          sizes: szs,
          variants: vars,
        };
      });

      res.json({ ok: true, items, categories: catsRes.rows });
    } catch (err) {
      console.error('[GET /api/admin/products error]', err);
      res.status(500).json({ ok: false, error: 'ADMIN_PRODUCTS_FAILED' });
    }
  });

  async function saveProductChildren(
    client: import('@neondatabase/serverless').PoolClient,
    productId: number,
    input: z.infer<typeof AdminProductInputSchema>
  ) {
    for (let i = 0; i < input.images.length; i++) {
      const img = input.images[i];
      await client.query(
        `INSERT INTO product_images (product_id, sort_order, stored_image_id, external_url, alt_text)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          productId,
          i,
          img.storedImageId ?? null,
          img.externalUrl ?? null,
          img.altText || input.name,
        ]
      );
    }

    const colorIds: number[] = [];
    for (let c = 0; c < input.colors.length; c++) {
      const col = input.colors[c];
      const res = await client.query<{ id: number }>(
        `INSERT INTO colors (product_id, name, hex, image_index, sort_order)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [productId, col.name, col.hex, col.imageIndex ?? null, c]
      );
      colorIds.push(res.rows[0].id);
    }

    const sizeIds: number[] = [];
    for (let s = 0; s < input.sizes.length; s++) {
      const res = await client.query<{ id: number }>(
        `INSERT INTO sizes (product_id, label, sort_order)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [productId, input.sizes[s], s]
      );
      sizeIds.push(res.rows[0].id);
    }

    if (input.variants.length > 0) {
      for (const v of input.variants) {
        const colorId = v.colorIndex !== null ? colorIds[v.colorIndex] ?? null : null;
        const sizeId = v.sizeIndex !== null ? sizeIds[v.sizeIndex] ?? null : null;
        await client.query(
          `INSERT INTO variants (product_id, color_id, size_id, is_available, stock_qty)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (product_id, color_id, size_id) DO UPDATE
           SET is_available = EXCLUDED.is_available, stock_qty = EXCLUDED.stock_qty`,
          [productId, colorId, sizeId, v.isAvailable, v.stockQty ?? null]
        );
      }
    } else if (colorIds.length > 0 && sizeIds.length > 0) {
      for (const cId of colorIds) {
        for (const sId of sizeIds) {
          await client.query(
            `INSERT INTO variants (product_id, color_id, size_id, is_available, stock_qty)
             VALUES ($1, $2, $3, $4, NULL)`,
            [productId, cId, sId, !input.soldOut]
          );
        }
      }
    } else if (colorIds.length > 0) {
      for (const cId of colorIds) {
        await client.query(
          `INSERT INTO variants (product_id, color_id, size_id, is_available, stock_qty)
           VALUES ($1, $2, NULL, $3, NULL)`,
          [productId, cId, !input.soldOut]
        );
      }
    } else if (sizeIds.length > 0) {
      for (const sId of sizeIds) {
        await client.query(
          `INSERT INTO variants (product_id, color_id, size_id, is_available, stock_qty)
           VALUES ($1, NULL, $2, $3, NULL)`,
          [productId, sId, !input.soldOut]
        );
      }
    } else {
      await client.query(
        `INSERT INTO variants (product_id, color_id, size_id, is_available, stock_qty)
         VALUES ($1, NULL, NULL, $2, NULL)`,
        [productId, !input.soldOut]
      );
    }
  }

  // Create Product
  router.post('/products', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    const parsed = AdminProductInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'بيانات المنتج غير صالحة' });
      return;
    }

    const data = parsed.data;
    const originalPrice = data.originalPrice ?? data.price ?? 0;
    const discountPrice = data.discountPrice ?? null;
    const discountStartsAt = parseOptionalIsoDate(data.discountStartsAt);
    const discountEndsAt = parseOptionalIsoDate(data.discountEndsAt);
    const resolved = resolveProductPricing({
      originalPrice,
      discountPrice,
      discountEnabled: data.discountEnabled,
      showDiscountBadge: data.showDiscountBadge,
      showDiscountedPrice: data.showDiscountedPrice,
      includeInSaleSection: data.includeInSaleSection,
      applyDiscountAtCheckout: data.applyDiscountAtCheckout,
      discountStartsAt,
      discountEndsAt,
    });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const uniqueSlug = `${slugifyText(data.name)}-${Date.now().toString(36)}`;
      const prodRes = await client.query<{ id: number }>(
        `INSERT INTO products (
           slug, name, category_id, price, price_before,
           original_price, discount_price, discount_enabled,
           show_discount_badge, show_discounted_price,
           include_in_sale_section, apply_discount_at_checkout,
           discount_starts_at, discount_ends_at,
           cost_price, is_new, sold_out, is_hidden
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         RETURNING id`,
        [
          uniqueSlug,
          data.name,
          data.categoryId,
          resolved.displayPrice,
          resolved.crossedOutPrice,
          originalPrice,
          discountPrice,
          data.discountEnabled,
          data.showDiscountBadge,
          data.showDiscountedPrice,
          data.includeInSaleSection,
          data.applyDiscountAtCheckout,
          discountStartsAt,
          discountEndsAt,
          data.costPrice ?? null,
          data.isNew,
          data.soldOut,
          data.isHidden,
        ]
      );
      const productId = prodRes.rows[0].id;
      await saveProductChildren(client, productId, data);
      await client.query('COMMIT');
      await logAudit(pool, req.admin!.adminId, 'PRODUCT_CREATED', 'product', productId, {
        name: data.name,
      });
      res.status(201).json({ ok: true, id: productId, slug: uniqueSlug });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('[POST /api/admin/products error]', err);
      res.status(500).json({ ok: false, message: 'تعذر حفظ المنتج.' });
    } finally {
      client.release();
    }
  });

  // Update Product
  router.put('/products/:id', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, message: 'معرف المنتج غير صالح' });
      return;
    }

    const parsed = AdminProductInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'بيانات غير صالحة' });
      return;
    }

    const data = parsed.data;
    const originalPrice = data.originalPrice ?? data.price ?? 0;
    const discountPrice = data.discountPrice ?? null;
    const discountStartsAt = parseOptionalIsoDate(data.discountStartsAt);
    const discountEndsAt = parseOptionalIsoDate(data.discountEndsAt);
    const resolved = resolveProductPricing({
      originalPrice,
      discountPrice,
      discountEnabled: data.discountEnabled,
      showDiscountBadge: data.showDiscountBadge,
      showDiscountedPrice: data.showDiscountedPrice,
      includeInSaleSection: data.includeInSaleSection,
      applyDiscountAtCheckout: data.applyDiscountAtCheckout,
      discountStartsAt,
      discountEndsAt,
    });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const upd = await client.query(
        `UPDATE products
         SET name = $2, category_id = $3, price = $4, price_before = $5,
             original_price = $6, discount_price = $7, discount_enabled = $8,
             show_discount_badge = $9, show_discounted_price = $10,
             include_in_sale_section = $11, apply_discount_at_checkout = $12,
             discount_starts_at = $13, discount_ends_at = $14,
             cost_price = $15, is_new = $16, sold_out = $17, is_hidden = $18,
             updated_at = NOW()
         WHERE id = $1`,
        [
          id,
          data.name,
          data.categoryId,
          resolved.displayPrice,
          resolved.crossedOutPrice,
          originalPrice,
          discountPrice,
          data.discountEnabled,
          data.showDiscountBadge,
          data.showDiscountedPrice,
          data.includeInSaleSection,
          data.applyDiscountAtCheckout,
          discountStartsAt,
          discountEndsAt,
          data.costPrice ?? null,
          data.isNew,
          data.soldOut,
          data.isHidden,
        ]
      );
      if (upd.rowCount === 0) {
        await client.query('ROLLBACK');
        res.status(404).json({ ok: false, message: 'المنتج غير موجود' });
        return;
      }

      await client.query('DELETE FROM product_images WHERE product_id = $1', [id]);
      await client.query('DELETE FROM variants WHERE product_id = $1', [id]);
      await client.query('DELETE FROM colors WHERE product_id = $1', [id]);
      await client.query('DELETE FROM sizes WHERE product_id = $1', [id]);

      await saveProductChildren(client, id, data);
      await client.query('COMMIT');
      await logAudit(pool, req.admin!.adminId, 'PRODUCT_UPDATED', 'product', id, { name: data.name });
      res.json({ ok: true });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('[PUT /api/admin/products/:id error]', err);
      res.status(500).json({ ok: false, message: 'تعذر تحديث المنتج.' });
    } finally {
      client.release();
    }
  });

  // Quick Patch (toggle flags or duplicate)
  router.patch('/products/:id', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, message: 'معرف غير صالح' });
      return;
    }

    const parsed = PatchProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'بيانات غير صالحة' });
      return;
    }

    const data = parsed.data;
    const client = await pool.connect();
    try {
      if (data.duplicate) {
        await client.query('BEGIN');
        const orig = await client.query<{
          name: string;
          category_id: number | null;
          price: number;
          price_before: number | null;
          original_price: number | null;
          discount_price: number | null;
          discount_enabled: boolean;
          show_discount_badge: boolean;
          show_discounted_price: boolean;
          include_in_sale_section: boolean;
          apply_discount_at_checkout: boolean;
          discount_starts_at: Date | null;
          discount_ends_at: Date | null;
          cost_price: number | null;
          is_new: boolean;
          sold_out: boolean;
        }>(
          `SELECT name, category_id, price, price_before, original_price, discount_price,
                  discount_enabled, show_discount_badge, show_discounted_price,
                  include_in_sale_section, apply_discount_at_checkout,
                  discount_starts_at, discount_ends_at, cost_price, is_new, sold_out
           FROM products WHERE id = $1`,
          [id]
        );
        if (orig.rowCount === 0) {
          await client.query('ROLLBACK');
          res.status(404).json({ ok: false, message: 'المنتج غير موجود' });
          return;
        }
        const src = orig.rows[0];
        const copyName = `${src.name} (نسخة)`;
        const copySlug = `${slugifyText(src.name)}-copy-${Date.now().toString(36)}`;
        const created = await client.query<{ id: number }>(
          `INSERT INTO products (
             slug, name, category_id, price, price_before,
             original_price, discount_price, discount_enabled,
             show_discount_badge, show_discounted_price,
             include_in_sale_section, apply_discount_at_checkout,
             discount_starts_at, discount_ends_at,
             cost_price, is_new, sold_out, is_hidden
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, TRUE)
           RETURNING id`,
          [
            copySlug,
            copyName,
            src.category_id,
            src.price,
            src.price_before,
            src.original_price,
            src.discount_price,
            src.discount_enabled,
            src.show_discount_badge,
            src.show_discounted_price,
            src.include_in_sale_section,
            src.apply_discount_at_checkout,
            src.discount_starts_at,
            src.discount_ends_at,
            src.cost_price,
            src.is_new,
            src.sold_out,
          ]
        );
        const newId = created.rows[0].id;
        await client.query(
          `INSERT INTO product_images (product_id, sort_order, stored_image_id, external_url, alt_text)
           SELECT $2, sort_order, stored_image_id, external_url, alt_text FROM product_images WHERE product_id = $1`,
          [id, newId]
        );
        await client.query(
          `INSERT INTO variants (product_id, color_id, size_id, is_available, stock_qty)
           VALUES ($1, NULL, NULL, $2, NULL)`,
          [newId, !src.sold_out]
        );
        await client.query('COMMIT');
        await logAudit(pool, req.admin!.adminId, 'PRODUCT_DUPLICATED', 'product', newId, { sourceId: id });
        res.status(201).json({ ok: true, id: newId });
        return;
      }

      const sets: string[] = ['updated_at = NOW()'];
      const vals: unknown[] = [id];
      if (typeof data.isNew === 'boolean') {
        vals.push(data.isNew);
        sets.push(`is_new = $${vals.length}`);
      }
      if (typeof data.soldOut === 'boolean') {
        vals.push(data.soldOut);
        sets.push(`sold_out = $${vals.length}`);
      }
      if (typeof data.isHidden === 'boolean') {
        vals.push(data.isHidden);
        sets.push(`is_hidden = $${vals.length}`);
      }
      if (typeof data.isArchived === 'boolean') {
        vals.push(data.isArchived);
        sets.push(`is_archived = $${vals.length}`);
      }

      await pool.query(`UPDATE products SET ${sets.join(', ')} WHERE id = $1`, vals);
      await logAudit(pool, req.admin!.adminId, 'PRODUCT_PATCHED', 'product', id, data);
      res.json({ ok: true });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('[PATCH /api/admin/products/:id error]', err);
      res.status(500).json({ ok: false, message: 'تعذر تحديث الحالة.' });
    } finally {
      client.release();
    }
  });

  // Categories CRUD
  router.get('/categories', async (_req: AuthedRequest, res) => {
    const pool = getPool()!;
    const result = await pool.query<{
      id: number;
      slug: string;
      name: string;
      sort_order: number;
      image_url: string | null;
      product_count: string;
    }>(
      `SELECT c.id, c.slug, c.name, c.sort_order, c.image_url,
              COUNT(p.id) FILTER (WHERE p.is_archived = FALSE)::text AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC`
    );
    res.json({
      ok: true,
      items: result.rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        sortOrder: r.sort_order,
        imageUrl: r.image_url,
        productCount: Number(r.product_count),
      })),
    });
  });

  router.post('/categories', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    const parsed = CategoryInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'بيانات الفئة غير صالحة' });
      return;
    }
    const slug = slugifyText(parsed.data.slug || parsed.data.name);
    const created = await pool.query<{ id: number }>(
      `INSERT INTO categories (slug, name, sort_order, image_url)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order
       RETURNING id`,
      [slug, parsed.data.name, parsed.data.sortOrder, parsed.data.imageUrl ?? null]
    );
    await logAudit(pool, req.admin!.adminId, 'CATEGORY_SAVED', 'category', created.rows[0].id);
    res.status(201).json({ ok: true, id: created.rows[0].id });
  });

  router.put('/categories/:id', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    const id = Number(req.params.id);
    const parsed = CategoryInputSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ ok: false, message: 'بيانات غير صالحة' });
      return;
    }
    await pool.query(
      `UPDATE categories SET name = $2, slug = $3, sort_order = $4, image_url = $5 WHERE id = $1`,
      [
        id,
        parsed.data.name,
        slugifyText(parsed.data.slug || parsed.data.name),
        parsed.data.sortOrder,
        parsed.data.imageUrl ?? null,
      ]
    );
    res.json({ ok: true });
  });

  router.delete('/categories/:id', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false });
      return;
    }
    await pool.query('DELETE FROM categories WHERE id = $1', [id]);
    res.json({ ok: true });
  });

  // Orders list & search
  router.get('/orders', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    try {
      const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

      const conds: string[] = [];
      const params: unknown[] = [];
      if (status && status !== 'all') {
        params.push(status);
        conds.push(`o.status = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        conds.push(
          `(o.order_code ILIKE $${params.length} OR o.customer_name ILIKE $${params.length} OR o.phone ILIKE $${params.length} OR o.wilaya_name ILIKE $${params.length})`
        );
      }

      const whereSql = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
      const ordersRes = await pool.query<{
        id: number;
        order_code: string;
        customer_name: string;
        phone: string;
        phone_secondary: string | null;
        wilaya_code: string;
        wilaya_name: string;
        commune: string;
        delivery_type: string;
        address: string | null;
        instagram: string | null;
        notes: string | null;
        subtotal: number;
        delivery_fee: number;
        total: number;
        status: string;
        internal_note: string | null;
        stock_restored: boolean;
        created_at: Date;
      }>(`SELECT * FROM orders o ${whereSql} ORDER BY o.id DESC LIMIT 200`, params);

      const orderIds = ordersRes.rows.map((o) => o.id);
      const itemsRes =
        orderIds.length > 0
          ? await pool.query<{
              order_id: number;
              product_name: string;
              unit_price: number;
              color_name: string | null;
              size_label: string | null;
              quantity: number;
            }>('SELECT order_id, product_name, unit_price, color_name, size_label, quantity FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id ASC', [
              orderIds,
            ])
          : { rows: [] };

      res.json({
        ok: true,
        items: ordersRes.rows.map((o) => ({
          id: o.id,
          orderCode: o.order_code,
          customerName: o.customer_name,
          phone: o.phone,
          phoneSecondary: o.phone_secondary,
          wilayaCode: o.wilaya_code,
          wilayaName: o.wilaya_name,
          commune: o.commune,
          deliveryType: o.delivery_type,
          address: o.address,
          instagram: o.instagram,
          notes: o.notes,
          subtotal: o.subtotal,
          deliveryFee: o.delivery_fee,
          total: o.total,
          status: o.status,
          internalNote: o.internal_note,
          stockRestored: o.stock_restored,
          createdAt: o.created_at,
          items: itemsRes.rows
            .filter((i) => i.order_id === o.id)
            .map((i) => ({
              productName: i.product_name,
              unitPrice: i.unit_price,
              colorName: i.color_name,
              sizeLabel: i.size_label,
              quantity: i.quantity,
            })),
        })),
      });
    } catch (err) {
      console.error('[GET /api/admin/orders error]', err);
      res.status(500).json({ ok: false, error: 'ADMIN_ORDERS_FAILED' });
    }
  });

  // Update order status & internal note + atomic one-time stock restore on cancelled/returned
  router.patch('/orders/:id', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, message: 'معرف الطلب غير صالح' });
      return;
    }

    const parsed = OrderUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'بيانات غير صالحة' });
      return;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const ordRes = await client.query<{
        id: number;
        status: string;
        stock_restored: boolean;
      }>('SELECT id, status, stock_restored FROM orders WHERE id = $1 FOR UPDATE', [id]);

      if (ordRes.rowCount === 0) {
        await client.query('ROLLBACK');
        res.status(404).json({ ok: false, message: 'الطلب غير موجود' });
        return;
      }

      const ord = ordRes.rows[0];
      const nextStatus = parsed.data.status ?? ord.status;
      const shouldRestore =
        (nextStatus === 'cancelled' || nextStatus === 'returned') && !ord.stock_restored;

      if (shouldRestore) {
        const itemsRes = await client.query<{ variant_id: number | null; quantity: number }>(
          'SELECT variant_id, quantity FROM order_items WHERE order_id = $1',
          [id]
        );
        for (const item of itemsRes.rows) {
          if (!item.variant_id) continue;
          await client.query(
            `UPDATE variants
             SET stock_qty = CASE WHEN stock_qty IS NOT NULL THEN stock_qty + $2 ELSE NULL END,
                 is_available = CASE WHEN stock_qty IS NOT NULL THEN TRUE ELSE is_available END
             WHERE id = $1`,
            [item.variant_id, item.quantity]
          );
        }
      }

      await client.query(
        `UPDATE orders
         SET status = $2,
             internal_note = COALESCE($3, internal_note),
             stock_restored = CASE WHEN $4 THEN TRUE ELSE stock_restored END,
             updated_at = NOW()
         WHERE id = $1`,
        [
          id,
          nextStatus,
          parsed.data.internalNote === undefined ? null : parsed.data.internalNote,
          shouldRestore,
        ]
      );

      await client.query('COMMIT');
      await logAudit(pool, req.admin!.adminId, 'ORDER_UPDATED', 'order', id, {
        status: nextStatus,
        stockRestored: shouldRestore,
      });
      res.json({ ok: true, stockRestored: shouldRestore });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('[PATCH /api/admin/orders/:id error]', err);
      res.status(500).json({ ok: false, message: 'تعذر تحديث الطلب.' });
    } finally {
      client.release();
    }
  });

  // Export Orders CSV
  router.get('/orders/export', async (_req: AuthedRequest, res) => {
    const pool = getPool()!;
    try {
      const ordersRes = await pool.query<{
        order_code: string;
        customer_name: string;
        phone: string;
        wilaya_name: string;
        commune: string;
        delivery_type: string;
        address: string | null;
        subtotal: number;
        delivery_fee: number;
        total: number;
        status: string;
        created_at: Date;
      }>('SELECT * FROM orders ORDER BY id DESC LIMIT 1000');

      const header = [
        'رمز الطلب',
        'الاسم',
        'الهاتف',
        'الولاية',
        'البلدية',
        'نوع التوصيل',
        'العنوان',
        'المجموع الفرعي',
        'التوصيل',
        'الإجمالي',
        'الحالة',
        'التاريخ',
      ].map(sanitizeCsvCell);

      const lines = [header.join(',')];
      for (const o of ordersRes.rows) {
        lines.push(
          [
            o.order_code,
            o.customer_name,
            o.phone,
            o.wilaya_name,
            o.commune,
            o.delivery_type === 'home' ? 'منزل' : 'مكتب',
            o.address || '',
            o.subtotal,
            o.delivery_fee,
            o.total,
            o.status,
            new Date(o.created_at).toISOString(),
          ]
            .map(sanitizeCsvCell)
            .join(',')
        );
      }

      const csv = '\uFEFF' + lines.join('\r\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="boutique-orders.csv"');
      res.send(csv);
    } catch (err) {
      console.error('[GET /api/admin/orders/export error]', err);
      res.status(500).json({ ok: false });
    }
  });

  // Blocked Phones
  router.get('/blocked-phones', async (_req: AuthedRequest, res) => {
    const pool = getPool()!;
    const result = await pool.query<{ phone: string; reason: string | null; created_at: Date }>(
      'SELECT phone, reason, created_at FROM blocked_phones ORDER BY created_at DESC'
    );
    res.json({ ok: true, items: result.rows });
  });

  router.post('/blocked-phones', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    const parsed = z
      .object({
        phone: z.string().trim().regex(/^0[567][0-9]{8}$/, 'رقم هاتف غير صالح'),
        reason: z.string().trim().max(200).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message });
      return;
    }
    await pool.query(
      `INSERT INTO blocked_phones (phone, reason) VALUES ($1, $2)
       ON CONFLICT (phone) DO UPDATE SET reason = EXCLUDED.reason`,
      [parsed.data.phone, parsed.data.reason || null]
    );
    await logAudit(pool, req.admin!.adminId, 'PHONE_BLOCKED', 'blocked_phone', parsed.data.phone);
    res.status(201).json({ ok: true });
  });

  router.delete('/blocked-phones/:phone', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    await pool.query('DELETE FROM blocked_phones WHERE phone = $1', [req.params.phone]);
    await logAudit(pool, req.admin!.adminId, 'PHONE_UNBLOCKED', 'blocked_phone', req.params.phone);
    res.json({ ok: true });
  });

  // Delivery Fees Admin
  router.get('/delivery', async (_req: AuthedRequest, res) => {
    const pool = getPool()!;
    const result = await pool.query<{
      wilaya_code: string;
      wilaya_name: string;
      home_fee: number;
      office_fee: number;
    }>('SELECT wilaya_code, wilaya_name, home_fee, office_fee FROM delivery_fees ORDER BY wilaya_code ASC');
    res.json({
      ok: true,
      wilayas: result.rows.map((r) => ({
        code: r.wilaya_code,
        name: r.wilaya_name,
        homeFee: r.home_fee,
        officeFee: r.office_fee,
      })),
    });
  });

  router.put('/delivery', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    const parsed = DeliveryUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'بيانات التوصيل غير صالحة' });
      return;
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const w of parsed.data.wilayas) {
        await client.query(
          `INSERT INTO delivery_fees (wilaya_code, wilaya_name, home_fee, office_fee, updated_at)
           VALUES ($1, $2, $3, $4, NOW())
           ON CONFLICT (wilaya_code) DO UPDATE
           SET wilaya_name = EXCLUDED.wilaya_name,
               home_fee = EXCLUDED.home_fee,
               office_fee = EXCLUDED.office_fee,
               updated_at = NOW()`,
          [w.code.padStart(2, '0'), w.name, w.homeFee, w.officeFee]
        );
      }
      await client.query('COMMIT');
      await logAudit(pool, req.admin!.adminId, 'DELIVERY_UPDATED', 'delivery_fees', null, {
        count: parsed.data.wilayas.length,
      });
      res.json({ ok: true });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('[PUT /api/admin/delivery error]', err);
      res.status(500).json({ ok: false, message: 'تعذر حفظ أسعار التوصيل.' });
    } finally {
      client.release();
    }
  });

  // Storefront Settings
  router.get('/settings', async (_req: AuthedRequest, res) => {
    const pool = getPool()!;
    const result = await pool.query<{ value_json: unknown }>(
      "SELECT value_json FROM settings WHERE key = 'storefront'"
    );
    res.json({ ok: true, settings: result.rows[0]?.value_json ?? null });
  });

  router.put('/settings', async (req: AuthedRequest, res) => {
    const pool = getPool()!;
    const parsed = z.object({ settings: z.record(z.string(), z.unknown()) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'بيانات الإعدادات غير صالحة' });
      return;
    }
    await pool.query(
      `INSERT INTO settings (key, value_json, updated_at)
       VALUES ('storefront', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value_json = EXCLUDED.value_json, updated_at = NOW()`,
      [JSON.stringify(parsed.data.settings)]
    );
    await logAudit(pool, req.admin!.adminId, 'SETTINGS_UPDATED', 'settings', 'storefront');
    res.json({ ok: true });
  });

  // Bulk import products.json and/or delivery.json directly from /admin
  router.post(
    '/import-seed',
    express.json({ limit: '10mb' }),
    async (req: AuthedRequest, res) => {
      const pool = getPool()!;
      const bodySchema = z.object({
        productsJson: z.unknown().optional(),
        deliveryJson: z.unknown().optional(),
      });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success || (!parsed.data.productsJson && !parsed.data.deliveryJson)) {
        res.status(400).json({ ok: false, message: 'يرجى إرفاق ملف products.json أو delivery.json صالح.' });
        return;
      }

      const client = await pool.connect();
      try {
        let importedProducts = 0;
        let importedDelivery = 0;

        if (parsed.data.deliveryJson !== undefined) {
          importedDelivery = await importDeliveryJson(client, parsed.data.deliveryJson, true);
        }
        if (parsed.data.productsJson !== undefined) {
          importedProducts = await importProductsJson(client, parsed.data.productsJson);
        }

        await logAudit(pool, req.admin!.adminId, 'SEED_IMPORTED', 'seed', null, {
          importedProducts,
          importedDelivery,
        });

        res.json({
          ok: true,
          importedProducts,
          importedDelivery,
        });
      } catch (err) {
        console.error('[POST /api/admin/import-seed error]', err);
        res.status(400).json({ ok: false, message: 'تعذر استيراد الملف. تأكدي من صحة تنسيق JSON.' });
      } finally {
        client.release();
      }
    }
  );

  return router;
}
