import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getRevShareWallet, getStore, getTenantWallet } from "@/lib/store";
import { requireAuth } from "@/modules/auth/guard";

export async function GET() {
  const auth = await requireAuth(["store_owner", "store_staff", "super_admin"]);
  if (!auth.ok) return auth.response;

  const store = getStore();
  const wallet = getTenantWallet(auth.session.tenantId);
  const revShare = auth.session.isSuperAdmin ? getRevShareWallet() : null;
  const ledger = store.ledger
    .filter((entry) => auth.session.isSuperAdmin || entry.tenantId === auth.session.tenantId)
    .slice()
    .reverse()
    .slice(0, 40);

  return NextResponse.json({
    wallet,
    revShareWallet: revShare,
    pricing: store.pricing,
    ledger,
  });
}

const topUpSchema = z.object({
  amountCredits: z.number().int().min(10).max(50000),
});

export async function POST(request: NextRequest) {
  const auth = await requireAuth(["store_owner", "super_admin"]);
  if (!auth.ok) return auth.response;

  const parsed = topUpSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Specify amountCredits between 10 and 50,000." }, { status: 400 });
  }

  const store = getStore();
  const wallet = getTenantWallet(auth.session.tenantId);
  wallet.balanceCredits += parsed.data.amountCredits;
  wallet.updatedAt = new Date().toISOString();

  const entry = {
    id: crypto.randomUUID(),
    journalId: crypto.randomUUID(),
    walletId: wallet.id,
    tenantId: auth.session.tenantId,
    sceneId: null,
    direction: "credit" as const,
    amountCredits: parsed.data.amountCredits,
    reason: "top_up" as const,
    note: `Sandbox top-up by ${auth.session.fullName}`,
    createdAt: wallet.updatedAt,
  };
  store.ledger.push(entry);

  return NextResponse.json({ wallet, entry }, { status: 201 });
}
