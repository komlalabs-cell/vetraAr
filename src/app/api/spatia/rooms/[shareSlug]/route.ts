import { NextResponse, type NextRequest } from "next/server";
import { getSpatiaStore } from "@/lib/spatia-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ shareSlug: string }> }
) {
  const { shareSlug } = await context.params;
  const store = getSpatiaStore();
  const room = store.savedRooms.find(
    (r) => r.shareSlug === shareSlug || r.id === shareSlug
  );
  if (!room) {
    return NextResponse.json({ error: "Saved room not found." }, { status: 404 });
  }
  return NextResponse.json({ room });
}
