import type { PlacedRoomItem, RoomDimensions } from "@/modules/catalog/spatia-types";

export const ROOM_FIT_DISCLAIMER =
  "AI/AR estimate only (±5–10% variance). Always measure your space with a physical tape measure before purchasing.";

export interface RoomFitReport {
  status: "fits" | "tight" | "too_large";
  label: string;
  roomAreaSqm: number;
  footprintSqm: number;
  coveragePct: number;
  walkwayClearanceCm: number;
  disclaimer: string;
}

export function calculateRoomFit(
  room: RoomDimensions,
  items: PlacedRoomItem[]
): RoomFitReport {
  const safeLen = Math.max(100, room.lengthCm);
  const safeWid = Math.max(100, room.widthCm);
  const roomAreaSqm = (safeLen * safeWid) / 10_000;

  // Rugs sit flat underneath furniture so exclude them from obstructive walkway footprint
  const floorItems = items.filter(
    (it) => it.placementSurface === "floor" && it.vertical !== "flooring_rugs"
  );

  const footprintSqm = floorItems.reduce((sum, it) => {
    const s = Math.max(0.4, Math.min(2.2, it.scale));
    return sum + (it.lengthCm * s * it.widthCm * s) / 10_000;
  }, 0);

  const coveragePct = roomAreaSqm > 0 ? Math.round((footprintSqm / roomAreaSqm) * 100) : 0;

  const maxItemSpanCm = floorItems.reduce((max, it) => {
    const s = Math.max(0.4, Math.min(2.2, it.scale));
    return Math.max(max, Math.min(it.lengthCm * s, it.widthCm * s));
  }, 0);

  const walkwayClearanceCm = Math.max(0, Math.round(Math.min(safeLen, safeWid) - maxItemSpanCm));

  let status: RoomFitReport["status"] = "fits";
  let label = "Fits Comfortably";

  if (coveragePct > 62 || walkwayClearanceCm < 45) {
    status = "too_large";
    label = "Too Large";
  } else if (coveragePct > 38 || walkwayClearanceCm < 75) {
    status = "tight";
    label = "Tight Fit";
  }

  return {
    status,
    label,
    roomAreaSqm: Number(roomAreaSqm.toFixed(1)),
    footprintSqm: Number(footprintSqm.toFixed(1)),
    coveragePct,
    walkwayClearanceCm,
    disclaimer: ROOM_FIT_DISCLAIMER,
  };
}
