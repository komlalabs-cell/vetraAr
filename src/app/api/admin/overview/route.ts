import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getRevShareWallet, getStore, getTenantWallet } from "@/lib/store";
import { requireAuth } from "@/modules/auth/guard";

export async function GET() {
  const auth = await requireAuth(["super_admin"]);
  if (!auth.ok) return auth.response;

  const store = getStore();
  return NextResponse.json({
    tenants: store.tenants.map((t) => ({
      ...t,
      walletBalance: getTenantWallet(t.id).balanceCredits,
      sceneCount: store.scenes.filter((s) => s.tenantId === t.id).length,
      orderCount: store.orders.filter((o) => o.tenantId === t.id).length,
    })),
    pricing: store.pricing,
    revShareBalance: getRevShareWallet().balanceCredits,
    reports: store.moderationReports,
  });
}

const pricingSchema = z.object({
  creditUnitPriceMinor: z.number().int().min(100).max(50000),
  sessionBaseCredits: z.number().int().min(1).max(20),
  creatorRevSharePct: z.number().int().min(0).max(80),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireAuth(["super_admin"]);
  if (!auth.ok) return auth.response;

  const parsed = pricingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid pricing configuration." }, { status: 400 });
  }

  const store = getStore();
  store.pricing = { ...store.pricing, ...parsed.data };
  return NextResponse.json({ pricing: store.pricing });
}
