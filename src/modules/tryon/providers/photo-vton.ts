import { mockDemoProvider } from "./mock-demo";
import type { TryOnProvider, TryOnRenderInput, TryOnRenderResult } from "./types";

/**
 * Production HTTP adapter ready for Fal.ai / FASHN / IDM-VTON virtual try-on endpoints.
 * Falls back cleanly to MockDemoProvider when VTON_API_URL or VTON_API_KEY are absent.
 */
export const photoVtonProvider: TryOnProvider = {
  id: "photo_vton",
  async render(input: TryOnRenderInput): Promise<TryOnRenderResult> {
    const apiUrl = process.env.VTON_API_URL;
    const apiKey = process.env.VTON_API_KEY;
    if (!apiUrl || !apiKey || !input.shopperFrameDataUrl) {
      const fallback = await mockDemoProvider.render(input);
      return {
        ...fallback,
        notice: "PhotoVtonProvider credentials not configured — showing reference preview.",
      };
    }

    const start = Date.now();
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        human_image: input.shopperFrameDataUrl,
        garment_image: input.referenceImageUrl,
        category: input.category,
        prompt: input.prompt,
      }),
    });

    if (!res.ok) {
      throw new Error(`PhotoVtonProvider failed with HTTP ${res.status}`);
    }
    const data = (await res.json()) as { image_url?: string; output_url?: string };
    const outputUrl = data.image_url || data.output_url;
    if (!outputUrl) {
      throw new Error("PhotoVtonProvider returned no output image URL.");
    }

    return {
      provider: "photo_vton",
      outputImageUrl: outputUrl,
      latencyMs: Date.now() - start,
      isLiveRender: true,
    };
  },
};
