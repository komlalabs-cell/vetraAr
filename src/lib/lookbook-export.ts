"use client";

import { jsPDF } from "jspdf";
import { formatMoney } from "@/lib/utils";
import type { LookbookItemSnapshot } from "@/lib/types";

export interface LookbookExportPayload {
  brandName: string;
  sceneTitle: string;
  lookbookId?: string;
  recipientEmail?: string;
  recipientPhone?: string;
  snapshotDataUrl?: string | null;
  items: LookbookItemSnapshot[];
  createdAt?: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generates a crisp high-resolution 1080x1920 JPEG lookbook image containing the
 * shopper's captured camera frame plus every clicked/tried item from the session.
 */
export async function generateLookbookJpegDataUrl(
  payload: LookbookExportPayload
): Promise<string> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  // Warm stone editorial background
  ctx.fillStyle = "#F7F6F2";
  ctx.fillRect(0, 0, width, height);

  // Obsidian header bar
  ctx.fillStyle = "#111110";
  ctx.fillRect(0, 0, width, 150);

  ctx.fillStyle = "#F7F6F2";
  ctx.font = "600 40px Inter, system-ui, sans-serif";
  ctx.fillText("VETRA", 60, 74);

  ctx.fillStyle = "#D89B6E";
  ctx.font = "500 22px monospace";
  ctx.fillText(payload.brandName.toUpperCase(), 60, 114);

  ctx.fillStyle = "#CFC9BC";
  ctx.font = "400 20px monospace";
  ctx.textAlign = "right";
  ctx.fillText(
    new Date(payload.createdAt || Date.now()).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    width - 60,
    74
  );
  ctx.fillText(`${payload.items.length} ITEMS SAVED`, width - 60, 114);
  ctx.textAlign = "left";

  // Main hero camera frame
  const heroX = 60;
  const heroY = 190;
  const heroW = width - 120;
  const heroH = 760;
  ctx.fillStyle = "#1B1B19";
  ctx.fillRect(heroX, heroY, heroW, heroH);

  const heroSrc = payload.snapshotDataUrl || "/demo/baseline-shopper.jpg";
  const heroImg = await loadImage(heroSrc);
  if (heroImg) {
    const scale = Math.max(heroW / heroImg.width, heroH / heroImg.height);
    const drawW = heroImg.width * scale;
    const drawH = heroImg.height * scale;
    const offsetX = heroX + (heroW - drawW) / 2;
    const offsetY = heroY + (heroH - drawH) * 0.25;
    ctx.save();
    ctx.beginPath();
    ctx.rect(heroX, heroY, heroW, heroH);
    ctx.clip();
    ctx.drawImage(heroImg, offsetX, offsetY, drawW, drawH);
    ctx.restore();
  }

  // Section heading
  ctx.fillStyle = "#111110";
  ctx.font = "600 32px Inter, system-ui, sans-serif";
  ctx.fillText(payload.sceneTitle, 60, 1020);
  ctx.fillStyle = "#57534A";
  ctx.font = "400 22px Inter, system-ui, sans-serif";
  ctx.fillText("Your Virtual Try-On Session Lookbook", 60, 1058);

  // Hairline divider
  ctx.fillStyle = "#E2DFD7";
  ctx.fillRect(60, 1086, width - 120, 2);

  // List up to 8 clicked items cleanly
  const visibleItems = payload.items.slice(0, 8);
  let y = 1126;
  const totalMinor = payload.items.reduce((sum, it) => sum + it.priceMinorUnits, 0);

  for (const item of visibleItems) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(60, y, width - 120, 74);
    ctx.strokeStyle = "#E2DFD7";
    ctx.lineWidth = 2;
    ctx.strokeRect(60, y, width - 120, 74);

    ctx.fillStyle = "#111110";
    ctx.font = "600 24px Inter, system-ui, sans-serif";
    ctx.fillText(item.title.slice(0, 38), 86, y + 34);

    ctx.fillStyle = "#787368";
    ctx.font = "400 18px monospace";
    ctx.fillText(
      `${item.sku} · ${item.category.replace(/_/g, " ").toUpperCase()} · ${item.size} · ${item.color}`,
      86,
      y + 58
    );

    ctx.fillStyle = "#111110";
    ctx.font = "600 24px monospace";
    ctx.textAlign = "right";
    ctx.fillText(formatMoney(item.priceMinorUnits), width - 86, y + 46);
    ctx.textAlign = "left";

    y += 86;
  }

  // Footer total bar
  ctx.fillStyle = "#111110";
  ctx.fillRect(60, height - 150, width - 120, 88);
  ctx.fillStyle = "#CFC9BC";
  ctx.font = "500 20px monospace";
  ctx.fillText("ESTIMATED LOOKBOOK VALUE", 92, height - 98);
  ctx.fillStyle = "#F7F6F2";
  ctx.font = "700 32px monospace";
  ctx.textAlign = "right";
  ctx.fillText(formatMoney(totalMinor), width - 92, height - 94);
  ctx.textAlign = "left";

  ctx.fillStyle = "#787368";
  ctx.font = "400 17px monospace";
  ctx.fillText(
    "AI-generated preview · Fit may vary · Powered by Vetra",
    60,
    height - 28
  );

  return canvas.toDataURL("image/jpeg", 0.94);
}

export function triggerDataUrlDownload(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function downloadLookbookPdf(payload: LookbookExportPayload) {
  const jpegDataUrl = await generateLookbookJpegDataUrl(payload);
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(17, 17, 16);
  doc.rect(0, 0, pageW, 24, "F");

  doc.setTextColor(247, 246, 242);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("VETRA", 14, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`${payload.brandName} · ${payload.sceneTitle}`, 14, 18);

  if (payload.lookbookId) {
    doc.text(`ID: ${payload.lookbookId}`, pageW - 14, 12, { align: "right" });
  }

  // Embed high-res preview image
  doc.addImage(jpegDataUrl, "JPEG", 14, 30, 82, 145);

  // Right column: itemized wardrobe list
  doc.setTextColor(17, 17, 16);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Tried-On Items", 104, 36);

  let y = 44;
  let total = 0;
  doc.setFontSize(8.5);
  for (const item of payload.items) {
    if (y > 265) break;
    total += item.priceMinorUnits;
    doc.setFont("helvetica", "bold");
    doc.text(item.title, 104, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(90, 86, 78);
    doc.text(
      `${item.sku} | ${item.category.replace(/_/g, " ")} | ${item.size} | ${item.color}`,
      104,
      y + 4.5
    );
    doc.setTextColor(17, 17, 16);
    doc.text(formatMoney(item.priceMinorUnits), pageW - 14, y, { align: "right" });
    y += 12;
  }

  doc.setDrawColor(220, 216, 208);
  doc.line(104, y + 2, pageW - 14, y + 2);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Total Value", 104, y + 9);
  doc.text(formatMoney(total), pageW - 14, y + 9, { align: "right" });

  if (payload.recipientEmail || payload.recipientPhone) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(110, 106, 98);
    doc.text(
      `Prepared for: ${payload.recipientEmail || ""} ${payload.recipientPhone || ""}`.trim(),
      14,
      284
    );
  }

  const fileSlug = payload.sceneTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  doc.save(`vetra-lookbook-${fileSlug}.pdf`);
}
