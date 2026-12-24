import { NextResponse, type NextRequest } from "next/server";
import { getStore } from "@/lib/store";
import { attachSessionCookie } from "@/modules/auth/session";

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

  if (clientId) {
    const redirectUri = `${appUrl}/api/auth/oauth/google/callback`;
    const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "openid email profile");
    authUrl.searchParams.set("prompt", "select_account");
    return NextResponse.redirect(authUrl.toString());
  }

  // Sandbox mode without GOOGLE_CLIENT_ID: sign in demo Google shopper clearly labeled
  if (request.nextUrl.searchParams.get("demo") === "1") {
    const store = getStore();
    const shopper = store.users.find((u) => u.id === "user-shopper") ?? store.users[0];
    const tenant = store.tenants[0];
    const res = NextResponse.redirect(`${appUrl}/studio`);
    attachSessionCookie(res, {
      userId: shopper.id,
      fullName: shopper.fullName,
      email: shopper.email,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      role: "store_owner",
      isSuperAdmin: false,
    });
    return res;
  }

  return NextResponse.json(
    {
      error: "Google OAuth is not configured yet (set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET).",
    },
    { status: 501 }
  );
}
