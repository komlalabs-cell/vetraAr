"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  CameraOff,
  SlidersHorizontal,
  Plus,
  Smartphone,
  FlipHorizontal2,
  RotateCw,
  Trash2,
  Copy,
  X,
  Grid3X3,
  ImagePlus,
  ShoppingBag,
  Sparkles,
  Check,
} from "lucide-react";
import {
  WebArRoomCanvas,
  type Scene3DObject,
} from "@/components/spatia/webar-room-canvas";
import { ModelViewerArModal } from "@/components/spatia/model-viewer-ar";
import {
  FLOORBOARD_OPTIONS,
  type FloorboardStyle,
  type FurnitureModelKey,
} from "@/modules/ar-studio/three-furniture";
import { cn } from "@/lib/utils";

const CATALOG_3D: {
  key: FurnitureModelKey;
  title: string;
  price: string;
  defaultColor: string;
  swatches: { name: string; hex: string }[];
}[] = [
  {
    key: "furniture",
    title: "Boucle Chair",
    price: "₹38,900",
    defaultColor: "#EAE4D8",
    swatches: [
      { name: "Warm cream", hex: "#EAE4D8" },
      { name: "Forest green velvet", hex: "#214A38" },
      { name: "Saddle brown", hex: "#765038" },
      { name: "Matte charcoal", hex: "#3B3C40" },
    ],
  },
  {
    key: "sofa",
    title: "3-Seat Sofa",
    price: "₹74,900",
    defaultColor: "#E4DDD1",
    swatches: [
      { name: "Oatmeal linen", hex: "#E4DDD1" },
      { name: "Forest green", hex: "#214A38" },
      { name: "Walnut velvet", hex: "#5C4232" },
      { name: "Charcoal weave", hex: "#323438" },
    ],
  },
  {
    key: "flooring_rugs",
    title: "Woven Rug",
    price: "₹16,400",
    defaultColor: "#DDD4C4",
    swatches: [
      { name: "Oatmeal wool", hex: "#DDD4C4" },
      { name: "Sandstone jute", hex: "#C4AF92" },
      { name: "Moss sage", hex: "#7C8B74" },
    ],
  },
  {
    key: "sanitary",
    title: "Bath Vanity",
    price: "₹54,900",
    defaultColor: "#D6CFC3",
    swatches: [
      { name: "Warm stone", hex: "#D6CFC3" },
      { name: "Travertine", hex: "#C4B6A1" },
      { name: "Matte onyx", hex: "#2E2E2C" },
    ],
  },
  {
    key: "nursery",
    title: "Olive Tree",
    price: "₹7,800",
    defaultColor: "#D8CEBE",
    swatches: [
      { name: "Sand pot", hex: "#D8CEBE" },
      { name: "Terracotta pot", hex: "#A45B3E" },
      { name: "Charcoal pot", hex: "#2E2E2C" },
    ],
  },
  {
    key: "lighting_decor",
    title: "Paper Lamp",
    price: "₹9,400",
    defaultColor: "#F2E9D8",
    swatches: [
      { name: "Warm paper", hex: "#F2E9D8" },
      { name: "Amber glow", hex: "#E6C79C" },
    ],
  },
  {
    key: "art_crafts",
    title: "Wall Canvas",
    price: "₹11,900",
    defaultColor: "#C49A6C",
    swatches: [
      { name: "Natural oak", hex: "#C49A6C" },
      { name: "Dark walnut", hex: "#5A3D28" },
    ],
  },
];

const WALL_PAINTS = [
  { label: "Plaster", hex: "#F0ECE4" },
  { label: "Sage", hex: "#D4DBD0" },
  { label: "Stone", hex: "#DDD6CA" },
  { label: "Clay", hex: "#DFCFC2" },
  { label: "Slate", hex: "#5A5D60" },
];

