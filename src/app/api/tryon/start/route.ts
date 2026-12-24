import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import {
  getOrCreateUserWallet,
  getRevShareWallet,
  getStore,
  getTenantWallet,
} from "@/lib/store";
import { getSessionFromRequest } from "@/modules/auth/session";
import { executeDoubleEntryCharge } from "@/modules/billing/ledger";

const startSchema = z.object({
  sceneSlug: z.string().min(2).max(100),
  consentAccepted: z.literal(true),
});

export async function POST(request: NextRequest) {
  const parsed = startSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Terms and AI-disclosure consent are required before starting." },
      { status: 400 }
    );
  }

  const store = getStore();
  const scene = store.scenes.find(
    (s) => s.slug === parsed.data.sceneSlug && s.status === "published"
  );
  if (!scene) {
    return NextResponse.json({ error: "Published scene not found." }, { status: 404 });
  }

  const authSession = await getSessionFromRequest();
  if (scene.requireSignIn && !authSession) {
    return NextResponse.json(
      { error: "This store requires sign-in before activating camera try-on." },
      { status: 401 }
    );
  }

  const merchantWallet = getTenantWallet(scene.tenantId);
  const shopperWallet = authSession
    ? getOrCreateUserWallet(authSession.userId, scene.tenantId)
    : getOrCreateUserWallet("anon-guest", scene.tenantId);
  const revShareWallet = getRevShareWallet();

  const userSpent = store.tryonSessions
    .filter(
      (s) =>
        s.sceneId === scene.id &&
        (authSession ? s.userId === authSession.userId : s.userId === null)
    )
    .reduce((acc, s) => acc + s.creditsCharged, 0);

  const charge = executeDoubleEntryCharge({
    merchantWallet,
    shopperWallet,
    revShareWallet,
    billingMode: scene.billingMode,
    creditsRequired: store.pricing.sessionBaseCredits,
    sceneId: scene.id,
    sceneCreditCap: scene.sceneCreditCap,
    sceneCreditsSpent: scene.creditsSpentTotal,
    perUserCreditCap: scene.perUserCreditCap,
    userCreditsSpentInScene: userSpent,
    creatorRevSharePct: store.pricing.creatorRevSharePct,
    tenantId: scene.tenantId,
  });

  if (!charge.ok) {
    return NextResponse.json(
      {
        error: charge.error,
        needsShopperTopUp: Boolean(charge.needsShopperTopUp),
      },
      { status: 402 }
    );
  }

  if (charge.entries) store.ledger.push(...charge.entries);
  scene.creditsSpentTotal += charge.chargedCredits;

  const sessionRecord = {
    id: `try-${crypto.randomUUID().slice(0, 8)}`,
    tenantId: scene.tenantId,
    sceneId: scene.id,
    userId: authSession?.userId ?? null,
    activeSku: scene.items[0]?.sku ?? "",
    durationSec: scene.items[0]?.durationSec ?? 25,
    creditsCharged: charge.chargedCredits,
    billingSource: charge.billingSource,
    providerUsed: getEnv().TRYON_PROVIDER,
    status: "active" as const,
    consentAcceptedAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
    endedAt: null,
  };
  store.tryonSessions.push(sessionRecord);
  store.analyticsEvents.push({
    id: crypto.randomUUID(),
    tenantId: scene.tenantId,
    sceneId: scene.id,
    sessionId: sessionRecord.id,
    eventType: "tryon_start",
    sku: sessionRecord.activeSku || null,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({
    session: sessionRecord,
    billingSource: charge.billingSource,
    merchantBalanceAfter: merchantWallet.balanceCredits,
    shopperBalanceAfter: shopperWallet.balanceCredits,
  });
}
