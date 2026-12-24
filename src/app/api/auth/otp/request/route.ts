import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getStore } from "@/lib/store";
import { generateNumericOtp, hashOtp, maskIdentifier } from "@/modules/auth/crypto";

const otpRequestSchema = z.object({
  identifier: z.string().min(5).max(160),
  channel: z.enum(["email", "phone"]).default("email"),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const parsed = otpRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email or phone number." }, { status: 400 });
  }

  const identifier = parsed.data.identifier.trim().toLowerCase();
  const rl = checkRateLimit(`otp:${ip}:${identifier}`, 5, 5 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "OTP rate limit reached. Wait before requesting another code." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const otp = generateNumericOtp(6);
  const store = getStore();
  store.otpChallenges = store.otpChallenges.filter((c) => c.identifier !== identifier);
  store.otpChallenges.push({
    identifier,
    channel: parsed.data.channel,
    otpHash: hashOtp(identifier, otp),
    attempts: 0,
    expiresAt: Date.now() + 5 * 60_000,
    consumed: false,
  });

  logger.info("OTP challenge issued", {
    channel: parsed.data.channel,
    identifier,
  });

  return NextResponse.json({
    ok: true,
    expiresInSec: 300,
    maskedDestination: maskIdentifier(identifier),
    // Returned strictly when running without external SMTP/SMS in sandbox preview
    sandboxOtpPreview: process.env.DATABASE_URL ? undefined : otp,
  });
}
