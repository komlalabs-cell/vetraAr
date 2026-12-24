export type TryOnCategory = "apparel" | "footwear" | "eyewear" | "jewelry" | "bags";
export type BillingMode = "merchant" | "mixed" | "shopper";
export type SceneMode = "realtime_tryon" | "interactive_restyle";

export interface DemoSkuItem {
  id: string;
  sku: string;
  title: string;
  brandLine: string;
  category: TryOnCategory;
  priceMinorUnits: number;
  stockQty: number;
  sizes: string[];
  colors: { name: string; hex: string }[];
  thumbnailUrl: string;
  previewImageUrl: string;
  referenceImageUrl: string;
  aiPrompt: string;
  durationSec: number;
  fitNotes: string;
  externalLink: string;
  tryOnCount: number;
  addToCartRate: string;
}

export const DEMO_BRAND = {
  name: "Atelier Kora",
  slug: "atelier-kora-aw26",
  city: "Bengaluru · Indiranagar Flagship",
  tagline: "Architectural outerwear & essentials crafted for calm movement.",
  creditsRemaining: 1420,
  perSessionCredits: 4,
  sceneCreditCap: 5000,
  perUserCreditCap: 20,
  currency: "INR",
};

export const DEMO_BASELINE_MODEL_URL = "/demo/baseline-shopper.jpg";

export const INITIAL_DEMO_SKUS: DemoSkuItem[] = [
  {
    id: "item-1",
    sku: "AK-BLZ-041",
    title: "Structured Wool Blazer",
    brandLine: "Core Tailoring",
    category: "apparel",
    priceMinorUnits: 1490000, // ₹14,900
    stockQty: 18,
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: [
      { name: "Obsidian Charcoal", hex: "#202022" },
      { name: "Warm Stone", hex: "#C8C1B4" },
    ],
    thumbnailUrl: "/demo/look-blazer.jpg",
    previewImageUrl: "/demo/look-blazer.jpg",
    referenceImageUrl: "/demo/look-blazer.jpg",
    aiPrompt:
      "Tailored single-breasted charcoal obsidian virgin wool blazer with sharp padded shoulders, matte horn button, crisp lapel fold. Preserve natural daylight from left, exact shopper pose and skin tone, drape smoothly over ivory crewneck.",
    durationSec: 25,
    fitNotes: "Relaxed tailored shoulder; true to size.",
    externalLink: "https://atelierkora.example/p/ak-blz-041",
    tryOnCount: 412,
    addToCartRate: "24.8%",
  },
  {
    id: "item-2",
    sku: "AK-TRN-019",
    title: "Double-Breasted Sand Trench",
    brandLine: "Rain Series",
    category: "apparel",
    priceMinorUnits: 1850000, // ₹18,500
    stockQty: 11,
    sizes: ["XS", "S", "M", "L"],
    colors: [
      { name: "Sandstone", hex: "#C4AF92" },
      { name: "Espresso", hex: "#3A302A" },
    ],
    thumbnailUrl: "/demo/look-trench.jpg",
    previewImageUrl: "/demo/look-trench.jpg",
    referenceImageUrl: "/demo/look-trench.jpg",
    aiPrompt:
      "Water-repellent sand-beige double-breasted gabardine trench coat with storm flap and matte dark horn buttons. Match mid-thigh length and soft architectural shadow on stone backdrop. Keep collar softly open.",
    durationSec: 30,
    fitNotes: "Longline cut designed for layering over knitwear.",
    externalLink: "https://atelierkora.example/p/ak-trn-019",
    tryOnCount: 329,
    addToCartRate: "21.3%",
  },
  {
    id: "item-3",
    sku: "AK-EYE-007",
    title: "Sculpted Acetate Frames",
    brandLine: "Optical Objects",
    category: "eyewear",
    priceMinorUnits: 640000, // ₹6,400
    stockQty: 34,
    sizes: ["One Size"],
    colors: [
      { name: "Tortoiseshell", hex: "#5C3A21" },
      { name: "Matte Onyx", hex: "#141413" },
    ],
    thumbnailUrl: "/demo/product-sunglasses.jpg",
    previewImageUrl: "/demo/product-sunglasses.jpg",
    referenceImageUrl: "/demo/product-sunglasses.jpg",
    aiPrompt:
      "Minimalist sculptural tortoiseshell acetate sunglasses with dark smoke UV400 lenses. Seat bridge naturally across shopper nose without warping brow line. Add subtle crisp ambient occlusion shadows under lower rim.",
    durationSec: 15,
    fitNotes: "52-20-145 frame geometry; medium bridge fit.",
    externalLink: "https://atelierkora.example/p/ak-eye-007",
    tryOnCount: 286,
    addToCartRate: "31.1%",
  },
  {
    id: "item-4",
    sku: "AK-BAG-012",
    title: "Saddle Leather Crossbody",
    brandLine: "Leather Goods",
    category: "bags",
    priceMinorUnits: 980000, // ₹9,800
    stockQty: 9,
    sizes: ["Standard"],
    colors: [
      { name: "Cognac", hex: "#8B502C" },
      { name: "Obsidian", hex: "#181817" },
    ],
    thumbnailUrl: "/demo/product-handbag.jpg",
    previewImageUrl: "/demo/product-handbag.jpg",
    referenceImageUrl: "/demo/product-handbag.jpg",
    aiPrompt:
      "Structured Scandinavian cognac vegetable-tanned leather crossbody bag with brushed brass clasp. Align strap diagonally across torso and hang bag cleanly at hip line with natural fabric indentation.",
    durationSec: 20,
    fitNotes: "22 × 16 × 7 cm; fits phone, wallet, compact case.",
    externalLink: "https://atelierkora.example/p/ak-bag-012",
    tryOnCount: 194,
    addToCartRate: "18.6%",
  },
];

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "packed"
  | "assigned"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export interface DemoRider {
  id: string;
  name: string;
  vehicle: string;
  phoneMasked: string;
  activeDrops: number;
  zone: string;
}

