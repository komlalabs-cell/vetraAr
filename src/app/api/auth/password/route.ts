import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getStore } from "@/lib/store";
import { verifyPassword } from "@/modules/auth/crypto";
import { attachSessionCookie } from "@/modules/auth/session";

const loginSchema = z.object({
  identifier: z.string().min(3).max(160),
  password: z.string().min(1).max(200),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`login:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid credentials payload." }, { status: 400 });
  }

  const idLower = parsed.data.identifier.trim().toLowerCase();
  const store = getStore();
  const user = store.users.find(
    (u) =>
      u.email?.toLowerCase() === idLower ||
      u.username?.toLowerCase() === idLower ||
      u.phone === parsed.data.identifier.trim()
  );

  if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
    logger.warn("Failed password sign-in", { identifier: idLower });
    return NextResponse.json({ error: "Invalid email/username or password." }, { status: 401 });
  }

  const membership = store.memberships.find((m) => m.userId === user.id && m.active);
  const tenant = store.tenants.find((t) => t.id === membership?.tenantId) ?? store.tenants[0];
  const session = {
    userId: user.id,
    fullName: user.fullName,
    email: user.email,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    role: membership?.role ?? (user.isSuperAdmin ? "super_admin" : "shopper"),
    isSuperAdmin: user.isSuperAdmin,
  };

  logger.info("Password sign-in succeeded", { userId: user.id, role: session.role });
  const res = NextResponse.json({ ok: true, session });
  attachSessionCookie(res, session);
  return res;
}
