-- Vetra Migration 0005: Expanded Wardrobe Categories, Session Profiles & Lookbook Exports
-- Forward-only migration extending v1 catalog and session delivery.

ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_check;
ALTER TABLE products ADD CONSTRAINT products_category_check CHECK (
  category IN (
    'apparel',
    't_shirt',
    'pants',
    'belt',
    'bags',
    'socks',
    'shoes',
    'footwear',
    'hats',
    'bracelet',
    'necklace',
    'eyewear',
    'jewelry'
  )
);

CREATE TABLE IF NOT EXISTS session_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  email TEXT,
  phone TEXT,
  preferred_format TEXT NOT NULL DEFAULT 'both' CHECK (preferred_format IN ('pdf', 'jpeg', 'both')),
  delivery_channel TEXT NOT NULL DEFAULT 'both' CHECK (delivery_channel IN ('whatsapp', 'email', 'both')),
  auto_send_on_complete BOOLEAN NOT NULL DEFAULT TRUE,
  consent_accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS session_lookbooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES tryon_sessions(id) ON DELETE SET NULL,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  scene_slug TEXT NOT NULL,
  recipient_email_masked TEXT,
  recipient_phone_masked TEXT,
  preferred_format TEXT NOT NULL DEFAULT 'both' CHECK (preferred_format IN ('pdf', 'jpeg', 'both')),
  delivery_channel TEXT NOT NULL DEFAULT 'both' CHECK (delivery_channel IN ('whatsapp', 'email', 'both')),
  items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  snapshot_data_url TEXT,
  delivery_status TEXT NOT NULL DEFAULT 'saved' CHECK (delivery_status IN ('saved', 'queued_sandbox', 'sent')),
  whatsapp_url TEXT,
  mailto_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lookbooks_tenant ON session_lookbooks (tenant_id, created_at DESC);
