import crypto from "node:crypto";
import { getOtpPepper, getSessionSecret } from "@/lib/env";
import type { SessionContext } from "@/lib/types";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function validatePasswordStrength(password: string): { ok: boolean; error?: string } {
  if (password.length < 10) {
    return { ok: false, error: "Password must be at least 10 characters." };
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    return {
      ok: false,
      error: "Password must include uppercase, lowercase, and at least one number.",
    };
  }
  return { ok: true };
}

export function generateNumericOtp(digits = 4): string {
  const max = 10 ** digits;
  const val = crypto.randomInt(0, max);
  return String(val).padStart(digits, "0");
}

export function hashOtp(identifierOrOrderId: string, otp: string): string {
  const pepper = getOtpPepper();
  return crypto
    .createHmac("sha256", pepper)
    .update(`${identifierOrOrderId}:${otp}`)
    .digest("hex");
}

export function verifyOtpHash(
  identifierOrOrderId: string,
  submittedOtp: string,
  storedHash: string
): boolean {
  const candidate = Buffer.from(hashOtp(identifierOrOrderId, submittedOtp), "hex");
  const expected = Buffer.from(storedHash, "hex");
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function maskIdentifier(identifier: string): string {
  if (identifier.includes("@")) {
    const [local, domain] = identifier.split("@");
    return `${local.slice(0, 1)}***@${domain}`;
  }
  const digits = identifier.replace(/\D/g, "");
  return digits.length >= 4 ? `••••• ${digits.slice(-4)}` : "••••";
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64").toString("utf8");
}

interface SignedPayload extends SessionContext {
  exp: number;
  iat: number;
}

export function signSessionToken(session: SessionContext, ttlSeconds = 60 * 60 * 24 * 7): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SignedPayload = {
    ...session,
    iat: now,
    exp: now + ttlSeconds,
  };
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(body)
    .digest();
  return `${body}.${base64UrlEncode(sig)}`;
}

export function verifySessionToken(token: string): SessionContext | null {
  try {
    const dot = token.indexOf(".");
    if (dot <= 0) return null;
    const body = token.slice(0, dot);
    const sigPart = token.slice(dot + 1);
    const expectedSig = base64UrlEncode(
      crypto.createHmac("sha256", getSessionSecret()).update(body).digest()
    );
    const a = Buffer.from(sigPart);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const payload = JSON.parse(base64UrlDecode(body)) as SignedPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;

    return {
      userId: payload.userId,
      fullName: payload.fullName,
      email: payload.email,
      tenantId: payload.tenantId,
      tenantSlug: payload.tenantSlug,
      role: payload.role,
      isSuperAdmin: payload.isSuperAdmin,
    };
  } catch {
    return null;
  }
}
