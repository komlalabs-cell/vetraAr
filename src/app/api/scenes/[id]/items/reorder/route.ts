import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";
import { assertTenantAccess, requireAuth } from "@/modules/auth/guard";

const reorderSchema = z.object({
  itemIds: z.array(z.string()).min(1),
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

  const parsed = reorderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide ordered itemIds array." }, { status: 400 });
  }

  const orderMap = new Map(parsed.data.itemIds.map((itemId, idx) => [itemId, idx]));
  for (const item of scene.items) {
    const nextOrder = orderMap.get(item.id);
    if (nextOrder !== undefined) item.sortOrder = nextOrder;
  }
  scene.items.sort((a, b) => a.sortOrder - b.sortOrder);
  scene.updatedAt = new Date().toISOString();

  return NextResponse.json({
    ok: true,
    items: scene.items.map((i) => ({ id: i.id, sku: i.sku, sortOrder: i.sortOrder })),
  });
}
