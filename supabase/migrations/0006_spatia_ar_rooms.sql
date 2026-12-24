-- Vetra/Spatia Migration 0006: Multi-Vertical AR Room Placement, 3D/2D Assets & Saved Rooms
-- Forward-only migration.

CREATE TABLE IF NOT EXISTS spatia_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  vertical TEXT NOT NULL CHECK (vertical IN (
    'furniture',
    'sanitary',
    'flooring_rugs',
    'nursery',
    'lighting_decor',
    'art_crafts'
  )),
  sku TEXT NOT NULL,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 160),
  description TEXT,
  placement_surface TEXT NOT NULL DEFAULT 'floor' CHECK (placement_surface IN ('floor', 'wall', 'ceiling', 'tabletop')),
  asset_type TEXT NOT NULL DEFAULT '2d_cutout' CHECK (asset_type IN ('3d_pbr', '2d_cutout')),
  model_glb_url TEXT,
  model_usdz_url TEXT,
  cutout_png_url TEXT NOT NULL,
  length_cm NUMERIC(8,2) NOT NULL DEFAULT 60 CHECK (length_cm > 0),
  width_cm NUMERIC(8,2) NOT NULL DEFAULT 60 CHECK (width_cm > 0),
  height_cm NUMERIC(8,2) NOT NULL DEFAULT 60 CHECK (height_cm > 0),
  base_price_minor INTEGER NOT NULL CHECK (base_price_minor >= 0),
  stock_qty INTEGER NOT NULL DEFAULT 10 CHECK (stock_qty >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, sku)
);

CREATE TABLE IF NOT EXISTS spatia_product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES spatia_products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  material_type TEXT NOT NULL,
  price_delta_minor INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS saved_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_slug TEXT NOT NULL UNIQUE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'My Staged Room',
  background_mode TEXT NOT NULL DEFAULT 'room_photo' CHECK (background_mode IN ('webxr', 'live_camera', 'room_photo')),
  room_length_cm NUMERIC(8,2) NOT NULL DEFAULT 420,
  room_width_cm NUMERIC(8,2) NOT NULL DEFAULT 340,
  room_height_cm NUMERIC(8,2) NOT NULL DEFAULT 290,
  snapshot_url TEXT,
  items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_rooms_slug ON saved_rooms (share_slug);
CREATE INDEX IF NOT EXISTS idx_spatia_products_vertical ON spatia_products (vertical);
