import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";
import { requireAuth } from "@/modules/auth/guard";

const eventSchema = z.object({
  sceneSlug: z.string().min(2),
  eventType: z.enum(["scan", "tryon_start", "sku_switch", "add_to_cart", "checkout_complete"]),
  sku: z.string().optional(),
  sessionId: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const parsed = eventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid analytics event." }, { status: 400 });
  }

  const store = getStore();
  const scene = store.scenes.find((s) => s.slug === parsed.data.sceneSlug);
  if (!scene) return NextResponse.json({ error: "Scene not found." }, { status: 404 });

  store.analyticsEvents.push({
    id: crypto.randomUUID(),
    tenantId: scene.tenantId,
    sceneId: scene.id,
    sessionId: parsed.data.sessionId ?? null,
    eventType: parsed.data.eventType,
    sku: parsed.data.sku ?? null,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true }, { status: 202 });
}

export async function GET() {
  const auth = await requireAuth(["store_owner", "store_staff", "super_admin"]);
  if (!auth.ok) return auth.response;

  const store = getStore();
  const tenantEvents = store.analyticsEvents.filter(
    (e) => auth.session.isSuperAdmin || e.tenantId === auth.session.tenantId
  );
  const tenantOrders = store.orders.filter(
    (o) => auth.session.isSuperAdmin || o.tenantId === auth.session.tenantId
  );

  const count = (type: string) => tenantEvents.filter((e) => e.eventType === type).length;
  const revenueMinorUnits = tenantOrders.reduce((acc, o) => acc + o.totalMinorUnits, 0);

  const skuStats = new Map<
    string,
    { sku: string; switches: number; cartAdds: number; orders: number }
  >();
  for (const e of tenantEvents) {
    if (!e.sku) continue;
    const row = skuStats.get(e.sku) ?? { sku: e.sku, switches: 0, cartAdds: 0, orders: 0 };
    if (e.eventType === "sku_switch") row.switches += 1;
    if (e.eventType === "add_to_cart") row.cartAdds += 1;
    if (e.eventType === "checkout_complete") row.orders += 1;
    skuStats.set(e.sku, row);
  }

  return NextResponse.json({
    funnel: {
      scans: count("scan"),
      tryonStarts: count("tryon_start"),
      skuSwitches: count("sku_switch"),
      addToCart: count("add_to_cart"),
      paidOrders: count("checkout_complete"),
      revenueMinorUnits,
    },
    topSkus: [...skuStats.values()]
      .sort((a, b) => b.switches - a.switches)
      .slice(0, 8),
  });
}
