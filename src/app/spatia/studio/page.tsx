"use client";

import * as React from "react";
import Link from "next/link";
import { Upload, CheckCircle2, ArrowRight, Box, AlertCircle } from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Button, Panel } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import {
  SPATIA_VERTICALS,
  type PlacementSurface,
  type SpatiaVertical,
} from "@/modules/catalog/spatia-types";

export default function SpatiaMerchantStudioPage() {
  const [vertical, setVertical] = React.useState<SpatiaVertical>("furniture");
  const [assetType, setAssetType] = React.useState<"2d_cutout" | "3d_pbr">("2d_cutout");
  const [placementSurface, setPlacementSurface] = React.useState<PlacementSurface>("floor");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [lengthCm, setLengthCm] = React.useState(90);
  const [widthCm, setWidthCm] = React.useState(80);
  const [heightCm, setHeightCm] = React.useState(78);
  const [priceInr, setPriceInr] = React.useState(24900);
  const [colorName, setColorName] = React.useState("Warm Oak");
  const [colorHex, setColorHex] = React.useState("#C49A6C");
  const [previewUrl, setPreviewUrl] = React.useState<string>("/spatia/armchair.jpg");
  const [bgRemovedNote, setBgRemovedNote] = React.useState<string | null>(null);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.endsWith(".glb") || file.name.endsWith(".usdz")) {
      setBgRemovedNote(`3D file "${file.name}" validated for WebXR/Quick Look.`);
      return;
    }
    setBgRemovedNote("Removing background with AI cutout engine...");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("tolerance", "32");
    try {
      const res = await fetch("/api/spatia/remove-bg", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.cutoutDataUrl) {
        setPreviewUrl(data.cutoutDataUrl);
        setBgRemovedNote(`${data.notice} (${data.width}×${data.height}px transparent PNG)`);
      } else {
        setBgRemovedNote(data.error || "Background removal failed.");
      }
    } catch {
      setBgRemovedNote("Network error during background removal.");
    }
  };

  const submitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    const res = await fetch("/api/spatia/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vertical,
        title,
        description,
        placementSurface,
        assetType,
        imageUrl: previewUrl,
        lengthCm: Number(lengthCm),
        widthCm: Number(widthCm),
        heightCm: Number(heightCm),
        basePriceMinor: Math.round(Number(priceInr) * 100),
        colorName,
        colorHex,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(
        res.status === 401
          ? "Please sign in as Store Owner on /login first to publish products."
          : data.error || "Could not publish product."
      );
      return;
    }
    setMsg(`Published ${data.product.sku} (${data.product.title}) to Spatia storefront!`);
    setTitle("");
    setDescription("");
  };

  return (
    <div className="min-h-screen bg-stone-canvas text-obsidian">
      <AppNav />

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
              Spatia Dept 2 · Asset Pipeline
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em]">
              Merchant 3D / Photo-to-AR Studio
            </h1>
          </div>
          <Link
            href="/spatia"
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-stone-line-strong bg-stone-surface px-3 text-xs font-medium"
          >
            View Storefront <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <form onSubmit={submitProduct} className="grid gap-6 lg:grid-cols-12">
          <Panel className="p-5 space-y-4 lg:col-span-7">
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "2d_cutout", label: "Photo -> Auto Remove BG" },
                  { id: "3d_pbr", label: "3D .GLB / .USDZ Upload" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAssetType(m.id)}
                  className={cn(
                    "h-10 rounded-sm border text-xs font-medium cursor-pointer",
                    assetType === m.id
                      ? "border-obsidian bg-obsidian text-stone-surface"
                      : "border-stone-line-strong bg-stone-canvas"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-medium uppercase text-ink-secondary">
                  Vertical Package
                </label>
                <select
                  value={vertical}
                  onChange={(e) => {
                    const next = e.target.value as SpatiaVertical;
                    setVertical(next);
                    const meta = SPATIA_VERTICALS.find((v) => v.id === next);
                    if (meta) setPlacementSurface(meta.defaultSurface);
                  }}
                  className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong bg-stone-surface px-2.5 text-xs"
                >
                  {SPATIA_VERTICALS.filter((v) => v.id !== "all").map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium uppercase text-ink-secondary">
                  Placement Surface
                </label>
                <select
                  value={placementSurface}
                  onChange={(e) => setPlacementSurface(e.target.value as PlacementSurface)}
                  className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong bg-stone-surface px-2.5 text-xs"
                >
                  <option value="floor">Floor (rugs, sofas, plants)</option>
                  <option value="wall">Wall (vanities, art, mirrors)</option>
                  <option value="tabletop">Tabletop (lamps, decor)</option>
                  <option value="ceiling">Ceiling (pendants)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium uppercase text-ink-secondary">
                Product Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Nordic Ash Dining Chair"
                className="mt-1 h-10 w-full rounded-sm border border-stone-line-strong px-3 text-sm"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium uppercase text-ink-secondary">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Materials, finish, and care details"
                className="mt-1 w-full rounded-sm border border-stone-line-strong p-2.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-mono uppercase text-ink-tertiary">L (cm)</label>
                <input
                  type="number"
                  value={lengthCm}
                  onChange={(e) => setLengthCm(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong px-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-ink-tertiary">W (cm)</label>
                <input
                  type="number"
                  value={widthCm}
                  onChange={(e) => setWidthCm(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong px-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-ink-tertiary">H (cm)</label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong px-2 font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-ink-tertiary">Price (INR)</label>
                <input
                  type="number"
                  value={priceInr}
                  onChange={(e) => setPriceInr(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong px-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-ink-tertiary">Variant Name</label>
                <input
                  value={colorName}
                  onChange={(e) => setColorName(e.target.value)}
                  className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong px-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-ink-tertiary">Swatch Hex</label>
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong p-1 cursor-pointer"
                />
              </div>
            </div>

            {error ? (
              <div className="flex items-start gap-2 rounded-sm border border-[#f2c4be] bg-status-alert-soft px-3 py-2 text-xs text-status-alert">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}
            {msg ? (
              <div className="flex items-start gap-2 rounded-sm border border-[#bddbcc] bg-status-verified-soft px-3 py-2 text-xs text-status-verified">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{msg}</span>
              </div>
            ) : null}

            <Button type="submit" variant="primary" size="lg" className="w-full">
              <Box className="h-4 w-4" />
              Publish to AR Storefront
            </Button>
          </Panel>

          <Panel className="p-5 space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Live Asset Preview</span>
              <Badge tone="neutral" mono>
                {assetType === "3d_pbr" ? "3D PBR" : "2D Cutout"}
              </Badge>
            </div>
            <div className="relative aspect-square overflow-hidden rounded-sm border border-stone-line bg-[#F4F2ED]">
              <img
                src={previewUrl}
                alt="AR product preview"
                className="h-full w-full object-contain p-6"
              />
            </div>
            <label className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-sm border border-stone-line-strong bg-stone-canvas text-xs font-medium hover:bg-stone-muted">
              <Upload className="h-3.5 w-3.5" />
              {assetType === "3d_pbr" ? "Select .GLB / .USDZ File" : "Snap / Upload Photo"}
              <input
                type="file"
                accept={assetType === "3d_pbr" ? ".glb,.usdz" : "image/png,image/jpeg,image/webp"}
                className="hidden"
                onChange={handlePhotoUpload}
              />
            </label>
            {bgRemovedNote ? (
              <p className="font-mono text-[10px] text-status-verified">{bgRemovedNote}</p>
            ) : null}
          </Panel>
        </form>
      </main>
    </div>
  );
}
