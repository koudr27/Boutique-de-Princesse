import type { Pool } from '@neondatabase/serverless';
import { resolveProductPricing } from '../../shared/pricing.ts';

export interface PublicProductSummary {
  id: number;
  slug: string;
  name: string;
  categoryName: string;
  categorySlug: string;
  price: number;
  priceBefore: number | null;
  badgePercent: number | null;
  checkoutPrice: number;
  inSaleSection: boolean;
  isNew: boolean;
  soldOut: boolean;
  images: string[];
  colors: Array<{ id: number; name: string; hex: string; imageIndex: number | null }>;
}

export interface ProductDiscountRowFields {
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
}

export interface ProductRow extends ProductDiscountRowFields {
  id: number;
  slug: string;
  name: string;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  is_new: boolean;
  sold_out: boolean;
}

export const ACTIVE_SALE_SECTION_SQL = `
  p.discount_enabled = TRUE
  AND p.include_in_sale_section = TRUE
  AND p.discount_price IS NOT NULL
  AND p.discount_price < COALESCE(p.original_price, p.price)
  AND (p.discount_starts_at IS NULL OR p.discount_starts_at <= NOW())
  AND (p.discount_ends_at IS NULL OR p.discount_ends_at >= NOW())
`;

export const EFFECTIVE_DISPLAY_PRICE_SQL = `
  CASE
    WHEN p.discount_enabled = TRUE
     AND p.show_discounted_price = TRUE
     AND p.discount_price IS NOT NULL
     AND p.discount_price < COALESCE(p.original_price, p.price)
     AND (p.discount_starts_at IS NULL OR p.discount_starts_at <= NOW())
     AND (p.discount_ends_at IS NULL OR p.discount_ends_at >= NOW())
    THEN p.discount_price
    ELSE COALESCE(p.original_price, p.price)
  END
`;

export function resolveRowPricing(row: ProductDiscountRowFields, now: Date = new Date()) {
  const originalPrice =
    row.original_price !== null
      ? row.original_price
      : row.price_before !== null && row.price_before > row.price
        ? row.price_before
        : row.price;

  const discountPrice =
    row.discount_price !== null
      ? row.discount_price
      : row.price_before !== null && row.price_before > row.price
        ? row.price
        : null;

  return resolveProductPricing(
    {
      originalPrice,
      discountPrice,
      discountEnabled: row.discount_enabled,
      showDiscountBadge: row.show_discount_badge,
      showDiscountedPrice: row.show_discounted_price,
      includeInSaleSection: row.include_in_sale_section,
      applyDiscountAtCheckout: row.apply_discount_at_checkout,
      discountStartsAt: row.discount_starts_at,
      discountEndsAt: row.discount_ends_at,
    },
    now
  );
}

export async function hydratePublicProductSummaries(
  pool: Pool,
  rows: ProductRow[],
  imageSize: 'thumb' | 'full' = 'thumb'
): Promise<PublicProductSummary[]> {
  if (rows.length === 0) return [];
  const productIds = rows.map((r) => r.id);
  const now = new Date();

  const [imagesRes, colorsRes] = await Promise.all([
    pool.query<{
      product_id: number;
      stored_image_id: number | null;
      external_url: string | null;
    }>(
      `SELECT product_id, stored_image_id, external_url
       FROM product_images
       WHERE product_id = ANY($1::int[])
       ORDER BY sort_order ASC, id ASC`,
      [productIds]
    ),
    pool.query<{
      id: number;
      product_id: number;
      name: string;
      hex: string;
      image_index: number | null;
    }>(
      `SELECT id, product_id, name, hex, image_index
       FROM colors
       WHERE product_id = ANY($1::int[])
       ORDER BY sort_order ASC, id ASC`,
      [productIds]
    ),
  ]);

  const imagesByProd = new Map<number, string[]>();
  for (const row of imagesRes.rows) {
    const url = row.stored_image_id
      ? `/api/images/${row.stored_image_id}${imageSize === 'thumb' ? '?size=thumb' : ''}`
      : row.external_url || '';
    if (!url) continue;
    const list = imagesByProd.get(row.product_id) ?? [];
    list.push(url);
    imagesByProd.set(row.product_id, list);
  }

  const colorsByProd = new Map<
    number,
    Array<{ id: number; name: string; hex: string; imageIndex: number | null }>
  >();
  for (const row of colorsRes.rows) {
    const list = colorsByProd.get(row.product_id) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      hex: row.hex,
      imageIndex: row.image_index,
    });
    colorsByProd.set(row.product_id, list);
  }

  return rows.map((p) => {
    const resolved = resolveRowPricing(p, now);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      categoryName: p.category_name ?? 'أزياء',
      categorySlug: p.category_slug ?? 'all',
      price: resolved.displayPrice,
      priceBefore: resolved.crossedOutPrice,
      badgePercent: resolved.displayBadgePercent,
      checkoutPrice: resolved.checkoutPrice,
      inSaleSection: resolved.inSaleSection,
      isNew: p.is_new,
      soldOut: p.sold_out,
      images: imagesByProd.get(p.id) ?? [],
      colors: colorsByProd.get(p.id) ?? [],
    };
  });
}

export async function fetchPublicProductsByClause(
  pool: Pool,
  whereClause: string,
  limit = 24
): Promise<PublicProductSummary[]> {
  const prodRes = await pool.query<ProductRow>(
    `SELECT p.id, p.slug, p.name, p.category_id, c.name AS category_name, c.slug AS category_slug,
            p.price, p.price_before, p.original_price, p.discount_price,
            p.discount_enabled, p.show_discount_badge, p.show_discounted_price,
            p.include_in_sale_section, p.apply_discount_at_checkout,
            p.discount_starts_at, p.discount_ends_at,
            p.is_new, p.sold_out
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.is_archived = FALSE AND p.is_hidden = FALSE AND ${whereClause}
     ORDER BY p.is_new DESC, p.id ASC
     LIMIT $1`,
    [limit]
  );

  return hydratePublicProductSummaries(pool, prodRes.rows, 'thumb');
}

export function slugifyText(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}
