import type { Pool } from '@neondatabase/serverless';

const MIGRATION_LOCK_KEY = 8420911;

export async function runMigrations(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_KEY]);

    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        image_url TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS stored_images (
        id SERIAL PRIMARY KEY,
        mime_type TEXT NOT NULL DEFAULT 'image/webp',
        data_full BYTEA NOT NULL,
        data_thumb BYTEA NOT NULL,
        width INTEGER NOT NULL DEFAULT 0,
        height INTEGER NOT NULL DEFAULT 0,
        source_url TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        external_id TEXT UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
        price INTEGER NOT NULL CHECK (price >= 0),
        price_before INTEGER CHECK (price_before IS NULL OR price_before >= 0),
        original_price INTEGER CHECK (original_price IS NULL OR original_price >= 0),
        discount_price INTEGER CHECK (discount_price IS NULL OR discount_price >= 0),
        discount_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        show_discount_badge BOOLEAN NOT NULL DEFAULT TRUE,
        show_discounted_price BOOLEAN NOT NULL DEFAULT TRUE,
        include_in_sale_section BOOLEAN NOT NULL DEFAULT TRUE,
        apply_discount_at_checkout BOOLEAN NOT NULL DEFAULT TRUE,
        discount_starts_at TIMESTAMPTZ,
        discount_ends_at TIMESTAMPTZ,
        cost_price INTEGER CHECK (cost_price IS NULL OR cost_price >= 0),
        is_new BOOLEAN NOT NULL DEFAULT FALSE,
        sold_out BOOLEAN NOT NULL DEFAULT FALSE,
        is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
        is_archived BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      ALTER TABLE products
        ADD COLUMN IF NOT EXISTS original_price INTEGER CHECK (original_price IS NULL OR original_price >= 0),
        ADD COLUMN IF NOT EXISTS discount_price INTEGER CHECK (discount_price IS NULL OR discount_price >= 0),
        ADD COLUMN IF NOT EXISTS discount_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS show_discount_badge BOOLEAN NOT NULL DEFAULT TRUE,
        ADD COLUMN IF NOT EXISTS show_discounted_price BOOLEAN NOT NULL DEFAULT TRUE,
        ADD COLUMN IF NOT EXISTS include_in_sale_section BOOLEAN NOT NULL DEFAULT TRUE,
        ADD COLUMN IF NOT EXISTS apply_discount_at_checkout BOOLEAN NOT NULL DEFAULT TRUE,
        ADD COLUMN IF NOT EXISTS discount_starts_at TIMESTAMPTZ,
        ADD COLUMN IF NOT EXISTS discount_ends_at TIMESTAMPTZ;

      UPDATE products
      SET original_price = CASE
            WHEN price_before IS NOT NULL AND price_before > price THEN price_before
            ELSE price
          END,
          discount_price = CASE
            WHEN price_before IS NOT NULL AND price_before > price THEN price
            ELSE NULL
          END,
          discount_enabled = CASE
            WHEN price_before IS NOT NULL AND price_before > price THEN TRUE
            ELSE FALSE
          END
      WHERE original_price IS NULL;

      CREATE TABLE IF NOT EXISTS product_images (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        sort_order INTEGER NOT NULL DEFAULT 0,
        stored_image_id INTEGER REFERENCES stored_images(id) ON DELETE SET NULL,
        external_url TEXT,
        alt_text TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS colors (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        hex TEXT NOT NULL,
        image_index INTEGER,
        sort_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS sizes (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        label TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS variants (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        color_id INTEGER REFERENCES colors(id) ON DELETE CASCADE,
        size_id INTEGER REFERENCES sizes(id) ON DELETE CASCADE,
        is_available BOOLEAN NOT NULL DEFAULT TRUE,
        stock_qty INTEGER CHECK (stock_qty IS NULL OR stock_qty >= 0),
        UNIQUE (product_id, color_id, size_id)
      );

      CREATE TABLE IF NOT EXISTS delivery_fees (
        wilaya_code TEXT PRIMARY KEY,
        wilaya_name TEXT NOT NULL,
        home_fee INTEGER NOT NULL CHECK (home_fee >= 0),
        office_fee INTEGER NOT NULL CHECK (office_fee >= 0),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        order_code TEXT NOT NULL UNIQUE,
        idempotency_key TEXT NOT NULL UNIQUE,
        customer_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        phone_secondary TEXT,
        wilaya_code TEXT NOT NULL,
        wilaya_name TEXT NOT NULL,
        commune TEXT NOT NULL,
        delivery_type TEXT NOT NULL CHECK (delivery_type IN ('home', 'office')),
        address TEXT,
        instagram TEXT,
        notes TEXT,
        subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
        delivery_fee INTEGER NOT NULL CHECK (delivery_fee >= 0),
        total INTEGER NOT NULL CHECK (total >= 0),
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'confirmed', 'shipping', 'delivered', 'cancelled', 'returned')),
        internal_note TEXT,
        stock_restored BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        variant_id INTEGER REFERENCES variants(id) ON DELETE SET NULL,
        product_name TEXT NOT NULL,
        unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
        color_name TEXT,
        size_label TEXT,
        quantity INTEGER NOT NULL CHECK (quantity > 0)
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value_json JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id SERIAL PRIMARY KEY,
        admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        csrf_token TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS blocked_phones (
        phone TEXT PRIMARY KEY,
        reason TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS audit_log (
        id SERIAL PRIMARY KEY,
        admin_id INTEGER REFERENCES admins(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        details_json JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS rate_limits (
        rate_key TEXT PRIMARY KEY,
        attempts INTEGER NOT NULL DEFAULT 0,
        window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        blocked_until TIMESTAMPTZ
      );

      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
      CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_archived, is_hidden, sold_out);
      CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id, sort_order);
      CREATE INDEX IF NOT EXISTS idx_variants_product ON variants(product_id);
      CREATE INDEX IF NOT EXISTS idx_orders_code_phone ON orders(order_code, phone);
      CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
    `);
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_KEY]).catch(() => {});
    client.release();
  }
}
