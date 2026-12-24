import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { buildPublicOrderView, getStore } from "@/lib/store";
import { assertTenantAccess, requireAuth } from "@/modules/auth/guard";
import { canTransitionOrder } from "@/modules/dispatch/state-machine";

const transitionSchema = z.object({
  nextStatus: z.enum(["confirmed", "packed", "out_for_delivery", "cancelled"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth([
    "store_owner",
    "store_staff",
    "delivery_rider",
    "super_admin",
  ]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const store = getStore();
  const order = store.orders.find((o) => o.id === id || o.orderCode === id);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const denied = assertTenantAccess(auth.session, order.tenantId);
  if (denied) return denied;

  const parsed = transitionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid transition payload." }, { status: 400 });
  }

  if (auth.session.role === "delivery_rider" && parsed.data.nextStatus !== "out_for_delivery") {
    return NextResponse.json(
      { error: "Riders can only mark assigned orders as out_for_delivery." },
      { status: 403 }
    );
  }

  if (!canTransitionOrder(order.status, parsed.data.nextStatus)) {
    return NextResponse.json(
      { error: `Illegal state transition: ${order.status} -> ${parsed.data.nextStatus}.` },
      { status: 409 }
    );
  }

  order.status = parsed.data.nextStatus;
  order.updatedAt = new Date().toISOString();
  order.audit.unshift({
    at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    actor: auth.session.fullName,
    event: `Status updated to ${parsed.data.nextStatus.replace(/_/g, " ")}`,
  });

  return NextResponse.json({ order: buildPublicOrderView(order) });
}
