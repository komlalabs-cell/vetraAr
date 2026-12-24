# Vetra — Product Specification (v1)

## Job Statement
Physical retail stores and online brands use **Vetra** to turn product catalogs into scannable, mobile-first virtual try-on scenes with native checkout and local delivery dispatch. A run is done when a shopper scans a store QR code, previews multiple SKUs on their camera, places a server-verified order, and a delivery rider closes the drop-off with a verified 4-digit OTP.

## Core User Flows

1. **Merchant creates a Multi-SKU Try-On Scene & generates QR/Embed code**
   - Input: Authenticated `store_owner` uploads reference garments, writes prompts (<=1000 chars), reorders SKUs, and configures billing mode (`merchant | mixed | shopper`) and credit caps.
   - Action: Saves scene (`POST /api/scenes`, `PATCH /api/scenes/:id/items/reorder`), publishes it, and opens the QR / Embed generator.
   - Visible Result: Persisted scene URL (`/try/[slug]`), downloadable logo-overlaid QR SVG/PNG, kiosk URL, and a copyable 1-line `<script>` modal embed snippet.
   - Verification Check: Reordering two SKUs and reloading the page returns the exact updated `sort_order` sequence from PostgreSQL; embed snippet includes `allow="camera; microphone"`.

2. **Shopper scans QR code on mobile (360px+ floor), tries on 2+ SKUs, and adds to cart**
   - Input: Shopper opens `/try/[slug]` on a 360px+ mobile viewport, accepts Terms/AI-disclosure consent, and grants camera access.
   - Action: Starts a try-on session, captures/streams frame, switches across at least 2 SKU thumbnails, picks size/color in the slide-up drawer, and adds an item to cart.
   - Visible Result: Full-bleed try-on HUD with countdown timer, credit balance pill, before/after toggle, updated cart badge, and persisted `tryon_start` / `sku_switch` / `add_to_cart` events.
   - Verification Check: Automated viewport audit at `360x780` reports zero horizontal overflow (`scrollWidth <= innerWidth`), and `analytics_events` records >=2 `sku_switch` rows and >=1 `add_to_cart` row for the session.

3. **Shopper completes checkout (server-computed total, idempotency key)**
   - Input: Shopper submits cart items, shipping address, payment method (`upi | card | cod`), and client-generated `Idempotency-Key` header.
   - Action: Server validates stock, recomputes subtotal, GST/tax, and delivery fee from `product_variants`, writes `orders` + `order_items` transactionally, and initiates the payment adapter.
   - Visible Result: Order confirmation page (`/orders/[orderCode]`) showing authoritative server totals, order state (`pending_payment` or `confirmed`), and live tracking steps.
   - Verification Check: Sending a tampered `clientTotal: 1` payload is ignored in favor of the DB total; replaying the exact `Idempotency-Key` returns the original order ID with zero duplicate rows.

4. **Store Staff confirms & packs order, assigns local delivery rider**
   - Input: Authenticated `store_staff` opens the tenant's Dispatch Board and selects a `confirmed` order.
   - Action: Triggers `confirmed -> packed` and selects an active tenant `delivery_rider` to transition `packed -> assigned`, generating a CSPRNG 4-digit delivery OTP (stored hashed).
   - Visible Result: Order card moves across columns in real time, rider receives the assignment in their mobile PWA queue, and shopper tracking reflects `assigned`.
   - Verification Check: Attempting an illegal jump (`pending_payment -> delivered`) or cross-tenant `PATCH` returns HTTP `409` or `403`.

5. **Delivery Rider completes drop-off with delivery OTP verification**
   - Input: Assigned `delivery_rider` opens the mobile PWA view, taps `Start Delivery` (`assigned -> out_for_delivery`), arrives at drop-off, and enters the customer's 4-digit OTP.
   - Action: Server compares the submitted OTP against `deliveries.delivery_otp_hash` using constant-time verification (with attempt rate limiting) and optional proof photo upload.
   - Visible Result: Order transitions to `delivered` with timestamp and proof record; shopper tracking page updates to `Delivered`.
   - Verification Check: Submitting a wrong OTP returns HTTP `422` without changing order state; submitting the matching OTP transitions status to `delivered` exactly once.

## Data Ownership Matrix

| Role | Stores / Tenants | Catalog & Scenes | Credit Wallet & Ledger | Try-On Sessions | Orders & Deliveries | Platform Governance |
| --- | --- | --- | --- | --- | --- | --- |
| **Super Admin** | Create, suspend, inspect all | Read/moderate all | Set global rates, inspect all | Inspect flagged | Inspect disputes | Full access, DMCA queue |
| **Store Owner** | Manage own tenant settings | Full CRUD on own | Top up, view own ledger, set caps | View own analytics | Full view & cancel own | None |
| **Store Staff** | Read own tenant | Read & edit assigned catalog | Read-only balance alert | View own analytics | Confirm, pack, assign riders | None |
| **Delivery Rider** | Read assigned tenant name | None | None | None | Read assigned; mark out/delivered via OTP | None |
| **Shopper** | Read public storefront | Read published scenes & SKUs | View/top-up own shopper credits | Create & view own | Create own; read own tracking | Submit DMCA / abuse report |

## Presentation Defaults
- **Mobile Floor:** `360px` minimum viewport width; zero horizontal scroll; 44px minimum touch targets on primary HUD and rider controls.
- **Aesthetic:** High-contrast editorial retail-tech — warm stone-white (`#F7F6F2`) and crisp white (`#FFFFFF`) light surfaces, obsidian (`#111110`) studio/camera stage and primary ink, hairline neutral borders (`#E2DFD7`), muted architectural accents (`#9A5B32` bronze warning, `#1F5E46` forest verified, `#B42318` crimson alert).
- **Typography:** Clean geometric sans (`Inter`) for UI/copy paired with monospace (`JetBrains Mono`) strictly for SKUs, order codes, durations, prices, OTPs, and idempotency keys.
- **Restraint:** Zero emoji clutter, zero generic purple/neon gradients, restrained elevation, subtle motion.
- **Data Provenance:** Every prototype or sandbox screen carries an explicit `SAMPLE DATA` pill until connected to live PostgreSQL rows (`LIVE`).

## Explicit v1 Non-Goals
- Custom 3D mesh rigging, avatar bone editing, or Blender/GLB authoring pipelines.
- Native iOS App Store or Google Play binary builds (v1 ships as responsive PWA + Capacitor/TWA-ready manifest).
- Multi-currency FX settlement or cross-border customs calculation (single store currency per tenant in v1).
- In-house turn-by-turn GPS navigation maps (riders launch external map links from drop-off coordinates/address).
- Automated AI garment pattern-making, sizing recommendations from body scans, or virtual fitting room physics simulation.
- Multi-warehouse split fulfillment or third-party 3PL carrier rate-shopping engines.
