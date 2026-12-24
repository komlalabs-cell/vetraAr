import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSpatiaStore } from "@/lib/spatia-store";
import { requireAuth } from "@/modules/auth/guard";

export async function GET(request: NextRequest) {
  const vertical = request.nextUrl.searchParams.get("vertical");
  const store = getSpatiaStore();
  const products =
    vertical && vertical !== "all"
      ? store.products.filter((p) => p.vertical === vertical)
      : store.products;
  return NextResponse.json({ products });
}

const createProductSchema = z.object({
  vertical: z.enum([
    "furniture",
    "sanitary",
    "flooring_rugs",
    "nursery",
    "lighting_decor",
    "art_crafts",
  ]),
  title: z.string().min(2).max(140),
  description: z.string().max(400).optional().default(""),
  placementSurface: z.enum(["floor", "wall", "ceiling", "tabletop"]).default("floor"),
  assetType: z.enum(["3d_pbr", "2d_cutout"]).default("2d_cutout"),
  imageUrl: z.string().min(2).default("/spatia/armchair.jpg"),
  lengthCm: z.number().positive().max(2000).default(80),
  widthCm: z.number().positive().max(2000).default(80),
  heightCm: z.number().positive().max(2000).default(80),
  basePriceMinor: z.number().int().min(0),
  colorName: z.string().optional().default("Warm Stone"),
  colorHex: z.string().optional().default("#D8CEBE"),
});

export async function POST(request: NextRequest) {
  const auth = await requireAuth(["store_owner", "store_staff", "super_admin"]);
  if (!auth.ok) return auth.response;

  const parsed = createProductSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid product payload.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const store = getSpatiaStore();
  const id = `sp-${crypto.randomUUID().slice(0, 6)}`;
  const skuPrefix = parsed.data.vertical.slice(0, 3).toUpperCase();
  const sku = `SP-${skuPrefix}-${Math.floor(100 + Math.random() * 899)}`;

  const product = {
    id,
    tenantId: auth.session.tenantId,
    vertical: parsed.data.vertical,
    sku,
    title: parsed.data.title,
    description: parsed.data.description,
    placementSurface: parsed.data.placementSurface,
    assetType: parsed.data.assetType,
    modelGlbUrl: parsed.data.assetType === "3d_pbr" ? "/models/sample.glb" : null,
    modelUsdzUrl: null,
    imageUrl: parsed.data.imageUrl,
    lengthCm: parsed.data.lengthCm,
    widthCm: parsed.data.widthCm,
    heightCm: parsed.data.heightCm,
    basePriceMinor: parsed.data.basePriceMinor,
    stockQty: 10,
    variants: [
      {
        id: `v-${crypto.randomUUID().slice(0, 5)}`,
        name: parsed.data.colorName,
        colorHex: parsed.data.colorHex,
        materialType: "Standard",
        priceDeltaMinor: 0,
      },
    ],
  };

  store.products.unshift(product);
  return NextResponse.json({ product }, { status: 201 });
}
