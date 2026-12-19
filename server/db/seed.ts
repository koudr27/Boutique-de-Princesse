import type { Pool, PoolClient } from '@neondatabase/serverless';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { downloadAndStoreImage, storeCompressedImage } from '../utils/images.ts';

const NEW_ARRIVAL_NAMES = new Set([
  'veste chinese',
  'crop top 2yk',
  'veste zipper beige',
  'hoodie lucky feeling',
  'baggy jeans star y2k',
  'baggy jeans london mechanic',
]);

const RawProductColorSchema = z.object({
  name: z.string().min(1),
  hex: z.string().min(1),
  image: z.union([z.number(), z.string()]).nullable().optional().transform((val) => {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isInteger(n) && n >= 0 ? n : null;
  }),
});

const RawProductSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  name: z.string().min(1),
  category: z.string().min(1),
  price: z.coerce.number().nonnegative(),
  priceBefore: z.coerce.number().nonnegative().nullable().optional(),
  costPrice: z.coerce.number().nonnegative().nullable().optional(),
  images: z.array(z.string()).default([]),
  colors: z.array(RawProductColorSchema).default([]),
  sizes: z.array(z.string()).default([]),
  unavailable: z.array(z.tuple([z.string(), z.string()])).default([]),
  soldOut: z.boolean().optional().default(false),
});

const RawDeliveryItemSchema = z.object({
  code: z.union([z.string(), z.number()]).optional(),
  wilaya: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  home: z.coerce.number().nonnegative(),
  office: z.coerce.number().nonnegative(),
});

export interface SeedStatus {
  seededProductsCount: number;
  seededDeliveryCount: number;
  missingSeedFiles: string[];
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function resolveDataFile(filename: string): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'data', filename),
    path.resolve(process.cwd(), filename),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

async function resolveAndStoreImage(
  client: PoolClient,
  imgPathOrUrl: string
): Promise<{ storedId: number | null; externalUrl: string | null }> {
  const trimmed = imgPathOrUrl.trim();
  if (!trimmed) return { storedId: null, externalUrl: null };

  // Check if local public asset exists
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('assets/')) {
    const rel = trimmed.replace(/^\/+/, '');
    const fullPath = path.resolve(process.cwd(), 'public', rel);
    if (fullPath.startsWith(path.resolve(process.cwd(), 'public')) && fs.existsSync(fullPath)) {
      try {
        const buf = fs.readFileSync(fullPath);
        const storedId = await storeCompressedImage(client, buf, `/${rel}`);
        return { storedId, externalUrl: `/${rel}` };
      } catch {
        return { storedId: null, externalUrl: `/${rel}` };
      }
    }
    return { storedId: null, externalUrl: `/${rel}` };
  }

  const storedId = await downloadAndStoreImage(client, trimmed);
  return { storedId, externalUrl: trimmed };
}

