import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSpatiaStore } from "@/lib/spatia-store";
import { applyAiDesignInstruction } from "@/modules/ar-studio/ai-stylist";
import type { PlacedRoomItem } from "@/modules/catalog/spatia-types";

const aiSchema = z.object({
  prompt: z.string().min(2).max(500),
  items: z.array(z.any()).default([]),
});

export async function POST(request: NextRequest) {
  const parsed = aiSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a design instruction." }, { status: 400 });
  }

  const store = getSpatiaStore();
  const result = applyAiDesignInstruction(
    parsed.data.prompt,
    parsed.data.items as PlacedRoomItem[],
    store.products
  );
  return NextResponse.json(result);
}
