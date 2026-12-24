import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";
import { requireAuth } from "@/modules/auth/guard";

const createSceneSchema = z.object({
  title: z.string().min(2).max(140),
  description: z.string().max(400).optional().default(""),
  mode: z.enum(["realtime_tryon", "interactive_restyle"]).default("realtime_tryon"),
  billingMode: z.enum(["merchant", "mixed", "shopper"]).default("mixed"),
  sceneCreditCap: z.number().int().min(0).max(1000000).default(5000),
  perUserCreditCap: z.number().int().min(0).max(5000).default(20),
  requireSignIn: z.boolean().default(false),
});

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug");
  const store = getStore();

  // Public read of a single published scene by slug (for QR shoppers & embed widget)
  if (slug) {
    const scene = store.scenes.find((s) => s.slug === slug && s.status === "published");
    if (!scene) {
      return NextResponse.json({ error: "Published scene not found." }, { status: 404 });
    }
    const tenant = store.tenants.find((t) => t.id === scene.tenantId);
    return NextResponse.json({
      scene: {
        ...scene,
        items: [...scene.items].sort((a, b) => a.sortOrder - b.sortOrder),
      },
      brand: tenant
        ? {
            name: tenant.name,
            slug: tenant.slug,
            currency: tenant.currency,
            codEnabled: tenant.settings.codEnabled,
            gstRate: tenant.settings.gstRate,
            freeDeliveryThresholdMinor: tenant.settings.freeDeliveryThresholdMinor,
            flatDeliveryFeeMinor: tenant.settings.flatDeliveryFeeMinor,
          }
        : null,
    });
  }

  // Authenticated tenant listing for Merchant Studio
  const auth = await requireAuth(["store_owner", "store_staff", "super_admin"]);
  if (!auth.ok) return auth.response;

  const scenes = store.scenes
    .filter((s) => auth.session.isSuperAdmin || s.tenantId === auth.session.tenantId)
    .map((s) => ({
      ...s,
      items: [...s.items].sort((a, b) => a.sortOrder - b.sortOrder),
    }));

  return NextResponse.json({ scenes });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(["store_owner", "super_admin"]);
  if (!auth.ok) return auth.response;

  const parsed = createSceneSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid scene payload.", issues: parsed.error.issues }, { status: 400 });
  }

  const store = getStore();
  const baseSlug = parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  const slug = `${baseSlug || "scene"}-${crypto.randomBytes(2).toString("hex")}`;
  const now = new Date().toISOString();

  const newScene = {
    id: `scene-${crypto.randomUUID().slice(0, 8)}`,
    tenantId: auth.session.tenantId,
    slug,
    title: parsed.data.title,
    description: parsed.data.description,
    mode: parsed.data.mode,
    welcomeImageUrl: "/demo/look-trench.jpg",
    welcomeVideoUrl: null,
    billingMode: parsed.data.billingMode,
    sceneCreditCap: parsed.data.sceneCreditCap,
    perUserCreditCap: parsed.data.perUserCreditCap,
    creditsSpentTotal: 0,
    requireSignIn: parsed.data.requireSignIn,
    status: "published" as const,
    updatedAt: now,
    items: [],
  };

  store.scenes.push(newScene);
  return NextResponse.json({ scene: newScene }, { status: 201 });
}
