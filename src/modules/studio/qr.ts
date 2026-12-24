import QRCode from "qrcode";

export interface BrandedQrOptions {
  url: string;
  brandInitials: string;
  darkColor?: string;
}

/**
 * Generates a real scannable SVG QR code (error correction level H so the center logo never breaks scanning).
 */
export async function generateBrandedQrSvg({
  url,
  brandInitials,
  darkColor = "#111110",
}: BrandedQrOptions): Promise<string> {
  const rawSvg = await QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 2,
    width: 320,
    color: {
      dark: darkColor,
      light: "#FFFFFF",
    },
  });

  const badge = brandInitials.slice(0, 2).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const overlay = `<g transform="translate(132,132)">
    <rect x="0" y="0" width="56" height="56" rx="8" fill="#FFFFFF"/>
    <rect x="5" y="5" width="46" height="46" rx="5" fill="${darkColor}"/>
    <text x="28" y="34" text-anchor="middle" fill="#F7F6F2" font-family="Inter, sans-serif" font-size="18" font-weight="700" letter-spacing="1">${badge || "V"}</text>
  </g></svg>`;

  return rawSvg.replace("</svg>", overlay);
}

export function buildEmbedSnippet(appOrigin: string, sceneSlug: string): string {
  const origin = appOrigin.replace(/\/$/, "");
  return `<script src="${origin}/embed.js" data-scene="${sceneSlug}" data-allow="camera; microphone" defer></script>`;
}
