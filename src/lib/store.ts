import crypto from "node:crypto";
import type {
  AnalyticsEventRecord,
  CreditLedgerEntry,
  CreditWalletRecord,
  ModerationReportRecord,
  OrderRecord,
  ProductVariantRecord,
  Role,
  SceneRecord,
  SessionLookbookRecord,
  SessionProfileRecord,
  TenantMembership,
  TenantRecord,
  TryOnSessionRecord,
  UserRecord,
} from "@/lib/types";
import { hashOtp, hashPassword } from "@/modules/auth/crypto";

export interface OtpChallengeRecord {
  identifier: string;
  channel: "email" | "phone";
  otpHash: string;
  attempts: number;
  expiresAt: number;
  consumed: boolean;
}

export interface PlatformPricingConfig {
  creditUnitPriceMinor: number;
  currency: string;
  sessionBaseCredits: number;
  creatorRevSharePct: number;
}

export interface VetraState {
  tenants: TenantRecord[];
  users: UserRecord[];
  memberships: TenantMembership[];
  otpChallenges: OtpChallengeRecord[];
  variants: ProductVariantRecord[];
  scenes: SceneRecord[];
  wallets: CreditWalletRecord[];
  ledger: CreditLedgerEntry[];
  tryonSessions: TryOnSessionRecord[];
  orders: OrderRecord[];
  analyticsEvents: AnalyticsEventRecord[];
  moderationReports: ModerationReportRecord[];
  sessionProfiles: SessionProfileRecord[];
  lookbooks: SessionLookbookRecord[];
  pricing: PlatformPricingConfig;
  orderSeq: number;
}

const TENANT_KORA = "11111111-1111-4111-8111-111111111111";
const TENANT_SOLIS = "22222222-2222-4222-8222-222222222222";

