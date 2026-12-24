# Spatia — Product Specification (v1, Integrated Inside Vetra)

## Job Statement
Interior/exterior brands and retail stores—spanning **Furniture, Sanitary & Bath, Rugs & Flooring, Art & Paintings, Nursery & Plants, and Lighting/Decor**—use **Spatia** inside Vetra to turn 3D `.glb` assets or everyday product photos into true-to-scale AR rooms with AI styling. A run is done when a shopper stages multiple items in a room, adjusts drag/rotate/flip/scale/color, verifies AI room-fit clearance, shares the saved room link to WhatsApp/Instagram/Facebook, and checks out all staged items in one server-verified order.

## Core User Flows

1. **Merchant selects a Vertical Package, uploads 3D `.glb` or photo (auto-BG removal), and publishes**
   - Input: Authenticated `store_owner` picks a vertical (`furniture | sanitary | flooring_rugs | nursery | lighting_decor | art_crafts | multi`), uploads a `.glb`/`.usdz` model OR a regular JPG/PNG photo, enters `L × W × H (cm)`, price, and color variants.
   - Action: Submits `POST /api/spatia/products` (magic-byte validated; 2D photos run through `BackgroundRemovalProvider`).
   - Visible Result: Product appears in `/spatia` storefront with placement surface tag (`floor | wall | tabletop`) and **"View in Your Room (AR)"** button.
   - Verification Check: Disguised non-image/non-GLB uploads return HTTP `415`; published product is returned by `GET /api/spatia/products?vertical=...`.

2. **Shopper launches AR Room Studio, places 2+ items, drags, rotates, flips, resizes & swaps colors**
   - Input: Shopper opens `/spatia/ar` on mobile (360px+) or desktop in Room Photo, Live Camera, or WebXR mode.
   - Action: Places 2+ items (e.g., armchair + area rug + plant), drags on the room stage, twists/rotates via the `360°` degree ring, clicks Horizontal Flip, scales (or snaps to True 1:1 Scale), swaps material/color swatches, or instructs the **AI Room Stylist** ("Complete the look", "Add a rug and plant").
   - Visible Result: Real-time multi-item room composition with live degree readout, active selection ring, optional left/right HUD flip, and persisted room item list.
   - Verification Check: At `360px` width `scrollWidth <= innerWidth`; horizontal flip toggles CSS scaleX mirror state; rotation ring updates exact degree readout.

3. **Shopper runs AI Room Fit & Measurement tool**
   - Input: Shopper enters room dimensions (`L × W × H` cm) or toggles the 2-point tape measure overlay.
   - Action: Server/client calculator compares summed placed item footprints against room area and calculates walkway clearance.
   - Visible Result: Live badge (`Fits`, `Tight Fit`, or `Too Large`) + clearance estimate + **non-dismissible accuracy disclaimer**.
   - Verification Check: Entering a room smaller than the placed furniture footprint deterministically displays `Too Large` alongside the mandatory ±5–10% variance disclaimer.

4. **Shopper saves & shares staged room via WhatsApp, Instagram/download, Facebook, or Copy Link**
   - Input: Shopper clicks **Save & Share** inside `/spatia/ar`.
   - Action: `POST /api/spatia/rooms` stores exact item positions (`x`, `y`, `rotation`, `scale`, `flip`, `variantColor`), room dims, and optional snapshot.
   - Visible Result: Unique shareable URL `/spatia/room/[shareSlug]` plus 1-tap **WhatsApp (`wa.me`)**, **Instagram Story 9:16 JPEG download**, **Facebook share**, and **Copy Link**.
   - Verification Check: Opening `/spatia/room/[shareSlug]` restores every placed item, color, and total value, with working **"Load in My AR Studio"** and **"Buy This Room"** actions.

5. **Shopper checks out all staged items in one click**
   - Input: Shopper clicks **"Buy All in Room"** with delivery details and `Idempotency-Key`.
   - Action: `POST /api/orders` (reusing Vetra's commerce engine) computes canonical subtotal, GST, and delivery fee server-side.
   - Visible Result: Confirmed order routed to `/orders/[orderCode]` and visible in `/dispatch` for fulfillment & 4-digit OTP delivery.
   - Verification Check: Replaying the same `Idempotency-Key` returns the original order ID with zero duplicate rows.

## Data Ownership Matrix
| Role | Tenants & Verticals | Products & 3D/2D Assets | Saved Rooms & Links | Orders & Deliveries | Analytics & Governance |
| --- | --- | --- | --- | --- | --- |
| **Super Admin** | Create, suspend, inspect all | Read/moderate all | Inspect flagged | Inspect disputes | Full platform access |
| **Store Owner** | Manage own vertical & theme | Full CRUD + publish | View own room shares | Full view & cancel own | View own funnel |
| **Store Staff** | Read own tenant | Edit stock & variants | Read shared rooms | Pack & assign riders | View own funnel |
| **Delivery Rider** | Read tenant name | None | None | Mark out/delivered via OTP | None |
| **Shopper** | Browse public storefronts | Read published catalog | Create, load & share own | Create & track own | None |

## Presentation Defaults
- **Mobile Floor:** `360px` minimum viewport width; zero horizontal scroll; 44px touch targets for AR manipulation controls.
- **Aesthetic:** Minimalist Scandinavian/Japandi editorial retail-tech — warm stone-white (`#F7F6F2`) surfaces, obsidian (`#111110`) studio controls, hairline borders (`#E2DFD7`), muted bronze/forest status indicators, zero emoji clutter, zero generic purple gradients.
- **Data Provenance:** Clearly marked `SAMPLE` demo catalog vs. `LIVE DB` records.

## Explicit v1 Non-Goals
- Blender-style 3D vertex/mesh sculpting inside the browser.
- Automated structural engineering, load-bearing, or municipal plumbing/building-code certifications.
- Native iOS App Store or Google Play binary builds (v1 ships as responsive PWA + WebXR/Quick-Look-ready web routes).
- Real-time photorealistic ray-traced global illumination in browser WebGL.