export const DEMO_RIDERS: DemoRider[] = [
  {
    id: "rider-1",
    name: "Arjun Nair",
    vehicle: "EV Scooter · KA-01-EV-4821",
    phoneMasked: "+91 ••••• 4109",
    activeDrops: 2,
    zone: "Indiranagar / Koramangala",
  },
  {
    id: "rider-2",
    name: "Meera Krishnan",
    vehicle: "EV Scooter · KA-03-EV-2290",
    phoneMasked: "+91 ••••• 8832",
    activeDrops: 1,
    zone: "HSR / Domlur",
  },
  {
    id: "rider-3",
    name: "Kabir Deshmukh",
    vehicle: "Cargo Bike · KA-01-EV-9043",
    phoneMasked: "+91 ••••• 6514",
    activeDrops: 0,
    zone: "Ulsoor / MG Road",
  },
];

export interface DemoOrderItem {
  sku: string;
  title: string;
  size: string;
  color: string;
  qty: number;
  unitPriceMinorUnits: number;
  thumbnailUrl: string;
}

export interface DemoOrderAudit {
  at: string;
  actor: string;
  event: string;
}

export interface DemoOrder {
  id: string;
  orderCode: string;
  customerName: string;
  phoneMasked: string;
  address: string;
  distanceKm: string;
  paymentMethod: "UPI" | "CARD" | "COD";
  paymentStatus: "Paid" | "Due on Delivery" | "Pending";
  idempotencyKey: string;
  status: OrderStatus;
  createdAt: string;
  etaLabel: string;
  subtotalMinorUnits: number;
  gstMinorUnits: number;
  deliveryFeeMinorUnits: number;
  totalMinorUnits: number;
  items: DemoOrderItem[];
  assignedRiderId: string | null;
  demoOtp: string;
  sourceScene: string;
  audit: DemoOrderAudit[];
}

