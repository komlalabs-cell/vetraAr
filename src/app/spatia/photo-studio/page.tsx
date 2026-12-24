"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FlipHorizontal2,
  FlipVertical2,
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
  Wand2,
  SlidersHorizontal,
  Layers,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  ClipboardPaste,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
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

type DragMode =
  | { kind: "move"; id: string; startX: number; startY: number; origX: number; origY: number }
  | { kind: "resize"; id: string; startX: number; startY: number; origScale: number }
  | { kind: "rotate"; id: string; centerX: number; centerY: number }
  | { kind: "panel"; startX: number; origWidth: number };

const DEFAULT_FX = {
  rotateXDeg: 0,
  rotateYDeg: 0,
  skewYDeg: 0,
  opacity: 100,
  hueDeg: 0,
  saturationPct: 100,
  brightnessPct: 100,
  contrastPct: 100,
  shadowPct: 48,
  blendMode: "normal" as const,
  flipY: false,
  locked: false,
  hidden: false,
};

export default function SpatiaArStudioPage() {
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const attachCam = React.useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (node && streamRef.current) {
      node.srcObject = streamRef.current;
      node.play().catch(() => {});
    }
  }, []);

  const [catalog, setCatalog] = React.useState<SpatiaProduct[]>([]);
  const [vertical, setVertical] = React.useState<SpatiaVertical | "all">("all");
  const [items, setItems] = React.useState<PlacedRoomItem[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [drag, setDrag] = React.useState<DragMode | null>(null);

  const [bgMode, setBgMode] = React.useState<"room_photo" | "live_camera" | "webxr">("room_photo");
  const [roomPhotoUrl, setRoomPhotoUrl] = React.useState<string>("/spatia/room-living.jpg");
  const [showGrid, setShowGrid] = React.useState(false);

  // Resizable Right-Hand Photoshop Inspector
  const [inspectorOpen, setInspectorOpen] = React.useState(true);
  const [inspectorWidth, setInspectorWidth] = React.useState(330);
  const [inspectorTab, setInspectorTab] = React.useState<"transform" | "color" | "layers">("transform");

  // Drag-and-drop / paste BG removal state
  const [isFileHover, setIsFileHover] = React.useState(false);
  const [bgBusy, setBgBusy] = React.useState(false);

  // Per-item AI Edit prompt
  const [itemAiPrompt, setItemAiPrompt] = React.useState("");
  const [itemAiBusy, setItemAiBusy] = React.useState(false);

  // Room-wide AI Stylist prompt
  const [aiPrompt, setAiPrompt] = React.useState("");
  const [aiBusy, setAiBusy] = React.useState(false);

  // AI Room Fit & Tape Measure
  const [measureOpen, setMeasureOpen] = React.useState(false);
  const [roomDims, setRoomDims] = React.useState<RoomDimensions>({
    lengthCm: 420,
    widthCm: 340,
    heightCm: 290,
  });

  // Save & Share modal
  const [shareOpen, setShareOpen] = React.useState(false);
  const [roomTitle, setRoomTitle] = React.useState("Warm Scandinavian Living Room");
  const [savedShareUrl, setSavedShareUrl] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const flash = React.useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2800);
  }, []);

  // Load catalog + initial clean transparent PNG staging
  React.useEffect(() => {
    fetch("/api/spatia/products")
      .then((r) => r.json())
      .then((data) => {
        const list: SpatiaProduct[] = data.products ?? [];
        setCatalog(list);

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
            ...DEFAULT_FX,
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
            yPct: 79,
            rotationDeg: 0,
            scale: 1.35,
            flipX: false,
            zIndex: 1,
            blendMode: "multiply",
            shadowPct: 22,
          });
        }
        if (starterMain) {
          initial.push({
            ...DEFAULT_FX,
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
            yPct: starterMain.placementSurface === "wall" ? 38 : 66,
            rotationDeg: 0,
            scale: 1.0,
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

  // Process any pasted / dropped / uploaded Pinterest/Facebook/Web image -> Remove BG -> Place Cutout!
  const ingestExternalImage = React.useCallback(
    async (file: File | Blob, label = "Custom Cutout", tolerance = 32) => {
      setBgBusy(true);
      flash("Removing background with AI cutout engine...");
      try {
        const origDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const fd = new FormData();
        fd.append("file", file, file instanceof File ? file.name : "pasted.png");
        fd.append("tolerance", String(tolerance));
        const res = await fetch("/api/spatia/remove-bg", { method: "POST", body: fd });
        const data = await res.json();

        const finalUrl = res.ok && data.cutoutDataUrl ? data.cutoutDataUrl : origDataUrl;
        const id = `cut-${Date.now()}`;
        const nextItem: PlacedRoomItem = {
          ...DEFAULT_FX,
          instanceId: id,
          productId: id,
          sku: "CUSTOM-PNG",
          title: label.replace(/\.[^.]+$/, "").slice(0, 32) || "Custom Cutout",
          vertical: "furniture",
          placementSurface: "floor",
          imageUrl: finalUrl,
          originalImageUrl: origDataUrl,
          bgTolerance: tolerance,
          isCustomCutout: true,
          variantId: "custom",
          variantName: "Imported PNG",
          colorHex: "#C8C1B4",
          priceMinor: 0,
          lengthCm: 90,
          widthCm: 80,
          heightCm: 80,
          xPct: 50,
          yPct: 56,
          rotationDeg: 0,
          scale: 1.0,
          flipX: false,
          zIndex: items.length + 5,
        };
        setItems((prev) => [...prev, nextItem]);
        setSelectedId(id);
        setInspectorOpen(true);
        setInspectorTab("transform");
        flash(res.ok ? data.notice : "Placed image (BG API failed — kept original).");
      } catch {
        flash("Could not read dropped/pasted image.");
      } finally {
        setBgBusy(false);
      }
    },
    [flash, items.length]
  );

  // Global Ctrl+V screenshot paste handler
  React.useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const clipItems = e.clipboardData?.items;
      if (!clipItems) return;
      for (const ci of Array.from(clipItems)) {
        if (ci.type.startsWith("image/")) {
          const blob = ci.getAsFile();
          if (blob) {
            e.preventDefault();
            ingestExternalImage(blob, "Pasted Screenshot");
            return;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [ingestExternalImage]);

  // Global pointer tracking for smooth Move, Corner Resize, Rotate, and Right-Panel Width Resize
  React.useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      if (drag.kind === "panel") {
        const delta = drag.startX - e.clientX;
        setInspectorWidth(Math.max(260, Math.min(480, drag.origWidth + delta)));
        return;
      }
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();

      if (drag.kind === "move") {
        const dxPct = ((e.clientX - drag.startX) / rect.width) * 100;
        const dyPct = ((e.clientY - drag.startY) / rect.height) * 100;
        setItems((prev) =>
          prev.map((it) =>
            it.instanceId === drag.id
              ? {
                  ...it,
                  xPct: Math.max(5, Math.min(95, drag.origX + dxPct)),
                  yPct: Math.max(8, Math.min(92, drag.origY + dyPct)),
                }
              : it
          )
        );
      } else if (drag.kind === "resize") {
        const distNow = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
        const signed = e.clientX >= drag.startX || e.clientY >= drag.startY ? distNow : -distNow;
        const nextScale = Math.max(0.25, Math.min(3.2, drag.origScale + signed / 180));
        setItems((prev) =>
          prev.map((it) =>
            it.instanceId === drag.id ? { ...it, scale: Number(nextScale.toFixed(2)) } : it
          )
        );
      } else if (drag.kind === "rotate") {
        const angle =
          (Math.atan2(e.clientY - drag.centerY, e.clientX - drag.centerX) * 180) / Math.PI + 90;
        const normalized = ((Math.round(angle) % 360) + 360) % 360;
        setItems((prev) =>
          prev.map((it) =>
            it.instanceId === drag.id ? { ...it, rotationDeg: normalized } : it
          )
        );
      }
    };
    const onUp = () => setDrag(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [drag]);

  const selectedItem = items.find((i) => i.instanceId === selectedId) ?? null;
  const selectedProduct = selectedItem
    ? catalog.find((p) => p.id === selectedItem.productId) ?? null
    : null;
  const fitReport = React.useMemo(() => calculateRoomFit(roomDims, items), [roomDims, items]);
  const totalRoomMinor = items.reduce((s, it) => s + it.priceMinor, 0);
  const visibleCatalog =
    vertical === "all" ? catalog : catalog.filter((p) => p.vertical === vertical);

  const updateSelected = (patch: Partial<PlacedRoomItem>) => {
    if (!selectedId) return;
    setItems((prev) =>
      prev.map((it) => (it.instanceId === selectedId ? { ...it, ...patch } : it))
    );
  };

  const reRunCutoutOnSelected = async (tolerance: number) => {
    if (!selectedItem?.originalImageUrl) return;
    setBgBusy(true);
    try {
      const res = await fetch("/api/spatia/remove-bg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: selectedItem.originalImageUrl, tolerance }),
      });
      const data = await res.json();
      if (res.ok && data.cutoutDataUrl) {
        updateSelected({ imageUrl: data.cutoutDataUrl, bgTolerance: tolerance });
        flash(`Updated cutout (threshold ${tolerance})`);
      }
    } finally {
      setBgBusy(false);
    }
  };

  const applyWallSnap = (preset: "floor" | "back" | "left" | "right" | "auto") => {
    if (!selectedItem) return;
    if (preset === "floor") {
      updateSelected({ rotateXDeg: 32, rotateYDeg: 0, skewYDeg: 0, blendMode: "multiply" });
      flash("Snapped flat to floor perspective");
    } else if (preset === "back") {
      updateSelected({ rotateXDeg: 0, rotateYDeg: 0, skewYDeg: 0, blendMode: "normal" });
      flash("Aligned flat to back wall");
    } else if (preset === "left") {
      updateSelected({ rotateXDeg: 0, rotateYDeg: 34, skewYDeg: -8, blendMode: "normal" });
      flash("Snapped to left wall angle (+34° Y)");
    } else if (preset === "right") {
      updateSelected({ rotateXDeg: 0, rotateYDeg: -34, skewYDeg: 8, blendMode: "normal" });
      flash("Snapped to right wall angle (-34° Y)");
    } else {
      if (selectedItem.xPct < 34) applyWallSnap("left");
      else if (selectedItem.xPct > 66) applyWallSnap("right");
      else if (selectedItem.vertical === "flooring_rugs") applyWallSnap("floor");
      else applyWallSnap("back");
    }
  };

  const runPerItemAiEdit = async (promptText?: string) => {
    const prompt = (promptText ?? itemAiPrompt).trim();
    if (!selectedItem || !prompt) return;
    setItemAiBusy(true);
    try {
      const res = await fetch("/api/spatia/item-ai-edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          itemTitle: selectedItem.title,
          xPct: selectedItem.xPct,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const patch: Partial<PlacedRoomItem> = {};
        if (typeof data.hueDeg === "number") patch.hueDeg = data.hueDeg;
        if (typeof data.saturationPct === "number") patch.saturationPct = data.saturationPct;
        if (typeof data.brightnessPct === "number") patch.brightnessPct = data.brightnessPct;
        if (typeof data.contrastPct === "number") patch.contrastPct = data.contrastPct;
        if (typeof data.rotateXDeg === "number") patch.rotateXDeg = data.rotateXDeg;
        if (typeof data.rotateYDeg === "number") patch.rotateYDeg = data.rotateYDeg;
        if (typeof data.skewYDeg === "number") patch.skewYDeg = data.skewYDeg;
        if (typeof data.shadowPct === "number") patch.shadowPct = data.shadowPct;
        if (data.blendMode) patch.blendMode = data.blendMode;
        if (data.variantName) patch.variantName = data.variantName;
        if (data.colorHex) patch.colorHex = data.colorHex;
        updateSelected(patch);
        setItemAiPrompt("");
        flash(data.explanation || "AI adjustment applied");
      }
    } finally {
      setItemAiBusy(false);
    }
  };

  const placeProduct = (p: SpatiaProduct) => {
    const v = p.variants[0];
    const id = `inst-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const newItem: PlacedRoomItem = {
      ...DEFAULT_FX,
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
      xPct: p.placementSurface === "wall" ? 50 : 50 + ((items.length * 8) % 24) - 12,
      yPct: p.placementSurface === "wall" ? 36 : p.vertical === "flooring_rugs" ? 78 : 66,
      rotationDeg: 0,
      scale: p.vertical === "flooring_rugs" ? 1.35 : 1,
      flipX: false,
      zIndex: p.vertical === "flooring_rugs" ? 1 : items.length + 3,
      blendMode: p.vertical === "flooring_rugs" ? "multiply" : "normal",
    };
    setItems((prev) => [...prev, newItem]);
    setSelectedId(id);
    flash(`Placed ${p.title}`);
  };

  const shiftLayer = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((it) =>
        it.instanceId === id ? { ...it, zIndex: Math.max(0, it.zIndex + delta) } : it
      )
    );
  };

  const duplicateSelected = () => {
    if (!selectedItem) return;
    const id = `dup-${Date.now()}`;
    setItems((prev) => [
      ...prev,
      {
        ...selectedItem,
        instanceId: id,
        xPct: Math.min(86, selectedItem.xPct + 7),
        yPct: Math.min(86, selectedItem.yPct + 4),
        zIndex: prev.length + 5,
      },
    ]);
    setSelectedId(id);
  };

  const runRoomAiStylist = async (customPrompt?: string) => {
    const text = (customPrompt ?? aiPrompt).trim();
    if (!text) return;
    setAiBusy(true);
    try {
      const res = await fetch("/api/spatia/ai-design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, items }),
      });
      const data = await res.json();
      if (res.ok) {
        setItems(data.items ?? []);
        flash(data.summary || "Room styled");
        setAiPrompt("");
      }
    } finally {
      setAiBusy(false);
    }
  };

  const toggleCameraMode = async () => {
    if (bgMode === "live_camera") {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setBgMode("room_photo");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setBgMode("live_camera");
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      flash("Camera unavailable — using Room Photo mode");
    }
  };

  const saveAndShare = async () => {
    if (items.length === 0) return;
    setShareOpen(true);
    const res = await fetch("/api/spatia/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: roomTitle, backgroundMode: bgMode, roomDims, items }),
    });
    const data = await res.json();
    if (res.ok) setSavedShareUrl(data.shareUrl);
  };

  const sortedLayers = [...items].sort((a, b) => b.zIndex - a.zIndex);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-obsidian text-stone-surface">
      {/* Top Bar (horizontally swipeable on narrow phones) */}
      <header className="z-40 flex h-12 shrink-0 items-center justify-between gap-2 overflow-x-auto no-scrollbar touch-pan-x border-b border-white/10 bg-obsidian px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/spatia"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-white/15 hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-[0.06em]">
            Spatia Studio
          </span>
          <Badge
            tone={fitReport.status === "fits" ? "verified" : fitReport.status === "tight" ? "bronze" : "alert"}
            mono
            className="hidden md:inline-flex"
          >
            {fitReport.label}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Import / Paste ANY Image from Pinterest/Facebook/Web */}
          <label className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-[#D89B6E] px-2.5 text-[11px] font-semibold text-obsidian hover:bg-[#c98d61] cursor-pointer">
            {bgBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ClipboardPaste className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Import &amp; Remove BG</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) ingestExternalImage(file, file.name);
                e.target.value = "";
              }}
            />
          </label>
          <button
            type="button"
            onClick={toggleCameraMode}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-sm border px-2 text-[10px] font-medium cursor-pointer",
              bgMode === "live_camera" ? "border-[#1F5E46] bg-[#1F5E46]" : "border-white/15 bg-white/5"
            )}
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
          <label className="inline-flex h-8 items-center gap-1 rounded-sm border border-white/15 bg-white/5 px-2 text-[10px] cursor-pointer" title="Upload your own room photo">
            <Upload className="h-3.5 w-3.5" />
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const r = new FileReader();
                r.onload = () => {
                  if (typeof r.result === "string") {
                    setRoomPhotoUrl(r.result);
                    setBgMode("room_photo");
                    flash("Room photo updated");
                  }
                };
                r.readAsDataURL(file);
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => setMeasureOpen((m) => !m)}
            title="AI Room Fit"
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
            title="Floor Grid"
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-sm border cursor-pointer",
              showGrid ? "border-stone-surface bg-stone-surface text-obsidian" : "border-white/15"
            )}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setInspectorOpen((o) => !o)}
            title="Toggle Photoshop Inspector"
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 cursor-pointer"
          >
            {inspectorOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
          </button>
        </div>
      </header>

      {/* Main Split Area: Canvas + Resizable Photoshop Right Inspector */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* CENTER: Drag-and-Drop AR Canvas */}
        <div
          ref={stageRef}
          onDragOver={(e) => {
            e.preventDefault();
            setIsFileHover(true);
          }}
          onDragLeave={() => setIsFileHover(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsFileHover(false);
            const file = e.dataTransfer.files?.[0];
            if (file && file.type.startsWith("image/")) {
              ingestExternalImage(file, file.name);
            }
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedId(null);
          }}
          className="relative flex-1 overflow-hidden bg-[#181816] select-none touch-none"
        >
          {bgMode === "live_camera" ? (
            <video
              ref={attachCam}
              autoPlay
              playsInline
              muted
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <img
              src={roomPhotoUrl}
              alt="Room backdrop"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          )}

          {showGrid ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-[linear-gradient(rgba(255,255,255,0.22)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.22)_1px,transparent_1px)] bg-[size:42px_42px] [transform:perspective(500px)_rotateX(52deg)] origin-bottom" />
          ) : null}

          {/* Drop zone overlay when dragging any Pinterest/web image */}
          {isFileHover ? (
            <div className="pointer-events-none absolute inset-4 z-50 flex flex-col items-center justify-center rounded-sm border-2 border-dashed border-[#D89B6E] bg-obsidian/70 backdrop-blur-xs">
              <ClipboardPaste className="h-8 w-8 text-[#D89B6E]" />
              <p className="mt-2 text-sm font-semibold">Drop image to remove background &amp; place in room</p>
            </div>
          ) : null}

          {/* Placed Transparent PNG Items with Real Corner Resize & Rotate Handles */}
          {items.map((item) => {
            if (item.hidden) return null;
            const isSelected = item.instanceId === selectedId;
            const shadowPx = Math.round(((item.shadowPct ?? 48) / 100) * 28);
            const shadowAlpha = (((item.shadowPct ?? 48) / 100) * 0.45).toFixed(2);
            const cssFilter = `hue-rotate(${item.hueDeg ?? 0}deg) saturate(${item.saturationPct ?? 100}%) brightness(${item.brightnessPct ?? 100}%) contrast(${item.contrastPct ?? 100}%) drop-shadow(0 ${Math.round(shadowPx * 0.6)}px ${shadowPx}px rgba(0,0,0,${shadowAlpha}))`;

            return (
              <div
                key={item.instanceId}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSelectedId(item.instanceId);
                  if (!item.locked) {
                    setDrag({
                      kind: "move",
                      id: item.instanceId,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: item.xPct,
                      origY: item.yPct,
                    });
                  }
                }}
                style={{
                  left: `${item.xPct}%`,
                  top: `${item.yPct}%`,
                  zIndex: item.zIndex,
                  opacity: (item.opacity ?? 100) / 100,
                  mixBlendMode: item.blendMode ?? "normal",
                  transform: `translate(-50%, -50%) perspective(900px) rotateX(${item.rotateXDeg ?? 0}deg) rotateY(${item.rotateYDeg ?? 0}deg) skewY(${item.skewYDeg ?? 0}deg) rotate(${item.rotationDeg}deg) scale(${item.scale})`,
                }}
                className={cn(
                  "absolute",
                  item.locked ? "cursor-default" : "cursor-grab active:cursor-grabbing",
                  isSelected && "ring-1 ring-stone-surface/90"
                )}
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  draggable={false}
                  style={{
                    filter: cssFilter,
                    transform: `scaleX(${item.flipX ? -1 : 1}) scaleY(${item.flipY ? -1 : 1})`,
                  }}
                  className={cn(
                    "pointer-events-none block max-w-none select-none object-contain",
                    item.vertical === "flooring_rugs"
                      ? "w-64 sm:w-[340px]"
                      : item.vertical === "art_crafts"
                        ? "w-36 sm:w-48"
                        : item.vertical === "nursery"
                          ? "w-32 sm:w-44"
                          : item.vertical === "lighting_decor"
                            ? "w-24 sm:w-32"
                            : "w-40 sm:w-56"
                  )}
                />

                {/* 4 Corner Drag-to-Resize Handles + Top Rotate & Instant Delete Handles */}
                {isSelected && !item.locked ? (
                  <>
                    {(
                      [
                        "-left-1.5 -top-1.5 cursor-nwse-resize",
                        "-right-1.5 -top-1.5 cursor-nesw-resize",
                        "-left-1.5 -bottom-1.5 cursor-nesw-resize",
                        "-right-1.5 -bottom-1.5 cursor-nwse-resize",
                      ] as const
                    ).map((pos, idx) => (
                      <div
                        key={idx}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDrag({
                            kind: "resize",
                            id: item.instanceId,
                            startX: e.clientX,
                            startY: e.clientY,
                            origScale: item.scale,
                          });
                        }}
                        title="Drag corner to resize"
                        className={cn(
                          "absolute z-10 h-3.5 w-3.5 rounded-[1px] border border-obsidian bg-stone-surface shadow",
                          pos
                        )}
                      />
                    ))}

                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setItems((p) => p.filter((x) => x.instanceId !== item.instanceId));
                        setSelectedId(null);
                      }}
                      title="Delete item"
                      className="absolute -right-8 -top-8 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-[#B42318] text-white shadow cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>

                    <div
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        const parent = e.currentTarget.parentElement?.getBoundingClientRect();
                        if (!parent) return;
                        setDrag({
                          kind: "rotate",
                          id: item.instanceId,
                          centerX: parent.left + parent.width / 2,
                          centerY: parent.top + parent.height / 2,
                        });
                      }}
                      title="Drag to rotate 360°"
                      className="absolute -top-7 left-1/2 flex h-4.5 w-4.5 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border border-obsidian bg-[#D89B6E] shadow"
                    />
                  </>
                ) : null}
              </div>
            );
          })}

          {/* Hint pill */}
          {notice ? (
            <div className="pointer-events-none absolute left-1/2 top-3 z-30 -translate-x-1/2 max-w-[92%] rounded-sm border border-white/15 bg-obsidian/92 px-3 py-1.5 text-[11px] backdrop-blur-md">
              {notice}
            </div>
          ) : (
            <div className="pointer-events-none absolute left-3 top-3 z-20 hidden rounded-sm bg-obsidian/70 px-2.5 py-1 font-mono text-[10px] text-stone-surface/80 backdrop-blur-sm sm:block">
              Tip: Press <strong className="text-[#D89B6E]">Ctrl+V</strong> or drag any screenshot from Pinterest/Web onto the room to auto-remove its background
            </div>
          )}

          {/* Room Fit Floating Panel */}
          {measureOpen ? (
            <div className="absolute left-3 top-12 z-30 w-[250px] rounded-sm border border-white/15 bg-obsidian/92 p-3 text-xs backdrop-blur-md space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase">AI Room Fit</span>
                <button type="button" onClick={() => setMeasureOpen(false)} className="cursor-pointer">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(["lengthCm", "widthCm", "heightCm"] as const).map((k) => (
                  <label key={k} className="font-mono text-[9px] uppercase text-stone-surface/65">
                    {k.replace("Cm", "")}
                    <input
                      type="number"
                      value={roomDims[k]}
                      onChange={(e) => setRoomDims((d) => ({ ...d, [k]: Number(e.target.value) || 100 }))}
                      className="mt-0.5 h-7 w-full rounded-sm border border-white/20 bg-white/10 px-1.5 font-mono text-[11px]"
                    />
                  </label>
                ))}
              </div>
              <div className="rounded-sm bg-white/5 p-2 text-[11px] space-y-0.5">
                <div className="flex justify-between">
                  <span>Status</span>
                  <strong>{fitReport.label}</strong>
                </div>
                <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                  <span>Coverage</span>
                  <span>{fitReport.coveragePct}%</span>
                </div>
                <div className="flex justify-between font-mono text-[10px] text-stone-surface/75">
                  <span>Clearance</span>
                  <span>~{fitReport.walkwayClearanceCm} cm</span>
                </div>
              </div>
              <p className="font-mono text-[9px] leading-3.5 text-[#D89B6E]">{fitReport.disclaimer}</p>
            </div>
          ) : null}
        </div>

        {/* RESIZABLE RIGHT-HAND PHOTOSHOP INSPECTOR */}
        {inspectorOpen ? (
          <>
            {/* Drag Handle to Resize Inspector Width */}
            <div
              onPointerDown={(e) =>
                setDrag({ kind: "panel", startX: e.clientX, origWidth: inspectorWidth })
              }
              title="Drag to resize inspector"
              className="hidden lg:block w-1.5 shrink-0 cursor-col-resize bg-white/10 hover:bg-[#D89B6E]/80 transition-colors"
            />
            <aside
              style={{ width: undefined }}
              className="absolute inset-y-0 right-0 z-40 flex w-[300px] max-w-[90vw] flex-col border-l border-white/15 bg-[#141413] lg:static lg:shrink-0"
            >
              <div
                style={{ width: inspectorWidth }}
                className="hidden lg:flex h-full flex-col"
              >
                <InspectorBody
                  tab={inspectorTab}
                  setTab={setInspectorTab}
                  selectedItem={selectedItem}
                  selectedProduct={selectedProduct}
                  sortedLayers={sortedLayers}
                  setSelectedId={setSelectedId}
                  updateSelected={updateSelected}
                  applyWallSnap={applyWallSnap}
                  duplicateSelected={duplicateSelected}
                  deleteSelected={() => {
                    if (!selectedId) return;
                    setItems((p) => p.filter((x) => x.instanceId !== selectedId));
                    setSelectedId(null);
                  }}
                  shiftLayer={shiftLayer}
                  itemAiPrompt={itemAiPrompt}
                  setItemAiPrompt={setItemAiPrompt}
                  itemAiBusy={itemAiBusy}
                  runPerItemAiEdit={runPerItemAiEdit}
                  reRunCutoutOnSelected={reRunCutoutOnSelected}
                  bgBusy={bgBusy}
                  onClose={() => setInspectorOpen(false)}
                />
              </div>
              <div className="flex lg:hidden h-full flex-col">
                <InspectorBody
                  tab={inspectorTab}
                  setTab={setInspectorTab}
                  selectedItem={selectedItem}
                  selectedProduct={selectedProduct}
                  sortedLayers={sortedLayers}
                  setSelectedId={setSelectedId}
                  updateSelected={updateSelected}
                  applyWallSnap={applyWallSnap}
                  duplicateSelected={duplicateSelected}
                  deleteSelected={() => {
                    if (!selectedId) return;
                    setItems((p) => p.filter((x) => x.instanceId !== selectedId));
                    setSelectedId(null);
                  }}
                  shiftLayer={shiftLayer}
                  itemAiPrompt={itemAiPrompt}
                  setItemAiPrompt={setItemAiPrompt}
                  itemAiBusy={itemAiBusy}
                  runPerItemAiEdit={runPerItemAiEdit}
                  reRunCutoutOnSelected={reRunCutoutOnSelected}
                  bgBusy={bgBusy}
                  onClose={() => setInspectorOpen(false)}
                />
              </div>
            </aside>
          </>
        ) : null}
      </div>

      {/* Bottom Dock: AI Room Stylist + Transparent PNG Catalog Strip */}
      <div className="z-40 shrink-0 border-t border-white/15 bg-obsidian px-3 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runRoomAiStylist();
            }}
            className="flex min-w-[200px] flex-1 items-center gap-2 rounded-sm border border-white/20 bg-white/5 px-2.5"
          >
            <Wand2 className="h-3.5 w-3.5 shrink-0 text-[#D89B6E]" />
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder='AI Room Stylist: "Complete the look", "Add rug & plant", "Add wall vanity"...'
              className="h-8 flex-1 bg-transparent text-xs text-stone-surface placeholder:text-stone-surface/45 focus:outline-none"
            />
          </form>
          <Button variant="bronze" size="sm" disabled={aiBusy} onClick={() => runRoomAiStylist("Complete the look with rug, chair, plant, art and lamp")}>
            <Sparkles className="h-3.5 w-3.5" />
            Complete Look
          </Button>
          <Button variant="secondary" size="sm" onClick={saveAndShare}>
            <Share2 className="h-3.5 w-3.5" />
            Save &amp; Share
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="bg-[#D89B6E] text-obsidian border-[#D89B6E] hover:bg-[#c88d61]"
            onClick={saveAndShare}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {formatMoney(totalRoomMinor)}
          </Button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {SPATIA_VERTICALS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVertical(v.id)}
              className={cn(
                "shrink-0 rounded-sm border px-2 py-0.5 font-mono text-[10px] cursor-pointer",
                vertical === v.id
                  ? "border-stone-surface bg-stone-surface text-obsidian font-semibold"
                  : "border-white/20 text-stone-surface/80"
              )}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {visibleCatalog.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => placeProduct(p)}
              className="flex shrink-0 items-center gap-2 rounded-sm border border-white/15 bg-obsidian-soft p-1 pr-2.5 text-left hover:border-[#D89B6E] cursor-pointer"
            >
              <img
                src={p.imageUrl}
                alt={p.title}
                className="h-10 w-10 rounded-[2px] bg-[#222220] object-contain p-0.5"
              />
              <div>
                <p className="max-w-[115px] truncate text-[10px] font-medium">{p.title}</p>
                <p className="font-mono text-[9px] text-stone-surface/60">
                  + PNG · {formatMoney(p.basePriceMinor)}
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
              <h2 className="text-sm font-semibold">Save &amp; Share Staged Room</h2>
              <button type="button" onClick={() => setShareOpen(false)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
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
                    href={`https://wa.me/?text=${encodeURIComponent(`See my staged room "${roomTitle}": ${savedShareUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 items-center justify-center gap-1.5 rounded-sm border border-[#1F5E46] bg-status-verified-soft text-xs font-semibold text-status-verified"
                  >
                    <MessageCircle className="h-4 w-4" /> WhatsApp
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(savedShareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-10 items-center justify-center gap-1.5 rounded-sm border border-stone-line-strong bg-stone-canvas text-xs font-semibold"
                  >
                    <Globe className="h-4 w-4" /> Facebook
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
              <p className="py-4 text-center text-xs text-ink-tertiary">Saving room...</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface InspectorBodyProps {
  tab: "transform" | "color" | "layers";
  setTab: (t: "transform" | "color" | "layers") => void;
  selectedItem: PlacedRoomItem | null;
  selectedProduct: SpatiaProduct | null;
  sortedLayers: PlacedRoomItem[];
  setSelectedId: (id: string) => void;
  updateSelected: (patch: Partial<PlacedRoomItem>) => void;
  applyWallSnap: (preset: "floor" | "back" | "left" | "right" | "auto") => void;
  duplicateSelected: () => void;
  deleteSelected: () => void;
  shiftLayer: (id: string, delta: number) => void;
  itemAiPrompt: string;
  setItemAiPrompt: (v: string) => void;
  itemAiBusy: boolean;
  runPerItemAiEdit: (prompt?: string) => void;
  reRunCutoutOnSelected: (tol: number) => void;
  bgBusy: boolean;
  onClose: () => void;
}

function InspectorBody(p: InspectorBodyProps) {
  const it = p.selectedItem;
  return (
    <div className="flex h-full flex-col text-stone-surface">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#D89B6E]">
          Inspector
        </span>
        <button type="button" onClick={p.onClose} className="p-1 text-stone-surface/65 hover:text-stone-surface cursor-pointer">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-white/10 text-[11px]">
        {(
          [
            { id: "transform", label: "Wall / Size", icon: SlidersHorizontal },
            { id: "color", label: "AI / Color", icon: Sparkles },
            { id: "layers", label: `Layers (${p.sortedLayers.length})`, icon: Layers },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => p.setTab(t.id)}
              className={cn(
                "flex items-center justify-center gap-1 border-b-2 py-2.5 font-medium cursor-pointer",
                p.tab === t.id
                  ? "border-[#D89B6E] text-stone-surface"
                  : "border-transparent text-stone-surface/60 hover:text-stone-surface"
              )}
            >
              <Icon className="h-3 w-3" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
        {p.tab === "layers" ? (
          <div className="space-y-1.5">
            {p.sortedLayers.map((layer) => {
              const active = layer.instanceId === it?.instanceId;
              return (
                <div
                  key={layer.instanceId}
                  onClick={() => p.setSelectedId(layer.instanceId)}
                  className={cn(
                    "flex items-center gap-2 rounded-sm border p-2 cursor-pointer",
                    active ? "border-[#D89B6E] bg-white/10" : "border-white/10 bg-white/5"
                  )}
                >
                  <img
                    src={layer.imageUrl}
                    alt={layer.title}
                    className="h-9 w-9 shrink-0 rounded-[2px] bg-[#242422] object-contain p-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium">{layer.title}</p>
                    <p className="font-mono text-[9px] text-stone-surface/55">z:{layer.zIndex}</p>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        p.shiftLayer(layer.instanceId, 1);
                      }}
                      className="p-1 hover:text-[#D89B6E] cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        p.shiftLayer(layer.instanceId, -1);
                      }}
                      className="p-1 hover:text-[#D89B6E] cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        p.setSelectedId(layer.instanceId);
                        p.updateSelected({ hidden: !layer.hidden });
                      }}
                      className="p-1 hover:text-[#D89B6E] cursor-pointer"
                    >
                      {layer.hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        p.setSelectedId(layer.instanceId);
                        p.updateSelected({ locked: !layer.locked });
                      }}
                      className="p-1 hover:text-[#D89B6E] cursor-pointer"
                    >
                      {layer.locked ? <Lock className="h-3 w-3 text-[#D89B6E]" /> : <Unlock className="h-3 w-3" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : !it ? (
          <p className="py-10 text-center text-[11px] text-stone-surface/55">
            Select any item in the room (or paste a screenshot with Ctrl+V) to edit transforms, wall perspective, and colors.
          </p>
        ) : p.tab === "transform" ? (
          <>
            <div>
              <p className="truncate text-xs font-semibold">{it.title}</p>
              <p className="font-mono text-[10px] text-stone-surface/55">
                {it.sku} · {it.isCustomCutout ? "Custom PNG Cutout" : "Catalog PNG"}
              </p>
            </div>

            {/* 1-Click AI Wall Snap */}
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface/65">
                Snap to Wall / Surface
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => p.applyWallSnap("left")}
                  className="h-8 rounded-sm border border-white/15 bg-white/5 text-[11px] hover:border-[#D89B6E] cursor-pointer"
                >
                  Left Wall (+34°)
                </button>
                <button
                  type="button"
                  onClick={() => p.applyWallSnap("right")}
                  className="h-8 rounded-sm border border-white/15 bg-white/5 text-[11px] hover:border-[#D89B6E] cursor-pointer"
                >
                  Right Wall (-34°)
                </button>
                <button
                  type="button"
                  onClick={() => p.applyWallSnap("back")}
                  className="h-8 rounded-sm border border-white/15 bg-white/5 text-[11px] hover:border-[#D89B6E] cursor-pointer"
                >
                  Back Wall (Flat)
                </button>
                <button
                  type="button"
                  onClick={() => p.applyWallSnap("floor")}
                  className="h-8 rounded-sm border border-white/15 bg-white/5 text-[11px] hover:border-[#D89B6E] cursor-pointer"
                >
                  Floor Perspective
                </button>
              </div>
              <button
                type="button"
                onClick={() => p.applyWallSnap("auto")}
                className="flex h-8 w-full items-center justify-center gap-1.5 rounded-sm bg-[#D89B6E] text-[11px] font-semibold text-obsidian cursor-pointer"
              >
                <Wand2 className="h-3.5 w-3.5" />
                AI Auto-Snap Angle
              </button>
            </div>

            {/* Transform Sliders */}
            <div className="space-y-2.5 border-t border-white/10 pt-3">
              <SliderRow label="Scale" value={it.scale} min={0.25} max={3.0} step={0.05} display={`${Math.round(it.scale * 100)}%`} onChange={(v) => p.updateSelected({ scale: v })} />
              <SliderRow label="Rotate 2D" value={it.rotationDeg} min={0} max={360} step={1} display={`${it.rotationDeg}°`} onChange={(v) => p.updateSelected({ rotationDeg: v })} />
              <SliderRow label="Wall Angle (Y)" value={it.rotateYDeg ?? 0} min={-55} max={55} step={1} display={`${it.rotateYDeg ?? 0}°`} onChange={(v) => p.updateSelected({ rotateYDeg: v })} />
              <SliderRow label="Floor Tilt (X)" value={it.rotateXDeg ?? 0} min={-45} max={55} step={1} display={`${it.rotateXDeg ?? 0}°`} onChange={(v) => p.updateSelected({ rotateXDeg: v })} />
              <SliderRow label="Perspective Skew" value={it.skewYDeg ?? 0} min={-25} max={25} step={1} display={`${it.skewYDeg ?? 0}°`} onChange={(v) => p.updateSelected({ skewYDeg: v })} />
              <SliderRow label="Opacity" value={it.opacity ?? 100} min={10} max={100} step={1} display={`${it.opacity ?? 100}%`} onChange={(v) => p.updateSelected({ opacity: v })} />
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-4 gap-1.5 border-t border-white/10 pt-3">
              <button type="button" onClick={() => p.updateSelected({ flipX: !it.flipX })} title="Flip Horizontal" className="flex h-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 hover:border-stone-surface cursor-pointer">
                <FlipHorizontal2 className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => p.updateSelected({ flipY: !it.flipY })} title="Flip Vertical" className="flex h-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 hover:border-stone-surface cursor-pointer">
                <FlipVertical2 className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={p.duplicateSelected} title="Duplicate" className="flex h-8 items-center justify-center rounded-sm border border-white/15 bg-white/5 hover:border-stone-surface cursor-pointer">
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={p.deleteSelected} title="Delete" className="flex h-8 items-center justify-center rounded-sm border border-[#f2c4be]/40 bg-white/5 text-[#FCA5A5] cursor-pointer">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        ) : (
          /* AI & PHOTOSHOP COLOR / TEXTURE TAB */
          <>
            <div className="space-y-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface/65">
                AI Color &amp; Texture Edit
              </span>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  p.runPerItemAiEdit();
                }}
                className="flex gap-1.5"
              >
                <input
                  value={p.itemAiPrompt}
                  onChange={(e) => p.setItemAiPrompt(e.target.value)}
                  placeholder='e.g. "sage green", "dark walnut"...'
                  className="h-8 min-w-0 flex-1 rounded-sm border border-white/20 bg-white/10 px-2.5 text-[11px] focus:border-[#D89B6E] focus:outline-none"
                />
                <Button type="submit" variant="bronze" size="sm" disabled={p.itemAiBusy}>
                  {p.itemAiBusy ? "..." : "Go"}
                </Button>
              </form>
              <div className="flex flex-wrap gap-1">
                {["Sage green", "Dark walnut", "Matte black", "Terracotta", "Snap right wall"].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => p.runPerItemAiEdit(q)}
                    className="rounded-sm border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] hover:border-[#D89B6E] cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {p.selectedProduct?.variants.length ? (
              <div className="space-y-1.5 border-t border-white/10 pt-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface/65">
                  Catalog Swatches
                </span>
                <div className="flex flex-wrap gap-2">
                  {p.selectedProduct.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      title={v.name}
                      onClick={() =>
                        p.updateSelected({
                          variantId: v.id,
                          variantName: v.name,
                          colorHex: v.colorHex,
                          priceMinor: p.selectedProduct!.basePriceMinor + v.priceDeltaMinor,
                        })
                      }
                      className={cn(
                        "h-6 w-6 rounded-full border cursor-pointer",
                        it.variantId === v.id ? "border-stone-surface ring-1 ring-stone-surface" : "border-white/30"
                      )}
                      style={{ backgroundColor: v.colorHex }}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-2.5 border-t border-white/10 pt-3">
              <SliderRow label="Hue" value={it.hueDeg ?? 0} min={-180} max={180} step={2} display={`${it.hueDeg ?? 0}°`} onChange={(v) => p.updateSelected({ hueDeg: v })} />
              <SliderRow label="Saturation" value={it.saturationPct ?? 100} min={0} max={200} step={2} display={`${it.saturationPct ?? 100}%`} onChange={(v) => p.updateSelected({ saturationPct: v })} />
              <SliderRow label="Brightness" value={it.brightnessPct ?? 100} min={50} max={160} step={2} display={`${it.brightnessPct ?? 100}%`} onChange={(v) => p.updateSelected({ brightnessPct: v })} />
              <SliderRow label="Contrast" value={it.contrastPct ?? 100} min={60} max={160} step={2} display={`${it.contrastPct ?? 100}%`} onChange={(v) => p.updateSelected({ contrastPct: v })} />
              <SliderRow label="Shadow Depth" value={it.shadowPct ?? 48} min={0} max={100} step={2} display={`${it.shadowPct ?? 48}%`} onChange={(v) => p.updateSelected({ shadowPct: v })} />

              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface/65">
                  Blend Mode
                </span>
                <select
                  value={it.blendMode ?? "normal"}
                  onChange={(e) =>
                    p.updateSelected({ blendMode: e.target.value as PlacedRoomItem["blendMode"] })
                  }
                  className="mt-1 h-8 w-full rounded-sm border border-white/20 bg-obsidian px-2 text-xs"
                >
                  <option value="normal">Normal</option>
                  <option value="multiply">Multiply (great for rugs)</option>
                  <option value="soft-light">Soft Light</option>
                  <option value="overlay">Overlay</option>
                </select>
              </div>
            </div>

            {it.originalImageUrl ? (
              <div className="space-y-2 border-t border-white/10 pt-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#D89B6E]">
                  BG Cutout Refinement
                </span>
                <SliderRow
                  label="BG Threshold"
                  value={it.bgTolerance ?? 32}
                  min={10}
                  max={95}
                  step={2}
                  display={`${it.bgTolerance ?? 32}`}
                  onChange={(v) => p.updateSelected({ bgTolerance: v })}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    variant="bronze"
                    size="sm"
                    disabled={p.bgBusy}
                    onClick={() => p.reRunCutoutOnSelected(it.bgTolerance ?? 32)}
                  >
                    Re-Cutout
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => p.updateSelected({ imageUrl: it.originalImageUrl })}
                  >
                    Original
                  </Button>
                </div>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => p.updateSelected(DEFAULT_FX)}
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded-sm border border-white/15 bg-white/5 text-[11px] hover:border-stone-surface cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Reset All Adjustments
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (val: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-stone-surface/75">{label}</span>
        <span className="font-mono text-stone-surface">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#D89B6E] cursor-pointer"
      />
    </label>
  );
}
