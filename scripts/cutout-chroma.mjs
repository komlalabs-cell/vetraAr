import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const DIR = path.join(process.cwd(), "public", "spatia");

async function cutChromaBlue(inputPath, outputName) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const out = Buffer.from(data);

  for (let p = 0; p < width * height; p++) {
    const idx = p * channels;
    const r = out[idx];
    const g = out[idx + 1];
    const b = out[idx + 2];
    const blueExcess = b - Math.max(r, g);

    if (blueExcess > 52) {
      out[idx + 3] = 0;
    } else if (blueExcess > 14) {
      const t = 1 - (blueExcess - 14) / 38;
      out[idx + 3] = Math.round(out[idx + 3] * Math.max(0, Math.min(1, t)));
      // Despill blue halo from edges so warm oak/cream looks razor clean
      out[idx + 2] = Math.min(b, Math.round((r + g) * 0.5 + 10));
    } else if (blueExcess > 4) {
      out[idx + 2] = Math.min(b, Math.round(Math.max(r, g)));
    }
  }

  const buf = await sharp(out, { raw: { width, height, channels } })
    .png()
    .trim({ threshold: 10 })
    .toBuffer();

  const outPath = path.join(DIR, outputName);
  fs.writeFileSync(outPath, buf);
  const meta = await sharp(buf).metadata();
  console.log(`CHROMA OK ${outputName}: ${meta.width}x${meta.height}, ${Math.round(buf.length / 1024)} KB`);
}

async function cutPlantSmart() {
  // For plant.jpg: olive leaves are darker & slightly green, pot is warm sand/tan (R>G>B with higher saturation),
  // whereas studio background & floor shadow are bright neutral/grayish.
  const inputPath = path.join(DIR, "plant.jpg");
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const out = Buffer.from(data);

  const isBgLike = (r, g, b) => {
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const chroma = maxC - minC;
    // Bright studio white OR neutral pale warm-gray shadow
    return (lum > 224 && chroma < 24) || (lum > 188 && chroma < 14);
  };

  const visited = new Uint8Array(width * height);
  const bg = new Uint8Array(width * height);
  const queue = new Int32Array(width * height * 2);
  let head = 0;
  let tail = 0;

  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    const idx = p * channels;
    if (isBgLike(out[idx], out[idx + 1], out[idx + 2])) {
      visited[p] = 1;
      bg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    push(0, y);
    push(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  // Also clear bright enclosed gaps between olive tree branches above the pot (y < 70% height)
  const potTopY = Math.round(height * 0.68);
  for (let y = 0; y < potTopY; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (bg[p] === 1) continue;
      const idx = p * channels;
      const lum = 0.299 * out[idx] + 0.587 * out[idx + 1] + 0.114 * out[idx + 2];
      const chroma = Math.max(out[idx], out[idx + 1], out[idx + 2]) - Math.min(out[idx], out[idx + 1], out[idx + 2]);
      if (lum > 236 && chroma < 14) {
        bg[p] = 1;
      }
    }
  }

  for (let p = 0; p < width * height; p++) {
    if (bg[p] === 1) out[p * channels + 3] = 0;
  }

  const buf = await sharp(out, { raw: { width, height, channels } })
    .png()
    .trim({ threshold: 10 })
    .toBuffer();

  fs.writeFileSync(path.join(DIR, "plant.png"), buf);
  const meta = await sharp(buf).metadata();
  console.log(`SMART PLANT OK plant.png: ${meta.width}x${meta.height}, ${Math.round(buf.length / 1024)} KB`);
}

async function run() {
  const base = "C:\\Users\\sonys\\.gemini\\antigravity\\brain\\b38d7649-32b5-48b1-9fc7-547cfc32cd82";
  await cutChromaBlue(path.join(base, "oatmeal_wool_area_rug_1798143887237.jpg"), "rug.png");
  await cutChromaBlue(path.join(base, "floating_oak_vanity_chromakey_1798143891634.jpg"), "vanity.png");
  await cutChromaBlue(path.join(base, "japandi_floor_lamp_blue_1798143886255.jpg"), "lamp.png");
  await cutPlantSmart();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
