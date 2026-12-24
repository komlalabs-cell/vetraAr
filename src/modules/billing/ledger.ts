import crypto from "node:crypto";
import type { BillingMode, CreditLedgerEntry, CreditWalletRecord } from "@/lib/types";

export interface ChargeResult {
  ok: boolean;
  billingSource: BillingMode;
  chargedCredits: number;
  journalId?: string;
  entries?: CreditLedgerEntry[];
  needsShopperTopUp?: boolean;
  error?: string;
}

export function executeDoubleEntryCharge(params: {
  merchantWallet: CreditWalletRecord;
  shopperWallet: CreditWalletRecord | null;
  revShareWallet: CreditWalletRecord;
  billingMode: BillingMode;
  creditsRequired: number;
  sceneId: string;
  sceneCreditCap: number;
  sceneCreditsSpent: number;
  perUserCreditCap: number;
  userCreditsSpentInScene: number;
  creatorRevSharePct: number;
  tenantId: string;
}): ChargeResult {
  const {
    merchantWallet,
    shopperWallet,
    revShareWallet,
    billingMode,
    creditsRequired,
    sceneId,
    sceneCreditCap,
    sceneCreditsSpent,
    perUserCreditCap,
    userCreditsSpentInScene,
    creatorRevSharePct,
    tenantId,
  } = params;

  if (perUserCreditCap > 0 && userCreditsSpentInScene + creditsRequired > perUserCreditCap) {
    return {
      ok: false,
      billingSource: billingMode,
      chargedCredits: 0,
      error: `Per-user credit cap (${perUserCreditCap} cr) reached for this scene.`,
    };
  }

  const journalId = crypto.randomUUID();
  const now = new Date().toISOString();
  const merchantWithinCap =
    sceneCreditCap === 0 || sceneCreditsSpent + creditsRequired <= sceneCreditCap;
  const merchantCanPay = merchantWithinCap && merchantWallet.balanceCredits >= creditsRequired;

  // 1. Merchant pays (direct or first choice in mixed mode)
  if (billingMode === "merchant" || (billingMode === "mixed" && merchantCanPay)) {
    if (!merchantCanPay) {
      return {
        ok: false,
        billingSource: "merchant",
        chargedCredits: 0,
        error: merchantWithinCap
          ? "Merchant wallet has insufficient credits."
          : "Scene credit cap reached.",
      };
    }

    merchantWallet.balanceCredits -= creditsRequired;
    merchantWallet.updatedAt = now;
    const debitEntry: CreditLedgerEntry = {
      id: crypto.randomUUID(),
      journalId,
      walletId: merchantWallet.id,
      tenantId,
      sceneId,
      direction: "debit",
      amountCredits: creditsRequired,
      reason: "tryon_session_charge",
      note: "Try-on session charged to merchant wallet",
      createdAt: now,
    };
    return {
      ok: true,
      billingSource: "merchant",
      chargedCredits: creditsRequired,
      journalId,
      entries: [debitEntry],
    };
  }

  // 2. Shopper pays (explicit shopper mode OR mixed mode fallback)
  if (!shopperWallet || shopperWallet.balanceCredits < creditsRequired) {
    return {
      ok: false,
      billingSource: "shopper",
      chargedCredits: 0,
      needsShopperTopUp: true,
      error:
        billingMode === "mixed"
          ? "Store credit cap reached — please top up shopper credits to continue."
          : "Insufficient shopper credits. Please top up to start try-on.",
    };
  }

  shopperWallet.balanceCredits -= creditsRequired;
  shopperWallet.updatedAt = now;
  const revShareCredits = Math.max(1, Math.round((creditsRequired * creatorRevSharePct) / 100));
  revShareWallet.balanceCredits += revShareCredits;
  revShareWallet.updatedAt = now;

  const shopperDebit: CreditLedgerEntry = {
    id: crypto.randomUUID(),
    journalId,
    walletId: shopperWallet.id,
    tenantId,
    sceneId,
    direction: "debit",
    amountCredits: creditsRequired,
    reason: billingMode === "mixed" ? "mixed_shopper_fallback" : "tryon_session_charge",
    note:
      billingMode === "mixed"
        ? "Mixed-mode fallback: merchant cap/balance hit, charged shopper"
        : "Try-on session charged to shopper wallet",
    createdAt: now,
  };
  const revShareCredit: CreditLedgerEntry = {
    id: crypto.randomUUID(),
    journalId,
    walletId: revShareWallet.id,
    tenantId,
    sceneId,
    direction: "credit",
    amountCredits: revShareCredits,
    reason: "creator_revshare",
    note: `Creator revenue share (${creatorRevSharePct}%)`,
    createdAt: now,
  };

  return {
    ok: true,
    billingSource: billingMode === "mixed" ? "mixed" : "shopper",
    chargedCredits: creditsRequired,
    journalId,
    entries: [shopperDebit, revShareCredit],
  };
}
