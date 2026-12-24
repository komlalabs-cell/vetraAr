import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";
import { assertTenantAccess, requireAuth } from "@/modules/auth/guard";

const updateSceneSchema = z.object({
  title: z.string().min(2).max(140).optional(),
  description: z.string().max(400).optional(),
  mode: z.enum(["realtime_tryon", "interactive_restyle"]).optional(),
  billingMode: z.enum(["merchant", "mixed", "shopper"]).optional(),
  sceneCreditCap: z.number().int().min(0).max(1000000).optional(),
  perUserCreditCap: z.number().int().min(0).max(5000).optional(),
  requireSignIn: z.boolean().optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  itemUpdate: z
    .object({
      id: z.string(),
      aiPrompt: z.string().max(1000).optional(),
      durationSec: z.number().int().min(5).max(120).optional(),
      externalLink: z.string().max(500).optional(),
    })
    .optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["store_owner", "store_staff", "super_admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const store = getStore();
  const scene = store.scenes.find((s) => s.id === id);
  if (!scene) return NextResponse.json({ error: "Scene not found." }, { status: 404 });

  const denied = assertTenantAccess(auth.session, scene.tenantId);
  if (denied) return denied;

  const parsed = updateSceneSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid scene update.", issues: parsed.error.issues }, { status: 400 });
  }

  const { itemUpdate, ...scenePatch } = parsed.data;
  Object.assign(scene, scenePatch);
  if (itemUpdate) {
    const item = scene.items.find((i) => i.id === itemUpdate.id);
    if (item) {
      if (itemUpdate.aiPrompt !== undefined) item.aiPrompt = itemUpdate.aiPrompt;
      if (itemUpdate.durationSec !== undefined) item.durationSec = itemUpdate.durationSec;
      if (itemUpdate.externalLink !== undefined) item.externalLink = itemUpdate.externalLink;
    }
  }
  scene.updatedAt = new Date().toISOString();

  return NextResponse.json({
    scene: { ...scene, items: [...scene.items].sort((a, b) => a.sortOrder - b.sortOrder) },
  });
}
