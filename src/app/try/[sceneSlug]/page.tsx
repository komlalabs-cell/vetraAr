"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Camera,
  ShoppingBag,
  Clock,
  Flag,
  X,
  Plus,
  Minus,
  ShieldCheck,
  Sparkles,
  Check,
  Video,
  VideoOff,
} from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { cn, formatMoney } from "@/lib/utils";
import type { PaymentMethod, SceneItemRecord, SceneRecord } from "@/lib/types";

interface BrandInfo {
  name: string;
  slug: string;
  currency: string;
  codEnabled: boolean;
  gstRate: number;
  freeDeliveryThresholdMinor: number;
  flatDeliveryFeeMinor: number;
}

interface CartLine {
  key: string;
  item: SceneItemRecord;
  size: string;
  color: string;
  qty: number;
}

export default function LiveTryOnHudPage() {
  const params = useParams<{ sceneSlug: string }>();
  const router = useRouter();
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  const [scene, setScene] = React.useState<SceneRecord | null>(null);
  const [brand, setBrand] = React.useState<BrandInfo | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [showSplash, setShowSplash] = React.useState(true);
  const [consentChecked, setConsentChecked] = React.useState(false);
  const [sessionId, setSessionId] = React.useState<string | null>(null);
  const [creditsLeft, setCreditsLeft] = React.useState<number | null>(null);
  const [billingSource, setBillingSource] = React.useState<string>("merchant");
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [secondsLeft, setSecondsLeft] = React.useState(25);
  const [compareMode, setCompareMode] = React.useState<"tryon" | "split" | "original">("split");
  const [splitPct, setSplitPct] = React.useState(52);
  const [webcamOn, setWebcamOn] = React.useState(false);
  const [renderNotice, setRenderNotice] = React.useState<string | null>(null);
  const [sizeOpen, setSizeOpen] = React.useState(false);
  const [bagOpen, setBagOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportSent, setReportSent] = React.useState(false);
  const [selectedSize, setSelectedSize] = React.useState("M");
  const [selectedColor, setSelectedColor] = React.useState("");
  const [qty, setQty] = React.useState(1);
  const [cart, setCart] = React.useState<CartLine[]>([]);
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [deliveryAddress, setDeliveryAddress] = React.useState("");
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("UPI");
  const [checkoutError, setCheckoutError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    fetch(`/api/scenes?slug=${encodeURIComponent(params.sceneSlug)}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) {
          setLoadError(data.error || "Scene not found.");
          return;
        }
        setScene(data.scene);
        setBrand(data.brand);
        const first = data.scene.items[0];
        if (first) {
          setSecondsLeft(first.durationSec);
          setSelectedSize(first.sizes[1] ?? first.sizes[0]);
          setSelectedColor(first.colors[0]?.name ?? "Standard");
        }
        // Record QR scan analytics event
        fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sceneSlug: data.scene.slug, eventType: "scan" }),
        }).catch(() => {});
      })
      .catch(() => setLoadError("Unable to load try-on scene."));

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [params.sceneSlug]);

  React.useEffect(() => {
    if (showSplash) return;
    const id = window.setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(id);
  }, [showSplash]);

  const activeItem = scene?.items[activeIdx] ?? null;

  const toggleWebcam = async () => {
    if (webcamOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setWebcamOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setWebcamOn(true);
    } catch {
      setRenderNotice("Camera permission unavailable — using studio preview baseline.");
    }
  };

  const handleStartSession = async () => {
    if (!scene || !consentChecked) return;
    const res = await fetch("/api/tryon/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sceneSlug: scene.slug, consentAccepted: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRenderNotice(data.error || "Could not start session.");
      return;
    }
    setSessionId(data.session.id);
    setBillingSource(data.billingSource);
    setCreditsLeft(
      data.billingSource === "merchant" ? data.merchantBalanceAfter : data.shopperBalanceAfter
    );
    setShowSplash(false);
  };

  const handleSwitchSku = async (idx: number) => {
    if (!scene) return;
    const next = scene.items[idx];
    if (!next) return;
    setActiveIdx(idx);
    setSecondsLeft(next.durationSec);
    setSelectedSize(next.sizes[1] ?? next.sizes[0]);
    setSelectedColor(next.colors[0]?.name ?? "Standard");
    setQty(1);

    if (sessionId) {
      const res = await fetch("/api/tryon/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, sceneSlug: scene.slug, sku: next.sku }),
      });
      const data = await res.json();
      if (data.result?.notice) setRenderNotice(data.result.notice);
    }
  };

  const addToCart = () => {
    if (!activeItem || !scene) return;
    const key = `${activeItem.id}:${selectedSize}:${selectedColor}`;
    setCart((prev) => {
      const hit = prev.find((l) => l.key === key);
      if (hit) return prev.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l));
      return [...prev, { key, item: activeItem, size: selectedSize, color: selectedColor, qty }];
    });
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sceneSlug: scene.slug,
        eventType: "add_to_cart",
        sku: activeItem.sku,
        sessionId: sessionId ?? undefined,
      }),
    }).catch(() => {});
    setSizeOpen(false);
    setRenderNotice(`Added ${activeItem.sku} (${selectedSize}) to bag`);
  };

  const submitCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scene || cart.length === 0) return;
    setCheckoutError(null);
    setSubmitting(true);
    try {
      const idemKey = `vetra_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idemKey,
        },
        body: JSON.stringify({
          sceneSlug: scene.slug,
          customerName,
          customerPhone,
          deliveryAddress,
          paymentMethod,
          items: cart.map((l) => ({
            sku: l.item.sku,
            size: l.size,
            color: l.color,
            qty: l.qty,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "Checkout failed.");
        return;
      }
      router.push(`/orders/${data.order.orderCode}`);
    } finally {
      setSubmitting(false);
    }
  };

  const subtotal = cart.reduce((s, l) => s + l.item.priceMinorUnits * l.qty, 0);
  const gst = Math.round(subtotal * (brand?.gstRate ?? 0.12));
  const delivery =
    subtotal === 0 || subtotal >= (brand?.freeDeliveryThresholdMinor ?? 1500000)
      ? 0
      : (brand?.flatDeliveryFeeMinor ?? 12000);
  const cartCount = cart.reduce((s, l) => s + l.qty, 0);

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-obsidian p-6 text-center text-stone-surface">
        <p className="text-sm">{loadError}</p>
      </div>
    );
  }

  if (!scene || !activeItem) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-obsidian text-xs text-stone-surface/70">
        Loading virtual mirror...
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#0B0B0A] text-stone-surface">
      <div className="relative flex h-[100dvh] w-full max-w-[460px] flex-col overflow-hidden bg-obsidian sm:h-[820px] sm:max-h-[96vh] sm:rounded-[24px] sm:border-[5px] sm:border-[#1E1E1C]">
        {showSplash ? (
          <div className="relative flex h-full flex-col justify-between">
            <img
              src={scene.welcomeImageUrl}
              alt={scene.title}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-obsidian/55 via-obsidian/20 to-obsidian/95" />
            <div className="relative z-10 flex items-center justify-between px-4 pt-5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
                {brand?.name || "Vetra Store"}
              </span>
              <span className="rounded-sm bg-obsidian/70 px-2 py-0.5 font-mono text-[10px] uppercase">
                Live HUD
              </span>
            </div>
            <div className="relative z-10 space-y-4 p-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D89B6E]">
                  {scene.title}
                </p>
                <h1 className="mt-1 text-2xl font-semibold leading-tight tracking-[-0.025em]">
                  Scan. Try On. Order.
                </h1>
                <p className="mt-1.5 text-xs leading-5 text-stone-surface/80">{scene.description}</p>
              </div>
              <label className="flex items-start gap-2.5 rounded-sm border border-white/15 bg-obsidian/75 p-3 text-[11px] leading-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#D89B6E]"
                />
                <span>
                  I accept Terms &amp; AI disclosure. Frames are used strictly to generate my
                  preview and are not resold.
                </span>
              </label>
              {renderNotice ? (
                <p className="text-[11px] text-[#FCA5A5]">{renderNotice}</p>
              ) : null}
              <button
                type="button"
                disabled={!consentChecked}
                onClick={handleStartSession}
                className={cn(
                  "flex h-12 w-full items-center justify-center gap-2 rounded-sm text-sm font-medium cursor-pointer",
                  consentChecked
                    ? "bg-stone-surface text-obsidian hover:bg-stone-muted"
                    : "bg-white/20 text-stone-surface/50 cursor-not-allowed"
                )}
              >
                <Camera className="h-4 w-4" />
                Start Try-On Session
              </button>
              <p className="text-center font-mono text-[9px] text-stone-surface/55">
                Billing mode: {scene.billingMode} · Powered by Vetra
              </p>
            </div>
          </div>
        ) : (
          <div className="relative flex h-full flex-col overflow-hidden">
            <div className="relative flex-1 overflow-hidden bg-[#ECEAE4]">
              <img
                src={compareMode === "original" ? "/demo/baseline-shopper.jpg" : activeItem.referenceImageUrl}
                alt={activeItem.title}
                className={cn(
                  "absolute inset-0 h-full w-full",
                  compareMode !== "original" &&
                    (activeItem.category === "eyewear" || activeItem.category === "bags")
                    ? "object-contain bg-[#ECEAE4] p-8 pb-44"
                    : "object-cover object-top"
                )}
              />

              {webcamOn ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 h-full w-full object-cover"
                  style={
                    compareMode === "split"
                      ? { clipPath: `inset(0 ${100 - splitPct}% 0 0)` }
                      : compareMode === "tryon"
                        ? { display: "none" }
                        : undefined
                  }
                />
              ) : compareMode === "split" ? (
                <div
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                >
                  <img
                    src="/demo/baseline-shopper.jpg"
                    alt="Original baseline"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              ) : null}

              {compareMode === "split" ? (
                <>
                  <div
                    className="pointer-events-none absolute inset-y-0 z-10 w-px bg-stone-surface/90"
                    style={{ left: `${splitPct}%` }}
                  />
                  <input
                    type="range"
                    min={10}
                    max={90}
                    value={splitPct}
                    onChange={(e) => setSplitPct(Number(e.target.value))}
                    aria-label="Compare before and after"
                    className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
                  />
                </>
              ) : null}

              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-obsidian/95 via-obsidian/55 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-obsidian/70 to-transparent" />

              {/* Top HUD */}
              <div className="absolute inset-x-3 top-3 z-30 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-sm bg-obsidian/80 px-2 py-1 font-mono text-[10px] uppercase">
                    {brand?.name}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-sm bg-obsidian/80 px-2 py-1 font-mono text-[10px]">
                    <Clock className="h-3 w-3 text-[#D89B6E]" />
                    00:{String(secondsLeft).padStart(2, "0")}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleWebcam}
                    title="Toggle camera"
                    className="flex h-8 w-8 items-center justify-center rounded-sm bg-obsidian/80 cursor-pointer"
                  >
                    {webcamOn ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBagOpen(true)}
                    className="relative flex h-8 w-8 items-center justify-center rounded-sm bg-obsidian/80 cursor-pointer"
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
                    onClick={() => {
                      setReportSent(false);
                      setReportOpen(true);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-sm bg-obsidian/80 cursor-pointer"
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="absolute inset-x-3 top-14 z-30 flex items-center justify-between gap-2">
                <div className="inline-flex rounded-sm border border-white/15 bg-obsidian/70 p-0.5">
                  {(["original", "split", "tryon"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCompareMode(m)}
                      className={cn(
                        "rounded-sm px-2 py-0.5 font-mono text-[9px] uppercase cursor-pointer",
                        compareMode === m ? "bg-stone-surface text-obsidian" : "text-stone-surface/80"
                      )}
                    >
                      {m === "tryon" ? "After" : m === "original" ? "Before" : "Split"}
                    </button>
                  ))}
                </div>
                <span className="rounded-sm bg-obsidian/80 px-2 py-1 font-mono text-[10px]">
                  {billingSource} · {creditsLeft ?? "—"} cr
                </span>
              </div>

              {renderNotice ? (
                <div className="absolute inset-x-3 top-24 z-30 flex items-center justify-between rounded-sm border border-white/15 bg-obsidian/90 px-3 py-1.5 text-[10px]">
                  <span className="truncate">{renderNotice}</span>
                  <button type="button" onClick={() => setRenderNotice(null)} className="ml-2 cursor-pointer">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : null}

              {/* Bottom HUD */}
              <div className="absolute inset-x-0 bottom-0 z-30 px-3 pb-3 pt-2">
                <div className="mb-2.5 flex items-center justify-between gap-2 rounded-sm border border-white/15 bg-obsidian/88 p-2.5 backdrop-blur-md">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{activeItem.title}</p>
                    <p className="font-mono text-[10px] text-stone-surface/75">
                      {formatMoney(activeItem.priceMinorUnits)} · {activeItem.stockQty} left
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSizeOpen(true)}
                    className="h-10 shrink-0 rounded-sm bg-stone-surface px-3.5 text-xs font-semibold text-obsidian hover:bg-stone-muted cursor-pointer"
                  >
                    Buy This Look
                  </button>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {scene.items.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSwitchSku(idx)}
                      className={cn(
                        "flex shrink-0 items-center gap-2 rounded-sm border p-1.5 pr-2.5 cursor-pointer",
                        idx === activeIdx
                          ? "border-stone-surface bg-stone-surface text-obsidian"
                          : "border-white/20 bg-obsidian/70 text-stone-surface/90"
                      )}
                    >
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-10 w-8 rounded-[2px] object-cover object-top"
                      />
                      <span className="max-w-[76px] truncate text-[10px] font-medium">
                        {item.title.split(" ").slice(-1)[0]}
                      </span>
                    </button>
                  ))}
                </div>

                <p className="mt-1.5 flex items-center justify-center gap-1 font-mono text-[9px] text-stone-surface/55">
                  <ShieldCheck className="h-2.5 w-2.5" />
                  AI-generated preview · Fit may vary
                </p>
              </div>
            </div>

            {/* Slide-Up Size Drawer */}
            {sizeOpen ? (
              <div className="absolute inset-0 z-50 flex items-end bg-obsidian/65">
                <div className="w-full rounded-t-xl bg-stone-surface p-4 text-obsidian space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold">{activeItem.title}</p>
                      <p className="font-mono text-xs text-ink-secondary">
                        {formatMoney(activeItem.priceMinorUnits)} · {activeItem.sku}
                      </p>
                    </div>
                    <button type="button" onClick={() => setSizeOpen(false)} className="cursor-pointer">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeItem.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={cn(
                          "h-9 min-w-11 rounded-sm border px-3 font-mono text-xs cursor-pointer",
                          selectedSize === s
                            ? "border-obsidian bg-obsidian text-stone-surface"
                            : "border-stone-line-strong"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      {activeItem.colors.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setSelectedColor(c.name)}
                          className={cn(
                            "h-7 w-7 rounded-full border-2 cursor-pointer",
                            selectedColor === c.name ? "border-obsidian ring-1 ring-obsidian" : "border-stone-line"
                          )}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                    <div className="inline-flex items-center rounded-sm border border-stone-line-strong">
                      <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-2 cursor-pointer">
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center font-mono text-xs">{qty}</span>
                      <button type="button" onClick={() => setQty((q) => Math.min(activeItem.stockQty, q + 1))} className="p-2 cursor-pointer">
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <Button variant="primary" size="lg" className="w-full" onClick={addToCart}>
                    Add to Bag · {formatMoney(activeItem.priceMinorUnits * qty)}
                  </Button>
                </div>
              </div>
            ) : null}

            {/* Native Server-Computed Checkout Drawer */}
            {bagOpen ? (
              <div className="absolute inset-0 z-50 flex items-end bg-obsidian/70">
                <form
                  onSubmit={submitCheckout}
                  className="flex max-h-[88%] w-full flex-col overflow-y-auto rounded-t-xl bg-stone-surface p-4 text-obsidian space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-stone-line pb-2.5">
                    <h3 className="text-sm font-semibold">Bag &amp; Native Checkout ({cartCount})</h3>
                    <button type="button" onClick={() => setBagOpen(false)} className="cursor-pointer">
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {cart.length === 0 ? (
                    <p className="py-8 text-center text-xs text-ink-tertiary">
                      Add a look to start checkout.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-2">
                        {cart.map((l) => (
                          <div key={l.key} className="flex items-center justify-between text-xs border-b border-stone-line pb-2">
                            <span>
                              {l.item.title} ({l.size}) × {l.qty}
                            </span>
                            <span className="font-mono">
                              {formatMoney(l.item.priceMinorUnits * l.qty)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2">
                        <input
                          required
                          placeholder="Full name"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="h-9 w-full rounded-sm border border-stone-line-strong px-3 text-xs"
                        />
                        <input
                          required
                          placeholder="Mobile number (+91...)"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="h-9 w-full rounded-sm border border-stone-line-strong px-3 text-xs"
                        />
                        <textarea
                          required
                          rows={2}
                          placeholder="Delivery address & pincode"
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          className="w-full rounded-sm border border-stone-line-strong p-2.5 text-xs"
                        />
                        <div className="grid grid-cols-3 gap-1.5">
                          {(["UPI", "CARD", "COD"] as const)
                            .filter((m) => m !== "COD" || brand?.codEnabled)
                            .map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => setPaymentMethod(m)}
                                className={cn(
                                  "h-8 rounded-sm border font-mono text-[11px] font-medium cursor-pointer",
                                  paymentMethod === m
                                    ? "border-obsidian bg-obsidian text-stone-surface"
                                    : "border-stone-line-strong"
                                )}
                              >
                                {m}
                              </button>
                            ))}
                        </div>
                      </div>

                      <dl className="space-y-1 border-t border-stone-line pt-2 text-xs">
                        <div className="flex justify-between text-ink-secondary">
                          <dt>Subtotal</dt>
                          <dd className="font-mono">{formatMoney(subtotal)}</dd>
                        </div>
                        <div className="flex justify-between text-ink-secondary">
                          <dt>GST (12%)</dt>
                          <dd className="font-mono">{formatMoney(gst)}</dd>
                        </div>
                        <div className="flex justify-between text-ink-secondary">
                          <dt>Delivery</dt>
                          <dd className="font-mono">{delivery === 0 ? "Free" : formatMoney(delivery)}</dd>
                        </div>
                        <div className="flex justify-between pt-1 font-semibold">
                          <dt>Est. Total (server verified)</dt>
                          <dd className="font-mono">{formatMoney(subtotal + gst + delivery)}</dd>
                        </div>
                      </dl>

                      {checkoutError ? (
                        <p className="text-[11px] text-status-alert">{checkoutError}</p>
                      ) : null}

                      <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-full">
                        <Sparkles className="h-4 w-4" />
                        {submitting ? "Placing order..." : "Place Order (Idempotent)"}
                      </Button>
                    </>
                  )}
                </form>
              </div>
            ) : null}

            {/* DMCA Report Modal */}
            {reportOpen ? (
              <div className="absolute inset-0 z-50 flex items-center justify-center bg-obsidian/70 p-4">
                <div className="w-full rounded-sm bg-stone-surface p-4 text-obsidian space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Report / DMCA Notice</h3>
                    <button type="button" onClick={() => setReportOpen(false)} className="cursor-pointer">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {reportSent ? (
                    <p className="flex items-center gap-1.5 text-xs text-status-verified">
                      <Check className="h-4 w-4" /> Report queued for Super Admin review.
                    </p>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      onClick={async () => {
                        await fetch("/api/tryon/report", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            sceneSlug: scene.slug,
                            sku: activeItem.sku,
                            reason: "Copyright / DMCA report from HUD",
                          }),
                        });
                        setReportSent(true);
                      }}
                    >
                      Submit DMCA Report
                    </Button>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
