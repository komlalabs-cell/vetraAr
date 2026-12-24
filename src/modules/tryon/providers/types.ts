import type { TryOnCategory } from "@/lib/types";

export type TryOnProviderId = "mock" | "photo_vton" | "realtime_stream";

export interface TryOnRenderInput {
  sessionId: string;
  sku: string;
  category: TryOnCategory;
  prompt: string;
  referenceImageUrl: string;
  shopperFrameDataUrl?: string;
}

export interface TryOnRenderResult {
  provider: TryOnProviderId;
  outputImageUrl: string;
  latencyMs: number;
  isLiveRender: boolean;
  notice?: string;
}

export interface TryOnProvider {
  readonly id: TryOnProviderId;
  render(input: TryOnRenderInput): Promise<TryOnRenderResult>;
}
