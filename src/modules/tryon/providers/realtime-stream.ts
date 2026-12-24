import { mockDemoProvider } from "./mock-demo";
import type { TryOnProvider, TryOnRenderInput, TryOnRenderResult } from "./types";

/**
 * WebRTC / LiveKit streaming worker stub for future 30fps live try-on streaming.
 * Swap TRYON_PROVIDER=realtime_stream once GPU workers are provisioned without frontend edits.
 */
export const realtimeStreamProvider: TryOnProvider = {
  id: "realtime_stream",
  async render(input: TryOnRenderInput): Promise<TryOnRenderResult> {
    const fallback = await mockDemoProvider.render(input);
    return {
      ...fallback,
      provider: "realtime_stream",
      notice: "RealtimeStreamProvider (WebRTC) stub active — awaiting LiveKit worker URL.",
    };
  },
};
