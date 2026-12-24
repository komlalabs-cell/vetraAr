import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { SessionContext } from "@/lib/types";
import { signSessionToken, verifySessionToken } from "./crypto";

export const SESSION_COOKIE_NAME = "vetra_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7;

export function attachSessionCookie(response: NextResponse, session: SessionContext): void {
  const token = signSessionToken(session, SESSION_MAX_AGE_SEC);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionFromRequest(): Promise<SessionContext | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