export async function importDeliveryJson(
  client: PoolClient,
  rawDelivery: unknown,
  overwriteExisting = false
): Promise<number> {
  const entries: Array<{ code: string; name: string; home: number; office: number }> = [];

  if (Array.isArray(rawDelivery)) {
    rawDelivery.forEach((item, idx) => {
      const parsed = RawDeliveryItemSchema.safeParse(item);
      if (parsed.success) {
        entries.push({
          code: String(parsed.data.code ?? idx + 1).padStart(2, '0'),
          name: parsed.data.wilaya ?? parsed.data.name ?? `Wilaya ${idx + 1}`,
          home: Math.round(parsed.data.home),
          office: Math.round(parsed.data.office),
        });
      }
    });
  } else if (rawDelivery && typeof rawDelivery === 'object') {
    Object.entries(rawDelivery).forEach(([key, val], idx) => {
      const parsed = RawDeliveryItemSchema.safeParse(val);
      if (parsed.success) {
        entries.push({
          code: String(parsed.data.code ?? idx + 1).padStart(2, '0'),
          name: parsed.data.wilaya ?? parsed.data.name ?? key,
          home: Math.round(parsed.data.home),
          office: Math.round(parsed.data.office),
        });
      }
    });
  }

  if (entries.length === 0) return 0;

  await client.query('BEGIN');
  try {
    for (const entry of entries) {
      await client.query(
        overwriteExisting
          ? `INSERT INTO delivery_fees (wilaya_code, wilaya_name, home_fee, office_fee, updated_at)
             VALUES ($1, $2, $3, $4, NOW())
             ON CONFLICT (wilaya_code) DO UPDATE
             SET wilaya_name = EXCLUDED.wilaya_name,
                 home_fee = EXCLUDED.home_fee,
                 office_fee = EXCLUDED.office_fee,
                 updated_at = NOW()`
          : `INSERT INTO delivery_fees (wilaya_code, wilaya_name, home_fee, office_fee)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (wilaya_code) DO NOTHING`,
        [entry.code, entry.name, entry.home, entry.office]
      );
    }
    await client.query('COMMIT');
    return entries.length;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}

export async function importProductsJson(
  client: PoolClient,
  rawJson: unknown
): Promise<number> {
  const rawList = Array.isArray(rawJson)
    ? rawJson
    : (rawJson as { products?: unknown[] } | null)?.products;

  if (!Array.isArray(rawList) || rawList.length === 0) return 0;

  let imported = 0;
  await client.query('BEGIN');
  try {
    const existingCatsRes = await client.query<{ id: number; slug: string }>(
      'SELECT id, slug FROM categories'
    );
    const categoryMap = new Map<string, number>(
      existingCatsRes.rows.map((c) => [c.slug, c.id])
    );
    let categorySort = existingCatsRes.rows.length;

    for (let idx = 0; idx < rawList.length; idx++) {
      const parsed = RawProductSchema.safeParse(rawList[idx]);
      if (!parsed.success) continue;
      const item = parsed.data;

      if (item.id != null) {
        const dupRes = await client.query('SELECT id FROM products WHERE external_id = $1 LIMIT 1', [
          String(item.id),
        ]);
        if (dupRes.rowCount && dupRes.rowCount > 0) continue;
      }

      const categorySlug = slugify(item.category);
      let categoryId = categoryMap.get(categorySlug);
      if (!categoryId) {
        const catRes = await client.query<{ id: number }>(
          `INSERT INTO categories (slug, name, sort_order)
           VALUES ($1, $2, $3)
           ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
           RETURNING id`,
          [categorySlug, item.category, categorySort++]
        );
        categoryId = catRes.rows[0].id;
        categoryMap.set(categorySlug, categoryId);
      }

      const baseSlug = slugify(item.name);
      const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}-${idx + 1}`;
      const isNew = NEW_ARRIVAL_NAMES.has(item.name.trim().toLowerCase());
      const roundedPrice = Math.round(item.price);
      const roundedBefore = item.priceBefore != null ? Math.round(item.priceBefore) : null;
      const hasDiscount = roundedBefore !== null && roundedBefore > roundedPrice;
      const originalPrice = hasDiscount ? roundedBefore! : roundedPrice;
      const discountPrice = hasDiscount ? roundedPrice : null;

      const prodRes = await client.query<{ id: number }>(
        `INSERT INTO products (
           external_id, slug, name, category_id, price, price_before,
           original_price, discount_price, discount_enabled,
           show_discount_badge, show_discounted_price, include_in_sale_section, apply_discount_at_checkout,
           cost_price, is_new, sold_out
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, TRUE, TRUE, TRUE, $10, $11, $12)
         RETURNING id`,
        [
          item.id != null ? String(item.id) : null,
          uniqueSlug,
          item.name,
          categoryId,
          roundedPrice,
          roundedBefore,
          originalPrice,
          discountPrice,
          hasDiscount,
          item.costPrice != null ? Math.round(item.costPrice) : null,
          isNew,
          Boolean(item.soldOut),
        ]
      );
      const productId = prodRes.rows[0].id;

      // Preserve image array order strictly (colors[].image relies on 0-based index)
      for (let imgIdx = 0; imgIdx < item.images.length; imgIdx++) {
        const { storedId, externalUrl } = await resolveAndStoreImage(client, item.images[imgIdx]);
        if (!storedId && !externalUrl) continue;
        await client.query(
          `INSERT INTO product_images (product_id, sort_order, stored_image_id, external_url, alt_text)
           VALUES ($1, $2, $3, $4, $5)`,
          [productId, imgIdx, storedId, externalUrl, item.name]
        );
      }

      const colorIds = new Map<string, number>();
      for (let cIdx = 0; cIdx < item.colors.length; cIdx++) {
        const color = item.colors[cIdx];
        const hex = color.hex.startsWith('#') ? color.hex : `#${color.hex}`;
        const colorRes = await client.query<{ id: number }>(
          `INSERT INTO colors (product_id, name, hex, image_index, sort_order)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
          [productId, color.name, hex, color.image ?? null, cIdx]
        );
        colorIds.set(color.name, colorRes.rows[0].id);
      }

      const sizeIds = new Map<string, number>();
      for (let sIdx = 0; sIdx < item.sizes.length; sIdx++) {
        const sizeLabel = item.sizes[sIdx];
        const sizeRes = await client.query<{ id: number }>(
          `INSERT INTO sizes (product_id, label, sort_order)
           VALUES ($1, $2, $3)
           RETURNING id`,
          [productId, sizeLabel, sIdx]
        );
        sizeIds.set(sizeLabel, sizeRes.rows[0].id);
      }

      const unavailableSet = new Set(item.unavailable.map(([c, s]) => `${c}:::${s}`));

      if (item.colors.length > 0 && item.sizes.length > 0) {
        for (const color of item.colors) {
          for (const sizeLabel of item.sizes) {
            const isAvailable =
              !item.soldOut && !unavailableSet.has(`${color.name}:::${sizeLabel}`);
            await client.query(
              `INSERT INTO variants (product_id, color_id, size_id, is_available, stock_qty)
               VALUES ($1, $2, $3, $4, NULL)`,
              [productId, colorIds.get(color.name)!, sizeIds.get(sizeLabel)!, isAvailable]
            );
          }
        }
      } else if (item.colors.length > 0) {
        for (const color of item.colors) {
          await client.query(
            `INSERT INTO variants (product_id, color_id, size_id, is_available, stock_qty)
             VALUES ($1, $2, NULL, $3, NULL)`,
            [productId, colorIds.get(color.name)!, !item.soldOut]
          );
        }
      } else if (item.sizes.length > 0) {
        for (const sizeLabel of item.sizes) {
          await client.query(
            `INSERT INTO variants (product_id, color_id, size_id, is_available, stock_qty)
             VALUES ($1, NULL, $2, $3, NULL)`,
            [productId, sizeIds.get(sizeLabel)!, !item.soldOut]
          );
        }
      } else {
        await client.query(
          `INSERT INTO variants (product_id, color_id, size_id, is_available, stock_qty)
           VALUES ($1, NULL, NULL, $2, NULL)`,
          [productId, !item.soldOut]
        );
      }

      imported++;
    }

    await client.query('COMMIT');
    return imported;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}

export async function runSeed(pool: Pool): Promise<SeedStatus> {
  const missingSeedFiles: string[] = [];
  const productsPath = resolveDataFile('products.json');
  const deliveryPath = resolveDataFile('delivery.json');

  if (!productsPath) missingSeedFiles.push('products.json');
  if (!deliveryPath) missingSeedFiles.push('delivery.json');

  const client = await pool.connect();
  try {
    const defaultSettings = {
      brand: {
        name: 'Boutique de Princesse',
        tagline: 'اقل سعر في الجزائر',
        email: 'boutique.de.princesse2025@gmail.com',
        instagramUrl: 'https://www.instagram.com/boutique_de_princesse_',
        tiktokUrl: 'https://www.tiktok.com/@boutique_de_princesse_',
        facebookUrl: 'https://www.facebook.com/share/1BfC8rCPPZ/',
      },
      heroBanners: [
        '/assets/aistudio/2535164f-19da-43eb-8a3a-fe72e99135f7_0b0ecb9a.webp',
      ],
    };

    await client.query(
      `INSERT INTO settings (key, value_json)
       VALUES ('storefront', $1::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [JSON.stringify(defaultSettings)]
    );

    const adminEmail = process.env.ADMIN_EMAIL?.trim();
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (adminEmail && adminPassword && adminPassword.length > 0) {
      const existingAdmin = await client.query('SELECT id FROM admins WHERE LOWER(email) = LOWER($1)', [
        adminEmail,
      ]);
      if (existingAdmin.rowCount === 0) {
        await client.query(
          'INSERT INTO admins (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING',
          [adminEmail.toLowerCase(), hashPassword(adminPassword)]
        );
      }
    }

    const deliveryCountRes = await client.query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM delivery_fees'
    );
    let seededDeliveryCount = Number(deliveryCountRes.rows[0]?.count ?? 0);
    if (deliveryPath) {
      const rawDelivery = JSON.parse(fs.readFileSync(deliveryPath, 'utf-8'));
      seededDeliveryCount = await importDeliveryJson(client, rawDelivery, true);
    }

    const productCountRes = await client.query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM products'
    );
    let seededProductsCount = Number(productCountRes.rows[0]?.count ?? 0);
    if (seededProductsCount === 0 && productsPath) {
      const rawJson = JSON.parse(fs.readFileSync(productsPath, 'utf-8'));
      seededProductsCount = await importProductsJson(client, rawJson);
    }

    return {
      seededProductsCount,
      seededDeliveryCount,
      missingSeedFiles,
    };
  } finally {
    client.release();
  }
}
