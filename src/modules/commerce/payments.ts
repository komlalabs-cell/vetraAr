import crypto from "node:crypto";
import type { PaymentMethod } from "@/lib/types";

export interface PaymentIntentInput {
  orderCode: string;
  amountMinorUnits: number;
  currency: string;
  method: PaymentMethod;
  idempotencyKey: string;
}

export interface PaymentIntentResult {
  provider: "razorpay_upi" | "stripe" | "cod";
  providerRef: string;
  status: "paid" | "pending" | "due_on_delivery";
  checkoutUrl?: string;
}

export interface PaymentAdapter {
  createIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
}

const razorpayAdapter: PaymentAdapter = {
  async createIntent(input) {
    const hasLiveKeys = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    const ref = `rzp_${crypto
      .createHash("sha256")
      .update(input.idempotencyKey)
      .digest("hex")
      .slice(0, 12)}`;
    return {
      provider: "razorpay_upi",
      providerRef: ref,
      status: hasLiveKeys ? "pending" : "paid",
      checkoutUrl: hasLiveKeys ? `https://api.razorpay.com/v1/checkout/${ref}` : undefined,
    };
  },
};

const stripeAdapter: PaymentAdapter = {
  async createIntent(input) {
    const hasLiveKey = Boolean(process.env.STRIPE_SECRET_KEY);
    const ref = `pi_${crypto
      .createHash("sha256")
      .update(input.idempotencyKey)
      .digest("hex")
      .slice(0, 14)}`;
    return {
      provider: "stripe",
      providerRef: ref,
      status: hasLiveKey ? "pending" : "paid",
      checkoutUrl: hasLiveKey ? `https://checkout.stripe.com/pay/${ref}` : undefined,
    };
  },
};

const codAdapter: PaymentAdapter = {
  async createIntent(input) {
    const ref = `cod_${input.orderCode.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    return {
      provider: "cod",
      providerRef: ref,
      status: "due_on_delivery",
    };
  },
};

export function resolvePaymentAdapter(method: PaymentMethod): PaymentAdapter {
  if (method === "UPI") return razorpayAdapter;
  if (method === "CARD") return stripeAdapter;
  return codAdapter;
}
