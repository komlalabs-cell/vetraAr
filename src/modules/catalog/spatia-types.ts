export type SpatiaVertical =
  | "furniture"
  | "sanitary"
  | "flooring_rugs"
  | "nursery"
  | "lighting_decor"
  | "art_crafts";

export type PlacementSurface = "floor" | "wall" | "ceiling" | "tabletop";
export type AssetType = "3d_pbr" | "2d_cutout";

export const SPATIA_VERTICALS: {
  id: SpatiaVertical | "all";
  label: string;
  defaultSurface: PlacementSurface;
  summary: string;
}[] = [
  { id: "all", label: "All Spaces", defaultSurface: "floor", summary: "Complete interior & exterior catalog" },
  { id: "furniture", label: "Furniture", defaultSurface: "floor", summary: "Sofas, armchairs, tables & storage" },
  { id: "sanitary", label: "Sanitary & Bath", defaultSurface: "wall", summary: "Vanities, basins, mirrors & fixtures" },
  { id: "flooring_rugs", label: "Rugs & Flooring", defaultSurface: "floor", summary: "Woven rugs, runners & tile mats" },
  { id: "art_crafts", label: "Art & Paintings", defaultSurface: "wall", summary: "Framed canvases, sculptures & crafts" },
  { id: "nursery", label: "Nursery & Plants", defaultSurface: "floor", summary: "Potted trees, planters & greenery" },
  { id: "lighting_decor", label: "Lighting & Decor", defaultSurface: "floor", summary: "Floor lamps, pendants & accents" },
];

export interface SpatiaVariant {
  id: string;
  name: string;
  colorHex: string;
  materialType: string;
  priceDeltaMinor: number;
}

export interface SpatiaProduct {
  id: string;
  tenantId: string;
  vertical: SpatiaVertical;
  sku: string;
  title: string;
  description: string;
  placementSurface: PlacementSurface;
  assetType: AssetType;
  modelGlbUrl: string | null;
  modelUsdzUrl: string | null;
  imageUrl: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  basePriceMinor: number;
  stockQty: number;
  variants: SpatiaVariant[];
}

export interface PlacedRoomItem {
  instanceId: string;
  productId: string;
  sku: string;
  title: string;
  vertical: SpatiaVertical;
  placementSurface: PlacementSurface;
  imageUrl: string;
  variantId: string;
  variantName: string;
  colorHex: string;
  priceMinor: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  /** Percentage coordinates (10..90) inside the AR Room stage */
  xPct: number;
  yPct: number;
  rotationDeg: number;
  scale: number;
  flipX: boolean;
  flipY?: boolean;
  zIndex: number;
  // 3D Wall-Snap & Perspective Warp
  rotateXDeg?: number;
  rotateYDeg?: number;
  skewYDeg?: number;
  // Photoshop-style adjustments
  opacity?: number;
  hueDeg?: number;
  saturationPct?: number;
  brightnessPct?: number;
  contrastPct?: number;
  shadowPct?: number;
  blendMode?: "normal" | "multiply" | "soft-light" | "overlay";
  locked?: boolean;
  hidden?: boolean;
  // Custom pasted/dropped screenshot cutout state
  originalImageUrl?: string;
  bgTolerance?: number;
  isCustomCutout?: boolean;
}

export interface RoomDimensions {
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}

export interface SavedRoomRecord {
  id: string;
  shareSlug: string;
  title: string;
  backgroundMode: "webxr" | "live_camera" | "room_photo";
  roomDims: RoomDimensions;
  snapshotDataUrl: string | null;
  items: PlacedRoomItem[];
  createdAt: string;
}

export interface BackgroundRemovalResult {
  cutoutUrl: string;
  provider: "passthrough_demo" | "api_adapter";
  notice: string;
}

export interface BackgroundRemovalProvider {
  removeBackground(dataUrl: string): Promise<BackgroundRemovalResult>;
}
