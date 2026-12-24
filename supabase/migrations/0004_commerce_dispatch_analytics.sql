-- Vetra Migration 0004: Orders, Deliveries (OTP Hash), Analytics & Platform Pricing

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  shopper_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone_masked TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('UPI', 'CARD', 'COD')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'due_on_delivery', 'refunded')),
  payment_provider_ref TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN (
    'pending_payment',
    'confirmed',
    'packed',
    'assigned',
    'out_for_delivery',
    'delivered',
    'cancelled'
  )),
  subtotal_minor_units INTEGER NOT NULL CHECK (subtotal_minor_units >= 0),
  gst_minor_units INTEGER NOT NULL CHECK (gst_minor_units >= 0),
  delivery_fee_minor_units INTEGER NOT NULL CHECK (delivery_fee_minor_units >= 0),
  total_minor_units INTEGER NOT NULL CHECK (total_minor_units >= 0),
  source_scene_slug TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT order_total_matches CHECK (total_minor_units = subtotal_minor_units + gst_minor_units + delivery_fee_minor_units)
);

CREATE INDEX IF NOT EXISTS idx_orders_tenant_status ON orders (tenant_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
  sku TEXT NOT NULL,
  title TEXT NOT NULL,
  size TEXT NOT NULL,
  color TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_price_minor_units INTEGER NOT NULL CHECK (unit_price_minor_units >= 0),
  thumbnail_url TEXT
);

CREATE TABLE IF NOT EXISTS deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  rider_id UUID REFERENCES users(id) ON DELETE SET NULL,
  delivery_otp_hash TEXT,
  otp_attempts SMALLINT NOT NULL DEFAULT 0,
  proof_photo_url TEXT,
  dispatched_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deliveries_rider ON deliveries (rider_id, delivered_at NULLS FIRST);

CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  scene_id UUID REFERENCES scenes(id) ON DELETE SET NULL,
  session_id UUID REFERENCES tryon_sessions(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('scan', 'tryon_start', 'sku_switch', 'add_to_cart', 'checkout_complete')),
  sku TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_tenant_event ON analytics_events (tenant_id, event_type, created_at DESC);

CREATE TABLE IF NOT EXISTS platform_config (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