export default function SpatiaFullBleedArPage() {
  const videoElRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  const [items, setItems] = React.useState<Scene3DObject[]>([
    {
      instanceId: "init-rug",
      modelKey: "flooring_rugs",
      title: "Woven Rug",
      colorHex: "#DDD4C4",
      x: 0,
      z: 0.25,
      y: 0,
      rotationDeg: 0,
      scale: 1,
      flipX: false,
    },
    {
      instanceId: "init-chair",
      modelKey: "furniture",
      title: "Boucle Chair",
      colorHex: "#214A38",
      x: 0,
      z: 0.15,
      y: 0,
      rotationDeg: 22,
      scale: 1,
      flipX: false,
    },
    {
      instanceId: "init-plant",
      modelKey: "nursery",
      title: "Olive Tree",
      colorHex: "#D8CEBE",
      x: -1.15,
      z: -0.95,
      y: 0,
      rotationDeg: 0,
      scale: 1,
      flipX: false,
    },
  ]);

  const [selectedId, setSelectedId] = React.useState<string | null>("init-chair");
  const [floorboard, setFloorboard] = React.useState<FloorboardStyle>("light_oak");
  const [wallColorHex, setWallColorHex] = React.useState("#F0ECE4");

  const [cameraOn, setCameraOn] = React.useState(false);
  const [cameraError, setCameraError] = React.useState<string | null>(null);
  const [showGrid, setShowGrid] = React.useState(false);

  // Clean full-bleed UX: drawers start CLOSED so camera gets ~90% real estate!
  const [activeSheet, setActiveSheet] = React.useState<"none" | "catalog" | "controls">("none");
  const [cartToast, setCartToast] = React.useState<string | null>(null);
  const [exportSignal, setExportSignal] = React.useState(0);
  const [glbUrl, setGlbUrl] = React.useState<string | null>(null);

  const selected = items.find((i) => i.instanceId === selectedId) ?? items[0] ?? null;
  const selectedMeta = selected
    ? CATALOG_3D.find((c) => c.key === selected.modelKey) ?? CATALOG_3D[0]
    : CATALOG_3D[0];
  const activeSwatchName =
    selectedMeta.swatches.find(
      (s) => s.hex.toLowerCase() === (selected?.colorHex ?? "").toLowerCase()
    )?.name ?? selectedMeta.title;

  const flash = (msg: string) => {
    setCartToast(msg);
    window.setTimeout(() => setCartToast(null), 2200);
  };

  // Attach MediaStream reliably whenever video element mounts or camera turns on!
  const attachStream = React.useCallback(async (el: HTMLVideoElement | null, stream: MediaStream | null) => {
    if (!el || !stream) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    try {
      await el.play();
    } catch {
      // Mobile autoplay quirk handled by muted + playsInline
    }
  }, []);

  const videoRefCallback = React.useCallback(
    (node: HTMLVideoElement | null) => {
      videoElRef.current = node;
      if (node && streamRef.current) {
        void attachStream(node, streamRef.current);
      }
    },
    [attachStream]
  );

  React.useEffect(() => {
    if (cameraOn && videoElRef.current && streamRef.current) {
      void attachStream(videoElRef.current, streamRef.current);
    }
  }, [cameraOn, attachStream]);

  React.useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const toggleLiveCamera = async () => {
    setCameraError(null);
    if (cameraOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoElRef.current) videoElRef.current.srcObject = null;
      setCameraOn(false);
      return;
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera API unavailable in this browser. Use HTTPS on Chrome/Safari.");
      return;
    }

    try {
      // Try rear environment camera first, fall back to any available camera
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      setCameraOn(true);
      setActiveSheet("none"); // Hide panels immediately so full live room camera shows!
      if (videoElRef.current) {
        await attachStream(videoElRef.current, stream);
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      setCameraError(
        name === "NotAllowedError"
          ? "Camera permission denied — tap the lock icon in your browser bar to allow Camera."
          : "Could not start camera. Close other apps using the camera and retry."
      );
    }
  };

  const updateSelected = (patch: Partial<Scene3DObject>) => {
    if (!selected) return;
    setItems((prev) =>
      prev.map((it) => (it.instanceId === selected.instanceId ? { ...it, ...patch } : it))
    );
  };

  const addItem = (meta: (typeof CATALOG_3D)[number]) => {
    const id = `obj-${Date.now()}`;
    const next: Scene3DObject = {
      instanceId: id,
      modelKey: meta.key,
      title: meta.title,
      colorHex: meta.defaultColor,
      x: meta.key === "art_crafts" ? 0 : ((items.length % 3) - 1) * 0.85,
      z: meta.key === "art_crafts" ? -2.53 : meta.key === "sanitary" ? -2.1 : 0.35,
      y: 0,
      rotationDeg: 0,
      scale: 1,
      flipX: false,
    };
    setItems((prev) => [...prev, next]);
    setSelectedId(id);
    setActiveSheet("none");
    flash(`Placed 3D ${meta.title} — drag to position`);
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#141413] text-stone-surface select-none">
      {/* FULL-BLEED LAYER 1: Real Live Rear Camera Video */}
      <video
        ref={videoRefCallback}
        autoPlay
        playsInline
        muted
        className={cn(
          "absolute inset-0 h-full w-full object-cover transition-opacity duration-300",
          cameraOn ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      />

      {/* FULL-BLEED LAYER 2: Real 3D Three.js PBR Furniture (transparent bg when cameraOn!) */}
      <div className="absolute inset-0 z-10">
        <WebArRoomCanvas
          items={items}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onMoveItem={(id, x, z) =>
            setItems((prev) =>
              prev.map((it) => (it.instanceId === id ? { ...it, x, z } : it))
            )
          }
          floorboard={floorboard}
          wallColorHex={wallColorHex}
          transparentCameraBg={cameraOn}
          showGrid={showGrid}
          exportSignal={exportSignal}
          onExportedGlbUrl={(url) => setGlbUrl(url)}
        />
      </div>

      {/* MINIMAL FLOATING TOP HUD (matches reference UI — ~90% unobstructed room view!) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:p-4">
        {/* Left: Back + Live AR Camera Pill */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <Link
            href="/spatia"
            aria-label="Back to Spatia"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-surface/90 text-obsidian shadow-lg backdrop-blur-md"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={toggleLiveCamera}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold shadow-lg backdrop-blur-md cursor-pointer",
              cameraOn
                ? "bg-[#1F5E46] text-stone-surface"
                : "bg-obsidian/88 text-stone-surface border border-white/20"
            )}
          >
            {cameraOn ? <CameraOff className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
            <span>{cameraOn ? "AR On" : "AR Camera"}</span>
          </button>
        </div>

        {/* Center Floating Variant Pill (exact reference style!) */}
        <div className="hidden sm:flex items-center rounded-full bg-stone-surface/92 px-4 py-1.5 text-xs font-semibold text-obsidian shadow-lg backdrop-blur-md">
          {activeSwatchName}
        </div>

        {/* Right: Minimal Icon Pills */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveSheet((s) => (s === "catalog" ? "none" : "catalog"))}
            title="Add 3D Furniture / Rugs / Vanity"
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full shadow-lg backdrop-blur-md cursor-pointer",
              activeSheet === "catalog"
                ? "bg-obsidian text-stone-surface"
                : "bg-stone-surface/90 text-obsidian"
            )}
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet((s) => (s === "controls" ? "none" : "controls"))}
            title="Floorboards, Wall Paint, Scale & Rotate"
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full shadow-lg backdrop-blur-md cursor-pointer",
              activeSheet === "controls"
                ? "bg-obsidian text-stone-surface"
                : "bg-stone-surface/90 text-obsidian"
            )}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setExportSignal((n) => n + 1)}
            title="Launch Native Phone AR (.GLB)"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D89B6E] text-obsidian shadow-lg cursor-pointer"
          >
            <Smartphone className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Camera error or toast feedback */}
      {cameraError || cartToast ? (
        <div className="pointer-events-none fixed left-1/2 top-16 z-40 w-[90%] max-w-sm -translate-x-1/2 rounded-full bg-obsidian/92 px-4 py-2 text-center text-[11px] text-stone-surface shadow-xl backdrop-blur-md">
          {cameraError || cartToast}
        </div>
      ) : null}

      {/* Mobile-only active swatch pill */}
      <div className="pointer-events-none fixed left-1/2 top-14 z-20 -translate-x-1/2 sm:hidden">
        {!cameraError && !cartToast ? (
          <span className="inline-flex items-center rounded-full bg-stone-surface/92 px-3.5 py-1 text-[11px] font-semibold text-obsidian shadow-md backdrop-blur-md">
            {activeSwatchName}
          </span>
        ) : null}
      </div>

      {/* ON-DEMAND FLOATING CATALOG DRAWER (hidden when camera runs!) */}
      {activeSheet === "catalog" ? (
        <div className="fixed inset-x-3 bottom-32 z-40 mx-auto max-w-md rounded-2xl border border-stone-line bg-stone-surface/95 p-4 text-obsidian shadow-2xl backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold">Add 3D Item to Room</span>
            <button type="button" onClick={() => setActiveSheet("none")} className="p-1 cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {CATALOG_3D.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => addItem(item)}
                className="flex items-center gap-2.5 rounded-xl border border-stone-line bg-stone-canvas px-3 py-2.5 text-left hover:border-obsidian cursor-pointer"
              >
                <span
                  className="h-5 w-5 shrink-0 rounded-full border border-stone-line-strong"
                  style={{ backgroundColor: item.defaultColor }}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{item.title}</p>
                  <p className="font-mono text-[10px] text-ink-tertiary">{item.price}</p>
                </div>
              </button>
            ))}
          </div>
          <Link
            href="/spatia/photo-studio"
            className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-stone-line-strong text-xs font-medium hover:bg-stone-muted"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Paste / Upload Pinterest Screenshot (BG Remove)
          </Link>
        </div>
      ) : null}

      {/* ON-DEMAND FLOATING ADJUSTMENT & FLOORBOARD DRAWER (hidden by default for clean AR!) */}
      {activeSheet === "controls" ? (
        <div className="fixed inset-x-3 bottom-32 z-40 mx-auto max-w-md max-h-[55dvh] overflow-y-auto rounded-2xl border border-stone-line bg-stone-surface/95 p-4 text-obsidian shadow-2xl backdrop-blur-xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Room &amp; Object Adjustments</span>
            <button type="button" onClick={() => setActiveSheet("none")} className="p-1 cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Floorboards */}
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-tertiary">
              Floorboards (3D Room Mode)
            </span>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {FLOORBOARD_OPTIONS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFloorboard(f.id)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer",
                    floorboard === f.id
                      ? "border-obsidian bg-obsidian text-stone-surface"
                      : "border-stone-line-strong bg-stone-canvas"
                  )}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: f.swatch }}
                  />
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Wall Paint */}
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-tertiary">
              Wall Paint
            </span>
            <div className="flex gap-2">
              {WALL_PAINTS.map((w) => (
                <button
                  key={w.hex}
                  type="button"
                  title={w.label}
                  onClick={() => setWallColorHex(w.hex)}
                  className={cn(
                    "h-6 w-6 rounded-full border-2 cursor-pointer",
                    wallColorHex === w.hex ? "border-obsidian" : "border-stone-line"
                  )}
                  style={{ backgroundColor: w.hex }}
                />
              ))}
            </div>
          </div>

          {/* Selected Object Fine Adjustments */}
          {selected ? (
            <div className="space-y-3 border-t border-stone-line pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">{selected.title}</span>
                <button
                  type="button"
                  onClick={() => setShowGrid((g) => !g)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] cursor-pointer",
                    showGrid ? "border-obsidian bg-obsidian text-stone-surface" : "border-stone-line-strong"
                  )}
                >
                  <Grid3X3 className="h-3 w-3" /> Grid
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between font-mono text-[10px] text-ink-secondary">
                  <span>Resize / Scale</span>
                  <span>{Math.round(selected.scale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={2.0}
                  step={0.05}
                  value={selected.scale}
                  onChange={(e) => updateSelected({ scale: Number(e.target.value) })}
                  className="w-full accent-obsidian"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between font-mono text-[10px] text-ink-secondary">
                  <span>Rotate 360°</span>
                  <span>{selected.rotationDeg}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={5}
                  value={selected.rotationDeg}
                  onChange={(e) => updateSelected({ rotationDeg: Number(e.target.value) })}
                  className="w-full accent-obsidian"
                />
              </label>

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateSelected({ flipX: !selected.flipX })}
                  className="flex h-9 items-center justify-center rounded-lg border border-stone-line-strong bg-stone-canvas cursor-pointer"
                  title="Mirror Flip"
                >
                  <FlipHorizontal2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateSelected({
                      rotationDeg: ((selected.rotationDeg + 45 + 180) % 360) - 180,
                    })
                  }
                  className="flex h-9 items-center justify-center rounded-lg border border-stone-line-strong bg-stone-canvas cursor-pointer"
                  title="Rotate +45°"
                >
                  <RotateCw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = `dup-${Date.now()}`;
                    setItems((prev) => [
                      ...prev,
                      { ...selected, instanceId: id, x: selected.x + 0.65, z: selected.z + 0.2 },
                    ]);
                    setSelectedId(id);
                  }}
                  className="flex h-9 items-center justify-center rounded-lg border border-stone-line-strong bg-stone-canvas cursor-pointer"
                  title="Duplicate"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setItems((prev) => prev.filter((it) => it.instanceId !== selected.instanceId));
                    setSelectedId(null);
                  }}
                  className="flex h-9 items-center justify-center rounded-lg border border-[#f2c4be] bg-status-alert-soft text-status-alert cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* BOTTOM FROSTED GLASS SWATCH & CTA CARD (exact minimal reference design!) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center p-3 sm:p-5">
        <div className="pointer-events-auto w-full max-w-[360px] rounded-[24px] bg-stone-surface/92 p-3.5 text-obsidian shadow-[0_14px_40px_rgba(0,0,0,0.28)] backdrop-blur-xl space-y-3">
          {/* Live 3D PBR Color Swatches */}
          <div className="flex items-center justify-center gap-3.5">
            {selectedMeta.swatches.map((sw) => {
              const active =
                (selected?.colorHex ?? "").toLowerCase() === sw.hex.toLowerCase();
              return (
                <button
                  key={sw.name}
                  type="button"
                  aria-label={sw.name}
                  title={sw.name}
                  onClick={() => updateSelected({ colorHex: sw.hex })}
                  className={cn(
                    "relative flex h-10 w-10 items-center justify-center rounded-full border transition-transform cursor-pointer",
                    active
                      ? "border-obsidian ring-2 ring-obsidian ring-offset-2 ring-offset-stone-surface scale-105"
                      : "border-black/15"
                  )}
                  style={{ backgroundColor: sw.hex }}
                >
                  {active ? (
                    <Check
                      className={cn(
                        "h-4 w-4",
                        sw.hex.toLowerCase() > "#b0b0b0" ? "text-obsidian" : "text-stone-surface"
                      )}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              flash(
                selected
                  ? `Added ${selected.title} (${activeSwatchName}) · ${selectedMeta.price}`
                  : "Tap + to place an item first"
              )
            }
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-obsidian text-sm font-semibold text-stone-surface shadow-sm hover:bg-obsidian-soft cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            Add to cart · {selectedMeta.price}
          </button>

          <p className="flex items-center justify-center gap-1 font-mono text-[9px] text-ink-tertiary">
            <Sparkles className="h-2.5 w-2.5" />
            Drag item on floor · Pinch/orbit 360° · Tap + for more
          </p>
        </div>
      </div>

      {/* Real Binary .GLB Native Phone AR Launcher (WebXR / Scene Viewer / iOS Quick Look) */}
      <ModelViewerArModal glbUrl={glbUrl} onClose={() => setGlbUrl(null)} />
    </div>
  );
}
