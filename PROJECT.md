# Vetra — Architecture & Engineering Blueprint

## 1. Tech Stack
- **Framework:** Next.js 16 (App Router, TypeScript strict mode)
- **Styling:** Tailwind CSS v4 with editorial design tokens (`stone-white`, `obsidian`, hairline borders)
- **Database:** Supabase / PostgreSQL with forward-only SQL migrations (`supabase/migrations/0001_*.sql`)
- **Validation:** Zod schemas at every API boundary and form submission
- **Auth:** Unified 3-way authentication (Email/Mobile OTP, Password with Argon2id/scrypt hash, Google OAuth) backed by signed `HttpOnly`, `Secure`, `SameSite=Lax` session cookies (no `localStorage` tokens)
- **Payments:** Pluggable `PaymentProvider` adapter (`Razorpay/UPI`, `Stripe`, `COD`) with mandatory `Idempotency-Key`
- **Try-On AI:** Pluggable `TryOnProvider` interface (`MockDemoProvider`, `PhotoVtonProvider`, `RealtimeStreamProvider` WebRTC stub)
- **Mobile Packaging:** PWA Manifest + Service Worker (installable on Android/iOS, Capacitor/TWA-ready)
- **Testing & QA:** TypeScript `tsc --noEmit`, ESLint, unit/integration auth & cross-tenant isolation tests, header & 360px viewport audits

## 2. Modular Monolith Folder Tree

```text
vetra/
├── PRODUCT.md                         # Product spec, flows, ownership matrix, non-goals
├── PROJECT.md                         # Architecture, folder layout, env contract, runbook
├── .env.example                       # Documented environment variables (no real secrets)
├── public/
│   ├── manifest.webmanifest           # PWA manifest (TWA/Capacitor ready)
│   ├── sw.js                          # Offline shell & asset caching service worker
│   └── demo/                          # Clearly labeled sample studio imagery
├── supabase/
│   └── migrations/                    # Forward-only SQL migrations
│       ├── 0001_core_tenancy_auth.sql
│       ├── 0002_catalog_scenes.sql
│       ├── 0003_credits_tryon.sql
│       └── 0004_commerce_dispatch_analytics.sql
└── src/
    ├── app/
    │   ├── layout.tsx                 # Fonts, metadata, security-clean root shell
    │   ├── globals.css                # Tailwind v4 + Vetra editorial tokens
    │   ├── page.tsx                   # Phase 0 launcher (redirects/links to workspaces)
    │   ├── prototype/                 # Phase 0 interactive visual prototypes (SAMPLE DATA)
    │   │   ├── studio/page.tsx        # 3-pane Merchant Studio Scene Editor
    │   │   ├── tryon/page.tsx         # Mobile Shopper Scan-to-Try Camera HUD
    │   │   └── dispatch/page.tsx      # Store Order Dispatch Board + Rider PWA
    │   ├── (auth)/                    # Phase 1: Sign-in, OTP verify, OAuth callback
    │   ├── studio/                    # Phase 2: Live Merchant Studio & QR/Embed generator
    │   ├── try/[sceneSlug]/           # Phase 3: Live Mobile Shopper Try-On HUD
    │   ├── orders/[orderCode]/        # Phase 4: Live Shopper Order Tracking
    │   ├── dispatch/                  # Phase 4: Staff Dispatch Board & Rider PWA
    │   ├── analytics/                 # Phase 5: Funnel & top-SKU intelligence
    │   ├── admin/                     # Phase 5: Super Admin governance console
    │   └── api/
    │       ├── health/route.ts        # Shallow liveness probe
    │       ├── auth/                  # OTP, password, OAuth, session endpoints
    │       ├── scenes/                # CRUD, reorder, publish, QR, embed
    │       ├── tryon/                 # Session start, render frame, stop, report
    │       ├── orders/                # Idempotent checkout, transitions, OTP verify
    │       ├── credits/               # Wallet balance, ledger, top-up
    │       ├── analytics/             # Event ingest & funnel aggregation
    │       └── admin/                 # Tenant suspension, rates, DMCA moderation
    ├── modules/
    │   ├── auth/                      # Session cookies, RBAC guards, OTP, password hash, OAuth
    │   ├── studio/                    # Scene CRUD, drag-reorder, QR SVG/PNG, embed SDK builder
    │   ├── tryon/                     # Session orchestration + providers/
    │   │   └── providers/
    │   │       ├── types.ts           # TryOnProvider interface
    │   │       ├── mock-demo.ts       # Instant local preview adapter
    │   │       ├── photo-vton.ts      # Fal.ai / FASHN / IDM-VTON HTTP adapter
    │   │       └── realtime-stream.ts # LiveKit / WebRTC worker stub
    │   ├── commerce/                  # Cart, server price/tax/fee engine, PaymentProvider adapters
    │   ├── dispatch/                  # State machine, rider assignment, CSPRNG OTP hashing/verify
    │   ├── billing/                   # Atomic double-entry credit ledger & 3-mode billing rules
    │   ├── analytics/                 # Funnel event ingestion & SKU attribution queries
    │   └── admin/                     # Tenant governance, pricing config, moderation queue
    ├── components/
    │   ├── ui/                        # Design-system primitives (Button, Badge, Drawer, Modal)
    │   └── prototype/                 # Shared prototype shell & sample fixtures
    └── lib/
        ├── db/                        # PostgreSQL / Supabase typed client helpers
        ├── security/                  # CSP headers, magic-byte upload validator, rate limit, PII scrub
        ├── logger.ts                  # Structured JSON logger with automatic PII redaction
        ├── env.ts                     # Zod-validated environment loader
        └── utils.ts                   # Currency formatting, className helpers, constants
```

