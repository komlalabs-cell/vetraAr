import crypto from "node:crypto";
import type { PlacedRoomItem, SpatiaProduct } from "@/modules/catalog/spatia-types";

export interface AiDesignResult {
  summary: string;
  provider: "spatial_rules" | "llm_adapter";
  items: PlacedRoomItem[];
  actionsTaken: string[];
}

function makeInstance(
  product: SpatiaProduct,
  xPct: number,
  yPct: number,
  scale: number,
  zIndex: number,
  variantIndex = 0
): PlacedRoomItem {
  const variant = product.variants[variantIndex] ?? product.variants[0];
  return {
    instanceId: `inst-${crypto.randomUUID().slice(0, 6)}`,
    productId: product.id,
    sku: product.sku,
    title: product.title,
    vertical: product.vertical,
    placementSurface: product.placementSurface,
    imageUrl: product.imageUrl,
    variantId: variant?.id ?? "var-default",
    variantName: variant?.name ?? "Standard",
    colorHex: variant?.colorHex ?? "#C8C1B4",
    priceMinor: product.basePriceMinor + (variant?.priceDeltaMinor ?? 0),
    lengthCm: product.lengthCm,
    widthCm: product.widthCm,
    heightCm: product.heightCm,
    xPct,
    yPct,
    rotationDeg: 0,
    scale,
    flipX: false,
    zIndex,
  };
}

/**
 * Deterministic AI Room Stylist & Complete-the-Look engine.
 * Parses natural-language instructions ("complete the look", "add a rug", "add plant",
 * "add wall art", "make it sage green", "add vanity", "clear") into real spatial placements.
 */
export function applyAiDesignInstruction(
  prompt: string,
  currentItems: PlacedRoomItem[],
  catalog: SpatiaProduct[]
): AiDesignResult {
  const q = prompt.trim().toLowerCase();
  const next = currentItems.map((i) => ({ ...i }));
  const actions: string[] = [];

  const hasVertical = (v: SpatiaProduct["vertical"]) =>
    next.some((i) => i.vertical === v);
  const findProduct = (v: SpatiaProduct["vertical"]) =>
    catalog.find((p) => p.vertical === v);

  if (q.includes("clear") || q.includes("reset") || q.includes("empty")) {
    return {
      summary: "Cleared all staged items for a fresh canvas.",
      provider: "spatial_rules",
      items: [],
      actionsTaken: ["Cleared room canvas"],
    };
  }

  const wantsComplete =
    q.includes("complete") ||
    q.includes("enhance") ||
    q.includes("style") ||
    q.includes("scandinavian") ||
    q.includes("japandi") ||
    q.includes("cozy") ||
    q.includes("living");

  if (wantsComplete || q.includes("rug") || q.includes("carpet") || q.includes("floor")) {
    const rug = findProduct("flooring_rugs");
    if (rug && !hasVertical("flooring_rugs")) {
      next.unshift(makeInstance(rug, 50, 74, 1.35, 1));
      actions.push(`Placed ${rug.title} under seating zone`);
    }
  }

  if (wantsComplete || q.includes("chair") || q.includes("sofa") || q.includes("furniture") || q.includes("seat")) {
    const chair = findProduct("furniture");
    if (chair && !hasVertical("furniture")) {
      next.push(makeInstance(chair, 44, 62, 1.0, 5));
      actions.push(`Added ${chair.title}`);
    }
  }

  if (wantsComplete || q.includes("plant") || q.includes("tree") || q.includes("olive") || q.includes("nursery") || q.includes("green")) {
    const plant = findProduct("nursery");
    if (plant && !hasVertical("nursery")) {
      next.push(makeInstance(plant, 77, 56, 0.95, 4));
      actions.push(`Added ${plant.title} beside window light`);
    }
  }

  if (wantsComplete || q.includes("art") || q.includes("paint") || q.includes("frame") || q.includes("wall")) {
    const art = findProduct("art_crafts");
    if (art && !hasVertical("art_crafts")) {
      next.push(makeInstance(art, 50, 29, 0.85, 2));
      actions.push(`Mounted ${art.title} centered on back wall`);
    }
  }

  if (q.includes("bath") || q.includes("vanity") || q.includes("sink") || q.includes("sanitary")) {
    const vanity = findProduct("sanitary");
    if (vanity && !hasVertical("sanitary")) {
      next.push(makeInstance(vanity, 50, 54, 1.05, 6));
      actions.push(`Mounted ${vanity.title}`);
    }
  }

  if (q.includes("lamp") || q.includes("light")) {
    const lamp = findProduct("lighting_decor");
    if (lamp && !hasVertical("lighting_decor")) {
      next.push(makeInstance(lamp, 24, 52, 0.92, 4));
      actions.push(`Placed ${lamp.title} for ambient balance`);
    }
  }

  if (q.includes("flip") || q.includes("mirror")) {
    for (const item of next) {
      item.flipX = !item.flipX;
    }
    actions.push("Mirrored staged items horizontally");
  }

  // Color/material tone instruction
  const colorMap: { keyword: string; name: string; hex: string }[] = [
    { keyword: "sage", name: "Sage Moss", hex: "#7C8B74" },
    { keyword: "charcoal", name: "Obsidian Charcoal", hex: "#2A2A28" },
    { keyword: "black", name: "Matte Onyx", hex: "#1B1B19" },
    { keyword: "terracotta", name: "Terracotta Clay", hex: "#A45B3E" },
    { keyword: "cream", name: "Warm Boucle Cream", hex: "#EAE4D8" },
    { keyword: "walnut", name: "Dark Walnut", hex: "#5A3D28" },
  ];
  for (const tone of colorMap) {
    if (q.includes(tone.keyword)) {
      for (const item of next) {
        if (item.vertical === "furniture" || item.vertical === "flooring_rugs") {
          item.variantName = tone.name;
          item.colorHex = tone.hex;
        }
      }
      actions.push(`Updated room palette to ${tone.name}`);
      break;
    }
  }

  if (actions.length === 0) {
    const rug = findProduct("flooring_rugs");
    if (rug) {
      next.unshift(makeInstance(rug, 50, 74, 1.3, 1));
      actions.push(`Layered ${rug.title} to anchor the composition`);
    } else {
      actions.push("Analyzed room layout — try asking to add a rug, plant, painting, vanity, or change color to sage.");
    }
  }

  return {
    summary: actions.join(" · "),
    provider: "spatial_rules",
    items: next,
    actionsTaken: actions,
  };
}
