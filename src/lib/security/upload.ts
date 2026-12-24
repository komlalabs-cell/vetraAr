export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

export type DetectedMediaType = "image/jpeg" | "image/png" | "image/webp" | "video/mp4";

export interface UploadValidationResult {
  ok: boolean;
  mediaType?: DetectedMediaType;
  extension?: "jpg" | "png" | "webp" | "mp4";
  error?: string;
}

export function detectMagicBytes(buffer: Uint8Array): DetectedMediaType | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  // MP4: ....ftyp at bytes 4..7
  if (
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  ) {
    return "video/mp4";
  }

  return null;
}

export function validateUploadBuffer(
  buffer: Uint8Array,
  declaredKind: "image" | "video"
): UploadValidationResult {
  const maxBytes = declaredKind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  if (buffer.byteLength === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }
  if (buffer.byteLength > maxBytes) {
    return {
      ok: false,
      error:
        declaredKind === "image"
          ? "Image exceeds 5 MB limit."
          : "Video exceeds 100 MB limit.",
    };
  }

  const detected = detectMagicBytes(buffer);
  if (!detected) {
    return {
      ok: false,
      error: "Invalid file signature. Only JPG, PNG, WebP, and MP4 are permitted.",
    };
  }

  if (declaredKind === "image" && !detected.startsWith("image/")) {
    return { ok: false, error: "Expected an image file (JPG, PNG, or WebP)." };
  }
  if (declaredKind === "video" && detected !== "video/mp4") {
    return { ok: false, error: "Expected an MP4 video file." };
  }

  const extMap: Record<DetectedMediaType, "jpg" | "png" | "webp" | "mp4"> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "video/mp4": "mp4",
  };

  return { ok: true, mediaType: detected, extension: extMap[detected] };
}
