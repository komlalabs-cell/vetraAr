-- Vetra Migration 0003: Atomic Double-Entry Credit Ledger & Try-On Sessions

CREATE TABLE IF NOT EXISTS credit_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type TEXT NOT NULL CHECK (owner_type IN ('tenant', 'user', 'platform_revshare')),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  balance_credits INTEGER NOT NULL DEFAULT 0 CHECK (balance_credits >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT wallet_owner_check CHECK (
    (owner_type = 'tenant' AND tenant_id IS NOT NULL AND user_id IS NULL) OR
    (owner_type = 'user' AND user_id IS NOT NULL) OR
    (owner_type = 'platform_revshare')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_wallet_tenant ON credit_wallets (tenant_id) WHERE owner_type = 'tenant';
CREATE UNIQUE INDEX IF NOT EXISTS idx_wallet_user ON credit_wallets (user_id) WHERE owner_type = 'user';

-- Immutable double-entry ledger: never UPDATE or DELETE rows.
CREATE TABLE IF NOT EXISTS credit_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_id UUID NOT NULL,
  wallet_id UUID NOT NULL REFERENCES credit_wallets(id) ON DELETE RESTRICT,
  tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
  scene_id UUID REFERENCES scenes(id) ON DELETE SET NULL,
  direction TEXT NOT NULL CHECK (direction IN ('debit', 'credit')),
  amount_credits INTEGER NOT NULL CHECK (amount_credits > 0),
  reason TEXT NOT NULL CHECK (reason IN (
    'top_up',
    'tryon_session_charge',
    'mixed_shopper_fallback',
    'creator_revshare',
    'refund',
    'admin_adjustment'
  )),
  idempotency_key TEXT UNIQUE,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ledger_wallet ON credit_ledger (wallet_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_journal ON credit_ledger (journal_id);

CREATE TABLE IF NOT EXISTS tryon_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  scene_id UUID NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  active_scene_item_id UUID REFERENCES scene_items(id) ON DELETE SET NULL,
  duration_sec INTEGER NOT NULL DEFAULT 0 CHECK (duration_sec >= 0),
  credits_charged INTEGER NOT NULL DEFAULT 0 CHECK (credits_charged >= 0),
  billing_source TEXT NOT NULL DEFAULT 'merchant' CHECK (billing_source IN ('merchant', 'mixed', 'shopper')),
  provider_used TEXT NOT NULL CHECK (provider_used IN ('mock', 'photo_vton', 'realtime_stream')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'expired', 'failed')),
  consent_accepted_at TIMESTAMPTZ NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_tryon_sessions_scene ON tryon_sessions (scene_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_tryon_sessions_tenant ON tryon_sessions (tenant_id, started_at DESC);

CREATE TABLE IF NOT EXISTS moderation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  scene_id UUID REFERENCES scenes(id) ON DELETE SET NULL,
  scene_item_sku TEXT,
  reporter_id UUID REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);
