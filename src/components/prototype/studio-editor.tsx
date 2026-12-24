"use client";

import * as React from "react";
import Link from "next/link";
import {
  GripVertical,
  Plus,
  QrCode,
  Settings2,
  Eye,
  Upload,
  Clock,
  Check,
  Copy,
  X,
  ArrowUp,
  ArrowDown,
  Trash2,
  ExternalLink,
  Grid3X3,
  Camera,
  CreditCard,
  Globe,
  Monitor,
  Smartphone,
  Info,
  Sparkles,
} from "lucide-react";
import { ProtoTopNav } from "@/components/prototype/proto-nav";
import {
  DEMO_BRAND,
  DEMO_BASELINE_MODEL_URL,
  INITIAL_DEMO_SKUS,
  type BillingMode,
  type DemoSkuItem,
  type SceneMode,
} from "@/components/prototype/sample-data";
import { Badge, Button, SampleDataPill } from "@/components/ui/primitives";
import { cn, formatMoney } from "@/lib/utils";

type SettingsTab = "info" | "billing" | "homepage" | "integration";

function BrandQrSvg({ slug }: { slug: string }) {
  // Deterministic decorative QR matrix for Phase 0 visual prototype (live SVG/PNG generated server-side in Phase 2)
  const cells: boolean[][] = React.useMemo(() => {
    const size = 21;
    const grid = Array.from({ length: size }, () => Array(size).fill(false));
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || center;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < slug.length; i++) {
      hash ^= slug.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
        const inCenter = r >= 8 && r <= 12 && c >= 8 && c <= 12;
        if (inFinder || inCenter) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash >>> 29) % 2 === 0;
      }
    }
    return grid;
  }, [slug]);

  return (
    <div className="relative inline-flex items-center justify-center rounded-sm border border-stone-line bg-stone-surface p-4">
      <svg
        viewBox="0 0 21 21"
        className="h-44 w-44 text-obsidian"
        role="img"
        aria-label="QR code preview for Atelier Kora AW26 scene"
      >
        {cells.map((row, r) =>
          row.map((on, c) =>
            on ? <rect key={`${r}-${c}`} x={c} y={r} width="0.92" height="0.92" fill="currentColor" /> : null
          )
        )}
      </svg>
      <div className="absolute flex h-10 w-10 items-center justify-center rounded-sm border-2 border-stone-surface bg-obsidian text-xs font-semibold tracking-[0.04em] text-stone-surface shadow-sm">
        AK
      </div>
    </div>
  );
}

