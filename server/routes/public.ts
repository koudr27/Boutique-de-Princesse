import { Router } from 'express';
import { z } from 'zod';
import { getPool, isDatabaseConfigured } from '../db/pool.ts';
import { checkRateLimit, getClientIp } from '../middleware/auth.ts';
import {
  ACTIVE_SALE_SECTION_SQL,
  EFFECTIVE_DISPLAY_PRICE_SQL,
  hydratePublicProductSummaries,
  type ProductDiscountRowFields,
  type ProductRow,
  resolveRowPricing,
} from '../utils/catalog.ts';

const ALGERIA_PHONE_REGEX = /^0[567][0-9]{8}$/;

const OrderItemInputSchema = z.object({
  productId: z.number().int().positive(),
  colorId: z.number().int().positive().nullable(),
  sizeId: z.number().int().positive().nullable(),
  quantity: z.number().int().min(1).max(20),
});

const CreateOrderSchema = z
  .object({
    customerName: z.string().trim().min(2, 'يرجى كتابة الاسم الكامل').max(100),
    phone: z
      .string()
      .trim()
      .regex(ALGERIA_PHONE_REGEX, 'اكتبي رقم من 10 أرقام يبدأ بـ 05 أو 06 أو 07'),
    phoneSecondary: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || ALGERIA_PHONE_REGEX.test(v), {
        message: 'اكتبي رقم من 10 أرقام يبدأ بـ 05 أو 06 أو 07',
      }),
    wilayaCode: z.string().trim().min(1, 'يرجى اختيار الولاية').max(10),
    commune: z.string().trim().min(2, 'يرجى كتابة البلدية').max(100),
    deliveryType: z.enum(['home', 'office']),
    address: z.string().trim().max(240).optional(),
    instagram: z.string().trim().max(80).optional(),
    notes: z.string().trim().max(500).optional(),
    idempotencyKey: z.string().trim().min(8).max(120),
    website: z.string().optional(), // honeypot
    items: z.array(OrderItemInputSchema).min(1, 'سلتك فارغة يا أميرة').max(30),
  })
  .superRefine((data, ctx) => {
    if (data.deliveryType === 'home' && (!data.address || data.address.trim().length < 3)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['address'],
        message: 'العنوان مطلوب للتوصيل إلى المنزل',
      });
    }
  });

const CartValidateSchema = z.object({
  items: z.array(OrderItemInputSchema).max(40),
});

