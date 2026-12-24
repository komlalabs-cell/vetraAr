"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FlipHorizontal2,
  RotateCw,
  Copy,
  Trash2,
  Grid3X3,
  Ruler,
  Sparkles,
  Share2,
  ShoppingBag,
  Camera,
  Upload,
  X,
  Check,
  MessageCircle,
  Globe,
  Maximize2,
  Wand2,
} from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { calculateRoomFit } from "@/modules/measurements/room-fit";
import { cn, formatMoney } from "@/lib/utils";
import {
  SPATIA_VERTICALS,
  type PlacedRoomItem,
  type RoomDimensions,
  type SpatiaProduct,
  type SpatiaVertical,
} from "@/modules/catalog/spatia-types";

const HudFlipIcon = FlipHorizontal2;

export default function SpatiaArStudioPage() {
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  const [catalog, setCatalog] = React.useState<SpatiaProduct[]>([]);
  const [vertical, setVertical] = React.useState<SpatiaVertical | "all">("all");
  const [items, setItems] = React.useState<PlacedRoomItem[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [dragState, setDragState] = React.useState<{ id: string } | null>(null);

  const [bgMode, setBgMode] = React.useState<"room_photo" | "live_camera" | "webxr">("room_photo");
  const [roomPhotoUrl, setRoomPhotoUrl] = React.useState<string>("/spatia/room-living.jpg");
  const [showGrid, setShowGrid] = React.useState(false);
  const [hudLeft, setHudLeft] = React.useState(false);

  // AI Room Fit & Tape Measure
  const [measureOpen, setMeasureOpen] = React.useState(false);
  const [roomDims, setRoomDims] = React.useState<RoomDimensions>({
    lengthCm: 420,
    widthCm: 340,
    heightCm: 290,
  });

  // AI Room Stylist prompt
  const [aiPrompt, setAiPrompt] = React.useState("");
  const [aiNotice, setAiNotice] = React.useState<string | null>(null);
  const [aiBusy, setAiBusy] = React.useState(false);

  // Save & Share modal
  const [shareOpen, setShareOpen] = React.useState(false);
  const [roomTitle, setRoomTitle] = React.useState("Warm Scandinavian Living Room");
  const [savedShareUrl, setSavedShareUrl] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2400);
  };

  React.useEffect(() => {
    fetch("/api/spatia/products")
      .then((r) => r.json())
      .then((data) => {
        const list: SpatiaProduct[] = data.products ?? [];
        setCatalog(list);

        // Pre-load either a shared room or an initial curated armchair + rug staging
        const params = new URLSearchParams(window.location.search);
        const roomSlug = params.get("room");
        if (roomSlug) {
          fetch(`/api/spatia/rooms/${encodeURIComponent(roomSlug)}`)
            .then((rr) => rr.json())
            .then((rd) => {
              if (rd.room?.items?.length) {
                setItems(rd.room.items);
                setRoomDims(rd.room.roomDims);
                setRoomTitle(rd.room.title);
                setSelectedId(rd.room.items[0].instanceId);
              }
            })
            .catch(() => {});
          return;
        }

        const addSku = params.get("add");
        const starterRug = list.find((p) => p.vertical === "flooring_rugs");
        const starterMain =
          (addSku ? list.find((p) => p.sku === addSku) : null) ||
          list.find((p) => p.vertical === "furniture");

        const initial: PlacedRoomItem[] = [];
        if (starterRug) {
          initial.push({
            instanceId: "init-rug",
            productId: starterRug.id,
            sku: starterRug.sku,
            title: starterRug.title,
            vertical: starterRug.vertical,
            placementSurface: starterRug.placementSurface,
            imageUrl: starterRug.imageUrl,
            variantId: starterRug.variants[0].id,
            variantName: starterRug.variants[0].name,
            colorHex: starterRug.variants[0].colorHex,
            priceMinor: starterRug.basePriceMinor,
            lengthCm: starterRug.lengthCm,
            widthCm: starterRug.widthCm,
            heightCm: starterRug.heightCm,
            xPct: 50,
            yPct: 74,
            rotationDeg: 0,
            scale: 1.35,
            flipX: false,
            zIndex: 1,
          });
        }
        if (starterMain) {
          initial.push({
            instanceId: "init-main",
            productId: starterMain.id,
            sku: starterMain.sku,
            title: starterMain.title,
            vertical: starterMain.vertical,
            placementSurface: starterMain.placementSurface,
            imageUrl: starterMain.imageUrl,
            variantId: starterMain.variants[0].id,
            variantName: starterMain.variants[0].name,
            colorHex: starterMain.variants[0].colorHex,
            priceMinor: starterMain.basePriceMinor,
            lengthCm: starterMain.lengthCm,
            widthCm: starterMain.widthCm,
            heightCm: starterMain.heightCm,
            xPct: starterMain.placementSurface === "wall" ? 50 : 44,
            yPct: starterMain.placementSurface === "wall" ? 36 : 60,
            rotationDeg: 0,
            scale: 1,
            flipX: false,
            zIndex: 4,
          });
        }
        setItems(initial);
        setSelectedId(initial[initial.length - 1]?.instanceId ?? null);
      })
      .catch(() => {});

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const selectedItem = items.find((i) => i.instanceId === selectedId) ?? null;
  const selectedProduct = selectedItem
    ? catalog.find((p) => p.id === selectedItem.productId) ?? null
    : null;
  const fitReport = React.useMemo(
    () => calculateRoomFit(roomDims, items),
    [roomDims, items]
  );
  const totalRoomMinor = items.reduce((s, it) => s + it.priceMinor, 0);

  const visibleCatalog =
    vertical === "all" ? catalog : catalog.filter((p) => p.vertical === vertical);

  const placeProduct = (p: SpatiaProduct) => {
    const v = p.variants[0];
    const id = `inst-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const newItem: PlacedRoomItem = {
      instanceId: id,
      productId: p.id,
      sku: p.sku,
      title: p.title,
      vertical: p.vertical,
      placementSurface: p.placementSurface,
      imageUrl: p.imageUrl,
      variantId: v?.id ?? "default",
      variantName: v?.name ?? "Standard",
      colorHex: v?.colorHex ?? "#DDD4C4",
      priceMinor: p.basePriceMinor + (v?.priceDeltaMinor ?? 0),
      lengthCm: p.lengthCm,
      widthCm: p.widthCm,
      heightCm: p.heightCm,
      xPct: p.placementSurface === "wall" ? 50 : 52 + ((items.length * 7) % 18) - 9,
      yPct: p.placementSurface === "wall" ? 34 : p.vertical === "flooring_rugs" ? 75 : 62,
      rotationDeg: 0,
      scale: p.vertical === "flooring_rugs" ? 1.3 : 1,
      flipX: false,
      zIndex: p.vertical === "flooring_rugs" ? 1 : items.length + 3,
    };
    setItems((prev) => [...prev, newItem]);
    setSelectedId(id);
    flash(`Placed ${p.title}`);
  };

  const updateSelected = (patch: Partial<PlacedRoomItem>) => {
    if (!selectedId) return;
    setItems((prev) =>
      prev.map((it) => (it.instanceId === selectedId ? { ...it, ...patch } : it))
    );
  };

  const duplicateSelected = () => {
    if (!selectedItem) return;
    const id = `dup-${Date.now()}`;
    const copy: PlacedRoomItem = {
      ...selectedItem,
      instanceId: id,
      xPct: Math.min(86, selectedItem.xPct + 8),
      yPct: Math.min(84, selectedItem.yPct + 4),
      zIndex: items.length + 4,
    };
    setItems((prev) => [...prev, copy]);
    setSelectedId(id);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    setItems((prev) => prev.filter((it) => it.instanceId !== selectedId));
    setSelectedId(null);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(12, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
    setItems((prev) =>
      prev.map((it) => (it.instanceId === dragState.id ? { ...it, xPct, yPct } : it))
    );
  };

  const toggleCameraMode = async () => {
    if (bgMode === "live_camera") {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setBgMode("room_photo");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setBgMode("live_camera");
    } catch {
      flash("Camera unavailable — staying in Room Photo mode");
    }
  };

  const handleRoomPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRoomPhotoUrl(reader.result);
        setBgMode("room_photo");
        flash("Custom room photo loaded");
      }
    };
    reader.readAsDataURL(file);
  };

  const runAiStylist = async (customPrompt?: string) => {
    const text = (customPrompt ?? aiPrompt).trim();
    if (!text) return;
    setAiBusy(true);
    setAiNotice(null);
    try {
      const res = await fetch("/api/spatia/ai-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, items }),
      });
      const data = await res.json();
      if (res.ok) {
        setItems(data.items ?? []);
        setAiNotice(data.summary);
        setAiPrompt("");
        if (data.items?.length) {
          setSelectedId(data.items[data.items.length - 1].instanceId);
        }
      }
    } finally {
      setAiBusy(false);
    }
  };

  const saveAndOpenShare = async () => {
    if (items.length === 0) {
      flash("Place at least one item first");
      return;
    }
    setShareOpen(true);
    const res = await fetch("/api/spatia/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: roomTitle,
        backgroundMode: bgMode,
        roomDims,
        items,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSavedShareUrl(data.shareUrl);
    }
  };

  const waUrl = savedShareUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `See my staged room "${roomTitle}" (${items.length} items · ${formatMoney(
          totalRoomMinor
        )}): ${savedShareUrl}`
      )}`
    : "#";

  const fbUrl = savedShareUrl
    ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(savedShareUrl)}`
    : "#";

  return (
    <div className="flex min-h-[100dvh] flex-col bg-obsidian text-stone-surface">
      {/* Top Bar */}
      <header className="z-40 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-obsidian/95 px-3 backdrop-blur-md">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/spatia"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-white/15 hover:bg-white/10"
            aria-label="Back to Spatia storefront"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-[0.06em]">
            Spatia AR Studio
          </span>
          <Badge
            tone={
              fitReport.status === "fits"
                ? "verified"
                : fitReport.status === "tight"
                  ? "bronze"
                  : "alert"
            }
            mono
            className="hidden sm:inline-flex"
          >
            {fitReport.label}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleCameraMode}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-sm border px-2 text-[10px] font-medium cursor-pointer",
              bgMode === "live_camera"
                ? "border-[#1F5E46] bg-[#1F5E46] text-stone-surface"
                : "border-white/15 bg-white/5"
            )}
          >
            <Camera className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {bgMode === "live_camera" ? "Live Cam" : "Camera"}
            </span>
          </button>
          <label className="inline-flex h-8 items-center gap-1 rounded-sm border border-white/15 bg-white/5 px-2 text-[10px] font-medium cursor-pointer">
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Room Photo</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleRoomPhotoUpload} />
          </label>
          <button
            type="button"
            onClick={() => setMeasureOpen((m) => !m)}
            title="AI Room Fit & Measure"
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-sm border cursor-pointer",
              measureOpen ? "border-stone-surface bg-stone-surface text-obsidian" : "border-white/15"
            )}
          >
            <Ruler className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            title="Surface Grid"
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-sm border cursor-pointer",
              showGrid ? "border-stone-surface bg-stone-surface text-obsidian" : "border-white/15"
            )}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setItems([]);
              setSelectedId(null);
            }}
            className="h-8 rounded-sm border border-white/15 px-2 text-[10px] text-stone-surface/80 hover:text-stone-surface cursor-pointer"
          >
            Clear
          </button>
        </div>
      </header>

      {/* Main Full-Bleed AR Stage */}
      <div
        ref={stageRef}
        onPointerMove={handleStagePointerMove}
        onPointerUp={() => setDragState(null)}
        onPointerLeave={() => setDragState(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setSelectedId(null);
        }}
        className="relative flex-1 min-h-[400px] overflow-hidden bg-[#181816] select-none touch-none"
      >
        {/* Background Layer: Live Camera or Room Photo */}
        {bgMode === "live_camera" ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <img
            src={roomPhotoUrl}
            alt="Staged interior room"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        )}

        {/* Perspective Surface Grid Overlay */}
        {showGrid ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-[linear-gradient(rgba(255,255,255,0.22)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.22)_1px,transparent_1px)] bg-[size:42px_42px] [transform:perspective(500px)_rotateX(52deg)] origin-bottom" />
        ) : null}

        {/* Placed AR Items */}
        {items.map((item) => {
          const isSelected = item.instanceId === selectedId;
          return (
            <div
              key={item.instanceId}
              onPointerDown={(e) => {
                e.stopPropagation();
                setSelectedId(item.instanceId);
                setDragState({ id: item.instanceId });
              }}
              style={{
                left: `${item.xPct}%`,
                top: `${item.yPct}%`,
                zIndex: item.zIndex,
                transform: `translate(-50%, -50%) rotate(${item.rotationDeg}deg) scale(${item.scale}) scaleX(${item.flipX ? -1 : 1})`,
              }}
              className={cn(
                "absolute cursor-grab active:cursor-grabbing rounded-sm transition-shadow",
                isSelected && "ring-2 ring-stone-surface shadow-2xl"
              )}
            >
              <img
                src={item.imageUrl}
                alt={item.title}
                draggable={false}
                className={cn(
                  "pointer-events-none object-contain drop-shadow-[0_18px_22px_rgba(0,0,0,0.34)]",
                  item.vertical === "flooring_rugs"
                    ? "w-56 sm:w-80 opacity-95"
                    : item.vertical === "art_crafts"
                      ? "w-32 sm:w-44"
                      : item.vertical === "nursery"
                        ? "w-28 sm:w-40"
                        : "w-36 sm:w-52"
                )}
              />
              {isSelected ? (
                <div
                  style={{ transform: `scaleX(${item.flipX ? -1 : 1})` }}
                  className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-obsidian/90 px-2 py-0.5 font-mono text-[10px] text-stone-surface"
                >
                  {item.rotationDeg}° · {Math.round(item.scale * 100)}%
                </div>
              ) : null}
            </div>
          );
        })}

        {/* Toast / AI notice */}
        {notice || aiNotice ? (
          <div className="absolute left-1/2 top-3 z-30 -translate-x-1/2 max-w-[90%] rounded-sm border border-white/15 bg-obsidian/90 px-3 py-1.5 text-[11px] backdrop-blur-md">
            {aiNotice || notice}
          </div>
        ) : null}

        {/* Floating Quick Controls (Flip left/right HUD handedness) */}
        <div
          className={cn(
            "absolute top-14 z-30 flex flex-col gap-1.5",
            hudLeft ? "left-3" : "right-3"
          )}
        >
          <button
            type="button"
            onClick={() => setHudLeft((l) => !l)}
            title="Flip HUD Controls left/right"
            className="flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 bg-obsidian/85 backdrop-blur-md cursor-pointer"
          >
            <HudFlipIcon className="h-4 w-4 text-[#D89B6E]" />
          </button>
          {selectedItem ? (
            <>
              <button
                type="button"
                onClick={() => updateSelected({ flipX: !selectedItem.flipX })}
                title="Flip item horizontally"
                className="flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 bg-obsidian/85 backdrop-blur-md cursor-pointer"
              >
                <FlipHorizontal2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSelected({ rotationDeg: (selectedItem.rotationDeg + 45) % 360 })
                }
                title="Rotate +45°"
                className="flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 bg-obsidian/85 backdrop-blur-md cursor-pointer"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => updateSelected({ scale: 1 })}
                title="Reset to True 1:1 Scale"
                className="flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 bg-obsidian/85 backdrop-blur-md cursor-pointer"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={duplicateSelected}
                title="Duplicate item"
                className="flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 bg-obsidian/85 backdrop-blur-md cursor-pointer"
              >
                <Copy className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={deleteSelected}
                title="Delete item"
                className="flex h-10 w-10 items-center justify-center rounded-sm border border-[#f2c4be]/40 bg-obsidian/85 text-[#FCA5A5] backdrop-blur-md cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          ) : null}
        </div>

        {/* AI Room-Fit & Measurement Panel */}
        {measureOpen ? (
          <div className="absolute left-3 top-14 z-30 w-[260px] rounded-sm border border-white/15 bg-obsidian/92 p-3 text-xs backdrop-blur-md space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em]">
                AI Room Fit Calculator
              </span>
              <button type="button" onClick={() => setMeasureOpen(false)} className="cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(["lengthCm", "widthCm", "heightCm"] as const).map((k) => (
                <label key={k} className="text-[9px] font-mono uppercase text-stone-surface/65">
                  {k.replace("Cm", "")} cm
                  <input
                    type="number"
                    value={roomDims[k]}
                    onChange={(e) =>
                      setRoomDims((d) => ({ ...d, [k]: Number(e.target.value) || 100 }))
                    }
                    className="mt-0.5 h-7 w-full rounded-sm border border-white/20 bg-white/10 px-1.5 font-mono text-[11px] text-stone-surface"
                  />
                </label>
              ))}
            </div>
            <div className="rounded-sm border border-white/15 bg-white/5 p-2 text-[11px] space-y-1">
              <div className="flex justify-between">
                <span>Status</span>
                <strong
                  className={
                    fitReport.status === "fits"
                      ? "text-[#4ADE80]"
                      : fitReport.status === "tight"
                        ? "text-[#D89B6E]"
                        : "text-[#FCA5A5]"
                  }
                >
                  {fitReport.label}
                </strong>
              </div>
              <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                <span>Coverage</span>
                <span>{fitReport.coveragePct}% ({fitReport.footprintSqm}/{fitReport.roomAreaSqm} m²)</span>
              </div>
              <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                <span>Clearance</span>
                <span>~{fitReport.walkwayClearanceCm} cm</span>
              </div>
            </div>
            <p className="font-mono text-[9px] leading-3.5 text-[#D89B6E]">
              {fitReport.disclaimer}
            </p>
          </div>
        ) : null}
      </div>

      {/* Bottom Dock: AI Stylist + Selected Item Precision Controls + Catalog Carousel */}
      <div className="z-40 border-t border-white/15 bg-obsidian p-3 space-y-2.5">
        {/* AI Room Stylist Instruction Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAiStylist();
          }}
          className="flex flex-wrap items-center gap-1.5"
        >
          <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-sm border border-white/20 bg-white/5 px-2.5">
            <Wand2 className="h-3.5 w-3.5 shrink-0 text-[#D89B6E]" />
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='Instruct AI: "Complete the look", "Add a rug & olive tree", "Sage green"...'
              className="h-9 flex-1 bg-transparent text-xs text-stone-surface placeholder:text-stone-surface/45 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="bronze" size="sm" disabled={aiBusy}>
            <Sparkles className="h-3.5 w-3.5" />
            {aiBusy ? "Styling..." : "Apply AI"}
          </Button>
          <button
            type="button"
            onClick={() => runAiStylist("Complete the look with rug, armchair, plant and wall art")}
            className="h-8 rounded-sm border border-white/20 px-2.5 text-[11px] font-medium hover:bg-white/10 cursor-pointer"
          >
            Complete Look
          </button>
        </form>

        {/* Precision Rotate / Scale / Color Swatch Row for Selected Item */}
        {selectedItem ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-white/10 bg-obsidian-soft px-3 py-2 text-[11px]">
            <div className="flex items-center gap-2">
              <span className="font-medium truncate max-w-[140px]">{selectedItem.title}</span>
              {selectedProduct?.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  title={v.name}
                  onClick={() =>
                    updateSelected({
                      variantId: v.id,
                      variantName: v.name,
                      colorHex: v.colorHex,
                      priceMinor: selectedProduct.basePriceMinor + v.priceDeltaMinor,
                    })
                  }
                  className={cn(
                    "h-5 w-5 rounded-full border cursor-pointer",
                    selectedItem.variantId === v.id
                      ? "border-stone-surface ring-1 ring-stone-surface"
                      : "border-white/30"
                  )}
                  style={{ backgroundColor: v.colorHex }}
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[10px]">
              <label className="flex items-center gap-1.5">
                Scale {Math.round(selectedItem.scale * 100)}%
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.05}
                  value={selectedItem.scale}
                  onChange={(e) => updateSelected({ scale: Number(e.target.value) })}
                  className="w-20 accent-[#D89B6E]"
                />
              </label>
              <label className="flex items-center gap-1.5">
                Rot {selectedItem.rotationDeg}°
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={5}
                  value={selectedItem.rotationDeg}
                  onChange={(e) => updateSelected({ rotationDeg: Number(e.target.value) })}
                  className="w-20 accent-[#D89B6E]"
                />
              </label>
            </div>
          </div>
        ) : null}

        {/* Vertical Category Filter + Product Carousel + Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {SPATIA_VERTICALS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVertical(v.id)}
                className={cn(
                  "shrink-0 rounded-sm border px-2.5 py-1 font-mono text-[10px] cursor-pointer",
                  vertical === v.id
                    ? "border-stone-surface bg-stone-surface text-obsidian font-semibold"
                    : "border-white/20 text-stone-surface/80"
                )}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="sm" onClick={saveAndOpenShare}>
              <Share2 className="h-3.5 w-3.5" />
              Save &amp; Share
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="bg-[#D89B6E] text-obsidian border-[#D89B6E] hover:bg-[#c88d61]"
              onClick={saveAndOpenShare}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Buy Room ({formatMoney(totalRoomMinor)})
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {visibleCatalog.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => placeProduct(p)}
              className="flex shrink-0 items-center gap-2.5 rounded-sm border border-white/15 bg-obsidian-soft p-1.5 pr-3 text-left hover:border-stone-surface cursor-pointer"
            >
              <img
                src={p.imageUrl}
                alt={p.title}
                className="h-11 w-11 rounded-[2px] bg-[#F4F2ED] object-contain p-1"
              />
              <div>
                <p className="max-w-[125px] truncate text-[11px] font-medium">{p.title}</p>
                <p className="font-mono text-[9px] text-stone-surface/65">
                  + Place · {formatMoney(p.basePriceMinor)}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Save & Share Modal */}
      {shareOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-sm border border-stone-line bg-stone-surface p-5 text-obsidian space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-line pb-3">
              <div>
                <h2 className="text-sm font-semibold">Save &amp; Share Your Room</h2>
                <p className="font-mono text-[10px] text-ink-tertiary">
                  {items.length} staged items · {formatMoney(totalRoomMinor)}
                </p>
              </div>
              <button type="button" onClick={() => setShareOpen(false)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              value={roomTitle}
              onChange={(e) => setRoomTitle(e.target.value)}
              className="h-9 w-full rounded-sm border border-stone-line-strong px-3 text-xs"
            />

            {savedShareUrl ? (
              <>
                <div className="flex items-center gap-2 rounded-sm border border-stone-line bg-stone-canvas px-3 py-2">
                  <span className="flex-1 truncate font-mono text-[11px]">{savedShareUrl}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(savedShareUrl).catch(() => {});
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-status-verified" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 items-center justify-center gap-1.5 rounded-sm border border-[#1F5E46] bg-status-verified-soft text-xs font-semibold text-status-verified"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp
                  </a>
                  <a
                    href={fbUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 items-center justify-center gap-1.5 rounded-sm border border-stone-line-strong bg-stone-canvas text-xs font-semibold"
                  >
                    <Globe className="h-4 w-4" />
                    Facebook
                  </a>
                </div>

                <Link
                  href={savedShareUrl.replace(/^https?:\/\/[^/]+/, "")}
                  className="flex h-10 w-full items-center justify-center rounded-sm bg-obsidian text-xs font-medium text-stone-surface"
                >
                  Open Shareable Room Page
                </Link>
              </>
            ) : (
              <p className="py-4 text-center text-xs text-ink-tertiary">Saving room layout...</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
