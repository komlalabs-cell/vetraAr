import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/store";
import { hashPassword, validatePasswordStrength } from "@/modules/auth/crypto";
import { attachSessionCookie } from "@/modules/auth/session";

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(10).max(200),
});

export async function POST(request: NextRequest) {
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid name, email, and password are required." }, { status: 400 });
  }

  const strength = validatePasswordStrength(parsed.data.password);
  if (!strength.ok) {
    return NextResponse.json({ error: strength.error }, { status: 400 });
  }

  const store = getStore();
  const emailLower = parsed.data.email.trim().toLowerCase();
  if (store.users.some((u) => u.email?.toLowerCase() === emailLower)) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const userId = `user-${crypto.randomUUID().slice(0, 8)}`;
  const tenant = store.tenants[0];
  store.users.push({
    id: userId,
    email: emailLower,
    phone: null,
    username: null,
    fullName: parsed.data.fullName.trim(),
    passwordHash: hashPassword(parsed.data.password),
    oauthProvider: null,
    isSuperAdmin: false,
    createdAt: new Date().toISOString(),
  });
  store.memberships.push({
    tenantId: tenant.id,
    userId,
    role: "shopper",
    active: true,
  });

  const session = {
    userId,
    fullName: parsed.data.fullName.trim(),
    email: emailLower,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    role: "shopper" as const,
    isSuperAdmin: false,
  };

  const res = NextResponse.json({ ok: true, session }, { status: 201 });
  attachSessionCookie(res, session);
  return res;
}
