import { NextResponse, type NextRequest } from "next/server";
import { getStore } from "@/lib/store";
import { buildEmbedSnippet, generateBrandedQrSvg } from "@/modules/studio/qr";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = getStore();
  const scene = store.scenes.find((s) => s.id === id || s.slug === id);
  if (!scene) return NextResponse.json({ error: "Scene not found." }, { status: 404 });

  const tenant = store.tenants.find((t) => t.id === scene.tenantId);
  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || request.nextUrl.origin;
  const mobileUrl = `${origin}/try/${scene.slug}`;
  const kioskUrl = `${origin}/try/${scene.slug}?mode=kiosk`;
  const initials = (tenant?.name || "V")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  const svg = await generateBrandedQrSvg({
    url: mobileUrl,
    brandInitials: initials,
  });

  if (request.nextUrl.searchParams.get("format") === "svg") {
    return new NextResponse(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  return NextResponse.json({
    sceneSlug: scene.slug,
    mobileUrl,
    kioskUrl,
    embedSnippet: buildEmbedSnippet(origin, scene.slug),
    qrSvg: svg,
  });
}