function seedState(): VetraState {
  const now = new Date().toISOString();

  const tenants: TenantRecord[] = [
    {
      id: TENANT_KORA,
      slug: "atelier-kora",
      name: "Atelier Kora",
      logoUrl: null,
      billingTier: "enterprise",
      currency: "INR",
      status: "active",
      settings: {
        codEnabled: true,
        gstRate: 0.12,
        freeDeliveryThresholdMinor: 1500000,
        flatDeliveryFeeMinor: 12000,
      },
      createdAt: now,
    },
    {
      id: TENANT_SOLIS,
      slug: "solis-eyewear",
      name: "Solis Eyewear",
      logoUrl: null,
      billingTier: "growth",
      currency: "INR",
      status: "active",
      settings: {
        codEnabled: false,
        gstRate: 0.12,
        freeDeliveryThresholdMinor: 1000000,
        flatDeliveryFeeMinor: 10000,
      },
      createdAt: now,
    },
  ];

  const users: UserRecord[] = [
    {
      id: "user-admin",
      email: "admin@vetra.demo",
      phone: null,
      username: "admin",
      fullName: "Vetra Super Admin",
      passwordHash: hashPassword("VetraAdmin2026!"),
      oauthProvider: null,
      isSuperAdmin: true,
      createdAt: now,
    },
    {
      id: "user-kora-owner",
      email: "owner@atelierkora.demo",
      phone: "+919800000101",
      username: "kora_owner",
      fullName: "Riya Verma",
      passwordHash: hashPassword("VetraOwner2026!"),
      oauthProvider: null,
      isSuperAdmin: false,
      createdAt: now,
    },
    {
      id: "user-kora-staff",
      email: "staff@atelierkora.demo",
      phone: "+919800000102",
      username: "kora_staff",
      fullName: "Priya Menon",
      passwordHash: hashPassword("VetraStaff2026!"),
      oauthProvider: null,
      isSuperAdmin: false,
      createdAt: now,
    },
    {
      id: "user-rider-1",
      email: "rider@atelierkora.demo",
      phone: "+919800004109",
      username: "arjun_rider",
      fullName: "Arjun Nair",
      passwordHash: hashPassword("VetraRider2026!"),
      oauthProvider: null,
      isSuperAdmin: false,
      createdAt: now,
    },
    {
      id: "user-rider-2",
      email: "meera@atelierkora.demo",
      phone: "+919800008832",
      username: "meera_rider",
      fullName: "Meera Krishnan",
      passwordHash: hashPassword("VetraRider2026!"),
      oauthProvider: null,
      isSuperAdmin: false,
      createdAt: now,
    },
    {
      id: "user-shopper",
      email: "shopper@vetra.demo",
      phone: "+919800002910",
      username: "shopper_demo",
      fullName: "Ananya Rao",
      passwordHash: hashPassword("VetraShop2026!"),
      oauthProvider: null,
      isSuperAdmin: false,
      createdAt: now,
    },
    {
      id: "user-solis-owner",
      email: "owner@solis.demo",
      phone: null,
      username: "solis_owner",
      fullName: "Siddharth Jain",
      passwordHash: hashPassword("SolisOwner2026!"),
      oauthProvider: null,
      isSuperAdmin: false,
      createdAt: now,
    },
  ];

  const memberships: TenantMembership[] = [
    { tenantId: TENANT_KORA, userId: "user-admin", role: "super_admin", active: true },
    { tenantId: TENANT_KORA, userId: "user-kora-owner", role: "store_owner", active: true },
    { tenantId: TENANT_KORA, userId: "user-kora-staff", role: "store_staff", active: true },
    {
      tenantId: TENANT_KORA,
      userId: "user-rider-1",
      role: "delivery_rider",
      vehicleLabel: "EV Scooter · KA-01-EV-4821",
      zoneLabel: "Indiranagar / Koramangala",
      active: true,
    },
    {
      tenantId: TENANT_KORA,
      userId: "user-rider-2",
      role: "delivery_rider",
      vehicleLabel: "EV Scooter · KA-03-EV-2290",
      zoneLabel: "HSR / Domlur",
      active: true,
    },
    { tenantId: TENANT_KORA, userId: "user-shopper", role: "shopper", active: true },
    { tenantId: TENANT_SOLIS, userId: "user-solis-owner", role: "store_owner", active: true },
  ];

  const variants: ProductVariantRecord[] = [
    {
      id: "var-blz-041",
      tenantId: TENANT_KORA,
      productId: "prod-blz-041",
      sku: "AK-BLZ-041",
      title: "Structured Wool Blazer",
      category: "apparel",
      size: "M",
      color: "Obsidian Charcoal",
      colorHex: "#202022",
      priceMinorUnits: 1490000,
      stockQty: 18,
      thumbnailUrl: "/demo/look-blazer.jpg",
      fitNotes: "Relaxed tailored shoulder; true to size.",
    },
    {
      id: "var-trn-019",
      tenantId: TENANT_KORA,
      productId: "prod-trn-019",
      sku: "AK-TRN-019",
      title: "Double-Breasted Sand Trench",
      category: "apparel",
      size: "M",
      color: "Sandstone",
      colorHex: "#C4AF92",
      priceMinorUnits: 1850000,
      stockQty: 11,
      thumbnailUrl: "/demo/look-trench.jpg",
      fitNotes: "Longline cut designed for layering over knitwear.",
    },
    {
      id: "var-eye-007",
      tenantId: TENANT_KORA,
      productId: "prod-eye-007",
      sku: "AK-EYE-007",
      title: "Sculpted Acetate Frames",
      category: "eyewear",
      size: "One Size",
      color: "Tortoiseshell",
      colorHex: "#5C3A21",
      priceMinorUnits: 640000,
      stockQty: 34,
      thumbnailUrl: "/demo/product-sunglasses.jpg",
      fitNotes: "52-20-145 frame geometry; medium bridge fit.",
    },
    {
      id: "var-bag-012",
      tenantId: TENANT_KORA,
      productId: "prod-bag-012",
      sku: "AK-BAG-012",
      title: "Saddle Leather Crossbody",
      category: "bags",
      size: "Standard",
      color: "Cognac",
      colorHex: "#8B502C",
      priceMinorUnits: 980000,
      stockQty: 9,
      thumbnailUrl: "/demo/product-handbag.jpg",
      fitNotes: "22 × 16 × 7 cm; fits phone, wallet, compact case.",
    },
    {
      id: "var-tee-011",
      tenantId: TENANT_KORA,
      productId: "prod-tee-011",
      sku: "AK-TEE-011",
      title: "Heavyweight Supima T-Shirt",
      category: "t_shirt",
      size: "M",
      color: "Warm Ivory",
      colorHex: "#EFECE4",
      priceMinorUnits: 290000,
      stockQty: 42,
      thumbnailUrl: "/demo/baseline-shopper.jpg",
      fitNotes: "240 GSM combed cotton; boxy clean drape.",
    },
    {
      id: "var-pnt-024",
      tenantId: TENANT_KORA,
      productId: "prod-pnt-024",
      sku: "AK-PNT-024",
      title: "Pleated Wool Trousers",
      category: "pants",
      size: "32",
      color: "Obsidian Charcoal",
      colorHex: "#1E1E1D",
      priceMinorUnits: 790000,
      stockQty: 26,
      thumbnailUrl: "/demo/baseline-shopper.jpg",
      fitNotes: "Mid-rise tapered leg; full break.",
    },
    {
      id: "var-blt-005",
      tenantId: TENANT_KORA,
      productId: "prod-blt-005",
      sku: "AK-BLT-005",
      title: "Bridle Leather Belt",
      category: "belt",
      size: "M / 34",
      color: "Espresso",
      colorHex: "#3C281E",
      priceMinorUnits: 340000,
      stockQty: 30,
      thumbnailUrl: "/demo/product-handbag.jpg",
      fitNotes: "30 mm full-grain strap with brushed brass pin buckle.",
    },
    {
      id: "var-sck-008",
      tenantId: TENANT_KORA,
      productId: "prod-sck-008",
      sku: "AK-SCK-008",
      title: "Merino Ribbed Crew Socks",
      category: "socks",
      size: "EU 39–43",
      color: "Stone Grey",
      colorHex: "#A8A49B",
      priceMinorUnits: 120000,
      stockQty: 60,
      thumbnailUrl: "/demo/baseline-shopper.jpg",
      fitNotes: "Breathable merino blend; cushioned sole.",
    },
    {
      id: "var-sho-031",
      tenantId: TENANT_KORA,
      productId: "prod-sho-031",
      sku: "AK-SHO-031",
      title: "Minimalist Suede Loafers",
      category: "shoes",
      size: "UK 8",
      color: "Taupe Suede",
      colorHex: "#8D7B6A",
      priceMinorUnits: 1190000,
      stockQty: 15,
      thumbnailUrl: "/demo/product-handbag.jpg",
      fitNotes: "Goodyear-welted leather sole; true to size.",
    },
    {
      id: "var-hat-003",
      tenantId: TENANT_KORA,
      productId: "prod-hat-003",
      sku: "AK-HAT-003",
      title: "Brushed Twill Baseball Cap",
      category: "hats",
      size: "Adjustable",
      color: "Sandstone",
      colorHex: "#C4AF92",
      priceMinorUnits: 240000,
      stockQty: 28,
      thumbnailUrl: "/demo/look-trench.jpg",
      fitNotes: "Unstructured 6-panel crown with brass clasp.",
    },
    {
      id: "var-brc-014",
      tenantId: TENANT_KORA,
      productId: "prod-brc-014",
      sku: "AK-BRC-014",
      title: "Sculpted Cuff Bracelet",
      category: "bracelet",
      size: "M",
      color: "Brushed Brass",
      colorHex: "#B5935A",
      priceMinorUnits: 420000,
      stockQty: 19,
      thumbnailUrl: "/demo/product-sunglasses.jpg",
      fitNotes: "Hypoallergenic recycled brass with matte finish.",
    },
    {
      id: "var-nck-009",
      tenantId: TENANT_KORA,
      productId: "prod-nck-009",
      sku: "AK-NCK-009",
      title: "Fine Box-Link Necklace",
      category: "necklace",
      size: "48 cm",
      color: "Sterling Silver",
      colorHex: "#C9CACC",
      priceMinorUnits: 480000,
      stockQty: 22,
      thumbnailUrl: "/demo/product-sunglasses.jpg",
      fitNotes: "925 sterling silver; spring-ring clasp.",
    },
    {
      id: "var-solis-001",
      tenantId: TENANT_SOLIS,
      productId: "prod-solis-001",
      sku: "SL-OPT-001",
      title: "Solis Horizon Acetate",
      category: "eyewear",
      size: "One Size",
      color: "Tortoiseshell",
      colorHex: "#5C3A21",
      priceMinorUnits: 720000,
      stockQty: 24,
      thumbnailUrl: "/demo/product-sunglasses.jpg",
      fitNotes: "Wide optical bridge.",
    },
  ];

  const scenes: SceneRecord[] = [
    {
      id: "scene-kora-aw26",
      tenantId: TENANT_KORA,
      slug: "atelier-kora-aw26",
      title: "AW26 Tailoring Capsule",
      description: "Architectural outerwear & essentials crafted for calm movement.",
      mode: "realtime_tryon",
      welcomeImageUrl: "/demo/look-trench.jpg",
      welcomeVideoUrl: null,
      billingMode: "mixed",
      sceneCreditCap: 5000,
      perUserCreditCap: 20,
      creditsSpentTotal: 148,
      requireSignIn: false,
      status: "published",
      updatedAt: now,
      items: [
        {
          id: "item-1",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-blz-041",
          sku: "AK-BLZ-041",
          title: "Structured Wool Blazer",
          category: "apparel",
          sortOrder: 0,
          thumbnailUrl: "/demo/look-blazer.jpg",
          referenceImageUrl: "/demo/look-blazer.jpg",
          aiPrompt:
            "Tailored single-breasted charcoal obsidian virgin wool blazer with sharp padded shoulders, matte horn button, crisp lapel fold. Preserve natural daylight from left and exact shopper pose.",
          durationSec: 25,
          priceMinorUnits: 1490000,
          stockQty: 18,
          sizes: ["XS", "S", "M", "L", "XL"],
          colors: [
            { name: "Obsidian Charcoal", hex: "#202022" },
            { name: "Warm Stone", hex: "#C8C1B4" },
          ],
          fitNotes: "Relaxed tailored shoulder; true to size.",
          externalLink: "https://atelierkora.example/p/ak-blz-041",
        },
        {
          id: "item-2",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-trn-019",
          sku: "AK-TRN-019",
          title: "Double-Breasted Sand Trench",
          category: "apparel",
          sortOrder: 1,
          thumbnailUrl: "/demo/look-trench.jpg",
          referenceImageUrl: "/demo/look-trench.jpg",
          aiPrompt:
            "Water-repellent sand-beige double-breasted gabardine trench coat with storm flap and matte dark horn buttons. Match mid-thigh length and soft architectural shadow.",
          durationSec: 30,
          priceMinorUnits: 1850000,
          stockQty: 11,
          sizes: ["XS", "S", "M", "L"],
          colors: [
            { name: "Sandstone", hex: "#C4AF92" },
            { name: "Espresso", hex: "#3A302A" },
          ],
          fitNotes: "Longline cut designed for layering over knitwear.",
          externalLink: "https://atelierkora.example/p/ak-trn-019",
        },
        {
          id: "item-3",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-eye-007",
          sku: "AK-EYE-007",
          title: "Sculpted Acetate Frames",
          category: "eyewear",
          sortOrder: 2,
          thumbnailUrl: "/demo/product-sunglasses.jpg",
          referenceImageUrl: "/demo/product-sunglasses.jpg",
          aiPrompt:
            "Minimalist sculptural tortoiseshell acetate sunglasses with dark smoke UV400 lenses. Seat bridge naturally across shopper nose without warping brow line.",
          durationSec: 15,
          priceMinorUnits: 640000,
          stockQty: 34,
          sizes: ["One Size"],
          colors: [
            { name: "Tortoiseshell", hex: "#5C3A21" },
            { name: "Matte Onyx", hex: "#141413" },
          ],
          fitNotes: "52-20-145 frame geometry; medium bridge fit.",
          externalLink: "https://atelierkora.example/p/ak-eye-007",
        },
        {
          id: "item-4",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-bag-012",
          sku: "AK-BAG-012",
          title: "Saddle Leather Crossbody",
          category: "bags",
          sortOrder: 3,
          thumbnailUrl: "/demo/product-handbag.jpg",
          referenceImageUrl: "/demo/product-handbag.jpg",
          aiPrompt:
            "Structured Scandinavian cognac vegetable-tanned leather crossbody bag with brushed brass clasp. Align strap diagonally across torso and hang cleanly at hip.",
          durationSec: 20,
          priceMinorUnits: 980000,
          stockQty: 9,
          sizes: ["Standard"],
          colors: [
            { name: "Cognac", hex: "#8B502C" },
            { name: "Obsidian", hex: "#181817" },
          ],
          fitNotes: "22 × 16 × 7 cm; fits phone, wallet, compact case.",
          externalLink: "https://atelierkora.example/p/ak-bag-012",
        },
        {
          id: "item-5",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-tee-011",
          sku: "AK-TEE-011",
          title: "Heavyweight Supima T-Shirt",
          category: "t_shirt",
          sortOrder: 4,
          thumbnailUrl: "/demo/baseline-shopper.jpg",
          referenceImageUrl: "/demo/baseline-shopper.jpg",
          aiPrompt: "Clean heavyweight ivory cotton t-shirt with relaxed shoulders and crisp ribbed neckline.",
          durationSec: 20,
          priceMinorUnits: 290000,
          stockQty: 42,
          sizes: ["XS", "S", "M", "L", "XL"],
          colors: [
            { name: "Warm Ivory", hex: "#EFECE4" },
            { name: "Obsidian", hex: "#181817" },
          ],
          fitNotes: "240 GSM combed cotton; boxy clean drape.",
          externalLink: "https://atelierkora.example/p/ak-tee-011",
        },
        {
          id: "item-6",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-pnt-024",
          sku: "AK-PNT-024",
          title: "Pleated Wool Trousers",
          category: "pants",
          sortOrder: 5,
          thumbnailUrl: "/demo/baseline-shopper.jpg",
          referenceImageUrl: "/demo/baseline-shopper.jpg",
          aiPrompt: "Charcoal tailored single-pleat wool trousers aligned naturally at waist with soft drape to ankle.",
          durationSec: 25,
          priceMinorUnits: 790000,
          stockQty: 26,
          sizes: ["28", "30", "32", "34", "36"],
          colors: [
            { name: "Obsidian Charcoal", hex: "#1E1E1D" },
            { name: "Warm Stone", hex: "#C8C1B4" },
          ],
          fitNotes: "Mid-rise tapered leg; full break.",
          externalLink: "https://atelierkora.example/p/ak-pnt-024",
        },
        {
          id: "item-7",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-blt-005",
          sku: "AK-BLT-005",
          title: "Bridle Leather Belt",
          category: "belt",
          sortOrder: 6,
          thumbnailUrl: "/demo/product-handbag.jpg",
          referenceImageUrl: "/demo/product-handbag.jpg",
          aiPrompt: "30 mm espresso full-grain leather belt with brushed brass buckle aligned cleanly across waistband.",
          durationSec: 15,
          priceMinorUnits: 340000,
          stockQty: 30,
          sizes: ["S / 30", "M / 34", "L / 38"],
          colors: [
            { name: "Espresso", hex: "#3C281E" },
            { name: "Black", hex: "#141413" },
          ],
          fitNotes: "Full-grain strap with brushed brass pin buckle.",
          externalLink: "https://atelierkora.example/p/ak-blt-005",
        },
        {
          id: "item-8",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-sck-008",
          sku: "AK-SCK-008",
          title: "Merino Ribbed Crew Socks",
          category: "socks",
          sortOrder: 7,
          thumbnailUrl: "/demo/baseline-shopper.jpg",
          referenceImageUrl: "/demo/baseline-shopper.jpg",
          aiPrompt: "Stone-grey merino ribbed crew socks neatly fitted above ankle cuff.",
          durationSec: 15,
          priceMinorUnits: 120000,
          stockQty: 60,
          sizes: ["EU 36–39", "EU 39–43", "EU 43–46"],
          colors: [
            { name: "Stone Grey", hex: "#A8A49B" },
            { name: "Obsidian", hex: "#181817" },
          ],
          fitNotes: "Breathable merino blend; cushioned sole.",
          externalLink: "https://atelierkora.example/p/ak-sck-008",
        },
        {
          id: "item-9",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-sho-031",
          sku: "AK-SHO-031",
          title: "Minimalist Suede Loafers",
          category: "shoes",
          sortOrder: 8,
          thumbnailUrl: "/demo/product-handbag.jpg",
          referenceImageUrl: "/demo/product-handbag.jpg",
          aiPrompt: "Minimalist taupe suede penny loafers matched naturally to foot angle and floor shadow.",
          durationSec: 20,
          priceMinorUnits: 1190000,
          stockQty: 15,
          sizes: ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10"],
          colors: [
            { name: "Taupe Suede", hex: "#8D7B6A" },
            { name: "Obsidian", hex: "#181817" },
          ],
          fitNotes: "Goodyear-welted leather sole; true to size.",
          externalLink: "https://atelierkora.example/p/ak-sho-031",
        },
        {
          id: "item-10",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-hat-003",
          sku: "AK-HAT-003",
          title: "Brushed Twill Baseball Cap",
          category: "hats",
          sortOrder: 9,
          thumbnailUrl: "/demo/look-trench.jpg",
          referenceImageUrl: "/demo/look-trench.jpg",
          aiPrompt: "Sandstone unstructured brushed cotton twill cap seated cleanly on crown with subtle brim shadow.",
          durationSec: 15,
          priceMinorUnits: 240000,
          stockQty: 28,
          sizes: ["Adjustable"],
          colors: [
            { name: "Sandstone", hex: "#C4AF92" },
            { name: "Obsidian", hex: "#181817" },
          ],
          fitNotes: "6-panel unstructured crown with brass clasp.",
          externalLink: "https://atelierkora.example/p/ak-hat-003",
        },
        {
          id: "item-11",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-brc-014",
          sku: "AK-BRC-014",
          title: "Sculpted Cuff Bracelet",
          category: "bracelet",
          sortOrder: 10,
          thumbnailUrl: "/demo/product-sunglasses.jpg",
          referenceImageUrl: "/demo/product-sunglasses.jpg",
          aiPrompt: "Matte brushed brass sculptural cuff bracelet fitted gently at wrist with realistic metallic highlight.",
          durationSec: 15,
          priceMinorUnits: 420000,
          stockQty: 19,
          sizes: ["S", "M", "L"],
          colors: [
            { name: "Brushed Brass", hex: "#B5935A" },
            { name: "Sterling Silver", hex: "#C9CACC" },
          ],
          fitNotes: "Hypoallergenic recycled brass.",
          externalLink: "https://atelierkora.example/p/ak-brc-014",
        },
        {
          id: "item-12",
          sceneId: "scene-kora-aw26",
          tenantId: TENANT_KORA,
          productId: "prod-nck-009",
          sku: "AK-NCK-009",
          title: "Fine Box-Link Necklace",
          category: "necklace",
          sortOrder: 11,
          thumbnailUrl: "/demo/product-sunglasses.jpg",
          referenceImageUrl: "/demo/product-sunglasses.jpg",
          aiPrompt: "Fine 48 cm sterling silver box-link chain resting naturally along collarbone with soft specular glint.",
          durationSec: 15,
          priceMinorUnits: 480000,
          stockQty: 22,
          sizes: ["45 cm", "48 cm", "55 cm"],
          colors: [
            { name: "Sterling Silver", hex: "#C9CACC" },
            { name: "Brushed Gold", hex: "#C2A15F" },
          ],
          fitNotes: "925 sterling silver; spring-ring clasp.",
          externalLink: "https://atelierkora.example/p/ak-nck-009",
        },
      ],
    },
    {
      id: "scene-solis-sun",
      tenantId: TENANT_SOLIS,
      slug: "solis-horizon-drop",
      title: "Horizon Optical Drop",
      description: "Lightweight acetate frames for everyday glare protection.",
      mode: "realtime_tryon",
      welcomeImageUrl: "/demo/product-sunglasses.jpg",
      welcomeVideoUrl: null,
      billingMode: "merchant",
      sceneCreditCap: 2000,
      perUserCreditCap: 12,
      creditsSpentTotal: 42,
      requireSignIn: false,
      status: "published",
      updatedAt: now,
      items: [
        {
          id: "item-solis-1",
          sceneId: "scene-solis-sun",
          tenantId: TENANT_SOLIS,
          productId: "prod-solis-001",
          sku: "SL-OPT-001",
          title: "Solis Horizon Acetate",
          category: "eyewear",
          sortOrder: 0,
          thumbnailUrl: "/demo/product-sunglasses.jpg",
          referenceImageUrl: "/demo/product-sunglasses.jpg",
          aiPrompt: "Minimalist optical sunglasses rendered naturally onto shopper face.",
          durationSec: 15,
          priceMinorUnits: 720000,
          stockQty: 24,
          sizes: ["One Size"],
          colors: [{ name: "Tortoiseshell", hex: "#5C3A21" }],
          fitNotes: "Wide optical bridge.",
          externalLink: "https://solis.example/p/sl-opt-001",
        },
      ],
    },
  ];

  const wallets: CreditWalletRecord[] = [
    {
      id: "wallet-tenant-kora",
      ownerType: "tenant",
      tenantId: TENANT_KORA,
      userId: null,
      balanceCredits: 1420,
      updatedAt: now,
    },
    {
      id: "wallet-tenant-solis",
      ownerType: "tenant",
      tenantId: TENANT_SOLIS,
      userId: null,
      balanceCredits: 640,
      updatedAt: now,
    },
    {
      id: "wallet-user-shopper",
      ownerType: "user",
      tenantId: TENANT_KORA,
      userId: "user-shopper",
      balanceCredits: 24,
      updatedAt: now,
    },
    {
      id: "wallet-platform-revshare",
      ownerType: "platform_revshare",
      tenantId: null,
      userId: null,
      balanceCredits: 86,
      updatedAt: now,
    },
  ];

  const ledger: CreditLedgerEntry[] = [
    {
      id: crypto.randomUUID(),
      journalId: "jrn-seed-1",
      walletId: "wallet-tenant-kora",
      tenantId: TENANT_KORA,
      sceneId: null,
      direction: "credit",
      amountCredits: 1500,
      reason: "top_up",
      note: "Initial sandbox credit allocation",
      createdAt: now,
    },
    {
      id: crypto.randomUUID(),
      journalId: "jrn-seed-2",
      walletId: "wallet-tenant-kora",
      tenantId: TENANT_KORA,
      sceneId: "scene-kora-aw26",
      direction: "debit",
      amountCredits: 80,
      reason: "tryon_session_charge",
      note: "Seeded try-on sessions (40 × 2 cr)",
      createdAt: now,
    },
  ];

  const orders: OrderRecord[] = [
    {
      id: "ord-108",
      orderCode: "VTR-2604-108",
      tenantId: TENANT_KORA,
      shopperUserId: "user-shopper",
      customerName: "Ananya Rao",
      customerPhoneMasked: "+91 ••••• 2910",
      deliveryAddress: "412, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038",
      distanceKm: "1.8 km",
      paymentMethod: "UPI",
      paymentStatus: "paid",
      paymentProviderRef: "rzp_seed108a",
      idempotencyKey: "idem_seed_108",
      status: "confirmed",
      subtotalMinorUnits: 1490000,
      gstMinorUnits: 178800,
      deliveryFeeMinorUnits: 12000,
      totalMinorUnits: 1680800,
      sourceSceneSlug: "atelier-kora-aw26",
      items: [
        {
          variantId: "var-blz-041",
          sku: "AK-BLZ-041",
          title: "Structured Wool Blazer",
          size: "S",
          color: "Obsidian Charcoal",
          qty: 1,
          unitPriceMinorUnits: 1490000,
          thumbnailUrl: "/demo/look-blazer.jpg",
        },
      ],
      assignedRiderId: null,
      deliveryOtpHash: null,
      otpAttempts: 0,
      proofPhotoUrl: null,
      deliveredAt: null,
      createdAt: now,
      updatedAt: now,
      audit: [
        { at: "11:42 AM", actor: "System", event: "Order confirmed via UPI (server-computed total)" },
      ],
    },
    {
      id: "ord-107",
      orderCode: "VTR-2604-107",
      tenantId: TENANT_KORA,
      shopperUserId: null,
      customerName: "Rohan Mehta",
      customerPhoneMasked: "+91 ••••• 7731",
      deliveryAddress: "19B, 100 Feet Road, Indiranagar, Bengaluru 560038",
      distanceKm: "2.4 km",
      paymentMethod: "CARD",
      paymentStatus: "paid",
      paymentProviderRef: "pi_seed107b",
      idempotencyKey: "idem_seed_107",
      status: "packed",
      subtotalMinorUnits: 1620000,
      gstMinorUnits: 194400,
      deliveryFeeMinorUnits: 0,
      totalMinorUnits: 1814400,
      sourceSceneSlug: "atelier-kora-aw26",
      items: [
        {
          variantId: "var-eye-007",
          sku: "AK-EYE-007",
          title: "Sculpted Acetate Frames",
          size: "One Size",
          color: "Tortoiseshell",
          qty: 1,
          unitPriceMinorUnits: 640000,
          thumbnailUrl: "/demo/product-sunglasses.jpg",
        },
        {
          variantId: "var-bag-012",
          sku: "AK-BAG-012",
          title: "Saddle Leather Crossbody",
          size: "Standard",
          color: "Cognac",
          qty: 1,
          unitPriceMinorUnits: 980000,
          thumbnailUrl: "/demo/product-handbag.jpg",
        },
      ],
      assignedRiderId: null,
      deliveryOtpHash: null,
      otpAttempts: 0,
      proofPhotoUrl: null,
      deliveredAt: null,
      createdAt: now,
      updatedAt: now,
      audit: [
        { at: "11:29 AM", actor: "Priya Menon", event: "Marked packed · QC seal applied" },
        { at: "11:18 AM", actor: "System", event: "Order confirmed via Stripe" },
      ],
    },
    {
      id: "ord-105",
      orderCode: "VTR-2604-105",
      tenantId: TENANT_KORA,
      shopperUserId: null,
      customerName: "Devika Iyer",
      customerPhoneMasked: "+91 ••••• 5042",
      deliveryAddress: "88, 6th Cross, Domlur Layout, Bengaluru 560071",
      distanceKm: "3.1 km",
      paymentMethod: "COD",
      paymentStatus: "due_on_delivery",
      paymentProviderRef: "cod_vtr2604105",
      idempotencyKey: "idem_seed_105",
      status: "out_for_delivery",
      subtotalMinorUnits: 1850000,
      gstMinorUnits: 222000,
      deliveryFeeMinorUnits: 0,
      totalMinorUnits: 2072000,
      sourceSceneSlug: "atelier-kora-aw26",
      items: [
        {
          variantId: "var-trn-019",
          sku: "AK-TRN-019",
          title: "Double-Breasted Sand Trench",
          size: "M",
          color: "Sandstone",
          qty: 1,
          unitPriceMinorUnits: 1850000,
          thumbnailUrl: "/demo/look-trench.jpg",
        },
      ],
      assignedRiderId: "user-rider-1",
      deliveryOtpHash: hashOtp("ord-105", "3519"),
      otpAttempts: 0,
      sandboxOtpHint: "3519",
      proofPhotoUrl: null,
      deliveredAt: null,
      createdAt: now,
      updatedAt: now,
      audit: [
        { at: "11:15 AM", actor: "Arjun Nair", event: "Departed store · out for delivery" },
        { at: "11:09 AM", actor: "Priya Menon", event: "Assigned rider Arjun Nair · OTP hashed" },
        { at: "10:54 AM", actor: "System", event: "Order confirmed (COD)" },
      ],
    },
  ];

  // Seed realistic conversion funnel analytics events
  const analyticsEvents: AnalyticsEventRecord[] = [];
  const pushMany = (
    type: AnalyticsEventRecord["eventType"],
    count: number,
    skus: (string | null)[]
  ) => {
    for (let i = 0; i < count; i++) {
      analyticsEvents.push({
        id: crypto.randomUUID(),
        tenantId: TENANT_KORA,
        sceneId: "scene-kora-aw26",
        sessionId: null,
        eventType: type,
        sku: skus[i % skus.length],
        createdAt: now,
      });
    }
  };
  pushMany("scan", 86, [null]);
  pushMany("tryon_start", 64, ["AK-BLZ-041", "AK-TRN-019", "AK-EYE-007", "AK-BAG-012"]);
  pushMany("sku_switch", 142, ["AK-BLZ-041", "AK-BLZ-041", "AK-TRN-019", "AK-EYE-007", "AK-BAG-012"]);
  pushMany("add_to_cart", 29, ["AK-BLZ-041", "AK-EYE-007", "AK-TRN-019", "AK-BAG-012"]);
  pushMany("checkout_complete", 14, ["AK-BLZ-041", "AK-TRN-019", "AK-EYE-007", "AK-BAG-012"]);

  const moderationReports: ModerationReportRecord[] = [
    {
      id: "rep-101",
      tenantId: TENANT_KORA,
      sceneId: "scene-kora-aw26",
      sku: "AK-EYE-007",
      reason: "Copyright / DMCA inquiry",
      details: "Brand verification check requested on sample frame texture.",
      status: "open",
      createdAt: now,
    },
  ];

  return {
    tenants,
    users,
    memberships,
    otpChallenges: [],
    variants,
    scenes,
    wallets,
    ledger,
    tryonSessions: [],
    orders,
    analyticsEvents,
    moderationReports,
    sessionProfiles: [],
    lookbooks: [],
    pricing: {
      creditUnitPriceMinor: 500,
      currency: "INR",
      sessionBaseCredits: 2,
      creatorRevSharePct: 25,
    },
    orderSeq: 109,
  };
}

