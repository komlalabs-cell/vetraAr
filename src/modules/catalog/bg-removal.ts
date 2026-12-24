import sharp from "sharp";

export interface BgRemovalOutput {
  buffer: Buffer;
  dataUrl: string;
  width: number;
  height: number;
  provider: "remove_bg_api" | "sharp_floodfill" | "sharp_chromakey";
  notice: string;
}

/**
 * Removes background from any uploaded/pasted/dropped image using `sharp`.
 * - For high-saturation uniform chroma backgrounds (blue/green/magenta), removes globally (ideal for foliage/branches).
 * - For neutral white/stone/gray studio photos (Pinterest, IKEA, screenshots), uses edge-seeded BFS flood-fill
 *   so interior whites/creams inside furniture or art frames stay intact.
 */
export async function removeBackgroundWithSharp(
  inputBuffer: Buffer,
  options: { tolerance?: number; feather?: number; globalKey?: boolean } = {}
): Promise<BgRemovalOutput> {
  const tolerance = Math.max(8, Math.min(120, options.tolerance ?? 30));
  const feather = Math.max(4, Math.min(40, options.feather ?? 16));

  const { data, info } = await sharp(inputBuffer)
    .rotate() // Respect EXIF orientation from phone photos
    .resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const out = Buffer.from(data);

  // Sample average RGB across all 4 corners (4x4 patches)
  const corners = [
    [1, 1],
    [Math.max(0, width - 5), 1],
    [1, Math.max(0, height - 5)],
    [Math.max(0, width - 5), Math.max(0, height - 5)],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  for (const [cx, cy] of corners) {
    for (let dy = 0; dy < 4; dy++) {
      for (let dx = 0; dx < 4; dx++) {
        const x = Math.min(width - 1, cx + dx);
        const y = Math.min(height - 1, cy + dy);
        const idx = (y * width + x) * channels;
        sumR += out[idx];
        sumG += out[idx + 1];
        sumB += out[idx + 2];
        count += 1;
      }
    }
  }
  const bgR = sumR / Math.max(1, count);
  const bgG = sumG / Math.max(1, count);
  const bgB = sumB / Math.max(1, count);

  const maxC = Math.max(bgR, bgG, bgB);
  const minC = Math.min(bgR, bgG, bgB);
  const isChromaBg = Boolean(options.globalKey) || maxC - minC > 95;

  const dist = (idx: number) => {
    const dr = out[idx] - bgR;
    const dg = out[idx + 1] - bgG;
    const db = out[idx + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  if (isChromaBg) {
    const isBlueBg = bgB > bgR + 40 && bgB > bgG + 30;
    const effectiveTol = Math.max(tolerance, 58);
    for (let p = 0; p < width * height; p++) {
      const idx = p * channels;
      const d = dist(idx);
      const blueDominance = isBlueBg ? out[idx + 2] - Math.max(out[idx], out[idx + 1]) : 0;
      if (d <= effectiveTol || (isBlueBg && blueDominance > 42)) {
        out[idx + 3] = 0;
      } else if (d <= effectiveTol + feather * 2.2 || (isBlueBg && blueDominance > 14)) {
        const alphaByDist = Math.max(0, Math.min(1, (d - effectiveTol) / (feather * 2.2)));
        const alphaByBlue = isBlueBg
          ? Math.max(0, Math.min(1, 1 - (blueDominance - 14) / 28))
          : 1;
        out[idx + 3] = Math.round(out[idx + 3] * Math.min(alphaByDist, alphaByBlue));
        // Gentle blue despill so edges stay crisp on warm stone walls
        if (isBlueBg && out[idx + 2] > Math.max(out[idx], out[idx + 1])) {
          out[idx + 2] = Math.round(Math.max(out[idx], out[idx + 1]));
        }
      }
    }
  } else {
    // Edge-seeded BFS flood-fill for natural studio / Pinterest screenshots
    const visited = new Uint8Array(width * height);
    const bgMask = new Uint8Array(width * height);
    const queue = new Int32Array(width * height * 2);
    let head = 0;
    let tail = 0;

    const pushIfBg = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= width || y >= height) return;
      const p = y * width + x;
      if (visited[p]) return;
      const idx = p * channels;
      if (dist(idx) <= tolerance) {
        visited[p] = 1;
        bgMask[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < width; x++) {
      pushIfBg(x, 0);
      pushIfBg(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
      pushIfBg(0, y);
      pushIfBg(width - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const x = p % width;
      const y = (p - x) / width;
      pushIfBg(x + 1, y);
      pushIfBg(x - 1, y);
      pushIfBg(x, y + 1);
      pushIfBg(x, y - 1);
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        const idx = p * channels;
        if (bgMask[p] === 1) {
          out[idx + 3] = 0;
        } else {
          const nearBg =
            (x > 0 && bgMask[p - 1] === 1) ||
            (x < width - 1 && bgMask[p + 1] === 1) ||
            (y > 0 && bgMask[p - width] === 1) ||
            (y < height - 1 && bgMask[p + width] === 1);
          if (nearBg) {
            const d = dist(idx);
            const ratio = Math.max(0, Math.min(1, (d - tolerance * 0.55) / Math.max(1, feather)));
            out[idx + 3] = Math.round(out[idx + 3] * ratio);
          }
        }
      }
    }
  }

  let pngBuf: Buffer;
  try {
    pngBuf = await sharp(out, { raw: { width, height, channels } })
      .png()
      .trim({ threshold: 10 })
      .toBuffer();
  } catch {
    pngBuf = await sharp(out, { raw: { width, height, channels } }).png().toBuffer();
  }

  const meta = await sharp(pngBuf).metadata();
  return {
    buffer: pngBuf,
    dataUrl: `data:image/png;base64,${pngBuf.toString("base64")}`,
    width: meta.width ?? width,
    height: meta.height ?? height,
    provider: isChromaBg ? "sharp_chromakey" : "sharp_floodfill",
    notice: isChromaBg
      ? "Background removed (chroma key + edge despill)."
      : "Background removed automatically. Use the BG Threshold slider on the right to fine-tune.",
  };
}

/**
 * Production background removal orchestrator:
 * 1. Uses REMOVE_BG_API_KEY (remove.bg) if configured on Vercel for complex real-world scenes.
 * 2. Falls back cleanly to our real server-side `sharp` cutout engine with zero downtime.
 */
export async function removeBackgroundAuto(
  inputBuffer: Buffer,
  tolerance = 32
): Promise<BgRemovalOutput> {
  const removeBgKey = process.env.REMOVE_BG_API_KEY;
  if (removeBgKey) {
    try {
      const fd = new FormData();
      fd.append(
        "image_file",
        new Blob([new Uint8Array(inputBuffer)], { type: "image/png" }),
        "input.png"
      );
      fd.append("size", "auto");
      const res = await fetch("https://api.remove.bg/v1.0/removebg", {
        method: "POST",
        headers: { "X-Api-Key": removeBgKey },
        body: fd,
      });
      if (res.ok) {
        const arr = Buffer.from(await res.arrayBuffer());
        const meta = await sharp(arr).metadata();
        return {
          buffer: arr,
          dataUrl: `data:image/png;base64,${arr.toString("base64")}`,
          width: meta.width ?? 800,
          height: meta.height ?? 800,
          provider: "remove_bg_api",
          notice: "Cut out with remove.bg AI API.",
        };
      }
    } catch {
      // Fall through to local sharp cutout engine
    }
  }

  return removeBackgroundWithSharp(inputBuffer, { tolerance });
}
