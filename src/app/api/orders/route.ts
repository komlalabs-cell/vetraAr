import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { buildPublicOrderView, getStore, listTenantRiders } from "@/lib/store";
import { maskIdentifier } from "@/modules/auth/crypto";
import { requireAuth } from "@/modules/auth/guard";
import { getSessionFromRequest } from "@/modules/auth/session";
import { resolvePaymentAdapter } from "@/modules/commerce/payments";
import { computeServerTotals } from "@/modules/commerce/pricing";

const checkoutSchema = z.object({
  sceneSlug: z.string().min(2),
  customerName: z.string().min(2).max(120),
  customerPhone: z.string().min(6).max(30),
  deliveryAddress: z.string().min(8).max(400),
  paymentMethod: z.enum(["UPI", "CARD", "COD"]),
  items: z
    .array(
      z.object({
        sku: z.string().min(2),
        size: z.string().min(1).max(30),
        color: z.string().min(1).max(60),
        qty: z.number().int().min(1).max(10),
      })
    )
    .min(1),
  // Deliberately ignored — accepted only so clients testing tampered totals get verified server sums.
  clientTotal: z.number().optional(),
});

export async function GET() {
  const auth = await requireAuth([
    "store_owner",
    "store_staff",
    "delivery_rider",
    "super_admin",
  ]);
  if (!auth.ok) return auth.response;

  const store = getStore();
  const orders = store.orders
    .filter((o) => {
      if (auth.session.isSuperAdmin) return true;
      if (o.tenantId !== auth.session.tenantId) return false;
      if (auth.session.role === "delivery_rider") {
        return o.assignedRiderId === auth.session.userId;
      }
      return true;
    })
    .map(buildPublicOrderView);

  return NextResponse.json({
    orders,
    riders: listTenantRiders(auth.session.tenantId),
  });
}

export async function POST(request: NextRequest) {
  const idempotencyKey = request.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey || idempotencyKey.length < 8) {
    return NextResponse.json(
      { error: "Idempotency-Key header (min 8 chars) is required for checkout." },
      { status: 400 }
    );
  }

  const store = getStore();
  const existing = store.orders.find((o) => o.idempotencyKey === idempotencyKey);
  if (existing) {
    return NextResponse.json(
      { order: buildPublicOrderView(existing), idempotentReplay: true },
      { status: 200 }
    );
  }

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid checkout payload.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const scene = store.scenes.find((s) => s.slug === parsed.data.sceneSlug);
  if (!scene) return NextResponse.json({ error: "Scene not found." }, { status: 404 });

  const tenant = store.tenants.find((t) => t.id === scene.tenantId);
  if (!tenant) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  if (parsed.data.paymentMethod === "COD" && !tenant.settings.codEnabled) {
    return NextResponse.json(
      { error: "Cash on Delivery is disabled for this store." },
      { status: 400 }
    );
  }

  // Resolve canonical prices from server variants — NEVER trust client totals.
  const orderItems = [];
  for (const line of parsed.data.items) {
    const variant = store.variants.find(
      (v) => v.tenantId === tenant.id && v.sku === line.sku
    );
    if (!variant) {
      return NextResponse.json(
        { error: `Unknown SKU ${line.sku} for store ${tenant.slug}.` },
        { status: 400 }
      );
    }
    if (variant.stockQty < line.qty) {
      return NextResponse.json(
        { error: `Insufficient stock for ${variant.sku}.` },
        { status: 409 }
      );
    }
    orderItems.push({
      variantId: variant.id,
      sku: variant.sku,
      title: variant.title,
      size: line.size,
      color: line.color,
      qty: line.qty,
      unitPriceMinorUnits: variant.priceMinorUnits,
      thumbnailUrl: variant.thumbnailUrl,
    });
  }

  const totals = computeServerTotals(orderItems, {
    gstRate: tenant.settings.gstRate,
    freeDeliveryThresholdMinor: tenant.settings.freeDeliveryThresholdMinor,
    flatDeliveryFeeMinor: tenant.settings.flatDeliveryFeeMinor,
  });

  if (parsed.data.clientTotal !== undefined && parsed.data.clientTotal !== totals.totalMinorUnits) {
    logger.warn("Ignored tampered clientTotal on checkout", {
      clientTotal: parsed.data.clientTotal,
      serverTotal: totals.totalMinorUnits,
      idempotencyKey,
    });
  }

  const orderCode = `VTR-2604-${store.orderSeq++}`;
  const payment = await resolvePaymentAdapter(parsed.data.paymentMethod).createIntent({
    orderCode,
    amountMinorUnits: totals.totalMinorUnits,
    currency: tenant.currency,
    method: parsed.data.paymentMethod,
    idempotencyKey,
  });

  const session = await getSessionFromRequest();
  const now = new Date().toISOString();
  const order = {
    id: `ord-${crypto.randomUUID().slice(0, 8)}`,
    orderCode,
    tenantId: tenant.id,
    shopperUserId: session?.userId ?? null,
    customerName: parsed.data.customerName.trim(),
    customerPhoneMasked: maskIdentifier(parsed.data.customerPhone),
    deliveryAddress: parsed.data.deliveryAddress.trim(),
    distanceKm: "2.1 km",
    paymentMethod: parsed.data.paymentMethod,
    paymentStatus: payment.status,
    paymentProviderRef: payment.providerRef,
    idempotencyKey,
    status: payment.status === "pending" ? ("pending_payment" as const) : ("confirmed" as const),
    ...totals,
    sourceSceneSlug: scene.slug,
    items: orderItems,
    assignedRiderId: null,
    deliveryOtpHash: null,
    otpAttempts: 0,
    proofPhotoUrl: null,
    deliveredAt: null,
    createdAt: now,
    updatedAt: now,
    audit: [
      {
        at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        actor: "System",
        event: `Order created via ${parsed.data.paymentMethod} (server-computed total)`,
      },
    ],
  };

  // Decrement stock transactionally in store
  for (const line of orderItems) {
    const v = store.variants.find((item) => item.id === line.variantId);
    if (v) v.stockQty = Math.max(0, v.stockQty - line.qty);
  }

  store.orders.unshift(order);
  store.analyticsEvents.push({
    id: crypto.randomUUID(),
    tenantId: tenant.id,
    sceneId: scene.id,
    sessionId: null,
    eventType: "checkout_complete",
    sku: orderItems[0]?.sku ?? null,
    createdAt: now,
  });

  return NextResponse.json(
    { order: buildPublicOrderView(order), idempotentReplay: false },
    { status: 201 }
  );
}