const globalForVetra = globalThis as typeof globalThis & { __vetraState?: VetraState };

export function getStore(): VetraState {
  if (!globalForVetra.__vetraState) {
    globalForVetra.__vetraState = seedState();
  }
  return globalForVetra.__vetraState;
}

export function getOrCreateUserWallet(userId: string, tenantId: string | null): CreditWalletRecord {
  const store = getStore();
  let wallet = store.wallets.find((w) => w.ownerType === "user" && w.userId === userId);
  if (!wallet) {
    wallet = {
      id: `wallet-user-${userId}`,
      ownerType: "user",
      tenantId,
      userId,
      balanceCredits: 10,
      updatedAt: new Date().toISOString(),
    };
    store.wallets.push(wallet);
  }
  return wallet;
}

export function getTenantWallet(tenantId: string): CreditWalletRecord {
  const store = getStore();
  let wallet = store.wallets.find((w) => w.ownerType === "tenant" && w.tenantId === tenantId);
  if (!wallet) {
    wallet = {
      id: `wallet-tenant-${tenantId}`,
      ownerType: "tenant",
      tenantId,
      userId: null,
      balanceCredits: 0,
      updatedAt: new Date().toISOString(),
    };
    store.wallets.push(wallet);
  }
  return wallet;
}

export function getRevShareWallet(): CreditWalletRecord {
  const store = getStore();
  let wallet = store.wallets.find((w) => w.ownerType === "platform_revshare");
  if (!wallet) {
    wallet = {
      id: "wallet-platform-revshare",
      ownerType: "platform_revshare",
      tenantId: null,
      userId: null,
      balanceCredits: 0,
      updatedAt: new Date().toISOString(),
    };
    store.wallets.push(wallet);
  }
  return wallet;
}