## 3. Environment Variables Contract (`.env.example`)
See `.env.example` at the repository root. Every server secret is strictly server-only (never prefixed with `NEXT_PUBLIC_`).

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public | Canonical origin for QR codes, embed snippets, and OAuth callbacks |
| `DATABASE_URL` | Server | PostgreSQL connection string for migrations and server queries |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL (optional if running pure Postgres) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Elevated server-side storage/DB key (never exposed to browser) |
| `SESSION_SECRET` | Server | 32+ byte secret for HMAC-signed `HttpOnly` session cookies |
| `OTP_PEPPER` | Server | Secret pepper mixed into SHA-256 hashes for login & delivery OTPs |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Server | Google OAuth 2.0 credentials |
| `TRYON_PROVIDER` | Server | Active adapter: `mock \| photo_vton \| realtime_stream` |
| `VTON_API_KEY` / `VTON_API_URL` | Server | Credentials for Fal.ai / FASHN / IDM-VTON adapter |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Server | Razorpay / UPI payment adapter keys |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Server | Stripe payment adapter & webhook verification keys |
| `STORAGE_BUCKET` | Server | Object storage bucket for validated product/proof uploads |
| `LOG_LEVEL` | Server | Structured log verbosity (`debug \| info \| warn \| error`) |

## 4. Security Architecture Baseline
- **Multi-Tenant Isolation:** Every authenticated API handler resolves `{ userId, tenantId, role }` from the server session and filters every query by `tenant_id`. Cross-tenant mutations return `403`.
- **Auth & Sessions:** Zero tokens in `localStorage`. Cookies set `HttpOnly`, `Secure` (in prod), `SameSite=Lax`. Login & delivery OTPs expire in 5 min (login) and are stored exclusively as salted/peppered hashes.
- **File Uploads:** Magic-byte signature check (`FF D8 FF`, `89 50 4E 47`, `RIFF..WEBP`, `ftyp`), hard caps of `5 MB` (images) and `100 MB` (videos), randomized storage keys.
- **HTTP Headers:** Strict `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Strict-Transport-Security`.
- **Checkout Integrity:** Client totals are discarded; PostgreSQL computes `subtotal`, `tax`, and `delivery_fee` from canonical `product_variants`. `Idempotency-Key` is mandatory.
- **Logging:** Structured JSON logger scrubs emails, phones, OTPs, authorization headers, and cookies before emit.

## 5. Local Runbook
```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local

# 3. Start development server (Phase 0 prototypes run immediately with sample data)
npm run dev
# Open http://localhost:3000

# 4. Type-check, lint, and production build
npx tsc --noEmit
npm run lint
npm run build
```

## 6. Execution Phases
- **Phase 0 (Current):** `PRODUCT.md`, `PROJECT.md`, `.env.example`, and interactive UI prototypes (`/prototype/studio`, `/prototype/tryon`, `/prototype/dispatch`). **Awaiting approval.**
- **Phase 1:** Forward-only SQL migrations, unified 3-way auth, security middleware, `/api/health`, magic-byte uploads.
- **Phase 2:** Live Merchant Studio CRUD, drag-reorder persistence, QR generator, 1-line Embed SDK, Kiosk mode.
- **Phase 3:** `TryOnProvider` adapters + live `/try/[sceneSlug]` mobile HUD.
- **Phase 4:** Server-computed checkout, idempotency, payment adapters, Dispatch Board, Rider PWA with 4-digit OTP.
- **Phase 5:** Atomic double-entry credit ledger, 3-mode billing, analytics funnel, Super Admin console, QA audit.
