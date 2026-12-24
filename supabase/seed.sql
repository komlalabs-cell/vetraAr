-- Vetra Development Seed (safe idempotent demo rows)
INSERT INTO tenants (id, slug, name, billing_tier, currency, status, settings_json)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'atelier-kora', 'Atelier Kora', 'enterprise', 'INR', 'active', '{"codEnabled":true,"gstRate":0.12,"freeDeliveryThresholdMinor":1500000}'::jsonb),
  ('22222222-2222-4222-8222-222222222222', 'solis-eyewear', 'Solis Eyewear', 'growth', 'INR', 'active', '{"codEnabled":false,"gstRate":0.12,"freeDeliveryThresholdMinor":1000000}'::jsonb)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO platform_config (key, value_json)
VALUES
  ('credit_pricing', '{"creditUnitPriceMinor":500,"currency":"INR","sessionBaseCredits":2,"creatorRevSharePct":25}'::jsonb)
ON CONFLICT (key) DO NOTHING;
