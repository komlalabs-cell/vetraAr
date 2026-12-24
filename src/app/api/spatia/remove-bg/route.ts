import { NextResponse, type NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { removeBackgroundAuto } from "@/modules/catalog/bg-removal";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let inputBuffer: Buffer | null = null;
    let tolerance = 32;

    if (contentType.includes("multipart/form-data")) {
      const fd = await request.formData();
      const file = fd.get("file");
      const tolRaw = Number(fd.get("tolerance") ?? 32);
      if (Number.isFinite(tolRaw)) tolerance = tolRaw;
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Missing image file." }, { status: 400 });
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json({ error: "Image exceeds 10 MB limit." }, { status: 413 });
      }
      inputBuffer = Buffer.from(await file.arrayBuffer());
    } else {
      const body = (await request.json().catch(() => null)) as {
        dataUrl?: string;
        tolerance?: number;
      } | null;
      if (!body?.dataUrl || !body.dataUrl.startsWith("data:image/")) {
        return NextResponse.json(
          { error: "Provide a valid image file or data URL." },
          { status: 400 }
        );
      }
      if (typeof body.tolerance === "number") tolerance = body.tolerance;
      const base64 = body.dataUrl.split(",")[1];
      if (!base64) {
        return NextResponse.json({ error: "Malformed base64 image data." }, { status: 400 });
      }
      inputBuffer = Buffer.from(base64, "base64");
      if (inputBuffer.byteLength > MAX_BYTES) {
        return NextResponse.json({ error: "Image exceeds 10 MB limit." }, { status: 413 });
      }
    }

    const result = await removeBackgroundAuto(inputBuffer, tolerance);
    logger.info("Spatia background removal completed", {
      provider: result.provider,
      width: result.width,
      height: result.height,
    });

    return NextResponse.json({
      cutoutDataUrl: result.dataUrl,
      width: result.width,
      height: result.height,
      provider: result.provider,
      notice: result.notice,
    });
  } catch (err) {
    logger.error("Spatia background removal failed", {
      message: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      { error: "Could not process image. Upload a valid JPG, PNG, or WebP." },
      { status: 422 }
    );
  }
}
