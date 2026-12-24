import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";
import { getTryOnProvider } from "@/modules/tryon/providers";

const renderSchema = z.object({
  sessionId: z.string().min(2),
  sceneSlug: z.string().min(2),
  sku: z.string().min(2),
  shopperFrameDataUrl: z.string().max(4_000_000).optional(),
});

export async function POST(request: NextRequest) {
  const parsed = renderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid render payload." }, { status: 400 });
  }

  const store = getStore();
  const scene = store.scenes.find((s) => s.slug === parsed.data.sceneSlug);
  const item = scene?.items.find((i) => i.sku === parsed.data.sku);
  if (!scene || !item) {
    return NextResponse.json({ error: "Scene item not found." }, { status: 404 });
  }

  const provider = getTryOnProvider();
  const result = await provider.render({
    sessionId: parsed.data.sessionId,
    sku: item.sku,
    category: item.category,
    prompt: item.aiPrompt,
    referenceImageUrl: item.referenceImageUrl,
    shopperFrameDataUrl: parsed.data.shopperFrameDataUrl,
  });

  store.analyticsEvents.push({
    id: crypto.randomUUID(),
    tenantId: scene.tenantId,
    sceneId: scene.id,
    sessionId: parsed.data.sessionId,
    eventType: "sku_switch",
    sku: item.sku,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ result });
}
