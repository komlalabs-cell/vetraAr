import { NextResponse, type NextRequest } from "next/server";
import { buildPublicOrderView, getStore } from "@/lib/store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = getStore();
  const order = store.orders.find(
    (o) => o.id === id || o.orderCode.toLowerCase() === id.toLowerCase()
  );
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  return NextResponse.json({ order: buildPublicOrderView(order) });
}