export const INITIAL_DEMO_ORDERS: DemoOrder[] = [
  {
    id: "ord-1",
    orderCode: "VTR-2604-108",
    customerName: "Ananya Rao",
    phoneMasked: "+91 ••••• 2910",
    address: "412, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038",
    distanceKm: "1.8 km",
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    idempotencyKey: "idem_9f2a4c71e80b4d11",
    status: "confirmed",
    createdAt: "11:42 AM",
    etaLabel: "Target dispatch · 12:15 PM",
    subtotalMinorUnits: 1490000,
    gstMinorUnits: 178800,
    deliveryFeeMinorUnits: 12000,
    totalMinorUnits: 1680800,
    items: [
      {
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
    demoOtp: "4827",
    sourceScene: "QR · Mirror Stand #02",
    audit: [
      { at: "11:42 AM", actor: "System", event: "Order confirmed via UPI (server-computed total)" },
      { at: "11:41 AM", actor: "Shopper", event: "Completed try-on session (3 SKUs previewed)" },
    ],
  },
  {
    id: "ord-2",
    orderCode: "VTR-2604-107",
    customerName: "Rohan Mehta",
    phoneMasked: "+91 ••••• 7731",
    address: "19B, 100 Feet Road, Near CMH Metro, Indiranagar, Bengaluru 560038",
    distanceKm: "2.4 km",
    paymentMethod: "CARD",
    paymentStatus: "Paid",
    idempotencyKey: "idem_4b81dc20a51249aa",
    status: "packed",
    createdAt: "11:18 AM",
    etaLabel: "Ready for rider pickup",
    subtotalMinorUnits: 1620000,
    gstMinorUnits: 194400,
    deliveryFeeMinorUnits: 0,
    totalMinorUnits: 1814400,
    items: [
      {
        sku: "AK-EYE-007",
        title: "Sculpted Acetate Frames",
        size: "One Size",
        color: "Tortoiseshell",
        qty: 1,
        unitPriceMinorUnits: 640000,
        thumbnailUrl: "/demo/product-sunglasses.jpg",
      },
      {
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
    demoOtp: "7194",
    sourceScene: "Web Embed · Shopify PDP",
    audit: [
      { at: "11:29 AM", actor: "Priya (Staff)", event: "Marked packed · QC seal #PK-882" },
      { at: "11:18 AM", actor: "System", event: "Order confirmed via Stripe card intent" },
    ],
  },
  {
    id: "ord-3",
    orderCode: "VTR-2604-105",
    customerName: "Devika Iyer",
    phoneMasked: "+91 ••••• 5042",
    address: "88, 6th Cross, Domlur Layout, Bengaluru 560071",
    distanceKm: "3.1 km",
    paymentMethod: "COD",
    paymentStatus: "Due on Delivery",
    idempotencyKey: "idem_77e12c09bb344f02",
    status: "assigned",
    createdAt: "10:54 AM",
    etaLabel: "Pickup ETA · 6 min",
    subtotalMinorUnits: 1850000,
    gstMinorUnits: 222000,
    deliveryFeeMinorUnits: 12000,
    totalMinorUnits: 2084000,
    items: [
      {
        sku: "AK-TRN-019",
        title: "Double-Breasted Sand Trench",
        size: "M",
        color: "Sandstone",
        qty: 1,
        unitPriceMinorUnits: 1850000,
        thumbnailUrl: "/demo/look-trench.jpg",
      },
    ],
    assignedRiderId: "rider-1",
    demoOtp: "3519",
    sourceScene: "QR · Hangtag #AW26",
    audit: [
      { at: "11:09 AM", actor: "Priya (Staff)", event: "Assigned rider Arjun Nair · OTP hashed" },
      { at: "11:04 AM", actor: "Priya (Staff)", event: "Marked packed" },
      { at: "10:54 AM", actor: "System", event: "Order confirmed (Cash on Delivery)" },
    ],
  },
  {
    id: "ord-4",
    orderCode: "VTR-2604-103",
    customerName: "Vikram Kulkarni",
    phoneMasked: "+91 ••••• 9120",
    address: "Penthouse 3, Ulsoor Lakeview Residency, Bengaluru 560008",
    distanceKm: "4.0 km",
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    idempotencyKey: "idem_c10394fe5a184771",
    status: "out_for_delivery",
    createdAt: "10:15 AM",
    etaLabel: "Arriving in ~9 min",
    subtotalMinorUnits: 1490000,
    gstMinorUnits: 178800,
    deliveryFeeMinorUnits: 0,
    totalMinorUnits: 1668800,
    items: [
      {
        sku: "AK-BLZ-041",
        title: "Structured Wool Blazer",
        size: "L",
        color: "Obsidian Charcoal",
        qty: 1,
        unitPriceMinorUnits: 1490000,
        thumbnailUrl: "/demo/look-blazer.jpg",
      },
    ],
    assignedRiderId: "rider-2",
    demoOtp: "6402",
    sourceScene: "In-Store Kiosk #01",
    audit: [
      { at: "10:48 AM", actor: "Meera Krishnan", event: "Departed store · out for delivery" },
      { at: "10:34 AM", actor: "Priya (Staff)", event: "Assigned rider Meera Krishnan" },
      { at: "10:25 AM", actor: "Priya (Staff)", event: "Marked packed" },
      { at: "10:15 AM", actor: "System", event: "Order confirmed via UPI" },
    ],
  },
  {
    id: "ord-5",
    orderCode: "VTR-2604-101",
    customerName: "Neha Subramanian",
    phoneMasked: "+91 ••••• 3308",
    address: "24, Defence Colony, Indiranagar, Bengaluru 560038",
    distanceKm: "1.4 km",
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    idempotencyKey: "idem_01e8d9a342cc48e7",
    status: "delivered",
    createdAt: "09:20 AM",
    etaLabel: "Delivered · 09:58 AM",
    subtotalMinorUnits: 640000,
    gstMinorUnits: 76800,
    deliveryFeeMinorUnits: 12000,
    totalMinorUnits: 728800,
    items: [
      {
        sku: "AK-EYE-007",
        title: "Sculpted Acetate Frames",
        size: "One Size",
        color: "Tortoiseshell",
        qty: 1,
        unitPriceMinorUnits: 640000,
        thumbnailUrl: "/demo/product-sunglasses.jpg",
      },
    ],
    assignedRiderId: "rider-1",
    demoOtp: "9284",
    sourceScene: "QR · Mirror Stand #01",
    audit: [
      { at: "09:58 AM", actor: "Arjun Nair", event: "4-digit OTP verified · marked delivered" },
      { at: "09:42 AM", actor: "Arjun Nair", event: "Departed store · out for delivery" },
      { at: "09:31 AM", actor: "Priya (Staff)", event: "Assigned rider Arjun Nair" },
      { at: "09:20 AM", actor: "System", event: "Order confirmed via UPI" },
    ],
  },
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; tone: "neutral" | "obsidian" | "sample" | "verified" | "alert" | "bronze" }
> = {
  pending_payment: { label: "Pending Payment", tone: "neutral" },
  confirmed: { label: "Confirmed", tone: "bronze" },
  packed: { label: "Packed", tone: "neutral" },
  assigned: { label: "Assigned", tone: "obsidian" },
  out_for_delivery: { label: "Out for Delivery", tone: "bronze" },
  delivered: { label: "Delivered", tone: "verified" },
  cancelled: { label: "Cancelled", tone: "alert" },
};
