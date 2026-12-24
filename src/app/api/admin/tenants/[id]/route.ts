import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";
import { requireAuth } from "@/modules/auth/guard";

const statusSchema = z.object({
  status: z.enum(["active", "suspended", "onboarding"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["super_admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const parsed = statusSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tenant status." }, { status: 400 });
  }

  const store = getStore();
  const tenant = store.tenants.find((t) => t.id === id);
  if (!tenant) return NextResponse.json({ error: "Tenant not found." }, { status: 404 });

  tenant.status = parsed.data.status;
  return NextResponse.json({ tenant });
}