export function createPublicRouter(
  getDbReady: () => boolean,
  getDbError: () => string | null = () => null
): Router {
  const router = Router();

  // GET /api/products — filtered, sorted, paginated catalog
  router.get('/products', async (req, res) => {
    const configured = isDatabaseConfigured();
    const pool = getPool();
    if (!configured || !pool || !getDbReady()) {
      res.json({
        dbConfigured: configured,
        dbConnected: getDbReady(),
        dbError: getDbError(),
        items: [],
        total: 0,
        page: 1,
        totalPages: 1,
        filters: { categories: [], sizes: [], colors: [] },
      });
      return;
    }

    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const size = typeof req.query.size === 'string' ? req.query.size.trim() : '';
      const color = typeof req.query.color === 'string' ? req.query.color.trim() : '';
      const sale = req.query.sale === '1' || req.query.sale === 'true';
      const availableOnly = req.query.available === '1' || req.query.available === 'true';
      const minPriceRaw = Number(req.query.minPrice);
      const maxPriceRaw = Number(req.query.maxPrice);
      const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
      const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
      const limit = Math.min(48, Math.max(1, Number.parseInt(String(req.query.limit || '24'), 10) || 24));
      const offset = (page - 1) * limit;

      const conditions: string[] = ['p.is_archived = FALSE', 'p.is_hidden = FALSE'];
      const params: unknown[] = [];

      if (q) {
        params.push(`%${q}%`);
        conditions.push(`(p.name ILIKE $${params.length} OR c.name ILIKE $${params.length})`);
      }

      if (category && category !== 'all') {
        params.push(category);
        conditions.push(`c.slug = $${params.length}`);
      }

      if (size) {
        params.push(size);
        conditions.push(
          `EXISTS (SELECT 1 FROM sizes sz WHERE sz.product_id = p.id AND LOWER(sz.label) = LOWER($${params.length}))`
        );
      }

      if (color) {
        params.push(color);
        conditions.push(
          `EXISTS (SELECT 1 FROM colors cl WHERE cl.product_id = p.id AND LOWER(cl.name) = LOWER($${params.length}))`
        );
      }

      if (sale) {
        conditions.push(`(${ACTIVE_SALE_SECTION_SQL})`);
      }

      if (availableOnly) {
        conditions.push('p.sold_out = FALSE');
      }

      if (Number.isFinite(minPriceRaw) && minPriceRaw > 0) {
        params.push(Math.round(minPriceRaw));
        conditions.push(`(${EFFECTIVE_DISPLAY_PRICE_SQL}) >= $${params.length}`);
      }

      if (Number.isFinite(maxPriceRaw) && maxPriceRaw > 0) {
        params.push(Math.round(maxPriceRaw));
        conditions.push(`(${EFFECTIVE_DISPLAY_PRICE_SQL}) <= $${params.length}`);
      }

      const whereSql = conditions.join(' AND ');
      const orderBySql =
        sort === 'price_asc'
          ? `p.sold_out ASC, (${EFFECTIVE_DISPLAY_PRICE_SQL}) ASC, p.id DESC`
          : sort === 'price_desc'
            ? `p.sold_out ASC, (${EFFECTIVE_DISPLAY_PRICE_SQL}) DESC, p.id DESC`
            : 'p.sold_out ASC, p.is_new DESC, p.id DESC';

      const countRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE ${whereSql}`,
        params
      );
      const total = Number(countRes.rows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / limit));

      const dataParams = [...params, limit, offset];
      const rowsRes = await pool.query<ProductRow>(
        `SELECT p.id, p.slug, p.name, p.category_id, c.name AS category_name, c.slug AS category_slug,
                p.price, p.price_before, p.original_price, p.discount_price,
                p.discount_enabled, p.show_discount_badge, p.show_discounted_price,
                p.include_in_sale_section, p.apply_discount_at_checkout,
                p.discount_starts_at, p.discount_ends_at,
                p.is_new, p.sold_out
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE ${whereSql}
         ORDER BY ${orderBySql}
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams
      );

      const [items, catFacets, sizeFacets, colorFacets] = await Promise.all([
        hydratePublicProductSummaries(pool, rowsRes.rows, 'thumb'),
        pool.query<{ slug: string; name: string }>(
          `SELECT DISTINCT c.slug, c.name, c.sort_order
           FROM categories c
           JOIN products p ON p.category_id = c.id
           WHERE p.is_archived = FALSE AND p.is_hidden = FALSE
           ORDER BY c.sort_order ASC, c.name ASC`
        ),
        pool.query<{ label: string }>(
          `SELECT DISTINCT sz.label
           FROM sizes sz
           JOIN products p ON p.id = sz.product_id
           WHERE p.is_archived = FALSE AND p.is_hidden = FALSE
           ORDER BY sz.label ASC`
        ),
        pool.query<{ name: string; hex: string }>(
          `SELECT DISTINCT ON (LOWER(cl.name)) cl.name, cl.hex
           FROM colors cl
           JOIN products p ON p.id = cl.product_id
           WHERE p.is_archived = FALSE AND p.is_hidden = FALSE
           ORDER BY LOWER(cl.name) ASC`
        ),
      ]);

      res.json({
        dbConfigured: true,
        dbConnected: true,
        items,
        total,
        page,
        totalPages,
        filters: {
          categories: catFacets.rows,
          sizes: sizeFacets.rows.map((r) => r.label),
          colors: colorFacets.rows,
        },
      });
    } catch (err) {
      console.error('[GET /api/products error]', err);
      res.status(500).json({ ok: false, error: 'PRODUCTS_FETCH_FAILED' });
    }
  });

  // GET /api/products/:slug — full public product detail (NEVER exposes stock_qty or cost_price)
  router.get('/products/:slug', async (req, res) => {
    const configured = isDatabaseConfigured();
    const pool = getPool();
    if (!configured || !pool || !getDbReady()) {
      res.status(503).json({ ok: false, dbConfigured: configured, error: 'DATABASE_NOT_CONFIGURED' });
      return;
    }

    try {
      const slug = req.params.slug;
      const prodRes = await pool.query<ProductRow>(
        `SELECT p.id, p.slug, p.name, p.category_id, c.name AS category_name, c.slug AS category_slug,
                p.price, p.price_before, p.original_price, p.discount_price,
                p.discount_enabled, p.show_discount_badge, p.show_discounted_price,
                p.include_in_sale_section, p.apply_discount_at_checkout,
                p.discount_starts_at, p.discount_ends_at,
                p.is_new, p.sold_out
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.slug = $1 AND p.is_archived = FALSE AND p.is_hidden = FALSE
         LIMIT 1`,
        [slug]
      );

      if (prodRes.rowCount === 0) {
        res.status(404).json({ ok: false, error: 'PRODUCT_NOT_FOUND' });
        return;
      }

      const prod = prodRes.rows[0];
      const now = new Date();
      const resolved = resolveRowPricing(prod, now);
      const [imagesRes, colorsRes, sizesRes, variantsRes, relatedRes] = await Promise.all([
        pool.query<{ stored_image_id: number | null; external_url: string | null; alt_text: string }>(
          `SELECT stored_image_id, external_url, alt_text
           FROM product_images
           WHERE product_id = $1
           ORDER BY sort_order ASC, id ASC`,
          [prod.id]
        ),
        pool.query<{ id: number; name: string; hex: string; image_index: number | null }>(
          `SELECT id, name, hex, image_index
           FROM colors
           WHERE product_id = $1
           ORDER BY sort_order ASC, id ASC`,
          [prod.id]
        ),
        pool.query<{ id: number; label: string }>(
          `SELECT id, label
           FROM sizes
           WHERE product_id = $1
           ORDER BY sort_order ASC, id ASC`,
          [prod.id]
        ),
        pool.query<{
          id: number;
          color_id: number | null;
          size_id: number | null;
          is_available: boolean;
          stock_qty: number | null;
        }>(
          `SELECT id, color_id, size_id, is_available, stock_qty
           FROM variants
           WHERE product_id = $1`,
          [prod.id]
        ),
        pool.query<ProductRow>(
          `SELECT p.id, p.slug, p.name, p.category_id, c.name AS category_name, c.slug AS category_slug,
                  p.price, p.price_before, p.original_price, p.discount_price,
                  p.discount_enabled, p.show_discount_badge, p.show_discounted_price,
                  p.include_in_sale_section, p.apply_discount_at_checkout,
                  p.discount_starts_at, p.discount_ends_at,
                  p.is_new, p.sold_out
           FROM products p
           LEFT JOIN categories c ON c.id = p.category_id
           WHERE p.is_archived = FALSE AND p.is_hidden = FALSE AND p.sold_out = FALSE
             AND p.id <> $1 AND ($2::int IS NULL OR p.category_id = $2)
           ORDER BY p.is_new DESC, p.id DESC
           LIMIT 4`,
          [prod.id, prod.category_id]
        ),
      ]);

      const images = imagesRes.rows
        .map((r) => ({
          full: r.stored_image_id ? `/api/images/${r.stored_image_id}` : r.external_url || '',
          thumb: r.stored_image_id ? `/api/images/${r.stored_image_id}?size=thumb` : r.external_url || '',
          alt: r.alt_text || prod.name,
        }))
        .filter((i) => i.full);

      const related = await hydratePublicProductSummaries(pool, relatedRes.rows, 'thumb');

      res.json({
        product: {
          id: prod.id,
          slug: prod.slug,
          name: prod.name,
          categoryName: prod.category_name ?? 'أزياء',
          categorySlug: prod.category_slug ?? 'all',
          price: resolved.displayPrice,
          priceBefore: resolved.crossedOutPrice,
          badgePercent: resolved.displayBadgePercent,
          checkoutPrice: resolved.checkoutPrice,
          inSaleSection: resolved.inSaleSection,
          isNew: prod.is_new,
          soldOut: prod.sold_out,
          images,
          colors: colorsRes.rows.map((c) => ({
            id: c.id,
            name: c.name,
            hex: c.hex,
            imageIndex: c.image_index,
          })),
          sizes: sizesRes.rows.map((s) => ({
            id: s.id,
            label: s.label,
          })),
          // Public API NEVER returns stock_qty; converts <= 0 to boolean isAvailable
          variants: variantsRes.rows.map((v) => ({
            id: v.id,
            colorId: v.color_id,
            sizeId: v.size_id,
            isAvailable: !prod.sold_out && v.is_available && (v.stock_qty === null || v.stock_qty > 0),
          })),
        },
        related,
      });
    } catch (err) {
      console.error('[GET /api/products/:slug error]', err);
      res.status(500).json({ ok: false, error: 'PRODUCT_FETCH_FAILED' });
    }
  });

  // GET /api/delivery — Wilaya home & office fees
  router.get('/delivery', async (_req, res) => {
    const configured = isDatabaseConfigured();
    const pool = getPool();
    if (!configured || !pool || !getDbReady()) {
      res.json({
        dbConfigured: configured,
        dbConnected: getDbReady(),
        wilayas: [],
      });
      return;
    }

    try {
      const result = await pool.query<{
        wilaya_code: string;
        wilaya_name: string;
        home_fee: number;
        office_fee: number;
      }>(
        `SELECT wilaya_code, wilaya_name, home_fee, office_fee
         FROM delivery_fees
         ORDER BY wilaya_code ASC`
      );
      res.json({
        dbConfigured: true,
        dbConnected: true,
        wilayas: result.rows.map((r) => ({
          code: r.wilaya_code,
          name: r.wilaya_name,
          homeFee: r.home_fee,
          officeFee: r.office_fee,
        })),
      });
    } catch (err) {
      console.error('[GET /api/delivery error]', err);
      res.status(500).json({ ok: false, error: 'DELIVERY_FETCH_FAILED' });
    }
  });

  // POST /api/cart/validate — check latest server prices & availability for cart items
  router.post('/cart/validate', async (req, res) => {
    const pool = getPool();
    if (!isDatabaseConfigured() || !pool || !getDbReady()) {
      res.status(503).json({ ok: false, dbConfigured: isDatabaseConfigured(), error: 'DATABASE_NOT_CONFIGURED' });
      return;
    }

    const parsed = CartValidateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'INVALID_CART_PAYLOAD' });
      return;
    }

    try {
      const now = new Date();
      const results = [];
      for (const item of parsed.data.items) {
        const prodRes = await pool.query<
          ProductDiscountRowFields & {
            id: number;
            name: string;
            sold_out: boolean;
            is_hidden: boolean;
            is_archived: boolean;
          }
        >(
          `SELECT id, name, price, price_before, original_price, discount_price,
                  discount_enabled, show_discount_badge, show_discounted_price,
                  include_in_sale_section, apply_discount_at_checkout,
                  discount_starts_at, discount_ends_at,
                  sold_out, is_hidden, is_archived
           FROM products WHERE id = $1`,
          [item.productId]
        );
        if (prodRes.rowCount === 0 || prodRes.rows[0].is_hidden || prodRes.rows[0].is_archived) {
          results.push({ ...item, available: false, price: null, reason: 'المنتج غير متوفر حالياً' });
          continue;
        }
        const prod = prodRes.rows[0];
        const checkoutPrice = resolveRowPricing(prod, now).checkoutPrice;
        if (prod.sold_out) {
          results.push({ ...item, available: false, price: checkoutPrice, reason: 'نفدت الكمية' });
          continue;
        }

        const varRes = await pool.query<{
          color_id: number | null;
          size_id: number | null;
          is_available: boolean;
          stock_qty: number | null;
        }>(
          `SELECT color_id, size_id, is_available, stock_qty
           FROM variants
           WHERE product_id = $1`,
          [item.productId]
        );

        const variant =
          varRes.rows.find(
            (v) => v.color_id === item.colorId && v.size_id === item.sizeId
          ) ??
          varRes.rows.find(
            (v) => v.color_id === item.colorId && v.size_id === null
          ) ??
          varRes.rows.find(
            (v) => v.color_id === null && v.size_id === item.sizeId
          ) ??
          varRes.rows.find(
            (v) => v.color_id === null && v.size_id === null
          );
        const available =
          varRes.rows.length === 0
            ? !prod.sold_out
            : variant != null &&
              variant.is_available &&
              (variant.stock_qty === null || variant.stock_qty >= item.quantity);

        results.push({
          ...item,
          available,
          price: checkoutPrice,
          reason: available ? null : 'هذا الخيار غير متوفر بالكمية المطلوبة',
        });
      }

      res.json({ ok: true, items: results });
    } catch (err) {
      console.error('[POST /api/cart/validate error]', err);
      res.status(500).json({ ok: false, error: 'CART_VALIDATION_FAILED' });
    }
  });

  // POST /api/orders — COD checkout with SELECT ... FOR UPDATE, idempotency, rate limit, honeypot
  router.post('/orders', async (req, res) => {
    const configured = isDatabaseConfigured();
    const pool = getPool();
    if (!configured || !pool || !getDbReady()) {
      res.status(503).json({
        ok: false,
        error: 'DATABASE_NOT_CONFIGURED',
        message: 'قاعدة البيانات غير مضبوطة بعد لتسجيل الطلبات.',
      });
      return;
    }

    const ip = getClientIp(req);
    const rate = await checkRateLimit(pool, `order:${ip}`, 10, 15, 15);
    if (!rate.allowed) {
      res.status(429).json({
        ok: false,
        error: 'RATE_LIMITED',
        message: 'تم إرسال طلبات كثيرة مؤقتاً. انتظري قليلاً ثم أعيدي المحاولة.',
      });
      return;
    }

    const parsed = CreateOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      res.status(400).json({
        ok: false,
        error: 'VALIDATION_ERROR',
        message: firstIssue?.message || 'تحققي من البيانات المدخلة',
        issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
      return;
    }

    const data = parsed.data;
    if (data.website && data.website.trim().length > 0) {
      res.status(400).json({ ok: false, error: 'INVALID_SUBMISSION' });
      return;
    }

    // Check blocked phones
    const blockedRes = await pool.query('SELECT 1 FROM blocked_phones WHERE phone = $1', [data.phone]);
    if (blockedRes.rowCount && blockedRes.rowCount > 0) {
      res.status(403).json({
        ok: false,
        error: 'PHONE_BLOCKED',
        message: 'تعذر إتمام الطلب بهذا الرقم. يرجى التواصل معنا عبر واتساب.',
      });
      return;
    }

    // Idempotency check
    const existingOrder = await pool.query<{
      id: number;
      order_code: string;
      customer_name: string;
      phone: string;
      wilaya_name: string;
      commune: string;
      delivery_type: string;
      subtotal: number;
      delivery_fee: number;
      total: number;
      status: string;
      created_at: Date;
    }>(
      `SELECT id, order_code, customer_name, phone, wilaya_name, commune, delivery_type,
              subtotal, delivery_fee, total, status, created_at
       FROM orders
       WHERE idempotency_key = $1
       LIMIT 1`,
      [data.idempotencyKey]
    );
    if (existingOrder.rowCount && existingOrder.rows[0]) {
      const ord = existingOrder.rows[0];
      res.status(200).json({
        ok: true,
        idempotent: true,
        order: {
          orderCode: ord.order_code,
          customerName: ord.customer_name,
          phone: ord.phone,
          wilayaName: ord.wilaya_name,
          commune: ord.commune,
          deliveryType: ord.delivery_type,
          subtotal: ord.subtotal,
          deliveryFee: ord.delivery_fee,
          total: ord.total,
          status: ord.status,
          createdAt: ord.created_at,
        },
      });
      return;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const deliveryRes = await client.query<{
        wilaya_code: string;
        wilaya_name: string;
        home_fee: number;
        office_fee: number;
      }>('SELECT wilaya_code, wilaya_name, home_fee, office_fee FROM delivery_fees WHERE wilaya_code = $1', [
        data.wilayaCode,
      ]);
      if (deliveryRes.rowCount === 0) {
        await client.query('ROLLBACK');
        res.status(400).json({ ok: false, error: 'INVALID_WILAYA', message: 'الولاية المختارة غير متوفرة.' });
        return;
      }

      const wilaya = deliveryRes.rows[0];
      const deliveryFee = data.deliveryType === 'home' ? wilaya.home_fee : wilaya.office_fee;

      const now = new Date();
      const productIds = Array.from(new Set(data.items.map((i) => i.productId)));
      const productsRes = await client.query<
        ProductDiscountRowFields & {
          id: number;
          name: string;
          sold_out: boolean;
          is_hidden: boolean;
          is_archived: boolean;
        }
      >(
        `SELECT id, name, price, price_before, original_price, discount_price,
                discount_enabled, show_discount_badge, show_discounted_price,
                include_in_sale_section, apply_discount_at_checkout,
                discount_starts_at, discount_ends_at,
                sold_out, is_hidden, is_archived
         FROM products
         WHERE id = ANY($1::int[])
         FOR UPDATE`,
        [productIds]
      );
      const productMap = new Map(productsRes.rows.map((p) => [p.id, p]));

      const variantsRes = await client.query<{
        id: number;
        product_id: number;
        color_id: number | null;
        size_id: number | null;
        is_available: boolean;
        stock_qty: number | null;
      }>(
        `SELECT id, product_id, color_id, size_id, is_available, stock_qty
         FROM variants
         WHERE product_id = ANY($1::int[])
         FOR UPDATE`,
        [productIds]
      );

      let subtotal = 0;
      const preparedItems: Array<{
        productId: number;
        variantId: number;
        productName: string;
        unitPrice: number;
        colorName: string | null;
        sizeLabel: string | null;
        quantity: number;
      }> = [];

      for (const reqItem of data.items) {
        const prod = productMap.get(reqItem.productId);
        if (!prod || prod.is_hidden || prod.is_archived || prod.sold_out) {
          await client.query('ROLLBACK');
          res.status(409).json({
            ok: false,
            error: 'ITEM_UNAVAILABLE',
            message: `المنتج "${prod?.name || ''}" لم يعد متوفراً.`,
          });
          return;
        }

        const prodVariants = variantsRes.rows.filter(
          (v) => v.product_id === reqItem.productId
        );
        const matchedVariant =
          prodVariants.find(
            (v) => v.color_id === reqItem.colorId && v.size_id === reqItem.sizeId
          ) ??
          prodVariants.find(
            (v) => v.color_id === reqItem.colorId && v.size_id === null
          ) ??
          prodVariants.find(
            (v) => v.color_id === null && v.size_id === reqItem.sizeId
          ) ??
          prodVariants.find(
            (v) => v.color_id === null && v.size_id === null
          );

        if (
          !matchedVariant ||
          !matchedVariant.is_available ||
          (matchedVariant.stock_qty !== null && matchedVariant.stock_qty < reqItem.quantity)
        ) {
          await client.query('ROLLBACK');
          res.status(409).json({
            ok: false,
            error: 'VARIANT_UNAVAILABLE',
            message: `المقاس أو اللون المختار للمنتج "${prod.name}" غير متوفر بالكمية المطلوبة.`,
          });
          return;
        }

        // Decrement stock only when stock_qty is tracked (not NULL)
        if (matchedVariant.stock_qty !== null) {
          const nextStock = matchedVariant.stock_qty - reqItem.quantity;
          matchedVariant.stock_qty = nextStock;
          await client.query(
            `UPDATE variants
             SET stock_qty = $2,
                 is_available = CASE WHEN $2 <= 0 THEN FALSE ELSE is_available END
             WHERE id = $1`,
            [matchedVariant.id, nextStock]
          );
        }

        let colorName: string | null = null;
        if (reqItem.colorId) {
          const cRes = await client.query<{ name: string }>('SELECT name FROM colors WHERE id = $1', [
            reqItem.colorId,
          ]);
          colorName = cRes.rows[0]?.name ?? null;
        }

        let sizeLabel: string | null = null;
        if (reqItem.sizeId) {
          const sRes = await client.query<{ label: string }>('SELECT label FROM sizes WHERE id = $1', [
            reqItem.sizeId,
          ]);
          sizeLabel = sRes.rows[0]?.label ?? null;
        }

        const unitPrice = resolveRowPricing(prod, now).checkoutPrice;
        subtotal += unitPrice * reqItem.quantity;
        preparedItems.push({
          productId: prod.id,
          variantId: matchedVariant.id,
          productName: prod.name,
          unitPrice,
          colorName,
          sizeLabel,
          quantity: reqItem.quantity,
        });
      }

      const total = subtotal + deliveryFee;
      const tempCode = `TMP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const insertOrderRes = await client.query<{ id: number; created_at: Date }>(
        `INSERT INTO orders (
           order_code, idempotency_key, customer_name, phone, phone_secondary,
           wilaya_code, wilaya_name, commune, delivery_type, address, instagram, notes,
           subtotal, delivery_fee, total, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'new')
         RETURNING id, created_at`,
        [
          tempCode,
          data.idempotencyKey,
          data.customerName,
          data.phone,
          data.phoneSecondary || null,
          wilaya.wilaya_code,
          wilaya.wilaya_name,
          data.commune,
          data.deliveryType,
          data.deliveryType === 'home' ? data.address || null : null,
          data.instagram || null,
          data.notes || null,
          subtotal,
          deliveryFee,
          total,
        ]
      );

      const orderId = insertOrderRes.rows[0].id;
      const finalCode = `BP-${1000 + orderId}`;
      await client.query('UPDATE orders SET order_code = $2 WHERE id = $1', [orderId, finalCode]);

      for (const line of preparedItems) {
        await client.query(
          `INSERT INTO order_items (
             order_id, product_id, variant_id, product_name, unit_price, color_name, size_label, quantity
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            orderId,
            line.productId,
            line.variantId,
            line.productName,
            line.unitPrice,
            line.colorName,
            line.sizeLabel,
            line.quantity,
          ]
        );
      }

      await client.query('COMMIT');

      res.status(201).json({
        ok: true,
        order: {
          orderCode: finalCode,
          customerName: data.customerName,
          phone: data.phone,
          wilayaName: wilaya.wilaya_name,
          commune: data.commune,
          deliveryType: data.deliveryType,
          subtotal,
          deliveryFee,
          total,
          status: 'new',
          createdAt: insertOrderRes.rows[0].created_at,
          items: preparedItems,
        },
      });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('[POST /api/orders error]', err);
      res.status(500).json({
        ok: false,
        error: 'ORDER_CREATE_FAILED',
        message: 'صار مشكل، طلبك مازال في السلة. عاودي المحاولة',
      });
    } finally {
      client.release();
    }
  });

  // GET /api/orders/track?code=BP-1001&phone=06...
  router.get('/orders/track', async (req, res) => {
    const configured = isDatabaseConfigured();
    const pool = getPool();
    if (!configured || !pool || !getDbReady()) {
      res.status(503).json({
        ok: false,
        dbConfigured: configured,
        error: 'DATABASE_NOT_CONFIGURED',
        message: 'قاعدة البيانات غير مضبوطة بعد لتتبع الطلبات.',
      });
      return;
    }

    const ip = getClientIp(req);
    const rate = await checkRateLimit(pool, `track:${ip}`, 25, 15, 10);
    if (!rate.allowed) {
      res.status(429).json({
        ok: false,
        error: 'RATE_LIMITED',
        message: 'محاولات كثيرة. انتظري قليلاً ثم أعيدي المحاولة.',
      });
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code.trim().toUpperCase() : '';
    const phone = typeof req.query.phone === 'string' ? req.query.phone.trim() : '';

    if (!code || !/^BP-\d+$/.test(code)) {
      res.status(400).json({ ok: false, message: 'اكتبي رمز الطلب بشكل صحيح مثل BP-1001' });
      return;
    }
    if (!ALGERIA_PHONE_REGEX.test(phone)) {
      res.status(400).json({ ok: false, message: 'اكتبي رقم من 10 أرقام يبدأ بـ 05 أو 06 أو 07' });
      return;
    }

    try {
      const orderRes = await pool.query<{
        id: number;
        order_code: string;
        customer_name: string;
        wilaya_name: string;
        commune: string;
        delivery_type: string;
        subtotal: number;
        delivery_fee: number;
        total: number;
        status: string;
        created_at: Date;
        updated_at: Date;
      }>(
        `SELECT id, order_code, customer_name, wilaya_name, commune, delivery_type,
                subtotal, delivery_fee, total, status, created_at, updated_at
         FROM orders
         WHERE order_code = $1 AND (phone = $2 OR phone_secondary = $2)
         LIMIT 1`,
        [code, phone]
      );

      if (orderRes.rowCount === 0) {
        res.status(404).json({ ok: false, message: 'لم نجد طلباً مطابقاً لهذا الرمز ورقم الهاتف.' });
        return;
      }

      const ord = orderRes.rows[0];
      const itemsRes = await pool.query<{
        product_name: string;
        unit_price: number;
        color_name: string | null;
        size_label: string | null;
        quantity: number;
      }>(
        `SELECT product_name, unit_price, color_name, size_label, quantity
         FROM order_items
         WHERE order_id = $1
         ORDER BY id ASC`,
        [ord.id]
      );

      res.json({
        ok: true,
        order: {
          orderCode: ord.order_code,
          customerName: ord.customer_name,
          wilayaName: ord.wilaya_name,
          commune: ord.commune,
          deliveryType: ord.delivery_type,
          subtotal: ord.subtotal,
          deliveryFee: ord.delivery_fee,
          total: ord.total,
          status: ord.status,
          createdAt: ord.created_at,
          updatedAt: ord.updated_at,
          items: itemsRes.rows.map((i) => ({
            productName: i.product_name,
            unitPrice: i.unit_price,
            colorName: i.color_name,
            sizeLabel: i.size_label,
            quantity: i.quantity,
          })),
        },
      });
    } catch (err) {
      console.error('[GET /api/orders/track error]', err);
      res.status(500).json({ ok: false, error: 'TRACK_FAILED' });
    }
  });

  return router;
}
