import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";
import { verifyOtpHash } from "@/modules/auth/crypto";
import { attachSessionCookie } from "@/modules/auth/session";

const verifySchema = z.object({
  identifier: z.string().min(5).max(160),
  code: z.string().regex(/^\d{6}$/),
});

export async function POST(request: NextRequest) {
  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid 6-digit OTP code." }, { status: 400 });
  }

  const identifier = parsed.data.identifier.trim().toLowerCase();
  const store = getStore();
  const challenge = store.otpChallenges.find((c) => c.identifier === identifier && !c.consumed);
  if (!challenge) {
    return NextResponse.json({ error: "No active OTP challenge found. Request a new code." }, { status: 404 });
  }
  if (Date.now() > challenge.expiresAt) {
    challenge.consumed = true;
    return NextResponse.json({ error: "OTP expired (5-minute limit). Request a new code." }, { status: 410 });
  }
  if (challenge.attempts >= 5) {
    challenge.consumed = true;
    return NextResponse.json({ error: "Too many invalid attempts. Request a new code." }, { status: 429 });
  }

  challenge.attempts += 1;
  if (!verifyOtpHash(identifier, parsed.data.code, challenge.otpHash)) {
    return NextResponse.json({ error: "Incorrect OTP code." }, { status: 422 });
  }

  challenge.consumed = true;
  let user = store.users.find(
    (u) => u.email?.toLowerCase() === identifier || u.phone === identifier
  );
  const defaultTenant = store.tenants[0];
  if (!user) {
    user = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      email: challenge.channel === "email" ? identifier : null,
      phone: challenge.channel === "phone" ? identifier : null,
      username: null,
      fullName: "Vetra Shopper",
      passwordHash: null,
      oauthProvider: null,
      isSuperAdmin: false,
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    store.memberships.push({
      tenantId: defaultTenant.id,
      userId: user.id,
      role: "shopper",
      active: true,
    });
  }

  const membership = store.memberships.find((m) => m.userId === user.id && m.active);
  const tenant = store.tenants.find((t) => t.id === membership?.tenantId) ?? defaultTenant;
  const session = {
    userId: user.id,
    fullName: user.fullName,
    email: user.email,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    role: membership?.role ?? "shopper",
    isSuperAdmin: user.isSuperAdmin,
  };

  const res = NextResponse.json({ ok: true, session });
  attachSessionCookie(res, session);
  return res;
}
