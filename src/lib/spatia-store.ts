import type { SavedRoomRecord, SpatiaProduct } from "@/modules/catalog/spatia-types";

export interface SpatiaState {
  products: SpatiaProduct[];
  savedRooms: SavedRoomRecord[];
}

function seedSpatia(): SpatiaState {
  const products: SpatiaProduct[] = [
    {
      id: "sp-chair-01",
      tenantId: "11111111-1111-4111-8111-111111111111",
      vertical: "furniture",
      sku: "SP-FUR-001",
      title: "Kanso Boucle Lounge Chair",
      description: "Sculptural low-slung armchair with solid white oak tapered legs.",
      placementSurface: "floor",
      assetType: "2d_cutout",
      modelGlbUrl: null,
      modelUsdzUrl: null,
      imageUrl: "/spatia/armchair.jpg",
      lengthCm: 84,
      widthCm: 82,
      heightCm: 76,
      basePriceMinor: 3890000,
      stockQty: 14,
      variants: [
        { id: "v-cream", name: "Warm Cream", colorHex: "#EAE4D8", materialType: "Boucle", priceDeltaMinor: 0 },
        { id: "v-sage", name: "Sage Moss", colorHex: "#7C8B74", materialType: "Boucle", priceDeltaMinor: 150000 },
        { id: "v-charcoal", name: "Charcoal", colorHex: "#2A2A28", materialType: "Wool Weave", priceDeltaMinor: 200000 },
      ],
    },
    {
      id: "sp-rug-01",
      tenantId: "11111111-1111-4111-8111-111111111111",
      vertical: "flooring_rugs",
      sku: "SP-RUG-012",
      title: "Hand-Woven Oatmeal Area Rug",
      description: "Textured New Zealand wool geometric relief rug for living rooms.",
      placementSurface: "floor",
      assetType: "2d_cutout",
      modelGlbUrl: null,
      modelUsdzUrl: null,
      imageUrl: "/spatia/rug.jpg",
      lengthCm: 240,
      widthCm: 170,
      heightCm: 2,
      basePriceMinor: 1640000,
      stockQty: 22,
      variants: [
        { id: "v-oat", name: "Oatmeal", colorHex: "#DDD4C4", materialType: "Wool", priceDeltaMinor: 0 },
        { id: "v-sand", name: "Sand Jute", colorHex: "#C4AF92", materialType: "Jute Blend", priceDeltaMinor: -200000 },
      ],
    },
    {
      id: "sp-vanity-01",
      tenantId: "11111111-1111-4111-8111-111111111111",
      vertical: "sanitary",
      sku: "SP-SAN-004",
      title: "Fluted Oak Stone Vanity",
      description: "Wall-mounted matte stone basin with brushed brass faucet assembly.",
      placementSurface: "wall",
      assetType: "2d_cutout",
      modelGlbUrl: null,
      modelUsdzUrl: null,
      imageUrl: "/spatia/vanity.jpg",
      lengthCm: 120,
      widthCm: 52,
      heightCm: 64,
      basePriceMinor: 5490000,
      stockQty: 8,
      variants: [
        { id: "v-stone", name: "Warm Stone + Brass", colorHex: "#D6CFC3", materialType: "Composite Stone", priceDeltaMinor: 0 },
        { id: "v-walnut", name: "Walnut + Matte Black", colorHex: "#5A3D28", materialType: "Fluted Walnut", priceDeltaMinor: 400000 },
      ],
    },
    {
      id: "sp-art-01",
      tenantId: "11111111-1111-4111-8111-111111111111",
      vertical: "art_crafts",
      sku: "SP-ART-019",
      title: "Ochre Horizon Framed Canvas",
      description: "Minimalist Japandi abstract relief painting in natural oak frame.",
      placementSurface: "wall",
      assetType: "2d_cutout",
      modelGlbUrl: null,
      modelUsdzUrl: null,
      imageUrl: "/spatia/wall-art.jpg",
      lengthCm: 110,
      widthCm: 5,
      heightCm: 80,
      basePriceMinor: 1190000,
      stockQty: 16,
      variants: [
        { id: "v-oak", name: "Natural Oak Frame", colorHex: "#C49A6C", materialType: "Canvas", priceDeltaMinor: 0 },
        { id: "v-onyx", name: "Matte Onyx Frame", colorHex: "#181817", materialType: "Canvas", priceDeltaMinor: 100000 },
      ],
    },
    {
      id: "sp-plant-01",
      tenantId: "11111111-1111-4111-8111-111111111111",
      vertical: "nursery",
      sku: "SP-NUR-007",
      title: "Sculpted Olive Tree & Ceramic Pot",
      description: "Indoor olive tree in hand-thrown matte sandstone planter.",
      placementSurface: "floor",
      assetType: "2d_cutout",
      modelGlbUrl: null,
      modelUsdzUrl: null,
      imageUrl: "/spatia/plant.jpg",
      lengthCm: 55,
      widthCm: 55,
      heightCm: 145,
      basePriceMinor: 780000,
      stockQty: 25,
      variants: [
        { id: "v-sand-pot", name: "Sandstone Pot", colorHex: "#D8CEBE", materialType: "Ceramic", priceDeltaMinor: 0 },
        { id: "v-clay-pot", name: "Terracotta Pot", colorHex: "#A45B3E", materialType: "Terracotta", priceDeltaMinor: 50000 },
      ],
    },
    {
      id: "sp-lamp-01",
      tenantId: "11111111-1111-4111-8111-111111111111",
      vertical: "lighting_decor",
      sku: "SP-LGT-003",
      title: "Minimalist Paper Floor Lamp",
      description: "Diffused warm-glow architectural floor lantern for reading corners.",
      placementSurface: "floor",
      assetType: "2d_cutout",
      modelGlbUrl: null,
      modelUsdzUrl: null,
      imageUrl: "/spatia/armchair.jpg",
      lengthCm: 38,
      widthCm: 38,
      heightCm: 152,
      basePriceMinor: 940000,
      stockQty: 19,
      variants: [
        { id: "v-linen", name: "Warm Linen", colorHex: "#EFECE4", materialType: "Rice Paper", priceDeltaMinor: 0 },
        { id: "v-brass", name: "Brushed Brass Base", colorHex: "#B5935A", materialType: "Brass", priceDeltaMinor: 120000 },
      ],
    },
  ];

  return {
    products,
    savedRooms: [],
  };
}

const g = globalThis as typeof globalThis & { __spatiaState?: SpatiaState };

export function getSpatiaStore(): SpatiaState {
  if (!g.__spatiaState) g.__spatiaState = seedSpatia();
  return g.__spatiaState;
}
