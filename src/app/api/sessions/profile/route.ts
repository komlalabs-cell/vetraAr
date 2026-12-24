import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { getStore } from "@/lib/store";
import { getSessionFromRequest } from "@/modules/auth/session";

const PROFILE_COOKIE = "vetra_shopper_profile";

const profileSchema = z.object({
  email: z.string().email().or(z.literal("")),
  phone: z.string().max(24),
  preferredFormat: z.enum(["pdf", "jpeg", "both"]).default("both"),
  deliveryChannel: z.enum(["whatsapp", "email", "both"]).default("both"),
  autoSendOnComplete: z.boolean().default(true),
  consentAccepted: z.literal(true),
});

export async function GET() {
  const store = getStore();
  const cookieStore = await cookies();
  const profileId = cookieStore.get(PROFILE_COOKIE)?.value;
  if (!profileId) {
    return NextResponse.json({ profile: null });
  }
  const profile = store.sessionProfiles.find((p) => p.id === profileId) ?? null;
  return NextResponse.json({ profile });
}

export async function POST(request: NextRequest) {
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid email or WhatsApp phone number and accept consent." },
      { status: 400 }
    );
  }

  const cleanEmail = parsed.data.email.trim().toLowerCase();
  const cleanPhone = parsed.data.phone.trim();
  if (!cleanEmail && cleanPhone.replace(/\D/g, "").length < 8) {
    return NextResponse.json(
      { error: "Provide at least an email address or a valid WhatsApp phone number." },
      { status: 400 }
    );
  }

  const store = getStore();
  const authSession = await getSessionFromRequest();
  const cookieStore = await cookies();
  const existingId = cookieStore.get(PROFILE_COOKIE)?.value;
  const now = new Date().toISOString();

  let profile = existingId
    ? store.sessionProfiles.find((p) => p.id === existingId)
    : undefined;

  if (!profile) {
    profile = {
      id: `prof-${crypto.randomUUID().slice(0, 8)}`,
      userId: authSession?.userId ?? null,
      email: cleanEmail,
      phone: cleanPhone,
      preferredFormat: parsed.data.preferredFormat,
      deliveryChannel: parsed.data.deliveryChannel,
      autoSendOnComplete: parsed.data.autoSendOnComplete,
      consentAcceptedAt: now,
      updatedAt: now,
    };
    store.sessionProfiles.push(profile);
  } else {
    profile.email = cleanEmail;
    profile.phone = cleanPhone;
    profile.preferredFormat = parsed.data.preferredFormat;
    profile.deliveryChannel = parsed.data.deliveryChannel;
    profile.autoSendOnComplete = parsed.data.autoSendOnComplete;
    profile.consentAcceptedAt = now;
    profile.updatedAt = now;
  }

  logger.info("Shopper session profile saved", {
    profileId: profile.id,
    email: profile.email,
    phone: profile.phone,
    deliveryChannel: profile.deliveryChannel,
    preferredFormat: profile.preferredFormat,
  });

  const res = NextResponse.json({ ok: true, profile });
  res.cookies.set(PROFILE_COOKIE, profile.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
