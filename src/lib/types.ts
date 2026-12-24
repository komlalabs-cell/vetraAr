export type Role =
  | "super_admin"
  | "store_owner"
  | "store_staff"
  | "delivery_rider"
  | "shopper";

export type BillingMode = "merchant" | "mixed" | "shopper";
export type SceneMode = "realtime_tryon" | "interactive_restyle";
export type SceneStatus = "draft" | "published" | "archived";
export type TryOnCategory =
  | "apparel"
  | "t_shirt"
  | "pants"
  | "belt"
  | "bags"
  | "socks"
  | "shoes"
  | "footwear"
  | "hats"
  | "bracelet"
  | "necklace"
  | "eyewear"
  | "jewelry";

export const WARDROBE_CATEGORIES: { id: TryOnCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "t_shirt", label: "T-Shirts" },
  { id: "apparel", label: "Outerwear" },
  { id: "pants", label: "Pants" },
  { id: "belt", label: "Belts" },
  { id: "bags", label: "Bags" },
  { id: "socks", label: "Socks" },
  { id: "shoes", label: "Shoes" },
  { id: "hats", label: "Hats" },
  { id: "eyewear", label: "Eyewear" },
  { id: "bracelet", label: "Bracelets" },
  { id: "necklace", label: "Necklaces" },
];

export type ExportFormat = "pdf" | "jpeg" | "both";
export type DeliveryChannel = "whatsapp" | "email" | "both";

export interface SessionProfileRecord {
  id: string;
  userId: string | null;
  email: string;
  phone: string;
  preferredFormat: ExportFormat;
  deliveryChannel: DeliveryChannel;
  autoSendOnComplete: boolean;
  consentAcceptedAt: string;
  updatedAt: string;
}

export interface LookbookItemSnapshot {
  sku: string;
  title: string;
  category: TryOnCategory;
  priceMinorUnits: number;
  size: string;
  color: string;
  thumbnailUrl: string;
  clickedAt: string;
}

export interface SessionLookbookRecord {
  id: string;
  sessionId: string | null;
  tenantId: string;
  brandName: string;
  sceneSlug: string;
  sceneTitle: string;
  recipientEmailMasked: string;
  recipientPhoneMasked: string;
  preferredFormat: ExportFormat;
  deliveryChannel: DeliveryChannel;
  items: LookbookItemSnapshot[];
  snapshotDataUrl: string | null;
  deliveryStatus: "saved" | "queued_sandbox" | "sent";
  emailStatus: "skipped" | "queued_sandbox" | "sent";
  whatsappStatus: "skipped" | "link_ready" | "sent";
  whatsappUrl: string | null;
  mailtoUrl: string | null;
  createdAt: string;
}
export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "packed"
  | "assigned"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "UPI" | "CARD" | "COD";

export type AnalyticsEventType =
  | "scan"
  | "tryon_start"
  | "sku_switch"
  | "add_to_cart"
  | "checkout_complete";

export interface TenantRecord {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  billingTier: "starter" | "growth" | "enterprise";
  currency: string;
  status: "active" | "suspended" | "onboarding";
  settings: {
    codEnabled: boolean;
    gstRate: number;
    freeDeliveryThresholdMinor: number;
    flatDeliveryFeeMinor: number;
  };
  createdAt: string;
}

export interface UserRecord {
  id: string;
  email: string | null;
  phone: string | null;
  username: string | null;
  fullName: string;
  passwordHash: string | null;
  oauthProvider: "google" | null;
  isSuperAdmin: boolean;
  createdAt: string;
}

export interface TenantMembership {
  tenantId: string;
  userId: string;
  role: Role;
  vehicleLabel?: string;
  zoneLabel?: string;
  active: boolean;
}

export interface SessionContext {
  userId: string;
  fullName: string;
  email: string | null;
  tenantId: string;
  tenantSlug: string;
  role: Role;
  isSuperAdmin: boolean;
}

