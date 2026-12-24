import { NextResponse } from "next/server";
import { getPersistenceMode } from "@/lib/env";
import { getSessionFromRequest } from "@/modules/auth/session";

export async function GET() {
  const session = await getSessionFromRequest();
  return NextResponse.json({
    authenticated: Boolean(session),
    session,
    persistence: getPersistenceMode(),
  });
}