export function listTenantRiders(tenantId: string) {
  const store = getStore();
  return store.memberships
    .filter((m) => m.tenantId === tenantId && m.role === "delivery_rider" && m.active)
    .map((m) => {
      const user = store.users.find((u) => u.id === m.userId);
      const activeDrops = store.orders.filter(
        (o) =>
          o.tenantId === tenantId &&
          o.assignedRiderId === m.userId &&
          (o.status === "assigned" || o.status === "out_for_delivery")
      ).length;
      return {
        id: m.userId,
        name: user?.fullName ?? "Rider",
        vehicle: m.vehicleLabel ?? "EV Scooter",
        zone: m.zoneLabel ?? "Local Zone",
        activeDrops,
      };
    });
}

export function buildPublicOrderView(order: OrderRecord) {
  const store = getStore();
  const rider = order.assignedRiderId
    ? store.users.find((u) => u.id === order.assignedRiderId)
    : null;
  return {
    id: order.id,
    orderCode: order.orderCode,
    tenantId: order.tenantId,
    customerName: order.customerName,
    customerPhoneMasked: order.customerPhoneMasked,
    deliveryAddress: order.deliveryAddress,
    distanceKm: order.distanceKm,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    idempotencyKey: order.idempotencyKey,
    status: order.status,
    subtotalMinorUnits: order.subtotalMinorUnits,
    gstMinorUnits: order.gstMinorUnits,
    deliveryFeeMinorUnits: order.deliveryFeeMinorUnits,
    totalMinorUnits: order.totalMinorUnits,
    sourceSceneSlug: order.sourceSceneSlug,
    items: order.items,
    assignedRiderId: order.assignedRiderId,
    assignedRiderName: rider?.fullName ?? null,
    sandboxOtpHint: process.env.DATABASE_URL ? undefined : order.sandboxOtpHint,
    deliveredAt: order.deliveredAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    audit: order.audit,
  };
}

export function roleLabel(role: Role): string {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "store_owner":
      return "Store Owner";
    case "store_staff":
      return "Store Staff";
    case "delivery_rider":
      return "Delivery Rider";
    default:
      return "Shopper";
  }
}
