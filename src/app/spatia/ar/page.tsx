"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  FlipHorizontal2,
  RotateCw,
  Copy,
  Trash2,
  Grid3X3,
  Smartphone,
  Sparkles,
  Wand2,
  Layers,
  ImagePlus,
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
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const CATALOG_3D: {
  key: FurnitureModelKey;
  title: string;
  price: string;
  defaultColor: string;
  defaultY: number;
  swatches: { name: string; hex: string }[];
}[] = [
  {
    key: "furniture",
    title: "Lounge Chair",
    price: "₹38,900",
    defaultColor: "#EAE4D8",
    defaultY: 0,
    swatches: [
      { name: "Cream", hex: "#EAE4D8" },
      { name: "Sage", hex: "#7C8B74" },
      { name: "Terracotta", hex: "#A45B3E" },
      { name: "Charcoal", hex: "#2A2A28" },
    ],
  },
  {
    key: "sofa",
    title: "3-Seat Sofa",
    price: "₹74,900",
    defaultColor: "#E4DDD1",
    defaultY: 0,
    swatches: [
      { name: "Oatmeal", hex: "#E4DDD1" },
      { name: "Sage Moss", hex: "#6F7F68" },
      { name: "Navy", hex: "#35475C" },
      { name: "Espresso", hex: "#43342A" },
    ],
  },
  {
    key: "flooring_rugs",
    title: "Area Rug",
    price: "₹16,400",
    defaultColor: "#DDD4C4",
    defaultY: 0,
    swatches: [
      { name: "Oatmeal", hex: "#DDD4C4" },
      { name: "Sand", hex: "#C4AF92" },
    ],
  },
  {
    key: "sanitary",
    title: "Bath Vanity",
    price: "₹54,900",
    defaultColor: "#D6CFC3",
    defaultY: 0,
    swatches: [
      { name: "Warm Stone", hex: "#D6CFC3" },
      { name: "Travertine", hex: "#C9BCA8" },
      { name: "Matte Onyx", hex: "#2D2C2A" },
    ],
  },
  {
    key: "art_crafts",
    title: "Wall Art",
    price: "₹11,900",
    defaultColor: "#C49A6C",
    defaultY: 0,
    swatches: [
      { name: "Natural Oak", hex: "#C49A6C" },
      { name: "Walnut", hex: "#5A3D28" },
    ],
  },
  {
    key: "nursery",
    title: "Olive Tree",
    price: "₹7,800",
    defaultColor: "#D8CEBE",
    defaultY: 0,
    swatches: [
      { name: "Sand Pot", hex: "#D8CEBE" },
      { name: "Terracotta", hex: "#A45B3E" },
      { name: "Charcoal", hex: "#2D2C2A" },
    ],
  },
  {
    key: "lighting_decor",
    title: "Floor Lamp",
    price: "₹9,400",
    defaultColor: "#F2E9D8",
    defaultY: 0,
    swatches: [
      { name: "Warm Paper", hex: "#F2E9D8" },
      { name: "Amber", hex: "#E6C79C" },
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

export default function SpatiaTrue3DArPage() {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  const [items, setItems] = React.useState<Scene3DObject[]>([
    {
      instanceId: "init-rug",
      modelKey: "flooring_rugs",
      title: "Area Rug",
      colorHex: "#DDD4C4",
      x: 0,
      z: 0.25,
      y: 0,
      rotationDeg: 0,
      scale: 1,
      flipX: false,
    },
    {
      instanceId: "init-sofa",
      modelKey: "sofa",
      title: "3-Seat Sofa",
      colorHex: "#E4DDD1",
      x: 0,
      z: -0.95,
      y: 0,
      rotationDeg: 0,
      scale: 1,
      flipX: false,
    },
    {
      instanceId: "init-chair",
      modelKey: "furniture",
      title: "Lounge Chair",
      colorHex: "#7C8B74",
      x: 1.45,
      z: 0.35,
      y: 0,
      rotationDeg: -38,
      scale: 1,
      flipX: false,
    },
    {
      instanceId: "init-plant",
      modelKey: "nursery",
      title: "Olive Tree",
      colorHex: "#D8CEBE",
      x: -1.65,
      z: -1.15,
      y: 0,
      rotationDeg: 0,
      scale: 1,
      flipX: false,
    },
    {
      instanceId: "init-lamp",
      modelKey: "lighting_decor",
      title: "Floor Lamp",
      colorHex: "#F2E9D8",
      x: 1.65,
      z: -1.25,
      y: 0,
      rotationDeg: 0,
      scale: 1,
      flipX: false,
    },
    {
      instanceId: "init-art",
      modelKey: "art_crafts",
      title: "Wall Art",
      colorHex: "#C49A6C",
      x: 0,
      z: -2.53,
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
  const [showGrid, setShowGrid] = React.useState(false);
  const [panelOpen, setPanelOpen] = React.useState(true);
  const [aiPrompt, setAiPrompt] = React.useState("");
  const [notice, setNotice] = React.useState<string | null>(null);
  const [exportSignal, setExportSignal] = React.useState(0);
  const [glbUrl, setGlbUrl] = React.useState<string | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  React.useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const selected = items.find((i) => i.instanceId === selectedId) ?? null;
  const selectedMeta = selected
    ? CATALOG_3D.find((c) => c.key === selected.modelKey) ?? CATALOG_3D[0]
    : null;

  const updateSelected = (patch: Partial<Scene3DObject>) => {
    if (!selectedId) return;
    setItems((prev) =>
      prev.map((it) => (it.instanceId === selectedId ? { ...it, ...patch } : it))
    );
  };

  const addItem = (meta: (typeof CATALOG_3D)[number]) => {
    const id = `obj-${Date.now()}`;
    const isWall = meta.key === "art_crafts" || meta.key === "sanitary";
    const next: Scene3DObject = {
      instanceId: id,
      modelKey: meta.key,
      title: meta.title,
      colorHex: meta.defaultColor,
      x: isWall ? 0 : ((items.length % 3) - 1) * 0.9,
      z: meta.key === "art_crafts" ? -2.53 : meta.key === "sanitary" ? -2.25 : 0.4,
      y: meta.defaultY,
      rotationDeg: 0,
      scale: 1,
      flipX: false,
    };
    setItems((prev) => [...prev, next]);
    setSelectedId(id);
    flash(`Added 3D ${meta.title} — drag anywhere on floor`);
  };

  const toggleLiveCamera = async () => {
    if (cameraOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCameraOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
      flash("Live AR Camera active behind 3D furniture");
    } catch {
      flash("Camera permission unavailable — using 3D Studio Room");
    }
  };

  const applyAiCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const q = aiPrompt.trim().toLowerCase();
    if (!q) return;

    if (q.includes("walnut")) setFloorboard("herringbone_walnut");
    else if (q.includes("oak")) setFloorboard("light_oak");
    else if (q.includes("concrete")) setFloorboard("concrete");
    else if (q.includes("marble") || q.includes("travertine")) setFloorboard("travertine");
    else if (q.includes("slate") || q.includes("dark floor")) setFloorboard("charcoal_slate");

    if (q.includes("sage")) {
      setItems((prev) =>
        prev.map((it) =>
          it.modelKey === "sofa" || it.modelKey === "furniture"
            ? { ...it, colorHex: "#7C8B74" }
            : it
        )
      );
      setWallColorHex("#D4DBD0");
    } else if (q.includes("terracotta") || q.includes("warm")) {
      setItems((prev) =>
        prev.map((it) =>
          it.modelKey === "furniture" ? { ...it, colorHex: "#A45B3E" } : it
        )
      );
      setWallColorHex("#DFCFC2");
    } else if (q.includes("charcoal") || q.includes("black")) {
      setItems((prev) =>
        prev.map((it) =>
          it.modelKey === "sofa" || it.modelKey === "furniture"
            ? { ...it, colorHex: "#2D2D2B" }
            : it
        )
      );
    }

    if (q.includes("vanity") || q.includes("bath")) {
      addItem(CATALOG_3D.find((c) => c.key === "sanitary")!);
    } else if (q.includes("lamp") || q.includes("light")) {
      addItem(CATALOG_3D.find((c) => c.key === "lighting_decor")!);
    } else if (q.includes("plant") || q.includes("tree")) {
      addItem(CATALOG_3D.find((c) => c.key === "nursery")!);
    }

    flash(`Applied AI instruction: "${aiPrompt}"`);
    setAiPrompt("");
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-obsidian text-stone-surface">
      {/* Top Bar */}
      <header className="z-30 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-obsidian px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/spatia"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-white/15 hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-[0.06em]">
            Spatia 3D WebAR
          </span>
          <Link
            href="/spatia/photo-studio"
            className="hidden md:inline-flex h-7 items-center gap-1 rounded-sm border border-white/15 px-2 text-[10px] text-stone-surface/80 hover:border-[#D89B6E]"
          >
            <ImagePlus className="h-3 w-3" />
            Photo Cutout Studio
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleLiveCamera}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-[11px] font-medium cursor-pointer",
              cameraOn
                ? "border-[#1F5E46] bg-[#1F5E46] text-stone-surface"
                : "border-white/20 bg-white/10"
            )}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{cameraOn ? "Camera On" : "AR Camera"}</span>
          </button>

          <button
            type="button"
            onClick={() => setExportSignal((n) => n + 1)}
            className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-[#D89B6E] px-2.5 text-[11px] font-semibold text-obsidian hover:bg-[#c88d61] cursor-pointer"
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Launch Phone AR</span>
            <span className="sm:hidden">AR</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-sm border cursor-pointer",
              showGrid ? "border-stone-surface bg-stone-surface text-obsidian" : "border-white/15"
            )}
            title="Floor measurement grid"
          >
            <Grid3X3 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen((o) => !o)}
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 cursor-pointer"
            title="Toggle controls"
          >
            <Layers className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Main 3D Stage + Right Inspector */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        <div className="relative flex-1 bg-[#1A1A18]">
          {/* Real Live Rear Camera Pass-Through Layer */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={cn(
              "pointer-events-none absolute inset-0 h-full w-full object-cover",
              cameraOn ? "opacity-100" : "opacity-0"
            )}
          />

          {/* Real 3D Three.js WebGL PBR Room */}
          <div className="absolute inset-0">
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

          {notice ? (
            <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-sm border border-white/15 bg-obsidian/90 px-3 py-1.5 text-[11px] backdrop-blur-md">
              {notice}
            </div>
          ) : (
            <div className="pointer-events-none absolute left-3 top-3 z-20 hidden rounded-sm bg-obsidian/70 px-2.5 py-1 font-mono text-[10px] text-stone-surface/85 sm:block">
              True 3D PBR Meshes · Drag furniture on floor · Drag empty space to orbit 360°
            </div>
          )}
        </div>

        {/* Right Controls Panel (Floorboards, Wall Paint, Live 3D Color, Transform) */}
        {panelOpen ? (
          <aside className="absolute inset-y-0 right-0 z-20 flex w-[280px] max-w-[85vw] flex-col border-l border-white/15 bg-[#141413]/95 backdrop-blur-md lg:static lg:w-[300px]">
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#D89B6E]">
                3D Room &amp; Object Controls
              </span>
              <button type="button" onClick={() => setPanelOpen(false)} className="cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
              {/* Swappable 3D Floorboards */}
              <section className="space-y-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface/70">
                  Floorboards &amp; Flooring
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {FLOORBOARD_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setFloorboard(f.id);
                        flash(`Floorboard -> ${f.label}`);
                      }}
                      className={cn(
                        "flex items-center gap-2 rounded-sm border px-2 py-1.5 text-left text-[11px] cursor-pointer",
                        floorboard === f.id
                          ? "border-[#D89B6E] bg-white/10 font-semibold"
                          : "border-white/15 bg-white/5"
                      )}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-[2px] border border-white/25"
                        style={{ backgroundColor: f.swatch }}
                      />
                      <span className="truncate">{f.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Wall Paint */}
              <section className="space-y-2 border-t border-white/10 pt-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface/70">
                  Wall Paint Color
                </span>
                <div className="flex items-center gap-2">
                  {WALL_PAINTS.map((w) => (
                    <button
                      key={w.hex}
                      type="button"
                      title={w.label}
                      onClick={() => setWallColorHex(w.hex)}
                      className={cn(
                        "h-7 w-7 rounded-full border-2 cursor-pointer",
                        wallColorHex === w.hex ? "border-[#D89B6E]" : "border-white/25"
                      )}
                      style={{ backgroundColor: w.hex }}
                    />
                  ))}
                </div>
              </section>

              {/* Selected 3D Object Controls */}
              {selected && selectedMeta ? (
                <section className="space-y-3 border-t border-white/10 pt-3">
                  <div>
                    <p className="text-xs font-semibold">{selected.title}</p>
                    <p className="font-mono text-[10px] text-stone-surface/55">
                      Live 3D PBR Material
                    </p>
                  </div>

                  {/* Real 3D Color Swap */}
                  <div>
                    <span className="font-mono text-[10px] uppercase text-stone-surface/70">
                      Swap 3D Color
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {selectedMeta.swatches.map((sw) => (
                        <button
                          key={sw.name}
                          type="button"
                          onClick={() => updateSelected({ colorHex: sw.hex })}
                          title={sw.name}
                          className={cn(
                            "flex items-center gap-1.5 rounded-sm border px-2 py-1 text-[10px] cursor-pointer",
                            selected.colorHex.toLowerCase() === sw.hex.toLowerCase()
                              ? "border-[#D89B6E] bg-white/15"
                              : "border-white/15 bg-white/5"
                          )}
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-white/30"
                            style={{ backgroundColor: sw.hex }}
                          />
                          {sw.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[10px] font-mono">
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
                      className="w-full accent-[#D89B6E]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span>Scale</span>
                      <span>{Math.round(selected.scale * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={1.8}
                      step={0.05}
                      value={selected.scale}
                      onChange={(e) => updateSelected({ scale: Number(e.target.value) })}
                      className="w-full accent-[#D89B6E]"
                    />
                  </label>

                  <div className="grid grid-cols-5 gap-1">
                    <button
                      type="button"
                      onClick={() => updateSelected({ flipX: !selected.flipX })}
                      title="Mirror flip"
                      className="flex h-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 cursor-pointer"
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelected({ rotationDeg: ((selected.rotationDeg + 45 + 180) % 360) - 180 })
                      }
                      title="Rotate +45°"
                      className="flex h-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 cursor-pointer"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSelected({ scale: 1 })}
                      title="True 1:1 Scale"
                      className="flex h-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 cursor-pointer"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const id = `dup-${Date.now()}`;
                        setItems((prev) => [
                          ...prev,
                          { ...selected, instanceId: id, x: selected.x + 0.65, z: selected.z + 0.25 },
                        ]);
                        setSelectedId(id);
                      }}
                      title="Duplicate"
                      className="flex h-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setItems((prev) => prev.filter((it) => it.instanceId !== selectedId));
                        setSelectedId(null);
                      }}
                      title="Delete"
                      className="flex h-8 items-center justify-center rounded-sm border border-[#f2c4be]/40 bg-white/5 text-[#FCA5A5] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </section>
              ) : (
                <p className="border-t border-white/10 pt-3 text-[11px] text-stone-surface/60">
                  Tap any 3D furniture piece in the room to change color, rotate, scale, or flip.
                </p>
              )}
            </div>
          </aside>
        ) : null}
      </div>

      {/* Bottom Dock: AI Stylist + Add 3D Furniture Strip */}
      <div className="z-30 shrink-0 border-t border-white/15 bg-obsidian px-3 py-2.5 space-y-2">
        <form onSubmit={applyAiCommand} className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-[180px] flex-1 items-center gap-2 rounded-sm border border-white/20 bg-white/5 px-2.5">
            <Wand2 className="h-3.5 w-3.5 shrink-0 text-[#D89B6E]" />
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='Try: "Walnut floorboards", "Sage sofa", "Add vanity", "Concrete floor"...'
              className="h-8 flex-1 bg-transparent text-xs text-stone-surface placeholder:text-stone-surface/45 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="bronze" size="sm">
            <Sparkles className="h-3.5 w-3.5" />
            Apply AI
          </Button>
        </form>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {CATALOG_3D.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => addItem(item)}
              className="flex shrink-0 items-center gap-2 rounded-sm border border-white/15 bg-obsidian-soft px-3 py-2 text-left hover:border-[#D89B6E] cursor-pointer"
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-white/30"
                style={{ backgroundColor: item.defaultColor }}
              />
              <div>
                <p className="text-[11px] font-medium whitespace-nowrap">+ {item.title}</p>
                <p className="font-mono text-[9px] text-stone-surface/60">3D PBR · {item.price}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Real Binary .GLB WebXR / Android Scene Viewer / iOS Quick Look Modal */}
      <ModelViewerArModal glbUrl={glbUrl} onClose={() => setGlbUrl(null)} />
    </div>
  );
}