export function StudioEditorPrototype() {
  const [skus, setSkus] = React.useState<DemoSkuItem[]>(INITIAL_DEMO_SKUS);
  const [selectedId, setSelectedId] = React.useState<string>(INITIAL_DEMO_SKUS[0].id);
  const [sceneTitle, setSceneTitle] = React.useState("AW26 Tailoring Capsule");
  const [sceneMode, setSceneMode] = React.useState<SceneMode>("realtime_tryon");
  const [billingMode, setBillingMode] = React.useState<BillingMode>("mixed");
  const [requireSignIn, setRequireSignIn] = React.useState(false);
  const [sceneCreditCap, setSceneCreditCap] = React.useState(DEMO_BRAND.sceneCreditCap);
  const [perUserCreditCap, setPerUserCreditCap] = React.useState(DEMO_BRAND.perUserCreditCap);
  const [splashMode, setSplashMode] = React.useState<"image" | "video">("image");
  const [showGrid, setShowGrid] = React.useState(false);
  const [stageView, setStageView] = React.useState<"tryon" | "baseline">("tryon");
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [dragOverId, setDragOverId] = React.useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [settingsTab, setSettingsTab] = React.useState<SettingsTab>("billing");
  const [qrOpen, setQrOpen] = React.useState(false);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);
  const [mobilePane, setMobilePane] = React.useState<"skus" | "stage" | "inspector">("stage");

  const activeSku = skus.find((s) => s.id === selectedId) ?? skus[0];

  const embedSnippet = `<script src="https://cdn.vetra.app/embed.js" data-scene="${DEMO_BRAND.slug}" data-allow="camera; microphone" defer></script>`;
  const kioskUrl = `https://try.vetra.app/${DEMO_BRAND.slug}?mode=kiosk`;
  const mobileUrl = `https://try.vetra.app/${DEMO_BRAND.slug}`;

  const flashSaved = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2200);
  };

  const handleCopy = (label: string, value: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedKey(label);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const moveSku = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= skus.length || fromIndex === toIndex) return;
    const next = [...skus];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setSkus(next);
    flashSaved(`Reordered — #${toIndex + 1} ${moved.sku}`);
  };

  const handleDropOn = (targetId: string) => {
    if (!draggingId || draggingId === targetId) {
      setDraggingId(null);
      setDragOverId(null);
      return;
    }
    const fromIdx = skus.findIndex((s) => s.id === draggingId);
    const toIdx = skus.findIndex((s) => s.id === targetId);
    moveSku(fromIdx, toIdx);
    setDraggingId(null);
    setDragOverId(null);
  };

  const updateActiveSku = (patch: Partial<DemoSkuItem>) => {
    setSkus((prev) => prev.map((s) => (s.id === activeSku.id ? { ...s, ...patch } : s)));
  };

  const addDemoSku = () => {
    const num = skus.length + 1;
    const newItem: DemoSkuItem = {
      id: `item-new-${Date.now()}`,
      sku: `AK-CAP-0${num}4`,
      title: `New Capsule Piece #${num}`,
      brandLine: "Draft Item",
      category: "apparel",
      priceMinorUnits: 1290000,
      stockQty: 14,
      sizes: ["S", "M", "L"],
      colors: [{ name: "Obsidian", hex: "#141413" }],
      thumbnailUrl: "/demo/look-blazer.jpg",
      previewImageUrl: "/demo/look-blazer.jpg",
      referenceImageUrl: "/demo/look-blazer.jpg",
      aiPrompt:
        "Preserve natural daylight and exact shopper pose. Render clean tailored seam alignment against stone-white studio backdrop.",
      durationSec: 20,
      fitNotes: "Draft fit notes — edit before publishing.",
      externalLink: "https://atelierkora.example/p/draft",
      tryOnCount: 0,
      addToCartRate: "—",
    };
    setSkus((prev) => [...prev, newItem]);
    setSelectedId(newItem.id);
    setMobilePane("inspector");
    flashSaved(`Added ${newItem.sku}`);
  };

  const removeSku = (id: string) => {
    if (skus.length <= 1) return;
    const remaining = skus.filter((s) => s.id !== id);
    setSkus(remaining);
    if (selectedId === id) {
      setSelectedId(remaining[0].id);
    }
    flashSaved("Removed SKU from scene");
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-canvas text-obsidian">
      <ProtoTopNav
        rightSlot={
          <div className="flex items-center gap-1.5">
            {savedNotice ? (
              <Badge tone="verified" mono className="hidden lg:inline-flex">
                <Check className="h-3 w-3" />
                {savedNotice}
              </Badge>
            ) : null}
            <Button variant="secondary" size="sm" onClick={() => setSettingsOpen(true)}>
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setQrOpen(true)}>
              <QrCode className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">QR / Embed</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => flashSaved("Draft saved (demo)")}
            >
              Publish
            </Button>
          </div>
        }
      />

      {/* Scene context sub-header */}
      <div className="border-b border-stone-line bg-stone-surface px-3 py-2.5 sm:px-5">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-tertiary">
              {DEMO_BRAND.name}
            </span>
            <span className="text-stone-line-strong">/</span>
            <input
              type="text"
              value={sceneTitle}
              onChange={(e) => setSceneTitle(e.target.value)}
              aria-label="Scene title"
              className="w-52 sm:w-64 rounded-sm border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold tracking-[-0.015em] text-obsidian hover:border-stone-line focus:border-obsidian focus:bg-stone-canvas focus:outline-none"
            />
            <Badge tone="neutral" mono>
              {skus.length} SKUs
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-sm border border-stone-line bg-stone-canvas p-0.5">
              <button
                type="button"
                onClick={() => setSceneMode("realtime_tryon")}
                className={cn(
                  "rounded-sm px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  sceneMode === "realtime_tryon"
                    ? "bg-obsidian text-stone-surface"
                    : "text-ink-secondary hover:text-obsidian"
                )}
              >
                Realtime Try-On
              </button>
              <button
                type="button"
                onClick={() => setSceneMode("interactive_restyle")}
                className={cn(
                  "rounded-sm px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  sceneMode === "interactive_restyle"
                    ? "bg-obsidian text-stone-surface"
                    : "text-ink-secondary hover:text-obsidian"
                )}
              >
                Interactive Restyle
              </button>
            </div>
            <Link
              href="/prototype/tryon"
              className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-sm border border-stone-line-strong bg-stone-surface px-3 text-xs font-medium text-obsidian hover:bg-stone-muted"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview HUD
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile pane switcher (shown below lg) */}
      <div className="flex lg:hidden border-b border-stone-line bg-stone-surface px-3 py-1.5 gap-1">
        {(
          [
            { id: "skus", label: `SKUs (${skus.length})` },
            { id: "stage", label: "Live Stage" },
            { id: "inspector", label: "Inspector" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobilePane(tab.id)}
            className={cn(
              "flex-1 rounded-sm py-1.5 text-xs font-medium transition-colors cursor-pointer",
              mobilePane === tab.id
                ? "bg-obsidian text-stone-surface"
                : "text-ink-secondary hover:bg-stone-muted"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3-Pane Studio Workspace */}
      <div className="mx-auto grid w-full max-w-[1600px] flex-1 lg:grid-cols-[290px_minmax(0,1fr)_340px]">
        {/* LEFT PANE: Multi-SKU Draggable Rail */}
        <aside
          className={cn(
            "flex flex-col border-r border-stone-line bg-stone-surface",
            mobilePane !== "skus" && "hidden lg:flex"
          )}
        >
          <div className="flex items-center justify-between border-b border-stone-line px-4 py-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-obsidian">
                Scene SKUs
              </h2>
              <p className="text-[11px] text-ink-tertiary">Drag rows to set sort order</p>
            </div>
            <Button variant="secondary" size="sm" onClick={addDemoSku}>
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {skus.map((item, idx) => {
              const isSelected = item.id === activeSku.id;
              const isDragTarget = dragOverId === item.id && draggingId !== item.id;
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDraggingId(item.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverId(item.id);
                  }}
                  onDragLeave={() => setDragOverId(null)}
                  onDrop={() => handleDropOn(item.id)}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDragOverId(null);
                  }}
                  onClick={() => setSelectedId(item.id)}
                  className={cn(
                    "group relative flex cursor-pointer items-center gap-2.5 rounded-sm border p-2 transition-colors",
                    isSelected
                      ? "border-obsidian bg-stone-canvas"
                      : "border-stone-line bg-stone-surface hover:border-stone-line-strong",
                    isDragTarget && "border-accent-bronze border-dashed bg-accent-bronze-soft/40",
                    draggingId === item.id && "opacity-50"
                  )}
                >
                  <div
                    className="flex shrink-0 flex-col items-center gap-0.5 text-ink-tertiary"
                    title="Drag to reorder"
                  >
                    <GripVertical className="h-4 w-4 cursor-grab" />
                    <span className="font-mono text-[10px]">0{idx + 1}</span>
                  </div>

                  <div className="h-14 w-11 shrink-0 overflow-hidden rounded-sm border border-stone-line bg-stone-muted">
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-obsidian">{item.title}</p>
                    <p className="font-mono text-[10px] text-ink-tertiary">{item.sku}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-medium text-obsidian">
                        {formatMoney(item.priceMinorUnits)}
                      </span>
                      <span className="font-mono text-[10px] text-ink-tertiary">
                        {item.durationSec}s
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-0.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      aria-label={`Move ${item.title} up`}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSku(idx, idx - 1);
                      }}
                      disabled={idx === 0}
                      className="rounded-sm p-0.5 text-ink-tertiary hover:bg-stone-muted hover:text-obsidian disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${item.title} down`}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSku(idx, idx + 1);
                      }}
                      disabled={idx === skus.length - 1}
                      className="rounded-sm p-0.5 text-ink-tertiary hover:bg-stone-muted hover:text-obsidian disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-stone-line bg-stone-canvas px-4 py-3 text-[11px] text-ink-secondary">
            <div className="flex items-center justify-between">
              <span>Sort order payload</span>
              <span className="font-mono text-[10px] text-status-verified">Ready</span>
            </div>
            <p className="mt-1 font-mono text-[10px] text-ink-tertiary truncate">
              [{skus.map((s) => s.sku).join(", ")}]
            </p>
          </div>
        </aside>

        {/* CENTER PANE: Live Camera / Preview Stage */}
        <section
          className={cn(
            "flex flex-col bg-obsidian text-stone-surface",
            mobilePane !== "stage" && "hidden lg:flex"
          )}
        >
          {/* Stage toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-obsidian-muted px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#4ADE80]" aria-hidden="true" />
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-stone-surface/80">
                Preview Stage · {sceneMode === "realtime_tryon" ? "Live VTON" : "Restyle"}
              </span>
              <Badge tone="neutral" mono className="bg-obsidian-muted border-white/10 text-stone-surface/80">
                {activeSku.sku}
              </Badge>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="inline-flex rounded-sm border border-white/15 bg-obsidian-soft p-0.5">
                <button
                  type="button"
                  onClick={() => setStageView("baseline")}
                  className={cn(
                    "rounded-sm px-2 py-1 text-[11px] font-medium cursor-pointer",
                    stageView === "baseline"
                      ? "bg-stone-surface text-obsidian"
                      : "text-stone-surface/70 hover:text-stone-surface"
                  )}
                >
                  Original
                </button>
                <button
                  type="button"
                  onClick={() => setStageView("tryon")}
                  className={cn(
                    "rounded-sm px-2 py-1 text-[11px] font-medium cursor-pointer",
                    stageView === "tryon"
                      ? "bg-stone-surface text-obsidian"
                      : "text-stone-surface/70 hover:text-stone-surface"
                  )}
                >
                  Try-On Render
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                title="Toggle framing grid"
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-sm border transition-colors cursor-pointer",
                  showGrid
                    ? "border-stone-surface bg-stone-surface text-obsidian"
                    : "border-white/15 text-stone-surface/75 hover:text-stone-surface"
                )}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Stage canvas */}
          <div className="relative flex flex-1 items-center justify-center p-5 sm:p-8 min-h-[460px]">
            <div className="relative aspect-[3/4] w-full max-w-[380px] overflow-hidden rounded-sm border border-white/15 bg-[#191918] shadow-2xl">
              <img
                src={stageView === "baseline" ? DEMO_BASELINE_MODEL_URL : activeSku.previewImageUrl}
                alt={activeSku.title}
                className={cn(
                  "h-full w-full transition-all duration-300",
                  activeSku.category === "eyewear" || activeSku.category === "bags"
                    ? stageView === "baseline"
                      ? "object-cover object-top"
                      : "object-contain bg-[#ECEAE4] p-8"
                    : "object-cover object-top"
                )}
              />

              {/* Rule of thirds alignment overlay */}
              {showGrid ? (
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} className="border border-white/20" />
                  ))}
                </div>
              ) : null}

              {/* Top stage HUD */}
              <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-sm bg-obsidian/85 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface backdrop-blur-sm">
                  <Camera className="h-3 w-3" />
                  {stageView === "baseline" ? "Camera Baseline" : "Provider: MockDemo"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-sm bg-obsidian/85 px-2 py-1 font-mono text-[10px] text-stone-surface backdrop-blur-sm">
                  <Clock className="h-3 w-3" />
                  {activeSku.durationSec}s
                </span>
              </div>

              {/* Bottom stage caption */}
              <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 rounded-sm border border-white/15 bg-obsidian/85 p-2.5 backdrop-blur-sm">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-stone-surface">
                    {activeSku.title}
                  </p>
                  <p className="font-mono text-[10px] text-stone-surface/70">
                    {formatMoney(activeSku.priceMinorUnits)} · {activeSku.category} · Billing:{" "}
                    {billingMode}
                  </p>
                </div>
                <span className="shrink-0 rounded-sm bg-stone-surface px-2 py-1 font-mono text-[10px] font-semibold text-obsidian">
                  {activeSku.addToCartRate} ATC
                </span>
              </div>
            </div>
          </div>

          {/* Stage bottom metrics bar */}
          <div className="grid grid-cols-3 border-t border-obsidian-muted text-center">
            <div className="border-r border-obsidian-muted px-3 py-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface/55">
                Active Billing
              </p>
              <p className="mt-0.5 text-xs font-medium capitalize text-stone-surface">
                {billingMode} Mode
              </p>
            </div>
            <div className="border-r border-obsidian-muted px-3 py-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface/55">
                Scene Credit Cap
              </p>
              <p className="mt-0.5 font-mono text-xs text-stone-surface">
                {sceneCreditCap.toLocaleString()} cr
              </p>
            </div>
            <div className="px-3 py-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface/55">
                Sample Try-Ons
              </p>
              <p className="mt-0.5 font-mono text-xs text-stone-surface">
                {activeSku.tryOnCount}
              </p>
            </div>
          </div>
        </section>

        {/* RIGHT PANE: Prompt / Reference / Duration Inspector */}
        <aside
          className={cn(
            "flex flex-col border-l border-stone-line bg-stone-surface",
            mobilePane !== "inspector" && "hidden lg:flex"
          )}
        >
          <div className="flex items-center justify-between border-b border-stone-line px-4 py-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-obsidian">
                SKU Inspector
              </h2>
              <p className="font-mono text-[11px] text-ink-tertiary">{activeSku.sku}</p>
            </div>
            <button
              type="button"
              onClick={() => removeSku(activeSku.id)}
              disabled={skus.length <= 1}
              title="Remove SKU from scene"
              className="rounded-sm p-1.5 text-ink-tertiary hover:bg-status-alert-soft hover:text-status-alert disabled:opacity-30 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            {/* Reference Image Slot */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                Garment Reference
              </label>
              <div className="mt-2 flex items-center gap-3 rounded-sm border border-stone-line bg-stone-canvas p-2.5">
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded-sm border border-stone-line bg-stone-muted">
                  <img
                    src={activeSku.referenceImageUrl}
                    alt={`${activeSku.title} reference`}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-obsidian">{activeSku.title}</p>
                  <p className="text-[11px] text-ink-tertiary">JPG/PNG/WebP · Max 5 MB</p>
                  <button
                    type="button"
                    onClick={() => flashSaved("Upload validated in Phase 2")}
                    className="mt-1.5 inline-flex items-center gap-1 rounded-sm border border-stone-line-strong bg-stone-surface px-2 py-1 text-[11px] font-medium text-obsidian hover:bg-stone-muted cursor-pointer"
                  >
                    <Upload className="h-3 w-3" />
                    Replace image
                  </button>
                </div>
              </div>
            </div>

            {/* AI Prompt Editor */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="sku-prompt"
                  className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary"
                >
                  Try-On AI Prompt
                </label>
                <span
                  className={cn(
                    "font-mono text-[10px]",
                    activeSku.aiPrompt.length > 900 ? "text-status-alert" : "text-ink-tertiary"
                  )}
                >
                  {activeSku.aiPrompt.length} / 1000
                </span>
              </div>
              <textarea
                id="sku-prompt"
                rows={5}
                maxLength={1000}
                value={activeSku.aiPrompt}
                onChange={(e) => updateActiveSku({ aiPrompt: e.target.value })}
                className="mt-2 w-full resize-none rounded-sm border border-stone-line-strong bg-stone-surface p-2.5 text-xs leading-5 text-obsidian placeholder:text-ink-tertiary focus:border-obsidian focus:outline-none"
              />
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-ink-tertiary">
                <Sparkles className="h-3 w-3 text-accent-bronze" />
                Passed verbatim to <span className="font-mono">PhotoVtonProvider</span>
              </div>
            </div>

            {/* Session Duration */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="sku-duration"
                  className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary"
                >
                  Try-On Slot Duration
                </label>
                <span className="font-mono text-xs font-medium text-obsidian">
                  {activeSku.durationSec}s
                </span>
              </div>
              <input
                id="sku-duration"
                type="range"
                min={5}
                max={60}
                step={5}
                value={activeSku.durationSec}
                onChange={(e) => updateActiveSku({ durationSec: Number(e.target.value) })}
                className="mt-2 w-full accent-obsidian cursor-pointer"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-ink-tertiary">
                <span>5s</span>
                <span>30s</span>
                <span>60s</span>
              </div>
            </div>

            {/* Linked Variant Info */}
            <div className="rounded-sm border border-stone-line bg-stone-canvas p-3">
              <div className="flex items-center justify-between border-b border-stone-line pb-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                  Linked Product Variant
                </span>
                <Badge tone="verified" mono>
                  {activeSku.stockQty} in stock
                </Badge>
              </div>
              <dl className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-ink-secondary">Price</dt>
                  <dd className="font-mono font-medium text-obsidian">
                    {formatMoney(activeSku.priceMinorUnits)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-secondary">Category</dt>
                  <dd className="capitalize text-obsidian">{activeSku.category}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-secondary">Sizes</dt>
                  <dd className="font-mono text-obsidian">{activeSku.sizes.join(" · ")}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-secondary">Colors</dt>
                  <dd className="flex items-center gap-1.5">
                    {activeSku.colors.map((c) => (
                      <span
                        key={c.name}
                        title={c.name}
                        className="h-3.5 w-3.5 rounded-full border border-stone-line-strong"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </dd>
                </div>
              </dl>
              <p className="mt-2.5 border-t border-stone-line pt-2 text-[11px] text-ink-tertiary">
                {activeSku.fitNotes}
              </p>
            </div>

            {/* External Product URL */}
            <div>
              <label
                htmlFor="sku-link"
                className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary"
              >
                Fallback Storefront Link
              </label>
              <input
                id="sku-link"
                type="url"
                value={activeSku.externalLink}
                onChange={(e) => updateActiveSku({ externalLink: e.target.value })}
                className="mt-1.5 h-9 w-full rounded-sm border border-stone-line-strong bg-stone-surface px-2.5 font-mono text-[11px] text-obsidian focus:border-obsidian focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-stone-line p-3">
            <Button
              variant="secondary"
              size="sm"
              className="flex-1"
              onClick={() => flashSaved("Reverted changes")}
            >
              Reset
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="flex-1"
              onClick={() => flashSaved(`Updated ${activeSku.sku}`)}
            >
              Apply SKU
            </Button>
          </div>
        </aside>
      </div>

      {/* 4-TAB SCENE SETTINGS MODAL */}
      {settingsOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Scene Settings"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-sm border border-stone-line bg-stone-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-line px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <h2 className="text-sm font-semibold text-obsidian">Scene Settings</h2>
                <SampleDataPill />
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-sm p-1 text-ink-tertiary hover:bg-stone-muted hover:text-obsidian cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex overflow-x-auto border-b border-stone-line px-5">
              {(
                [
                  { id: "info", label: "Info", icon: Info },
                  { id: "billing", label: "Billing", icon: CreditCard },
                  { id: "homepage", label: "Home Page", icon: Smartphone },
                  { id: "integration", label: "Integration", icon: Globe },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSettingsTab(t.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer",
                      settingsTab === t.id
                        ? "border-obsidian text-obsidian"
                        : "border-transparent text-ink-tertiary hover:text-obsidian"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="min-h-[260px] p-5 text-xs">
              {settingsTab === "info" ? (
                <div className="space-y-4">
                  <div>
                    <label className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                      Brand Display Name
                    </label>
                    <input
                      type="text"
                      defaultValue={DEMO_BRAND.name}
                      className="mt-1.5 h-9 w-full rounded-sm border border-stone-line-strong px-3 text-sm focus:border-obsidian focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                      Scene Description
                    </label>
                    <textarea
                      rows={3}
                      defaultValue={DEMO_BRAND.tagline}
                      className="mt-1.5 w-full rounded-sm border border-stone-line-strong p-3 text-xs leading-5 focus:border-obsidian focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-sm border border-stone-line bg-stone-canvas p-3">
                    <div>
                      <p className="font-medium text-obsidian">Store Slug URL</p>
                      <p className="font-mono text-[11px] text-ink-tertiary">
                        /try/{DEMO_BRAND.slug}
                      </p>
                    </div>
                    <Badge tone="verified" mono>
                      Published
                    </Badge>
                  </div>
                </div>
              ) : null}

              {settingsTab === "billing" ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                      3-Mode Credit Billing
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      {(
                        [
                          {
                            id: "merchant",
                            title: "Merchant Pays",
                            desc: "Store wallet covers every try-on.",
                          },
                          {
                            id: "mixed",
                            title: "Mixed Fallback",
                            desc: "Store wallet first, then shopper top-up.",
                          },
                          {
                            id: "shopper",
                            title: "Shopper Pays",
                            desc: "Zero store spend; creator rev-share.",
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setBillingMode(opt.id)}
                          className={cn(
                            "rounded-sm border p-3 text-left transition-colors cursor-pointer",
                            billingMode === opt.id
                              ? "border-obsidian bg-obsidian text-stone-surface"
                              : "border-stone-line bg-stone-canvas text-obsidian hover:border-stone-line-strong"
                          )}
                        >
                          <p className="text-xs font-semibold">{opt.title}</p>
                          <p
                            className={cn(
                              "mt-1 text-[11px] leading-4",
                              billingMode === opt.id ? "text-stone-surface/75" : "text-ink-tertiary"
                            )}
                          >
                            {opt.desc}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                        Scene Credit Cap
                      </label>
                      <input
                        type="number"
                        value={sceneCreditCap}
                        onChange={(e) => setSceneCreditCap(Number(e.target.value))}
                        className="mt-1.5 h-9 w-full rounded-sm border border-stone-line-strong px-3 font-mono text-xs focus:border-obsidian focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                        Per-User Credit Cap
                      </label>
                      <input
                        type="number"
                        value={perUserCreditCap}
                        onChange={(e) => setPerUserCreditCap(Number(e.target.value))}
                        className="mt-1.5 h-9 w-full rounded-sm border border-stone-line-strong px-3 font-mono text-xs focus:border-obsidian focus:outline-none"
                      />
                    </div>
                  </div>

                  <label className="flex items-center justify-between rounded-sm border border-stone-line bg-stone-canvas p-3 cursor-pointer">
                    <div>
                      <p className="font-medium text-obsidian">Require Shopper Sign-In</p>
                      <p className="text-[11px] text-ink-tertiary">
                        Ask for Email/Mobile OTP or Google before activating camera.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={requireSignIn}
                      onChange={(e) => setRequireSignIn(e.target.checked)}
                      className="h-4 w-4 accent-obsidian"
                    />
                  </label>
                </div>
              ) : null}

              {settingsTab === "homepage" ? (
                <div className="space-y-4">
                  <p className="text-ink-secondary">
                    Choose the splash media shoppers see right after scanning the QR code, before
                    granting camera permission.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSplashMode("image")}
                      className={cn(
                        "rounded-sm border p-3 text-left cursor-pointer",
                        splashMode === "image"
                          ? "border-obsidian bg-stone-canvas"
                          : "border-stone-line hover:border-stone-line-strong"
                      )}
                    >
                      <div className="aspect-[16/9] overflow-hidden rounded-sm bg-stone-muted">
                        <img
                          src="/demo/look-trench.jpg"
                          alt="Splash still image preview"
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                      <p className="mt-2 font-medium text-obsidian">Custom Hero Image</p>
                      <p className="text-[11px] text-ink-tertiary">JPG/PNG/WebP · max 5 MB</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSplashMode("video")}
                      className={cn(
                        "rounded-sm border p-3 text-left cursor-pointer",
                        splashMode === "video"
                          ? "border-obsidian bg-stone-canvas"
                          : "border-stone-line hover:border-stone-line-strong"
                      )}
                    >
                      <div className="flex aspect-[16/9] items-center justify-center rounded-sm bg-obsidian text-stone-surface">
                        <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
                          Campaign Loop MP4 · 12s
                        </span>
                      </div>
                      <p className="mt-2 font-medium text-obsidian">Welcome Loop Video</p>
                      <p className="text-[11px] text-ink-tertiary">MP4 · muted autoplay · max 100 MB</p>
                    </button>
                  </div>
                </div>
              ) : null}

              {settingsTab === "integration" ? (
                <div className="space-y-3">
                  {[
                    {
                      icon: Globe,
                      title: "Website Embed Widget",
                      desc: "Drop 1 line before </body> to add a floating Try On button & modal.",
                      badge: "Ready",
                    },
                    {
                      icon: ExternalLink,
                      title: "Shopify App / Theme Block",
                      desc: "Sync SKU inventory and price_minor_units automatically via webhook.",
                      badge: "Phase 2",
                    },
                    {
                      icon: Monitor,
                      title: "In-Store Smart Mirror / Kiosk",
                      desc: "Fullscreen landscape & portrait mirror mode with auto-reset timer.",
                      badge: "Ready",
                    },
                  ].map((ch) => {
                    const Icon = ch.icon;
                    return (
                      <div
                        key={ch.title}
                        className="flex items-start justify-between gap-3 rounded-sm border border-stone-line bg-stone-canvas p-3"
                      >
                        <div className="flex items-start gap-2.5">
                          <Icon className="mt-0.5 h-4 w-4 text-obsidian" />
                          <div>
                            <p className="font-medium text-obsidian">{ch.title}</p>
                            <p className="text-[11px] text-ink-tertiary">{ch.desc}</p>
                          </div>
                        </div>
                        <Badge tone={ch.badge === "Ready" ? "verified" : "neutral"} mono>
                          {ch.badge}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="flex justify-end gap-2 border-t border-stone-line bg-stone-canvas px-5 py-3">
              <Button variant="secondary" size="sm" onClick={() => setSettingsOpen(false)}>
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setSettingsOpen(false);
                  flashSaved("Scene settings updated");
                }}
              >
                Save Settings
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* QR & OMNICHANNEL EMBED MODAL */}
      {qrOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="QR Code and Embed Snippet"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-sm border border-stone-line bg-stone-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-line px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-obsidian">QR Code & Embed SDK</h2>
                <p className="text-[11px] text-ink-tertiary">
                  Printable standee asset + 1-line website modal widget
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                className="rounded-sm p-1 text-ink-tertiary hover:bg-stone-muted hover:text-obsidian cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-5 p-5 sm:grid-cols-[220px_minmax(0,1fr)]">
              <div className="flex flex-col items-center">
                <BrandQrSvg slug={DEMO_BRAND.slug} />
                <p className="mt-2 font-mono text-[10px] text-ink-tertiary">
                  {DEMO_BRAND.name} · AW26
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-3 w-full"
                  onClick={() => flashSaved("SVG download wired in Phase 2")}
                >
                  Download Print SVG
                </Button>
              </div>

              <div className="space-y-4 min-w-0">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                      1-Line Embed Snippet
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("embed", embedSnippet)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-obsidian hover:underline cursor-pointer"
                    >
                      {copiedKey === "embed" ? (
                        <>
                          <Check className="h-3 w-3 text-status-verified" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="mt-1.5 overflow-x-auto rounded-sm bg-obsidian p-3 font-mono text-[11px] leading-5 text-stone-surface">
                    <code>{embedSnippet}</code>
                  </pre>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                      Mobile Shopper URL
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("mobile", mobileUrl)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-obsidian hover:underline cursor-pointer"
                    >
                      {copiedKey === "mobile" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <div className="mt-1.5 truncate rounded-sm border border-stone-line bg-stone-canvas px-3 py-2 font-mono text-[11px] text-obsidian">
                    {mobileUrl}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                      Smart Mirror / Kiosk URL
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("kiosk", kioskUrl)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-obsidian hover:underline cursor-pointer"
                    >
                      {copiedKey === "kiosk" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <div className="mt-1.5 truncate rounded-sm border border-stone-line bg-stone-canvas px-3 py-2 font-mono text-[11px] text-obsidian">
                    {kioskUrl}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
