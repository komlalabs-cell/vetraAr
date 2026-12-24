"use client";

import * as React from "react";
import Link from "next/link";
import {
  Camera,
  ShoppingBag,
  Clock,
  SlidersHorizontal,
  Download,
  Flag,
  Check,
  X,
  Plus,
  Minus,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ProtoTopNav } from "@/components/prototype/proto-nav";
import {
  DEMO_BRAND,
  DEMO_BASELINE_MODEL_URL,
  INITIAL_DEMO_SKUS,
  type DemoSkuItem,
} from "@/components/prototype/sample-data";
import { Badge, Button, SampleDataPill } from "@/components/ui/primitives";
import { cn, formatMoney } from "@/lib/utils";

interface CartLine {
  key: string;
  item: DemoSkuItem;
  size: string;
  color: string;
  qty: number;
}

type FramePreset = "360" | "390" | "full";

export function TryOnHudPrototype() {
  const [framePreset, setFramePreset] = React.useState<FramePreset>("390");
  const [showSplash, setShowSplash] = React.useState(true);
  const [consentChecked, setConsentChecked] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isSwitching, setIsSwitching] = React.useState(false);
  const [compareMode, setCompareMode] = React.useState<"tryon" | "split" | "original">("split");
  const [splitPct, setSplitPct] = React.useState(52);
  const [secondsLeft, setSecondsLeft] = React.useState(INITIAL_DEMO_SKUS[0].durationSec);
  const [timerRunning, setTimerRunning] = React.useState(false);
  const [credits, setCredits] = React.useState(14);
  const [sizeDrawerOpen, setSizeDrawerOpen] = React.useState(false);
  const [bagOpen, setBagOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportSent, setReportSent] = React.useState(false);
  const [snapshotToast, setSnapshotToast] = React.useState<string | null>(null);
  const [selectedSize, setSelectedSize] = React.useState(INITIAL_DEMO_SKUS[0].sizes[1] ?? INITIAL_DEMO_SKUS[0].sizes[0]);
  const [selectedColor, setSelectedColor] = React.useState(INITIAL_DEMO_SKUS[0].colors[0].name);
  const [selectedQty, setSelectedQty] = React.useState(1);
  const [cart, setCart] = React.useState<CartLine[]>([]);

  const activeSku = INITIAL_DEMO_SKUS[activeIndex];
  const cartCount = cart.reduce((acc, line) => acc + line.qty, 0);
  const cartSubtotal = cart.reduce(
    (acc, line) => acc + line.item.priceMinorUnits * line.qty,
    0
  );
  const cartGst = Math.round(cartSubtotal * 0.12);
  const cartDelivery = cartSubtotal >= 1500000 || cartSubtotal === 0 ? 0 : 12000;
  const cartTotal = cartSubtotal + cartGst + cartDelivery;

  // Countdown tick when try-on HUD is active
  React.useEffect(() => {
    if (!timerRunning || showSplash) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, showSplash]);

  const startTryOn = () => {
    if (!consentChecked) return;
    setShowSplash(false);
    setTimerRunning(true);
    setCredits((c) => Math.max(0, c - 2));
  };

  const switchSku = (idx: number) => {
    if (idx === activeIndex) return;
    setIsSwitching(true);
    const next = INITIAL_DEMO_SKUS[idx];
    setActiveIndex(idx);
    setSecondsLeft(next.durationSec);
    setSelectedSize(next.sizes[1] ?? next.sizes[0]);
    setSelectedColor(next.colors[0].name);
    setSelectedQty(1);
    window.setTimeout(() => setIsSwitching(false), 260);
  };

  const addToBag = () => {
    const key = `${activeSku.id}:${selectedSize}:${selectedColor}`;
    setCart((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) => (l.key === key ? { ...l, qty: l.qty + selectedQty } : l));
      }
      return [
        ...prev,
        { key, item: activeSku, size: selectedSize, color: selectedColor, qty: selectedQty },
      ];
    });
    setSizeDrawerOpen(false);
    setSnapshotToast(`Added ${activeSku.title} (${selectedSize}) to bag`);
    window.setTimeout(() => setSnapshotToast(null), 2200);
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) => (l.key === key ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0)
    );
  };

  const triggerSnapshot = () => {
    setSnapshotToast("Snapshot captured (watermark & AI disclosure applied)");
    window.setTimeout(() => setSnapshotToast(null), 2400);
  };

  const formattedTime = `00:${String(secondsLeft).padStart(2, "0")}`;

  return (
    <div className="min-h-screen flex flex-col bg-stone-canvas text-obsidian">
      <ProtoTopNav
        rightSlot={
          <div className="flex items-center gap-1.5">
            <div className="hidden md:inline-flex rounded-sm border border-stone-line bg-stone-canvas p-0.5">
              {(
                [
                  { id: "360", label: "360px Floor" },
                  { id: "390", label: "390px" },
                  { id: "full", label: "Full" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setFramePreset(p.id)}
                  className={cn(
                    "rounded-sm px-2 py-1 font-mono text-[10px] font-medium cursor-pointer",
                    framePreset === p.id
                      ? "bg-obsidian text-stone-surface"
                      : "text-ink-secondary hover:text-obsidian"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setShowSplash(true);
                setTimerRunning(false);
                setSecondsLeft(activeSku.durationSec);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Splash</span>
            </Button>
          </div>
        }
      />

      <main className="flex flex-1 flex-col items-center justify-center px-0 py-0 sm:px-4 sm:py-6">
        {/* Desktop helper caption */}
        <div className="mb-3 hidden sm:flex items-center gap-3 text-[11px] text-ink-secondary">
          <SampleDataPill />
          <span>
            Route preview: <span className="font-mono text-obsidian">/try/{DEMO_BRAND.slug}</span>
          </span>
          <span className="text-stone-line-strong">·</span>
          <span>
            {showSplash
              ? "Consent gate before camera activation"
              : "Drag slider to compare Original vs. Try-On"}
          </span>
        </div>

        {/* Mobile Device Frame (or full bleed on small viewports / Full preset) */}
        <div
          className={cn(
            "relative flex flex-col overflow-hidden bg-obsidian text-stone-surface shadow-2xl transition-all duration-300",
            "w-full h-[calc(100dvh-100px)] min-h-[640px]",
            framePreset !== "full" &&
              "sm:h-[760px] sm:rounded-[28px] sm:border-[6px] sm:border-[#1c1c1a]",
            framePreset === "360" && "sm:w-[360px]",
            framePreset === "390" && "sm:w-[390px]",
            framePreset === "full" && "sm:max-w-[460px] sm:h-[780px] sm:rounded-sm sm:border sm:border-obsidian"
          )}
        >
          {/* BRAND WELCOME SPLASH */}
          {showSplash ? (
            <div className="relative flex h-full flex-col justify-between">
              <img
                src="/demo/look-trench.jpg"
                alt="Atelier Kora AW26 Campaign"
                className="absolute inset-0 h-full w-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-obsidian/55 via-obsidian/20 to-obsidian/92" />

              <div className="relative z-10 flex items-center justify-between px-4 pt-5">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-surface/90">
                  {DEMO_BRAND.name}
                </span>
                <span className="rounded-sm bg-obsidian/70 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface/90 backdrop-blur-sm">
                  Sample
                </span>
              </div>

              <div className="relative z-10 space-y-4 p-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D89B6E]">
                    AW26 Virtual Mirror
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold leading-tight tracking-[-0.025em]">
                    Try on the capsule before you decide.
                  </h1>
                  <p className="mt-2 text-xs leading-5 text-stone-surface/80">
                    {DEMO_BRAND.tagline}
                  </p>
                </div>

                <div className="rounded-sm border border-white/15 bg-obsidian/70 p-3 backdrop-blur-md">
                  <label className="flex items-start gap-2.5 text-[11px] leading-4 text-stone-surface/90 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#D89B6E]"
                    />
                    <span>
                      I agree to the Terms &amp; AI disclosure. Camera frames are used only to
                      preview garments and are not sold or trained on.
                    </span>
                  </label>
                </div>

                <button
                  type="button"
                  disabled={!consentChecked}
                  onClick={startTryOn}
                  className={cn(
                    "flex h-12 w-full items-center justify-center gap-2 rounded-sm text-sm font-medium transition-colors cursor-pointer",
                    consentChecked
                      ? "bg-stone-surface text-obsidian hover:bg-stone-muted"
                      : "bg-white/20 text-stone-surface/50 cursor-not-allowed"
                  )}
                >
                  <Camera className="h-4 w-4" />
                  Start Camera Try-On
                </button>

                <p className="text-center font-mono text-[10px] text-stone-surface/55">
                  Powered by Vetra · 2 credits per session · No login required
                </p>
              </div>
            </div>
          ) : (
            /* ACTIVE CAMERA / TRY-ON HUD */
            <div className="relative flex h-full flex-col overflow-hidden">
              {/* Viewport images with Before / After Split */}
              <div className="relative flex-1 overflow-hidden bg-[#ECEAE4]">
                {/* After (Try-On) Layer */}
                <img
                  src={compareMode === "original" ? DEMO_BASELINE_MODEL_URL : activeSku.previewImageUrl}
                  alt={activeSku.title}
                  className={cn(
                    "absolute inset-0 h-full w-full transition-opacity duration-200",
                    compareMode !== "original" &&
                      (activeSku.category === "eyewear" || activeSku.category === "bags")
                      ? "object-contain bg-[#ECEAE4] p-8 pb-44"
                      : "object-cover object-top",
                    isSwitching && "opacity-40 blur-[1px]"
                  )}
                />

                {/* Before (Original) clipped layer when in split mode */}
                {compareMode === "split" ? (
                  <>
                    <div
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                    >
                      <img
                        src={DEMO_BASELINE_MODEL_URL}
                        alt="Original camera baseline"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div
                      className="pointer-events-none absolute inset-y-0 z-10 w-px bg-stone-surface/90 shadow"
                      style={{ left: `${splitPct}%` }}
                    >
                      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-stone-surface bg-obsidian/90 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.06em] text-stone-surface">
                        ◄►
                      </div>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={splitPct}
                      onChange={(e) => setSplitPct(Number(e.target.value))}
                      aria-label="Compare original and try-on look"
                      className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
                    />
                  </>
                ) : null}

                {/* Subtle render shimmer */}
                {isSwitching ? (
                  <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-obsidian/25 backdrop-blur-[2px]">
                    <div className="flex items-center gap-2 rounded-sm bg-obsidian/90 px-3 py-1.5 font-mono text-[11px] text-stone-surface">
                      <Sparkles className="h-3.5 w-3.5 animate-pulse text-[#D89B6E]" />
                      Draping {activeSku.sku}...
                    </div>
                  </div>
                ) : null}

                {/* Soft bottom vignette for HUD legibility */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-obsidian/95 via-obsidian/55 to-transparent" />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-obsidian/70 to-transparent" />

                {/* TOP FLOATING BAR */}
                <div className="absolute inset-x-3 top-3 z-30 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-sm bg-obsidian/80 px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-stone-surface backdrop-blur-md">
                      {DEMO_BRAND.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTimerRunning((r) => !r)}
                      title="Pause or resume timer"
                      className="inline-flex items-center gap-1 rounded-sm bg-obsidian/80 px-2 py-1 font-mono text-[10px] text-stone-surface backdrop-blur-md cursor-pointer"
                    >
                      <Clock className="h-3 w-3 text-[#D89B6E]" />
                      {formattedTime}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="rounded-sm bg-obsidian/80 px-2 py-1 font-mono text-[10px] text-stone-surface backdrop-blur-md">
                      {credits} cr
                    </span>
                    <button
                      type="button"
                      aria-label="Open shopping bag"
                      onClick={() => setBagOpen(true)}
                      className="relative flex h-8 w-8 items-center justify-center rounded-sm bg-obsidian/80 text-stone-surface backdrop-blur-md cursor-pointer"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {cartCount > 0 ? (
                        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D89B6E] px-1 font-mono text-[9px] font-bold text-obsidian">
                          {cartCount}
                        </span>
                      ) : null}
                    </button>
                    <button
                      type="button"
                      aria-label="Report or DMCA"
                      onClick={() => {
                        setReportSent(false);
                        setReportOpen(true);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-sm bg-obsidian/80 text-stone-surface/80 backdrop-blur-md hover:text-stone-surface cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Compare mode pill + Snapshot button */}
                <div className="absolute inset-x-3 top-14 z-30 flex items-center justify-between gap-2">
                  <div className="inline-flex rounded-sm border border-white/15 bg-obsidian/70 p-0.5 backdrop-blur-md">
                    {(["original", "split", "tryon"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setCompareMode(mode)}
                        className={cn(
                          "rounded-sm px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.05em] cursor-pointer",
                          compareMode === mode
                            ? "bg-stone-surface text-obsidian"
                            : "text-stone-surface/80"
                        )}
                      >
                        {mode === "tryon" ? "After" : mode === "original" ? "Before" : "Split"}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={triggerSnapshot}
                    className="inline-flex items-center gap-1 rounded-sm border border-white/15 bg-obsidian/75 px-2 py-1 text-[10px] font-medium text-stone-surface backdrop-blur-md cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    Save Look
                  </button>
                </div>

                {/* Toast notification */}
                {snapshotToast ? (
                  <div className="absolute inset-x-4 top-24 z-40 rounded-sm border border-white/15 bg-obsidian/92 px-3 py-2 text-center text-[11px] text-stone-surface shadow-lg backdrop-blur-md">
                    {snapshotToast}
                  </div>
                ) : null}

                {/* BOTTOM OVERLAY: Active SKU CTA + Thumbnail Switcher + AI Disclosure */}
                <div className="absolute inset-x-0 bottom-0 z-30 px-3 pb-3 pt-2">
                  {/* Floating Add to Cart pill */}
                  <div className="mb-3 flex items-center justify-between gap-2 rounded-sm border border-white/15 bg-obsidian/88 p-2.5 backdrop-blur-md">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-stone-surface">
                        {activeSku.title}
                      </p>
                      <p className="font-mono text-[10px] text-stone-surface/75">
                        {formatMoney(activeSku.priceMinorUnits)} · {activeSku.stockQty} in stock
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSizeDrawerOpen(true)}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-sm bg-stone-surface px-3.5 text-xs font-semibold text-obsidian hover:bg-stone-muted cursor-pointer"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Add to Cart
                    </button>
                  </div>

                  {/* Horizontal SKU Thumbnail Switcher */}
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {INITIAL_DEMO_SKUS.map((item, idx) => {
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => switchSku(idx)}
                          className={cn(
                            "flex shrink-0 items-center gap-2 rounded-sm border p-1.5 pr-2.5 text-left transition-all cursor-pointer",
                            active
                              ? "border-stone-surface bg-stone-surface text-obsidian"
                              : "border-white/20 bg-obsidian/70 text-stone-surface/90 backdrop-blur-md"
                          )}
                        >
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="h-10 w-8 rounded-[2px] object-cover object-top"
                          />
                          <div className="min-w-0">
                            <p className="max-w-[82px] truncate text-[10px] font-semibold">
                              {item.title.split(" ").slice(-1)[0]}
                            </p>
                            <p
                              className={cn(
                                "font-mono text-[9px]",
                                active ? "text-ink-secondary" : "text-stone-surface/65"
                              )}
                            >
                              {formatMoney(item.priceMinorUnits)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Minimal AI disclosure footer */}
                  <p className="mt-2 flex items-center justify-center gap-1 text-center font-mono text-[9px] text-stone-surface/55">
                    <ShieldCheck className="h-2.5 w-2.5" />
                    AI-generated preview · Fit may vary · Sample demo
                  </p>
                </div>
              </div>

              {/* SLIDE-UP SIZE & COLOR DRAWER */}
              {sizeDrawerOpen ? (
                <div className="absolute inset-0 z-50 flex items-end bg-obsidian/60 backdrop-blur-[2px]">
                  <div className="w-full rounded-t-xl border-t border-stone-line bg-stone-surface p-4 text-obsidian shadow-2xl">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={activeSku.thumbnailUrl}
                          alt={activeSku.title}
                          className="h-16 w-12 rounded-sm border border-stone-line object-cover object-top"
                        />
                        <div>
                          <p className="text-sm font-semibold">{activeSku.title}</p>
                          <p className="font-mono text-xs text-ink-secondary">
                            {formatMoney(activeSku.priceMinorUnits)} · {activeSku.sku}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-tertiary">{activeSku.fitNotes}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSizeDrawerOpen(false)}
                        className="rounded-sm p-1 text-ink-tertiary hover:bg-stone-muted cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-3 border-t border-stone-line pt-3">
                      <div>
                        <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                          Size
                        </span>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {activeSku.sizes.map((size) => (
                            <button
                              key={size}
                              type="button"
                              onClick={() => setSelectedSize(size)}
                              className={cn(
                                "min-w-11 h-9 rounded-sm border px-3 font-mono text-xs font-medium cursor-pointer",
                                selectedSize === size
                                  ? "border-obsidian bg-obsidian text-stone-surface"
                                  : "border-stone-line-strong bg-stone-surface text-obsidian hover:bg-stone-muted"
                              )}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                          Color · {selectedColor}
                        </span>
                        <div className="mt-1.5 flex items-center gap-2">
                          {activeSku.colors.map((c) => (
                            <button
                              key={c.name}
                              type="button"
                              onClick={() => setSelectedColor(c.name)}
                              title={c.name}
                              className={cn(
                                "flex h-8 w-8 items-center justify-center rounded-full border-2 cursor-pointer",
                                selectedColor === c.name
                                  ? "border-obsidian ring-1 ring-obsidian ring-offset-1"
                                  : "border-stone-line"
                              )}
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                          Quantity
                        </span>
                        <div className="inline-flex items-center rounded-sm border border-stone-line-strong">
                          <button
                            type="button"
                            onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                            className="flex h-8 w-8 items-center justify-center hover:bg-stone-muted cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-xs">{selectedQty}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedQty((q) => Math.min(activeSku.stockQty, q + 1))
                            }
                            className="flex h-8 w-8 items-center justify-center hover:bg-stone-muted cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <Button variant="primary" size="lg" className="mt-4 w-full" onClick={addToBag}>
                      Add to Bag · {formatMoney(activeSku.priceMinorUnits * selectedQty)}
                    </Button>
                  </div>
                </div>
              ) : null}

              {/* SHOPPING BAG DRAWER */}
              {bagOpen ? (
                <div className="absolute inset-0 z-50 flex items-end bg-obsidian/65 backdrop-blur-[2px]">
                  <div className="flex max-h-[82%] w-full flex-col rounded-t-xl border-t border-stone-line bg-stone-surface p-4 text-obsidian shadow-2xl">
                    <div className="flex items-center justify-between border-b border-stone-line pb-3">
                      <div>
                        <h3 className="text-sm font-semibold">Your Bag ({cartCount})</h3>
                        <p className="font-mono text-[10px] text-ink-tertiary">
                          Totals recomputed server-side on checkout
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBagOpen(false)}
                        className="rounded-sm p-1 text-ink-tertiary hover:bg-stone-muted cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {cart.length === 0 ? (
                      <div className="py-10 text-center text-xs text-ink-tertiary">
                        Your bag is empty. Select a garment and tap Add to Cart.
                      </div>
                    ) : (
                      <>
                        <div className="flex-1 space-y-2.5 overflow-y-auto py-3">
                          {cart.map((line) => (
                            <div
                              key={line.key}
                              className="flex items-center gap-3 rounded-sm border border-stone-line bg-stone-canvas p-2"
                            >
                              <img
                                src={line.item.thumbnailUrl}
                                alt={line.item.title}
                                className="h-14 w-11 rounded-[2px] object-cover object-top"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-medium">{line.item.title}</p>
                                <p className="font-mono text-[10px] text-ink-tertiary">
                                  {line.size} · {line.color}
                                </p>
                                <p className="mt-0.5 font-mono text-[11px] font-medium">
                                  {formatMoney(line.item.priceMinorUnits * line.qty)}
                                </p>
                              </div>
                              <div className="inline-flex items-center rounded-sm border border-stone-line bg-stone-surface">
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(line.key, -1)}
                                  className="px-2 py-1 hover:bg-stone-muted cursor-pointer"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="px-1.5 font-mono text-[11px]">{line.qty}</span>
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(line.key, 1)}
                                  className="px-2 py-1 hover:bg-stone-muted cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <dl className="space-y-1 border-t border-stone-line pt-3 text-xs">
                          <div className="flex justify-between text-ink-secondary">
                            <dt>Subtotal</dt>
                            <dd className="font-mono">{formatMoney(cartSubtotal)}</dd>
                          </div>
                          <div className="flex justify-between text-ink-secondary">
                            <dt>Estimated GST (12%)</dt>
                            <dd className="font-mono">{formatMoney(cartGst)}</dd>
                          </div>
                          <div className="flex justify-between text-ink-secondary">
                            <dt>Local Delivery</dt>
                            <dd className="font-mono">
                              {cartDelivery === 0 ? "Free" : formatMoney(cartDelivery)}
                            </dd>
                          </div>
                          <div className="flex justify-between border-t border-stone-line pt-2 font-semibold text-obsidian">
                            <dt>Estimated Total</dt>
                            <dd className="font-mono">{formatMoney(cartTotal)}</dd>
                          </div>
                        </dl>

                        <Link
                          href="/prototype/dispatch"
                          onClick={() => setBagOpen(false)}
                          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-obsidian text-xs font-semibold text-stone-surface hover:bg-obsidian-soft"
                        >
                          Checkout Flow → Dispatch Board
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              ) : null}

              {/* DMCA / REPORT MODAL */}
              {reportOpen ? (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-obsidian/70 p-4 backdrop-blur-xs">
                  <div className="w-full rounded-sm border border-stone-line bg-stone-surface p-4 text-obsidian shadow-xl">
                    <div className="flex items-center justify-between border-b border-stone-line pb-2.5">
                      <h3 className="text-sm font-semibold">Report Content / DMCA</h3>
                      <button
                        type="button"
                        onClick={() => setReportOpen(false)}
                        className="rounded-sm p-1 text-ink-tertiary hover:bg-stone-muted cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    {reportSent ? (
                      <div className="py-5 text-center space-y-2">
                        <Badge tone="verified" mono>
                          <Check className="h-3 w-3" /> Queued for moderation
                        </Badge>
                        <p className="text-xs text-ink-secondary">
                          Report logged to the Super Admin governance queue (Phase 5).
                        </p>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-3">
                        <p className="text-xs text-ink-secondary">
                          Flag unauthorized brand imagery or inappropriate try-on prompts for{" "}
                          <span className="font-mono text-obsidian">{activeSku.sku}</span>.
                        </p>
                        <select className="h-9 w-full rounded-sm border border-stone-line-strong bg-stone-surface px-2.5 text-xs">
                          <option>Copyright / DMCA infringement</option>
                          <option>Misleading product image</option>
                          <option>Safety or abuse concern</option>
                        </select>
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full"
                          onClick={() => setReportSent(true)}
                        >
                          Submit Report
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
