-- Vetra Migration 0002: Products, Variants, Scenes & Multi-SKU Scene Items

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 160),
  brand_line TEXT,
  category TEXT NOT NULL CHECK (category IN ('apparel', 'footwear', 'eyewear', 'jewelry', 'bags')),
  fit_notes TEXT,
  external_link TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_tenant ON products (tenant_id);

CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  size TEXT NOT NULL,
  color TEXT NOT NULL,
  color_hex TEXT NOT NULL DEFAULT '#111110',
  price_minor_units INTEGER NOT NULL CHECK (price_minor_units >= 0),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, sku, size, color)
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants (product_id);
CREATE INDEX IF NOT EXISTS idx_variants_tenant_sku ON product_variants (tenant_id, sku);

CREATE TABLE IF NOT EXISTS scenes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,80}[a-z0-9]$'),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 140),
  description TEXT,
  mode TEXT NOT NULL DEFAULT 'realtime_tryon' CHECK (mode IN ('realtime_tryon', 'interactive_restyle')),
  welcome_image_url TEXT,
  welcome_video_url TEXT,
  billing_mode TEXT NOT NULL DEFAULT 'mixed' CHECK (billing_mode IN ('merchant', 'mixed', 'shopper')),
  scene_credit_cap INTEGER NOT NULL DEFAULT 5000 CHECK (scene_credit_cap >= 0),
  per_user_credit_cap INTEGER NOT NULL DEFAULT 20 CHECK (per_user_credit_cap >= 0),
  credits_spent_total INTEGER NOT NULL DEFAULT 0 CHECK (credits_spent_total >= 0),
  require_sign_in BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scenes_tenant ON scenes (tenant_id);

CREATE TABLE IF NOT EXISTS scene_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  scene_id UUID NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  thumbnail_url TEXT NOT NULL,
  reference_image_url TEXT NOT NULL,
  ai_prompt TEXT NOT NULL CHECK (char_length(ai_prompt) <= 1000),
  duration_sec INTEGER NOT NULL DEFAULT 25 CHECK (duration_sec BETWEEN 5 AND 120),
  external_link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scene_items_order ON scene_items (scene_id, sort_order ASC);
