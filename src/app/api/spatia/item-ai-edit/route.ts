import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

const editSchema = z.object({
  prompt: z.string().min(2).max(400),
  itemTitle: z.string().default("Item"),
  xPct: z.number().optional().default(50),
});

interface AiItemPatch {
  hueDeg?: number;
  saturationPct?: number;
  brightnessPct?: number;
  contrastPct?: number;
  rotateYDeg?: number;
  rotateXDeg?: number;
  skewYDeg?: number;
  blendMode?: "normal" | "multiply" | "soft-light" | "overlay";
  shadowPct?: number;
  variantName?: string;
  colorHex?: string;
  explanation: string;
  provider: "gemini_api" | "xai_grok" | "spatial_rules";
}

function deterministicItemEdit(prompt: string, xPct: number): AiItemPatch {
  const q = prompt.toLowerCase();
  const patch: AiItemPatch = {
    explanation: "",
    provider: "spatial_rules",
  };
  const notes: string[] = [];

  // Wall & Floor perspective snapping
  if (q.includes("right wall") || q.includes("right side") || (q.includes("snap") && q.includes("right"))) {
    patch.rotateYDeg = -34;
    patch.skewYDeg = 8;
    patch.rotateXDeg = 0;
    notes.push("Snapped to right-hand wall perspective (-34° Y, +8° skew)");
  } else if (q.includes("left wall") || q.includes("left side") || (q.includes("snap") && q.includes("left"))) {
    patch.rotateYDeg = 34;
    patch.skewYDeg = -8;
    patch.rotateXDeg = 0;
    notes.push("Snapped to left-hand wall perspective (+34° Y, -8° skew)");
  } else if (q.includes("back wall") || q.includes("straight") || q.includes("flat wall")) {
    patch.rotateYDeg = 0;
    patch.rotateXDeg = 0;
    patch.skewYDeg = 0;
    notes.push("Aligned flat to back wall");
  } else if (q.includes("floor") || q.includes("rug")) {
    patch.rotateXDeg = 32;
    patch.rotateYDeg = 0;
    patch.skewYDeg = 0;
    patch.blendMode = "multiply";
    notes.push("Snapped flat to floor perspective (multiply blend)");
  } else if (q.includes("snap") || q.includes("angle") || q.includes("wall")) {
    // Auto-detect wall by horizontal position in the room
    if (xPct < 33) {
      patch.rotateYDeg = 32;
      patch.skewYDeg = -7;
      notes.push("Auto-snapped to left wall based on position");
    } else if (xPct > 67) {
      patch.rotateYDeg = -32;
      patch.skewYDeg = 7;
      notes.push("Auto-snapped to right wall based on position");
    } else {
      patch.rotateYDeg = 0;
      patch.skewYDeg = 0;
      notes.push("Auto-aligned flush with back wall");
    }
  }

  // Color & material texture transforms
  if (q.includes("sage") || q.includes("olive") || q.includes("green")) {
    patch.hueDeg = 68;
    patch.saturationPct = 115;
    patch.brightnessPct = 96;
    patch.variantName = "Sage Green";
    patch.colorHex = "#7C8B74";
    notes.push("Tinted to sage green finish");
  } else if (q.includes("navy") || q.includes("blue")) {
    patch.hueDeg = 185;
    patch.saturationPct = 125;
    patch.brightnessPct = 86;
    patch.variantName = "Nordic Navy";
    patch.colorHex = "#34465C";
    notes.push("Tinted to Nordic navy tone");
  } else if (q.includes("terracotta") || q.includes("rust") || q.includes("warm")) {
    patch.hueDeg = -18;
    patch.saturationPct = 145;
    patch.brightnessPct = 96;
    patch.variantName = "Terracotta";
    patch.colorHex = "#A45B3E";
    notes.push("Shifted to warm terracotta palette");
  } else if (q.includes("walnut") || q.includes("dark wood") || q.includes("espresso")) {
    patch.brightnessPct = 72;
    patch.contrastPct = 118;
    patch.saturationPct = 115;
    patch.variantName = "Dark Walnut";
    patch.colorHex = "#5A3D28";
    notes.push("Deepened to dark walnut wood finish");
  } else if (q.includes("black") || q.includes("charcoal") || q.includes("onyx")) {
    patch.brightnessPct = 62;
    patch.contrastPct = 122;
    patch.saturationPct = 18;
    patch.variantName = "Matte Onyx";
    patch.colorHex = "#242422";
    notes.push("Converted to matte charcoal / onyx finish");
  } else if (q.includes("bright") || q.includes("light") || q.includes("ivory") || q.includes("white")) {
    patch.brightnessPct = 116;
    patch.contrastPct = 96;
    patch.saturationPct = 55;
    patch.variantName = "Warm Ivory";
    patch.colorHex = "#EFECE4";
    notes.push("Lightened to warm ivory daylight tone");
  }

  if (q.includes("matte") || q.includes("velvet") || q.includes("soft")) {
    patch.contrastPct = patch.contrastPct ?? 92;
    patch.shadowPct = 55;
    notes.push("Softened velvet/matte shading");
  } else if (q.includes("gloss") || q.includes("crisp") || q.includes("luxury")) {
    patch.contrastPct = patch.contrastPct ?? 116;
    patch.shadowPct = 78;
    notes.push("Boosted contrast & architectural shadow");
  }

  if (q.includes("reset")) {
    return {
      hueDeg: 0,
      saturationPct: 100,
      brightnessPct: 100,
      contrastPct: 100,
      rotateXDeg: 0,
      rotateYDeg: 0,
      skewYDeg: 0,
      blendMode: "normal",
      shadowPct: 60,
      explanation: "Reset item color, texture, and wall perspective.",
      provider: "spatial_rules",
    };
  }

  patch.explanation =
    notes.length > 0
      ? notes.join(" · ")
      : 'Applied balanced daylight match. Try: "snap right wall", "sage green", "dark walnut", or "matte black".';
  return patch;
}

export async function POST(request: NextRequest) {
  const parsed = editSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide an AI instruction." }, { status: 400 });
  }

  // Optional live Google AI Studio (Gemini) JSON parameter planner
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const sys = `You are a spatial AR Photoshop assistant. Convert the user's request for "${parsed.data.itemTitle}" (xPct=${parsed.data.xPct}) into ONLY valid JSON with optional numeric fields: hueDeg (-180..180), saturationPct (0..200), brightnessPct (50..160), contrastPct (60..160), rotateXDeg (-45..45), rotateYDeg (-50..50), skewYDeg (-25..25), shadowPct (0..100), blendMode ("normal"|"multiply"|"soft-light"|"overlay"), variantName (string), explanation (short string).`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${sys}\nRequest: ${parsed.data.prompt}` }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const json = JSON.parse(raw) as AiItemPatch;
          return NextResponse.json({ ...json, provider: "gemini_api" });
        }
      }
    } catch {
      // Fall back cleanly to deterministic spatial engine
    }
  }

  return NextResponse.json(deterministicItemEdit(parsed.data.prompt, parsed.data.xPct));
}
