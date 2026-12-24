import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";

const reportSchema = z.object({
  sceneSlug: z.string().min(2),
  sku: z.string().optional().default(""),
  reason: z.string().min(3).max(160),
  details: z.string().max(1000).optional().default(""),
});

export async function POST(request: NextRequest) {
  const parsed = reportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report submission." }, { status: 400 });
  }

  const store = getStore();
  const scene = store.scenes.find((s) => s.slug === parsed.data.sceneSlug);
  const tenantId = scene?.tenantId ?? store.tenants[0].id;

  const report = {
    id: `rep-${crypto.randomUUID().slice(0, 6)}`,
    tenantId,
    sceneId: scene?.id ?? null,
    sku: parsed.data.sku || null,
    reason: parsed.data.reason,
    details: parsed.data.details,
    status: "open" as const,
    createdAt: new Date().toISOString(),
  };
  store.moderationReports.unshift(report);
  return NextResponse.json({ ok: true, report }, { status: 201 });
}
