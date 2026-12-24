import { getEnv } from "@/lib/env";
import { mockDemoProvider } from "./mock-demo";
import { photoVtonProvider } from "./photo-vton";
import { realtimeStreamProvider } from "./realtime-stream";
import type { TryOnProvider } from "./types";

export function getTryOnProvider(): TryOnProvider {
  const mode = getEnv().TRYON_PROVIDER;
  if (mode === "photo_vton") return photoVtonProvider;
  if (mode === "realtime_stream") return realtimeStreamProvider;
  return mockDemoProvider;
}

export type { TryOnProvider, TryOnRenderInput, TryOnRenderResult, TryOnProviderId } from "./types";
