import { NextResponse, type NextRequest } from "next/server";

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https:",
  "frame-ancestors 'self' https:",
].join("; ");

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Embed SDK / try-on viewer allows camera inside authorized store iframes
  const isEmbeddable =
    request.nextUrl.pathname.startsWith("/try/") ||
    request.nextUrl.pathname === "/embed.js";

  response.headers.set("Content-Security-Policy", CSP);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );
  response.headers.set(
    "Permissions-Policy",
    "camera=(self), microphone=(self), geolocation=(self)"
  );

  if (!isEmbeddable) {
    response.headers.set("X-Frame-Options", "SAMEORIGIN");
  } else {
    response.headers.delete("X-Frame-Options");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest|demo/).*)"],
};
