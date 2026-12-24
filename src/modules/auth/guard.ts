import { NextResponse } from "next/server";
import type { Role, SessionContext } from "@/lib/types";
import { getSessionFromRequest } from "./session";

export type GuardResult =
  | { ok: true; session: SessionContext }
  | { ok: false; response: NextResponse };

export async function requireAuth(allowedRoles?: Role[]): Promise<GuardResult> {
  const session = await getSessionFromRequest();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.role) && !session.isSuperAdmin) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Insufficient permissions for this action." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}

export function assertTenantAccess(
  session: SessionContext,
  targetTenantId: string
): NextResponse | null {
  if (session.isSuperAdmin || session.role === "super_admin") return null;
  if (session.tenantId !== targetTenantId) {
    return NextResponse.json(
      { error: "Cross-tenant access denied." },
      { status: 403 }
    );
  }
  return null;
}
