import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSpatiaStore } from "@/lib/spatia-store";

const roomItemSchema = z.object({
  instanceId: z.string(),
  productId: z.string(),
  sku: z.string(),
  title: z.string(),
  vertical: z.enum([
    "furniture",
    "sanitary",
    "flooring_rugs",
    "nursery",
    "lighting_decor",
    "art_crafts",
  ]),
  placementSurface: z.enum(["floor", "wall", "ceiling", "tabletop"]),
  imageUrl: z.string(),
  variantId: z.string(),
  variantName: z.string(),
  colorHex: z.string(),
  priceMinor: z.number().int().min(0),
  lengthCm: z.number().positive(),
  widthCm: z.number().positive(),
  heightCm: z.number().positive(),
  xPct: z.number(),
  yPct: z.number(),
  rotationDeg: z.number(),
  scale: z.number(),
  flipX: z.boolean(),
  flipY: z.boolean().optional(),
  zIndex: z.number(),
  rotateXDeg: z.number().optional(),
  rotateYDeg: z.number().optional(),
  skewYDeg: z.number().optional(),
  opacity: z.number().optional(),
  hueDeg: z.number().optional(),
  saturationPct: z.number().optional(),
  brightnessPct: z.number().optional(),
  contrastPct: z.number().optional(),
  shadowPct: z.number().optional(),
  blendMode: z.enum(["normal", "multiply", "soft-light", "overlay"]).optional(),
});

const saveRoomSchema = z.object({
  title: z.string().min(2).max(120).default("My Staged Room"),
  backgroundMode: z.enum(["webxr", "live_camera", "room_photo"]).default("room_photo"),
  roomDims: z.object({
    lengthCm: z.number().positive(),
    widthCm: z.number().positive(),
    heightCm: z.number().positive(),
  }),
  snapshotDataUrl: z.string().max(3_500_000).nullable().optional().default(null),
  items: z.array(roomItemSchema).min(1),
});

export async function GET() {
  const store = getSpatiaStore();
  return NextResponse.json({ rooms: store.savedRooms.slice(0, 20) });
}

export async function POST(request: NextRequest) {
  const parsed = saveRoomSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Place at least one item before saving the room." },
      { status: 400 }
    );
  }

  const store = getSpatiaStore();
  const id = `rm-${crypto.randomUUID().slice(0, 8)}`;
  const shareSlug = `${parsed.data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 28)}-${crypto.randomBytes(2).toString("hex")}`;

  const room = {
    id,
    shareSlug,
    title: parsed.data.title,
    backgroundMode: parsed.data.backgroundMode,
    roomDims: parsed.data.roomDims,
    snapshotDataUrl: parsed.data.snapshotDataUrl,
    items: parsed.data.items,
    createdAt: new Date().toISOString(),
  };

  store.savedRooms.unshift(room);
  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || request.nextUrl.origin;

  return NextResponse.json(
    { room, shareUrl: `${origin}/spatia/room/${shareSlug}` },
    { status: 201 }
  );
}
