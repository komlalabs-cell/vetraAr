import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const DIR = path.join(process.cwd(), "public", "spatia");

/**
 * Edge-seeded flood-fill background remover using Euclidean RGB distance.
 * Preserves interior light/white colors (like cream boucle chair or white canvas inside oak frame)
 * because it only floods inward from the 4 border edges.
 */
async function removeBackgroundToPng(inputName, outputName, options = {}) {
  const { tolerance = 28, feather = 16, trim = true, erode = 1 } = options;
  const inputPath = path.join(DIR, inputName);
  const outputPath = path.join(DIR, outputName);

  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const out = Buffer.from(data);

  // Sample average background RGB from the 4 corners (5x5 patch each)
  const samples = [];
  const corners = [
    [2, 2],
    [width - 7, 2],
    [2, height - 7],
    [width - 7, height - 7],
  ];
  for (const [cx, cy] of corners) {
    for (let dy = 0; dy < 5; dy++) {
      for (let dx = 0; dx < 5; dx++) {
        const idx = ((cy + dy) * width + (cx + dx)) * channels;
        samples.push([out[idx], out[idx + 1], out[idx + 2]]);
      }
    }
  }
  const bgR = samples.reduce((s, p) => s + p[0], 0) / samples.length;
  const bgG = samples.reduce((s, p) => s + p[1], 0) / samples.length;
  const bgB = samples.reduce((s, p) => s + p[2], 0) / samples.length;

  const dist = (idx) => {
    const dr = out[idx] - bgR;
    const dg = out[idx + 1] - bgG;
    const db = out[idx + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  // BFS flood fill from all border pixels
  const visited = new Uint8Array(width * height);
  const bgMask = new Uint8Array(width * height);
  const queue = new Int32Array(width * height * 2);
  let head = 0;
  let tail = 0;

  const pushIfBg = (x, y) => {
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

  // Optional 1px erosion on foreground border to kill light studio halo
  let finalMask = bgMask;
  if (erode > 0) {
    for (let pass = 0; pass < erode; pass++) {
      const next = new Uint8Array(finalMask);
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const p = y * width + x;
          if (finalMask[p] === 1) continue;
          const idx = p * channels;
          if (
            (finalMask[p - 1] ||
              finalMask[p + 1] ||
              finalMask[p - width] ||
              finalMask[p + width]) &&
            dist(idx) <= tolerance + feather
          ) {
            next[p] = 1;
          }
        }
      }
      finalMask = next;
    }
  }

  // Apply transparency + soft feathering on boundary pixels
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      const idx = p * channels;
      if (finalMask[p] === 1) {
        out[idx + 3] = 0;
      } else {
        // Check if neighboring pixel is background; soften edge alpha
        const nearBg =
          (x > 0 && finalMask[p - 1] === 1) ||
          (x < width - 1 && finalMask[p + 1] === 1) ||
          (y > 0 && finalMask[p - width] === 1) ||
          (y < height - 1 && finalMask[p + width] === 1);
        if (nearBg) {
          const d = dist(idx);
          const ratio = Math.max(0, Math.min(1, (d - tolerance * 0.65) / Math.max(1, feather)));
          out[idx + 3] = Math.round(out[idx + 3] * ratio);
        }
      }
    }
  }

  let pipeline = sharp(out, { raw: { width, height, channels } }).png();
  if (trim) {
    pipeline = pipeline.trim({ threshold: 12 });
  }
  const buf = await pipeline.toBuffer();
  fs.writeFileSync(outputPath, buf);
  const meta = await sharp(buf).metadata();
  console.log(
    `OK ${outputName}: ${meta.width}x${meta.height}, ${Math.round(buf.length / 1024)} KB, bgRGB=(${Math.round(bgR)},${Math.round(bgG)},${Math.round(bgB)})`
  );
}

async function run() {
  await removeBackgroundToPng("armchair.jpg", "armchair.png", { tolerance: 18, feather: 14, erode: 1 });
  await removeBackgroundToPng("rug.jpg", "rug.png", { tolerance: 18, feather: 12, erode: 1 });
  await removeBackgroundToPng("vanity.jpg", "vanity.png", { tolerance: 20, feather: 14, erode: 1 });
  await removeBackgroundToPng("wall-art.jpg", "wall-art.png", { tolerance: 22, feather: 10, erode: 0 });
  await removeBackgroundToPng("plant.jpg", "plant.png", { tolerance: 22, feather: 14, erode: 1 });
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
