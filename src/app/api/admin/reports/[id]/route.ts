import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";
import { requireAuth } from "@/modules/auth/guard";

const reportActionSchema = z.object({
  status: z.enum(["reviewing", "resolved", "dismissed"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["super_admin"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const parsed = reportActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid moderation status." }, { status: 400 });
  }

  const store = getStore();
  const report = store.moderationReports.find((r) => r.id === id);
  if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });

  report.status = parsed.data.status;
  return NextResponse.json({ report });
}
