import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { buildPublicOrderView, getStore } from "@/lib/store";
import { verifyOtpHash } from "@/modules/auth/crypto";
import { assertTenantAccess, requireAuth } from "@/modules/auth/guard";
import { canTransitionOrder } from "@/modules/dispatch/state-machine";

const verifyOtpSchema = z.object({
  otp: z.string().regex(/^\d{4}$/),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth([
    "delivery_rider",
    "store_staff",
    "store_owner",
    "super_admin",
  ]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const store = getStore();
  const order = store.orders.find((o) => o.id === id || o.orderCode === id);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const denied = assertTenantAccess(auth.session, order.tenantId);
  if (denied) return denied;

  if (!canTransitionOrder(order.status, "delivered")) {
    return NextResponse.json(
      { error: `Order must be out_for_delivery to verify OTP (current: ${order.status}).` },
      { status: 409 }
    );
  }
  if (!order.deliveryOtpHash) {
    return NextResponse.json({ error: "Delivery OTP not generated yet." }, { status: 409 });
  }
  if (order.otpAttempts >= 6) {
    return NextResponse.json(
      { error: "Maximum OTP verification attempts reached. Contact store support." },
      { status: 429 }
    );
  }

  const parsed = verifyOtpSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a 4-digit numeric OTP." }, { status: 400 });
  }

  order.otpAttempts += 1;
  if (!verifyOtpHash(order.id, parsed.data.otp, order.deliveryOtpHash)) {
    return NextResponse.json({ error: "Delivery OTP does not match." }, { status: 422 });
  }

  order.status = "delivered";
  order.paymentStatus = order.paymentMethod === "COD" ? "paid" : order.paymentStatus;
  order.deliveredAt = new Date().toISOString();
  order.updatedAt = order.deliveredAt;
  order.audit.unshift({
    at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    actor: auth.session.fullName,
    event: "4-digit delivery OTP verified · marked delivered",
  });

  return NextResponse.json({ ok: true, order: buildPublicOrderView(order) });
}
