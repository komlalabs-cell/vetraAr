# Spatia — Architecture & Integration Blueprint (Inside Vetra)

## 1. Integration Strategy
Spatia lives seamlessly as a first-class vertical inside the existing **Vetra** Next.js 15 App Router modular monolith, sharing authentication (`src/modules/auth`), security middleware (`src/middleware.ts`), checkout/idempotency (`src/modules/commerce`), dispatch/OTP (`src/modules/dispatch`), and Vercel deployment (`komlalabs-cell/vetraAr`).

## 2. Routes Added
- `/spatia` — IKEA-style multi-vertical storefront (**Furniture, Sanitary & Bath, Rugs & Flooring, Art & Paintings, Nursery & Plants, Lighting/Decor**) with vertical filter pills and **"View in Your Room (AR)"** CTA on every card.
- `/spatia/ar` — Full-bleed **AR Room Studio HUD**: Room Photo Mode, Live Camera Mode, WebXR/Quick-Look readiness, drag/rotate (`360°` ring)/flip/resize/recolor controls, Left/Right HUD flip, **AI Room Stylist & Complete-the-Look**, **Room Fit & Tape Measure Calculator** (with mandatory disclaimer), **Save & Share Sheet** (WhatsApp, Instagram 9:16 download, Facebook, Copy Link), and **"Buy All in Room"**.
- `/spatia/studio` — **Merchant Studio Dashboard**: Vertical package selector, 3D `.glb`/`.usdz` upload validator, and 1-click **"Upload Photo -> Auto Remove Background -> Instant AR"** wizard.
- `/spatia/room/[shareSlug]` — Shareable staged room viewer restoring exact positions, colors, dimensions, snapshot, **"Load in My AR Studio"**, and **"Buy This Room"**.

## 3. Modular Folder Layout (8 Departments)
```text
src/
├── modules/
│   ├── auth/                # Dept 1: Shared Vetra 3-way Auth & Multi-Tenant RBAC
│   ├── catalog/             # Dept 2: Spatia vertical templates + BG-removal provider interface
│   ├── ar-studio/           # Dept 3: Dual-engine 3D/2D stage types & AI Room Stylist engine
│   ├── measurements/        # Dept 4: AI Room-Fit footprint calculator & clearance checks
│   ├── social-share/        # Dept 5: Saved room URLs, WhatsApp/FB/IG export helpers
│   ├── commerce/            # Dept 6: Shared server-computed checkout & payment adapters
│   ├── dispatch/            # Dept 7: Shared fulfillment state machine & 4-digit OTP
│   └── saas-admin/          # Dept 8: Vertical analytics & embeddable AR button config
└── app/
    ├── spatia/
    │   ├── page.tsx                 # Storefront & vertical switcher
    │   ├── ar/page.tsx              # AR Room Studio HUD
    │   ├── studio/page.tsx          # Merchant 3D/2D Studio Dashboard
    │   └── room/[shareSlug]/page.tsx # Shareable saved room page
    └── api/spatia/
        ├── products/route.ts        # Multi-vertical catalog CRUD
        ├── rooms/route.ts           # Save staged room + share slug
        ├── rooms/[shareSlug]/route.ts # Restore shared room layout
        └── ai-design/route.ts       # AI Room Stylist & Complete-the-Look prompt engine
```

## 4. Database Migration
- `supabase/migrations/0006_spatia_ar_rooms.sql` — Forward-only migration adding `spatia_products`, `spatia_variants`, `saved_rooms`, and `saved_room_items` plus `vertical_package` support.