export interface ProductVariantRecord {
  id: string;
  tenantId: string;
  productId: string;
  sku: string;
  title: string;
  category: TryOnCategory;
  size: string;
  color: string;
  colorHex: string;
  priceMinorUnits: number;
  stockQty: number;
  thumbnailUrl: string;
  fitNotes: string;
}

export interface SceneItemRecord {
  id: string;
  sceneId: string;
  tenantId: string;
  productId: string;
  sku: string;
  title: string;
  category: TryOnCategory;
  sortOrder: number;
  thumbnailUrl: string;
  referenceImageUrl: string;
  aiPrompt: string;
  durationSec: number;
  priceMinorUnits: number;
  stockQty: number;
  sizes: string[];
  colors: { name: string; hex: string }[];
  fitNotes: string;
  externalLink: string;
}

export interface SceneRecord {
  id: string;
  tenantId: string;
  slug: string;
  title: string;
  description: string;
  mode: SceneMode;
  welcomeImageUrl: string;
  welcomeVideoUrl: string | null;
  billingMode: BillingMode;
  sceneCreditCap: number;
  perUserCreditCap: number;
  creditsSpentTotal: number;
  requireSignIn: boolean;
  status: SceneStatus;
  items: SceneItemRecord[];
  updatedAt: string;
}

export interface CreditWalletRecord {
  id: string;
  ownerType: "tenant" | "user" | "platform_revshare";
  tenantId: string | null;
  userId: string | null;
  balanceCredits: number;
  updatedAt: string;
}

export interface CreditLedgerEntry {
  id: string;
  journalId: string;
  walletId: string;
  tenantId: string | null;
  sceneId: string | null;
  direction: "debit" | "credit";
  amountCredits: number;
  reason:
    | "top_up"
    | "tryon_session_charge"
    | "mixed_shopper_fallback"
    | "creator_revshare"
    | "refund"
    | "admin_adjustment";
  idempotencyKey?: string;
  note: string;
  createdAt: string;
}

export interface TryOnSessionRecord {
  id: string;
  tenantId: string;
  sceneId: string;
  userId: string | null;
  activeSku: string;
  durationSec: number;
  creditsCharged: number;
  billingSource: BillingMode;
  providerUsed: "mock" | "photo_vton" | "realtime_stream";
  status: "active" | "completed" | "expired" | "failed";
  consentAcceptedAt: string;
  startedAt: string;
  endedAt: string | null;
}

export interface OrderItemRecord {
  variantId: string;
  sku: string;
  title: string;
  size: string;
  color: string;
  qty: number;
  unitPriceMinorUnits: number;
  thumbnailUrl: string;
}

export interface OrderAuditRecord {
  at: string;
  actor: string;
  event: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  tenantId: string;
  shopperUserId: string | null;
  customerName: string;
  customerPhoneMasked: string;
  deliveryAddress: string;
  distanceKm: string;
  paymentMethod: PaymentMethod;
  paymentStatus: "pending" | "paid" | "due_on_delivery" | "refunded";
  paymentProviderRef: string;
  idempotencyKey: string;
  status: OrderStatus;
  subtotalMinorUnits: number;
  gstMinorUnits: number;
  deliveryFeeMinorUnits: number;
  totalMinorUnits: number;
  sourceSceneSlug: string;
  items: OrderItemRecord[];
  assignedRiderId: string | null;
  deliveryOtpHash: string | null;
  otpAttempts: number;
  /** Only populated in DEMO_SANDBOX mode so testers can verify the OTP gate. */
  sandboxOtpHint?: string;
  proofPhotoUrl: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  audit: OrderAuditRecord[];
}

export interface AnalyticsEventRecord {
  id: string;
  tenantId: string;
  sceneId: string | null;
  sessionId: string | null;
  eventType: AnalyticsEventType;
  sku: string | null;
  createdAt: string;
}

export interface ModerationReportRecord {
  id: string;
  tenantId: string;
  sceneId: string | null;
  sku: string | null;
  reason: string;
  details: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  createdAt: string;
}
