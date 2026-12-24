import { NextResponse } from "next/server";
import { getEnv, getPersistenceMode } from "@/lib/env";

export async function GET() {
  const env = getEnv();
  return NextResponse.json(
    {
      status: "ok",
      service: "vetra",
      persistence: getPersistenceMode(),
      tryonProvider: env.TRYON_PROVIDER,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
