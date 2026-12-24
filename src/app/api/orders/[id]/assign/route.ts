import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { buildPublicOrderView, getStore } from "@/lib/store";
import { generateNumericOtp, hashOtp } from "@/modules/auth/crypto";
import { assertTenantAccess, requireAuth } from "@/modules/auth/guard";
import { canTransitionOrder } from "@/modules/dispatch/state-machine";

const assignSchema = z.object({
  riderId: z.string().min(2),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["store_owner", "store_staff", "super_admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const store = getStore();
  const order = store.orders.find((o) => o.id === id || o.orderCode === id);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const denied = assertTenantAccess(auth.session, order.tenantId);
  if (denied) return denied;

  if (!canTransitionOrder(order.status, "assigned")) {
    return NextResponse.json(
      { error: `Order must be packed before assigning a rider (current: ${order.status}).` },
      { status: 409 }
    );
  }

  const parsed = assignSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "riderId is required." }, { status: 400 });
  }

  const riderMembership = store.memberships.find(
    (m) =>
      m.tenantId === order.tenantId &&
      m.userId === parsed.data.riderId &&
      m.role === "delivery_rider" &&
      m.active
  );
  if (!riderMembership) {
    return NextResponse.json(
      { error: "Selected rider is not active for this store." },
      { status: 400 }
    );
  }

  const riderUser = store.users.find((u) => u.id === riderMembership.userId);
  const otp = generateNumericOtp(4);
  order.assignedRiderId = riderMembership.userId;
  order.deliveryOtpHash = hashOtp(order.id, otp);
  order.otpAttempts = 0;
  order.sandboxOtpHint = process.env.DATABASE_URL ? undefined : otp;
  order.status = "assigned";
  order.updatedAt = new Date().toISOString();
  order.audit.unshift({
    at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    actor: auth.session.fullName,
    event: `Assigned rider ${riderUser?.fullName ?? "Rider"} · 4-digit OTP hashed`,
  });

  return NextResponse.json({
    order: buildPublicOrderView(order),
  });
}
