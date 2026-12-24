import { NextResponse, type NextRequest } from "next/server";
import { validateUploadBuffer } from "@/lib/security/upload";
import { requireAuth } from "@/modules/auth/guard";

export async function POST(request: NextRequest) {
  const auth = await requireAuth(["store_owner", "store_staff", "super_admin"]);
  if (!auth.ok) return auth.response;

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  const kind = formData?.get("kind") === "video" ? "video" : "image";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file upload." }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = validateUploadBuffer(bytes, kind);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 415 });
  }

  return NextResponse.json({
    ok: true,
    mediaType: result.mediaType,
    extension: result.extension,
    sizeBytes: bytes.byteLength,
  });
}
