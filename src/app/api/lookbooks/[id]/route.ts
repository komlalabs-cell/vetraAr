import { NextResponse, type NextRequest } from "next/server";
import { getStore } from "@/lib/store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = getStore();
  const lookbook = store.lookbooks.find((l) => l.id === id);
  if (!lookbook) {
    return NextResponse.json({ error: "Lookbook not found." }, { status: 404 });
  }
  return NextResponse.json({ lookbook });
}
