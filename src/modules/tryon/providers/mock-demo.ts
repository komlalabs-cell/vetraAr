import type { TryOnProvider, TryOnRenderInput, TryOnRenderResult } from "./types";

/**
 * Instant local preview provider — zero API spend for demos, QA, and sandbox deployments.
 */
export const mockDemoProvider: TryOnProvider = {
  id: "mock",
  async render(input: TryOnRenderInput): Promise<TryOnRenderResult> {
    const start = Date.now();
    return {
      provider: "mock",
      outputImageUrl: input.referenceImageUrl,
      latencyMs: Math.max(12, Date.now() - start),
      isLiveRender: false,
      notice: "MockDemoProvider preview active (no GPU/API spend).",
    };
  },
};
