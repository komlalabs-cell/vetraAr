"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  CameraOff,
  Eye,
  EyeOff,
  Plus,
  Smartphone,
  FlipHorizontal2,
  RotateCw,
  Trash2,
  Copy,
  Grid3X3,
  ImagePlus,
  ShoppingBag,
  Sparkles,
  Wand2,
  Check,
  ChevronUp,
  ChevronDown,
  Layers,
  Palette,
  SlidersHorizontal,
  LayoutGrid,
  Maximize2,
  X,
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
import { APP_VERSION, APP_RELEASE_NOTE } from "@/lib/version";

type SheetTab = "spaces" | "colors" | "floors" | "ai" | "adjust" | "layers";

const VERTICAL_FILTERS: { id: FurnitureModelKey | "all"; label: string }[] = [
  { id: "all", label: "All Spaces" },
  { id: "furniture", label: "Furniture" },
  { id: "sofa", label: "Sofas" },
  { id: "sanitary", label: "Sanitary & Bath" },
  { id: "flooring_rugs", label: "Rugs & Flooring" },
  { id: "art_crafts", label: "Art & Paintings" },
  { id: "nursery", label: "Nursery & Plants" },
  { id: "lighting_decor", label: "Lighting" },
];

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
    defaultColor: "#214A38",
    swatches: [
      { name: "Warm cream", hex: "#EAE4D8" },
      { name: "Forest green", hex: "#214A38" },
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
      { name: "Oatmeal", hex: "#E4DDD1" },
      { name: "Forest green", hex: "#214A38" },
      { name: "Walnut", hex: "#5C4232" },
      { name: "Charcoal", hex: "#323438" },
    ],
  },
  {
    key: "flooring_rugs",
    title: "Woven Rug",
    price: "₹16,400",
    defaultColor: "#DDD4C4",
    swatches: [
      { name: "Oatmeal", hex: "#DDD4C4" },
      { name: "Sandstone", hex: "#C4AF92" },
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
      { name: "Terracotta", hex: "#A45B3E" },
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

const AI_CHIPS = [
  "Complete Look",
  "Walnut Floor",
  "Sage Sofa",
  "Add Vanity",
  "Add Lamp",
  "Add Plant",
  "Concrete Floor",
  "Clear Room",
];

export default function SpatiaWebArPage() {
  const videoElRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  const [items, setItems] = React.useState<Scene3DObject[]>([
    {
      instanceId: "init-rug",
      modelKey: "flooring_rugs",
      title: "Woven Rug",
      colorHex: "#DDD4C4",
      x: 0,
      z: 0.2,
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
      z: 0.1,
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

  const [cameraState, setCameraState] = React.useState<"off" | "starting" | "on">("off");
  const [cameraError, setCameraError] = React.useState<string | null>(null);
  const [uiHidden, setUiHidden] = React.useState(false);
  const [showGrid, setShowGrid] = React.useState(false);

  // Camera lighting / Photoshop filter controls (applied live over the 3D scene!)
  const [fxBrightness, setFxBrightness] = React.useState(100);
  const [fxContrast, setFxContrast] = React.useState(100);
  const [fxSaturation, setFxSaturation] = React.useState(100);
  const [fxHue, setFxHue] = React.useState(0);
  const [skewDeg, setSkewDeg] = React.useState(0);

  // Floating side control panel (tap "Controls" button anytime over live camera!)
  const [floatingControlsOpen, setFloatingControlsOpen] = React.useState(false);

  // Expandable / swipeable bottom sheet (starts COLLAPSED for max camera view!)
  const [expanded, setExpanded] = React.useState(false);
  const [tab, setTab] = React.useState<SheetTab>("colors");
  const [filter, setFilter] = React.useState<FurnitureModelKey | "all">("all");
  const [aiPrompt, setAiPrompt] = React.useState("");
  const [toast, setToast] = React.useState<string | null>(null);

  const [exportSignal, setExportSignal] = React.useState(0);
  const [glbUrl, setGlbUrl] = React.useState<string | null>(null);

  const cameraOn = cameraState === "on";
  const selected = items.find((i) => i.instanceId === selectedId) ?? null;
  const selectedMeta = selected
    ? CATALOG_3D.find((c) => c.key === selected.modelKey) ?? CATALOG_3D[0]
    : null;
  const filteredCatalog =
    filter === "all" ? CATALOG_3D : CATALOG_3D.filter((c) => c.key === filter);

  const flash = React.useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Rock-solid video stream binder for Android Chrome & iOS Safari
  const bindStream = React.useCallback(
    async (el: HTMLVideoElement | null, stream: MediaStream | null) => {
      if (!el || !stream) return;
      el.muted = true;
      el.playsInline = true;
      el.setAttribute("playsinline", "true");
      el.setAttribute("webkit-playsinline", "true");
      if (el.srcObject !== stream) el.srcObject = stream;
      el.onloadedmetadata = () => {
        el.play().catch(() => {});
      };
      try {
        await el.play();
      } catch {
        window.setTimeout(() => {
          el.play().catch(() => {});
        }, 150);
      }
    },
    []
  );

  const videoRefCallback = React.useCallback(
    (node: HTMLVideoElement | null) => {
      videoElRef.current = node;
      if (node && streamRef.current) void bindStream(node, streamRef.current);
    },
    [bindStream]
  );

  React.useEffect(() => {
    if (cameraOn && videoElRef.current && streamRef.current) {
      void bindStream(videoElRef.current, streamRef.current);
    }
  }, [cameraOn, bindStream]);

  React.useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const toggleCamera = async () => {
    setCameraError(null);
    if (cameraOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoElRef.current) videoElRef.current.srcObject = null;
      setCameraState("off");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera API blocked. Open over HTTPS in Chrome/Safari.");
      return;
    }

    setCameraState("starting");
    const attempts: MediaStreamConstraints[] = [
      { video: { facingMode: "environment" }, audio: false },
      { video: true, audio: false },
    ];

    let stream: MediaStream | null = null;
    let lastErr: unknown = null;
    for (const constraints of attempts) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (e) {
        lastErr = e;
      }
    }

    if (!stream) {
      setCameraState("off");
      const name = lastErr instanceof Error ? lastErr.name : "Error";
      setCameraError(
        name === "NotAllowedError"
          ? "Camera permission blocked — tap the lock/settings icon in your browser bar and allow Camera."
          : `Camera could not start (${name}). Close other apps using the camera and tap AR Camera again.`
      );
      return;
    }

    streamRef.current = stream;
    setCameraState("on");
    setExpanded(false); // Collapse drawers automatically so the whole room shows!
    if (videoElRef.current) await bindStream(videoElRef.current, stream);
    flash("Live AR camera active");
  };

  const updateSelected = (patch: Partial<Scene3DObject>) => {
    if (!selected) return;
    setItems((prev) =>
      prev.map((it) => (it.instanceId === selected.instanceId ? { ...it, ...patch } : it))
    );
  };

  const deleteSelected = () => {
    if (!selected) return;
    const title = selected.title;
    setItems((prev) => prev.filter((it) => it.instanceId !== selected.instanceId));
    setSelectedId(null);
    flash(`Deleted ${title}`);
  };

  const addItem = (meta: (typeof CATALOG_3D)[number]) => {
    const id = `obj-${Date.now()}`;
    const next: Scene3DObject = {
      instanceId: id,
      modelKey: meta.key,
      title: meta.title,
      colorHex: meta.defaultColor,
      x: meta.key === "art_crafts" ? 0 : ((items.length % 3) - 1) * 0.85,
      z: meta.key === "art_crafts" ? -2.53 : meta.key === "sanitary" ? -2.1 : 0.3,
      y: 0,
      rotationDeg: 0,
      scale: 1,
      flipX: false,
    };
    setItems((prev) => [...prev, next]);
    setSelectedId(id);
    setExpanded(false);
    flash(`Placed ${meta.title} — drag on floor`);
  };

  const runAiPrompt = (rawText: string) => {
    const q = rawText.trim().toLowerCase();
    if (!q) return;

    if (q.includes("clear") || q.includes("reset")) {
      setItems([]);
      setSelectedId(null);
      flash("Cleared room");
      setAiPrompt("");
      return;
    }

    if (q.includes("complete")) {
      setItems([
        { instanceId: `r-${Date.now()}`, modelKey: "flooring_rugs", title: "Woven Rug", colorHex: "#DDD4C4", x: 0, z: 0.2, y: 0, rotationDeg: 0, scale: 1, flipX: false },
        { instanceId: `s-${Date.now()}`, modelKey: "sofa", title: "3-Seat Sofa", colorHex: "#E4DDD1", x: 0, z: -0.95, y: 0, rotationDeg: 0, scale: 1, flipX: false },
        { instanceId: `c-${Date.now()}`, modelKey: "furniture", title: "Boucle Chair", colorHex: "#214A38", x: 1.4, z: 0.35, y: 0, rotationDeg: -36, scale: 1, flipX: false },
        { instanceId: `p-${Date.now()}`, modelKey: "nursery", title: "Olive Tree", colorHex: "#D8CEBE", x: -1.6, z: -1.1, y: 0, rotationDeg: 0, scale: 1, flipX: false },
        { instanceId: `l-${Date.now()}`, modelKey: "lighting_decor", title: "Paper Lamp", colorHex: "#F2E9D8", x: 1.65, z: -1.2, y: 0, rotationDeg: 0, scale: 1, flipX: false },
        { instanceId: `a-${Date.now()}`, modelKey: "art_crafts", title: "Wall Canvas", colorHex: "#C49A6C", x: 0, z: -2.53, y: 0, rotationDeg: 0, scale: 1, flipX: false },
      ]);
      flash("Completed Scandinavian room look");
    }
    if (q.includes("walnut")) setFloorboard("herringbone_walnut");
    else if (q.includes("oak")) setFloorboard("light_oak");
    else if (q.includes("concrete")) setFloorboard("concrete");
    else if (q.includes("slate")) setFloorboard("charcoal_slate");
    else if (q.includes("travertine")) setFloorboard("travertine");

    if (q.includes("sage")) {
      setItems((prev) =>
        prev.map((it) =>
          it.modelKey === "sofa" || it.modelKey === "furniture"
            ? { ...it, colorHex: "#214A38" }
            : it
        )
      );
      setWallColorHex("#D4DBD0");
    }
    if (q.includes("vanity")) addItem(CATALOG_3D.find((c) => c.key === "sanitary")!);
    if (q.includes("lamp")) addItem(CATALOG_3D.find((c) => c.key === "lighting_decor")!);
    if (q.includes("plant")) addItem(CATALOG_3D.find((c) => c.key === "nursery")!);

    setAiPrompt("");
    setExpanded(false);
    if (!q.includes("complete")) flash(`Applied: "${rawText}"`);
  };

  const openTab = (next: SheetTab) => {
    if (expanded && tab === next) {
      setExpanded(false);
    } else {
      setTab(next);
      setExpanded(true);
    }
  };

  const hasCustomFilter =
    fxBrightness !== 100 ||
    fxContrast !== 100 ||
    fxSaturation !== 100 ||
    fxHue !== 0;

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#141413] text-stone-surface select-none">
      {/* LAYER 1: Live Rear Camera (always opacity-100 when mounted & active) */}
      {cameraOn ? (
        <video
          ref={videoRefCallback}
          autoPlay
          playsInline
          muted
          style={{ zIndex: 1 }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}

      {/* LAYER 2: Real 3D Three.js PBR Furniture (alpha clearColor=0 when cameraOn!) */}
      <div
        className="absolute inset-0"
        style={{
          zIndex: 2,
          ...(hasCustomFilter
            ? {
                filter: `brightness(${fxBrightness}%) contrast(${fxContrast}%) saturate(${fxSaturation}%) hue-rotate(${fxHue}deg)`,
              }
            : {}),
          ...(skewDeg !== 0 ? { transform: `skewX(${skewDeg}deg)` } : {}),
        }}
      >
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
          onExportedGlbUrl={(url) => {
            setGlbUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return url;
            });
          }}
          onExportError={(msg) => flash(msg)}
        />
      </div>

      {/* ALWAYS-VISIBLE TINY HIDE/SHOW UI BUTTON */}
      <button
        type="button"
        onClick={() => setUiHidden((h) => !h)}
        aria-label={uiHidden ? "Show menus" : "Hide menus"}
        className="fixed right-3 top-3 z-50 flex h-9 w-9 items-center justify-center rounded-full bg-obsidian/80 text-stone-surface shadow-lg backdrop-blur-md border border-white/20 cursor-pointer"
      >
        {uiHidden ? <Eye className="h-4 w-4 text-[#D89B6E]" /> : <EyeOff className="h-4 w-4" />}
      </button>

      {/* SWIPEABLE TOP BAR (hidden when Eye toggle is active!) */}
      {!uiHidden ? (
        <div className="fixed inset-x-0 top-0 z-30 flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x pl-3 pr-14 pt-3 pb-2">
          <Link
            href="/spatia"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-surface/92 text-obsidian shadow-md backdrop-blur-md"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={toggleCamera}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold shadow-md backdrop-blur-md cursor-pointer whitespace-nowrap",
              cameraOn
                ? "bg-[#1F5E46] text-stone-surface"
                : "bg-obsidian/88 text-stone-surface border border-white/20"
            )}
          >
            {cameraOn ? <CameraOff className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
            {cameraState === "starting"
              ? "Starting..."
              : cameraOn
                ? "Cam Live"
                : "AR Camera"}
          </button>

          <button
            type="button"
            onClick={() => setFloatingControlsOpen((o) => !o)}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold shadow-md backdrop-blur-md cursor-pointer whitespace-nowrap",
              floatingControlsOpen
                ? "bg-[#D89B6E] text-obsidian"
                : "bg-stone-surface/92 text-obsidian"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Controls
          </button>

          <button
            type="button"
            onClick={() => setExportSignal((n) => n + 1)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#D89B6E] px-3 text-xs font-semibold text-obsidian shadow-md cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Phone AR
          </button>

          <Link
            href="/spatia/photo-studio"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-stone-surface/90 px-3 text-xs font-medium text-obsidian shadow-md backdrop-blur-md whitespace-nowrap"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            BG Cutout
          </Link>

          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-medium shadow-md backdrop-blur-md cursor-pointer whitespace-nowrap",
              showGrid
                ? "bg-obsidian text-stone-surface"
                : "bg-stone-surface/90 text-obsidian"
            )}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            Grid
          </button>

          <span className="shrink-0 rounded-full bg-obsidian/85 px-2.5 py-1 font-mono text-[9px] text-[#D89B6E] border border-white/15 whitespace-nowrap">
            {APP_VERSION} · Fixed menus &amp; cam
          </span>
        </div>
      ) : null}

      {/* Status / Error Toast */}
      {cameraError || toast ? (
        <div className="pointer-events-none fixed left-1/2 top-14 z-40 w-[90%] max-w-sm -translate-x-1/2 rounded-full bg-obsidian/92 px-4 py-2 text-center text-[11px] text-stone-surface shadow-xl backdrop-blur-md">
          {cameraError || toast}
        </div>
      ) : null}

      {/* RESTORED FLOATING PHOTOSHOP / ANGLE / SCALE / WALL-SNAP CONTROL MENU */}
      {!uiHidden && floatingControlsOpen ? (
        <div className="fixed right-2 top-14 bottom-[148px] z-40 flex w-[270px] max-w-[82vw] flex-col overflow-hidden rounded-2xl border border-white/20 bg-obsidian/92 text-stone-surface shadow-2xl backdrop-blur-xl">
          <div className="flex shrink-0 items-center justify-between border-b border-white/15 px-3.5 py-2.5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#D89B6E]">
              Angle · Scale · Color
            </span>
            <button
              type="button"
              onClick={() => setFloatingControlsOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
            {/* 1-Click Wall Snap Angle Presets */}
            <div className="space-y-1.5">
              <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-stone-surface/60">
                Snap Angle Presets
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateSelected({ rotationDeg: 35, tiltXDeg: 0, wallYDeg: 0 })}
                  className="h-8 rounded-lg border border-white/15 bg-white/10 text-[11px] font-medium cursor-pointer"
                >
                  Left (+35°)
                </button>
                <button
                  type="button"
                  onClick={() => updateSelected({ rotationDeg: -35, tiltXDeg: 0, wallYDeg: 0 })}
                  className="h-8 rounded-lg border border-white/15 bg-white/10 text-[11px] font-medium cursor-pointer"
                >
                  Right (-35°)
                </button>
                <button
                  type="button"
                  onClick={() => updateSelected({ rotationDeg: 0, tiltXDeg: 0, wallYDeg: 0 })}
                  className="h-8 rounded-lg border border-white/15 bg-white/10 text-[11px] font-medium cursor-pointer"
                >
                  Back Wall (0°)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateSelected({ rotationDeg: 0, tiltXDeg: 0, wallYDeg: 0, scale: 1 });
                    setSkewDeg(0);
                  }}
                  className="h-8 rounded-lg border border-[#D89B6E]/60 bg-[#D89B6E]/20 text-[11px] font-medium text-[#F5D2B7] cursor-pointer"
                >
                  Reset 1:1
                </button>
              </div>
            </div>

            {/* Transform Sliders (Scaling & Angles) */}
            {selected ? (
              <div className="space-y-2.5 border-t border-white/10 pt-3">
                <p className="truncate font-semibold text-stone-surface">{selected.title}</p>
                <label className="block space-y-1">
                  <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                    <span>Scale / Size</span>
                    <span>{Math.round(selected.scale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={2.4}
                    step={0.05}
                    value={selected.scale}
                    onChange={(e) => updateSelected({ scale: Number(e.target.value) })}
                    className="w-full accent-[#D89B6E]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                    <span>Rotate Angle (Y)</span>
                    <span>{selected.rotationDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={2}
                    value={selected.rotationDeg}
                    onChange={(e) => updateSelected({ rotationDeg: Number(e.target.value) })}
                    className="w-full accent-[#D89B6E]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                    <span>Tilt Angle (X)</span>
                    <span>{selected.tiltXDeg ?? 0}°</span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    value={selected.tiltXDeg ?? 0}
                    onChange={(e) => updateSelected({ tiltXDeg: Number(e.target.value) })}
                    className="w-full accent-[#D89B6E]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                    <span>Roll Angle (Z)</span>
                    <span>{selected.wallYDeg ?? 0}°</span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    value={selected.wallYDeg ?? 0}
                    onChange={(e) => updateSelected({ wallYDeg: Number(e.target.value) })}
                    className="w-full accent-[#D89B6E]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                    <span>Opacity</span>
                    <span>{selected.opacity ?? 100}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    step={1}
                    value={selected.opacity ?? 100}
                    onChange={(e) => updateSelected({ opacity: Number(e.target.value) })}
                    className="w-full accent-[#D89B6E]"
                  />
                </label>

                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => updateSelected({ flipX: !selected.flipX })}
                    className="flex h-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-[10px] font-medium cursor-pointer"
                  >
                    Flip H
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelected({ flipY: !selected.flipY })}
                    className="flex h-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-[10px] font-medium cursor-pointer"
                  >
                    Flip V
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = `dup-${Date.now()}`;
                      setItems((prev) => [
                        ...prev,
                        { ...selected, instanceId: id, x: selected.x + 0.65 },
                      ]);
                      setSelectedId(id);
                    }}
                    className="flex h-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelected}
                    className="flex h-8 items-center justify-center rounded-lg bg-[#B42318] text-white cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-stone-surface/60">Tap any item to adjust its angle and scale.</p>
            )}

            {/* Photoshop Lighting, Color & Perspective */}
            <div className="space-y-2.5 border-t border-white/10 pt-3">
              <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-stone-surface/60">
                Photoshop Lighting &amp; Perspective
              </span>
              <label className="block space-y-1">
                <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                  <span>Perspective Skew</span>
                  <span>{skewDeg}°</span>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={20}
                  step={1}
                  value={skewDeg}
                  onChange={(e) => setSkewDeg(Number(e.target.value))}
                  className="w-full accent-[#D89B6E]"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                  <span>Brightness</span>
                  <span>{fxBrightness}%</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={150}
                  step={2}
                  value={fxBrightness}
                  onChange={(e) => setFxBrightness(Number(e.target.value))}
                  className="w-full accent-[#D89B6E]"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                  <span>Contrast</span>
                  <span>{fxContrast}%</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={160}
                  step={2}
                  value={fxContrast}
                  onChange={(e) => setFxContrast(Number(e.target.value))}
                  className="w-full accent-[#D89B6E]"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                  <span>Saturation</span>
                  <span>{fxSaturation}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  step={2}
                  value={fxSaturation}
                  onChange={(e) => setFxSaturation(Number(e.target.value))}
                  className="w-full accent-[#D89B6E]"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                  <span>Hue Shift</span>
                  <span>{fxHue}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={2}
                  value={fxHue}
                  onChange={(e) => setFxHue(Number(e.target.value))}
                  className="w-full accent-[#D89B6E]"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setFxBrightness(100);
                  setFxContrast(100);
                  setFxSaturation(100);
                  setFxHue(0);
                  setSkewDeg(0);
                }}
                className="h-8 w-full rounded-lg border border-white/15 bg-white/10 text-[11px] cursor-pointer"
              >
                Reset Lighting &amp; Skew
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* INSTANT FLOATING SELECTION ACTIONS (Delete is ALWAYS 1 tap away!) */}
      {!uiHidden && selected && !expanded ? (
        <div className="fixed left-1/2 bottom-[140px] z-30 flex max-w-[95vw] -translate-x-1/2 items-center gap-1 overflow-x-auto no-scrollbar touch-pan-x rounded-full border border-white/20 bg-obsidian/88 px-2 py-1.5 shadow-xl backdrop-blur-md">
          <span className="shrink-0 px-2 text-[11px] font-semibold whitespace-nowrap">
            {selected.title}
          </span>
          <button
            type="button"
            onClick={() =>
              updateSelected({ rotationDeg: ((selected.rotationDeg + 45 + 180) % 360) - 180 })
            }
            aria-label="Rotate"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateSelected({ flipX: !selected.flipX })}
            aria-label="Flip"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 cursor-pointer"
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" />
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
            aria-label="Duplicate"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={deleteSelected}
            aria-label="Delete selected item"
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-[#B42318] px-2.5 text-[11px] font-semibold text-white cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      ) : null}

      {/* EXPANDABLE, SWIPEABLE FLOATING BOTTOM SHEET */}
      {!uiHidden ? (
        <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-2 pb-2 sm:px-4 sm:pb-4">
          <div className="w-full max-w-[460px] overflow-hidden rounded-[22px] border border-black/10 bg-stone-surface/94 text-obsidian shadow-[0_14px_45px_rgba(0,0,0,0.34)] backdrop-blur-xl">
            {/* Drag / Expand Toggle Handle */}
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="flex w-full items-center justify-center gap-1.5 pt-2 pb-1 text-[10px] font-mono uppercase tracking-[0.06em] text-ink-tertiary cursor-pointer"
            >
              <span className="h-1 w-9 rounded-full bg-stone-line-strong" />
              {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
            </button>

            {/* SWIPEABLE TAB BAR */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x px-3 pb-2">
              {(
                [
                  { id: "spaces", label: "Spaces", icon: LayoutGrid },
                  { id: "colors", label: "Colors", icon: Palette },
                  { id: "floors", label: "Floors", icon: Maximize2 },
                  { id: "ai", label: "AI Stylist", icon: Sparkles },
                  { id: "adjust", label: "Adjust", icon: SlidersHorizontal },
                  { id: "layers", label: `Items (${items.length})`, icon: Layers },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = tab === t.id && expanded;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => openTab(t.id)}
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-[11px] font-semibold whitespace-nowrap cursor-pointer",
                      active
                        ? "border-obsidian bg-obsidian text-stone-surface"
                        : "border-stone-line-strong bg-stone-canvas text-obsidian"
                    )}
                  >
                    <Icon className="h-3 w-3" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* COLLAPSED QUICK VIEW: Swatches + Add to Cart (exact minimal reference!) */}
            {!expanded ? (
              <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-0.5">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x py-0.5">
                  {(selectedMeta?.swatches ?? CATALOG_3D[0].swatches).map((sw) => {
                    const active =
                      (selected?.colorHex ?? "").toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.name}
                        type="button"
                        onClick={() => {
                          if (selected) updateSelected({ colorHex: sw.hex });
                          else openTab("spaces");
                        }}
                        title={sw.name}
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border cursor-pointer",
                          active
                            ? "border-obsidian ring-2 ring-obsidian ring-offset-1"
                            : "border-black/15"
                        )}
                        style={{ backgroundColor: sw.hex }}
                      >
                        {active ? (
                          <Check
                            className={cn(
                              "h-3.5 w-3.5",
                              sw.hex.toLowerCase() > "#b0b0b0" ? "text-obsidian" : "text-white"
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
                    selected
                      ? flash(`Added ${selected.title} · ${selectedMeta?.price ?? ""}`)
                      : openTab("spaces")
                  }
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-obsidian px-4 text-xs font-semibold text-stone-surface whitespace-nowrap cursor-pointer"
                >
                  {selected ? <ShoppingBag className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  {selected ? "Add to cart" : "Add Item"}
                </button>
              </div>
            ) : (
              /* EXPANDED SWIPEABLE TAB CONTENT */
              <div className="max-h-[42dvh] overflow-y-auto border-t border-stone-line px-3 py-3 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-tertiary">
                    {tab}
                  </span>
                  <button type="button" onClick={() => setExpanded(false)} className="p-0.5 cursor-pointer">
                    <X className="h-4 w-4 text-ink-tertiary" />
                  </button>
                </div>

                {tab === "spaces" ? (
                  <div className="space-y-2.5">
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar touch-pan-x pb-0.5">
                      {VERTICAL_FILTERS.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setFilter(v.id)}
                          className={cn(
                            "shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer",
                            filter === v.id
                              ? "border-obsidian bg-obsidian text-stone-surface"
                              : "border-stone-line-strong bg-stone-canvas"
                          )}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2 overflow-x-auto no-scrollbar touch-pan-x pb-1">
                      {filteredCatalog.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => addItem(item)}
                          className="flex min-w-[140px] shrink-0 flex-col items-start gap-1 rounded-xl border border-stone-line bg-stone-canvas p-3 text-left hover:border-obsidian cursor-pointer"
                        >
                          <span
                            className="h-5 w-5 rounded-full border border-black/15"
                            style={{ backgroundColor: item.defaultColor }}
                          />
                          <p className="text-xs font-semibold">{item.title}</p>
                          <p className="font-mono text-[10px] text-ink-tertiary">
                            + Place · {item.price}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {tab === "colors" ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold">
                      {selected ? `${selected.title} — 3D PBR Material` : "Tap an item first"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(selectedMeta?.swatches ?? []).map((sw) => (
                        <button
                          key={sw.name}
                          type="button"
                          onClick={() => updateSelected({ colorHex: sw.hex })}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer",
                            (selected?.colorHex ?? "").toLowerCase() === sw.hex.toLowerCase()
                              ? "border-obsidian bg-obsidian text-stone-surface"
                              : "border-stone-line-strong bg-stone-canvas"
                          )}
                        >
                          <span
                            className="h-4 w-4 rounded-full border border-black/20"
                            style={{ backgroundColor: sw.hex }}
                          />
                          {sw.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {tab === "floors" ? (
                  <div className="space-y-3">
                    <div className="flex gap-2 overflow-x-auto no-scrollbar touch-pan-x pb-0.5">
                      {FLOORBOARD_OPTIONS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setFloorboard(f.id);
                            flash(`Floorboard: ${f.label}`);
                          }}
                          className={cn(
                            "inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer",
                            floorboard === f.id
                              ? "border-obsidian bg-obsidian text-stone-surface"
                              : "border-stone-line-strong bg-stone-canvas"
                          )}
                        >
                          <span
                            className="h-4 w-4 rounded-full border border-black/20"
                            style={{ backgroundColor: f.swatch }}
                          />
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase text-ink-tertiary">
                        Wall:
                      </span>
                      {WALL_PAINTS.map((w) => (
                        <button
                          key={w.hex}
                          type="button"
                          title={w.label}
                          onClick={() => setWallColorHex(w.hex)}
                          className={cn(
                            "h-7 w-7 rounded-full border-2 cursor-pointer",
                            wallColorHex === w.hex ? "border-obsidian" : "border-stone-line"
                          )}
                          style={{ backgroundColor: w.hex }}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}

                {tab === "ai" ? (
                  <div className="space-y-2.5">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        runAiPrompt(aiPrompt);
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder='e.g. "Walnut floor", "Sage sofa"...'
                        className="h-9 min-w-0 flex-1 rounded-full border border-stone-line-strong bg-stone-canvas px-3 text-xs focus:border-obsidian focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="inline-flex h-9 items-center gap-1 rounded-full bg-obsidian px-4 text-xs font-semibold text-stone-surface cursor-pointer"
                      >
                        <Wand2 className="h-3.5 w-3.5 text-[#D89B6E]" />
                        Run
                      </button>
                    </form>
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar touch-pan-x pb-0.5">
                      {AI_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => runAiPrompt(chip)}
                          className="shrink-0 rounded-full border border-stone-line-strong bg-stone-canvas px-3 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {tab === "adjust" ? (
                  selected ? (
                    <div className="space-y-3">
                      <label className="block space-y-1">
                        <div className="flex justify-between font-mono text-[10px]">
                          <span>Scale / Resize</span>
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
                        <div className="flex justify-between font-mono text-[10px]">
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
                          className="flex h-9 items-center justify-center rounded-lg border border-stone-line-strong bg-stone-canvas text-[11px] cursor-pointer"
                        >
                          <FlipHorizontal2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSelected({ scale: 1 })}
                          className="flex h-9 items-center justify-center rounded-lg border border-stone-line-strong bg-stone-canvas font-mono text-[10px] cursor-pointer"
                        >
                          1:1
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const id = `dup-${Date.now()}`;
                            setItems((prev) => [
                              ...prev,
                              { ...selected, instanceId: id, x: selected.x + 0.65 },
                            ]);
                            setSelectedId(id);
                          }}
                          className="flex h-9 items-center justify-center rounded-lg border border-stone-line-strong bg-stone-canvas cursor-pointer"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={deleteSelected}
                          className="flex h-9 items-center justify-center rounded-lg bg-[#B42318] text-white cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-ink-tertiary">Tap any 3D object in the room to adjust.</p>
                  )
                ) : null}

                {tab === "layers" ? (
                  <div className="space-y-1.5">
                    {items.map((it) => (
                      <div
                        key={it.instanceId}
                        onClick={() => setSelectedId(it.instanceId)}
                        className={cn(
                          "flex items-center justify-between rounded-xl border px-3 py-2 cursor-pointer",
                          it.instanceId === selectedId
                            ? "border-obsidian bg-obsidian text-stone-surface"
                            : "border-stone-line bg-stone-canvas"
                        )}
                      >
                        <span className="text-xs font-medium">{it.title}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setItems((prev) => prev.filter((x) => x.instanceId !== it.instanceId));
                            if (selectedId === it.instanceId) setSelectedId(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#B42318] px-2.5 py-1 text-[10px] font-semibold text-white cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Subtle bottom version stamp visible even inside full-bleed AR */}
      {!uiHidden ? (
        <div className="pointer-events-none fixed bottom-0.5 right-2 z-50 font-mono text-[8px] text-stone-surface/65 drop-shadow">
          {APP_VERSION} · {APP_RELEASE_NOTE}
        </div>
      ) : null}

      <ModelViewerArModal
        glbUrl={glbUrl}
        onClose={() => {
          setGlbUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return null;
          });
        }}
      />
    </div>
  );
}
