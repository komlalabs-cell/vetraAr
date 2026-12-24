"use client";

import * as React from "react";
import Link from "next/link";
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
  Settings2,
  FileDown,
  Image as ImageIcon,
  MessageCircle,
  Mail,
  ExternalLink,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/primitives";
import {
  downloadLookbookPdf,
  generateLookbookJpegDataUrl,
  triggerDataUrlDownload,
} from "@/lib/lookbook-export";
import { cn, formatMoney } from "@/lib/utils";
import {
  WARDROBE_CATEGORIES,
  type DeliveryChannel,
  type ExportFormat,
  type LookbookItemSnapshot,
  type PaymentMethod,
  type SceneItemRecord,
  type SceneRecord,
  type SessionLookbookRecord,
  type TryOnCategory,
} from "@/lib/types";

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
  const attachCam = React.useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (node && streamRef.current) {
      node.srcObject = streamRef.current;
      node.play().catch(() => {});
    }
  }, []);

  const [scene, setScene] = React.useState<SceneRecord | null>(null);
  const [brand, setBrand] = React.useState<BrandInfo | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [showSplash, setShowSplash] = React.useState(true);

  // Pre-session settings (saved email/phone/format/channel)
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [preferredFormat, setPreferredFormat] = React.useState<ExportFormat>("both");
  const [deliveryChannel, setDeliveryChannel] = React.useState<DeliveryChannel>("both");
  const [consentChecked, setConsentChecked] = React.useState(false);

  const [sessionId, setSessionId] = React.useState<string | null>(null);
  const [creditsLeft, setCreditsLeft] = React.useState<number | null>(null);
  const [billingSource, setBillingSource] = React.useState<string>("merchant");

  // Full wardrobe category sorting & active clicked outfit tray
  const [categoryFilter, setCategoryFilter] = React.useState<TryOnCategory | "all">("all");
  const [activeSku, setActiveSku] = React.useState<string>("");
  const [triedItems, setTriedItems] = React.useState<LookbookItemSnapshot[]>([]);

  const [secondsLeft, setSecondsLeft] = React.useState(25);
  const [compareMode, setCompareMode] = React.useState<"tryon" | "split" | "original">("split");
  const [splitPct, setSplitPct] = React.useState(52);
  const [webcamOn, setWebcamOn] = React.useState(false);
  const [renderNotice, setRenderNotice] = React.useState<string | null>(null);

  // Drawers & Modals
  const [sizeOpen, setSizeOpen] = React.useState(false);
  const [bagOpen, setBagOpen] = React.useState(false);
  const [trayOpen, setTrayOpen] = React.useState(false);
  const [exportModalOpen, setExportModalOpen] = React.useState(false);
  const [exportBusy, setExportBusy] = React.useState(false);
  const [savedLookbook, setSavedLookbook] = React.useState<SessionLookbookRecord | null>(null);
  const [capturedFrame, setCapturedFrame] = React.useState<string | null>(null);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportSent, setReportSent] = React.useState(false);

  // Cart & Checkout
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
          setActiveSku(first.sku);
          setSecondsLeft(first.durationSec);
          setSelectedSize(first.sizes[1] ?? first.sizes[0]);
          setSelectedColor(first.colors[0]?.name ?? "Standard");
        }
        fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sceneSlug: data.scene.slug, eventType: "scan" }),
        }).catch(() => {});
      })
      .catch(() => setLoadError("Unable to load try-on scene."));

    // Pre-fill saved email/phone settings if already signed in
    fetch("/api/sessions/profile")
      .then((r) => r.json())
      .then((data) => {
        if (data.profile) {
          setEmail(data.profile.email || "");
          setPhone(data.profile.phone || "");
          setCustomerPhone(data.profile.phone || "");
          setPreferredFormat(data.profile.preferredFormat || "both");
          setDeliveryChannel(data.profile.deliveryChannel || "both");
          setConsentChecked(true);
        }
      })
      .catch(() => {});

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [params.sceneSlug]);

  React.useEffect(() => {
    if (showSplash) return;
    const id = window.setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(id);
  }, [showSplash]);

  const filteredItems = React.useMemo(() => {
    if (!scene) return [];
    if (categoryFilter === "all") return scene.items;
    return scene.items.filter((it) => it.category === categoryFilter);
  }, [scene, categoryFilter]);

  const activeItem =
    scene?.items.find((i) => i.sku === activeSku) ?? scene?.items[0] ?? null;

  const recordTriedItem = (item: SceneItemRecord, sizeVal?: string, colorVal?: string) => {
    setTriedItems((prev) => {
      const exists = prev.some((x) => x.sku === item.sku);
      if (exists) return prev;
      return [
        ...prev,
        {
          sku: item.sku,
          title: item.title,
          category: item.category,
          priceMinorUnits: item.priceMinorUnits,
          size: sizeVal || item.sizes[1] || item.sizes[0] || "Standard",
          color: colorVal || item.colors[0]?.name || "Standard",
          thumbnailUrl: item.thumbnailUrl,
          clickedAt: new Date().toISOString(),
        },
      ];
    });
  };

  const captureLiveVideoFrame = (): string | null => {
    const video = videoRef.current;
    if (!video || !webcamOn || video.videoWidth === 0) return null;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.9);
  };

  const toggleWebcam = async () => {
    if (webcamOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setWebcamOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "user" } },
        audio: false,
      });
      streamRef.current = stream;
      setWebcamOn(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setRenderNotice("Camera unavailable — using studio baseline preview.");
    }
  };

  const handleStartSession = async () => {
    if (!scene || !consentChecked) return;

    // Save email/phone delivery preferences if provided
    if (email.trim() || phone.trim()) {
      await fetch("/api/sessions/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          phone,
          preferredFormat,
          deliveryChannel,
          autoSendOnComplete: true,
          consentAccepted: true,
        }),
      }).catch(() => {});
      if (phone.trim()) setCustomerPhone(phone.trim());
    }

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
    if (activeItem) recordTriedItem(activeItem);
    setShowSplash(false);
  };

  const handleSwitchItem = async (next: SceneItemRecord) => {
    if (!scene) return;
    setActiveSku(next.sku);
    setSecondsLeft(next.durationSec);
    const nextSize = next.sizes[1] ?? next.sizes[0] ?? "Standard";
    const nextColor = next.colors[0]?.name ?? "Standard";
    setSelectedSize(nextSize);
    setSelectedColor(nextColor);
    setQty(1);
    recordTriedItem(next, nextSize, nextColor);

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
    recordTriedItem(activeItem, selectedSize, selectedColor);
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

  const finishAndSaveLookbook = async () => {
    if (!scene || triedItems.length === 0) return;
    setExportBusy(true);
    setExportModalOpen(true);
    const snap = captureLiveVideoFrame();
    setCapturedFrame(snap);
    try {
      const res = await fetch("/api/lookbooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          sceneSlug: scene.slug,
          email,
          phone,
          preferredFormat,
          deliveryChannel,
          snapshotDataUrl: snap,
          items: triedItems,
        }),
      });
      const data = await res.json();
      if (res.ok) setSavedLookbook(data.lookbook);
    } finally {
      setExportBusy(false);
    }
  };

  const handleDownloadJpeg = async () => {
    if (!scene) return;
    setExportBusy(true);
    try {
      const dataUrl = await generateLookbookJpegDataUrl({
        brandName: brand?.name || "Vetra Store",
        sceneTitle: scene.title,
        lookbookId: savedLookbook?.id,
        recipientEmail: email,
        recipientPhone: phone,
        snapshotDataUrl: capturedFrame,
        items: triedItems,
      });
      triggerDataUrlDownload(dataUrl, `vetra-lookbook-${savedLookbook?.id || scene.slug}.jpg`);
    } finally {
      setExportBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!scene) return;
    setExportBusy(true);
    try {
      await downloadLookbookPdf({
        brandName: brand?.name || "Vetra Store",
        sceneTitle: scene.title,
        lookbookId: savedLookbook?.id,
        recipientEmail: email,
        recipientPhone: phone,
        snapshotDataUrl: capturedFrame,
        items: triedItems,
      });
    } finally {
      setExportBusy(false);
    }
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
      <div className="relative flex h-[100dvh] w-full max-w-[480px] flex-col overflow-hidden bg-obsidian sm:h-[840px] sm:max-h-[96vh] sm:rounded-[24px] sm:border-[5px] sm:border-[#1E1E1C]">
        {showSplash ? (
          <div className="relative flex h-full flex-col justify-between overflow-y-auto">
            <img
              src={scene.welcomeImageUrl}
              alt={scene.title}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-obsidian/70 via-obsidian/45 to-obsidian/96" />

            <div className="relative z-10 flex items-center justify-between px-4 pt-5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em]">
                {brand?.name || "Vetra Store"}
              </span>
              <Link
                href="/settings"
                className="inline-flex items-center gap-1 rounded-sm border border-white/20 bg-obsidian/70 px-2.5 py-1 font-mono text-[10px]"
              >
                <Settings2 className="h-3 w-3" />
                Full Settings
              </Link>
            </div>

            <div className="relative z-10 space-y-3 p-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D89B6E]">
                  {scene.items.length} Wardrobe Items · Full Outfit Mirror
                </p>
                <h1 className="mt-1 text-2xl font-semibold leading-tight tracking-[-0.025em]">
                  Sign in to save &amp; send your lookbook.
                </h1>
              </div>

              <div className="space-y-2 rounded-sm border border-white/15 bg-obsidian/80 p-3 backdrop-blur-md">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address (optional for PDF delivery)"
                  className="h-9 w-full rounded-sm border border-white/20 bg-white/10 px-3 text-xs text-stone-surface placeholder:text-stone-surface/50 focus:border-stone-surface focus:outline-none"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="WhatsApp phone (+91... for instant link)"
                  className="h-9 w-full rounded-sm border border-white/20 bg-white/10 px-3 text-xs text-stone-surface placeholder:text-stone-surface/50 focus:border-stone-surface focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-1 pt-0.5">
                  {(["pdf", "jpeg", "both"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setPreferredFormat(fmt)}
                      className={cn(
                        "h-7 rounded-sm border font-mono text-[10px] uppercase cursor-pointer",
                        preferredFormat === fmt
                          ? "border-stone-surface bg-stone-surface text-obsidian font-semibold"
                          : "border-white/20 text-stone-surface/80"
                      )}
                    >
                      {fmt === "both" ? "PDF+JPEG" : fmt}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(["whatsapp", "email", "both"] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setDeliveryChannel(ch)}
                      className={cn(
                        "h-7 rounded-sm border font-mono text-[9px] uppercase cursor-pointer",
                        deliveryChannel === ch
                          ? "border-[#D89B6E] bg-[#D89B6E] text-obsidian font-semibold"
                          : "border-white/20 text-stone-surface/80"
                      )}
                    >
                      {ch === "both" ? "WA + Email" : ch}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-sm border border-white/15 bg-obsidian/75 p-2.5 text-[11px] leading-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#D89B6E]"
                />
                <span>
                  I accept Terms &amp; AI disclosure. Every clicked item is saved to my session
                  lookbook.
                </span>
              </label>

              {renderNotice ? <p className="text-[11px] text-[#FCA5A5]">{renderNotice}</p> : null}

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
                Start Video Camera Try-On
              </button>
            </div>
          </div>
        ) : (
          <div className="relative flex h-full flex-col overflow-hidden">
            <div className="relative flex-1 overflow-hidden bg-[#ECEAE4]">
              <img
                src={
                  compareMode === "original"
                    ? "/demo/baseline-shopper.jpg"
                    : activeItem.referenceImageUrl
                }
                alt={activeItem.title}
                className={cn(
                  "absolute inset-0 h-full w-full",
                  compareMode !== "original" &&
                    activeItem.category !== "apparel" &&
                    activeItem.category !== "t_shirt" &&
                    activeItem.category !== "pants" &&
                    activeItem.category !== "hats"
                    ? "object-contain bg-[#ECEAE4] p-8 pb-56"
                    : "object-cover object-top"
                )}
              />

              {webcamOn ? (
                <video
                  ref={attachCam}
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

              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-obsidian/98 via-obsidian/70 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-obsidian/75 to-transparent" />

              {/* TOP HUD */}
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
                    title="Toggle live video camera"
                    className={cn(
                      "flex h-8 items-center gap-1 rounded-sm px-2 text-[10px] font-medium cursor-pointer",
                      webcamOn ? "bg-[#1F5E46] text-stone-surface" : "bg-obsidian/80 text-stone-surface"
                    )}
                  >
                    {webcamOn ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
                    {webcamOn ? "Cam On" : "Cam"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrayOpen(true)}
                    title="Tried items tray"
                    className="flex h-8 items-center gap-1 rounded-sm bg-obsidian/80 px-2 font-mono text-[10px] cursor-pointer"
                  >
                    <Layers className="h-3.5 w-3.5 text-[#D89B6E]" />
                    {triedItems.length}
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
                <button
                  type="button"
                  onClick={finishAndSaveLookbook}
                  className="inline-flex items-center gap-1 rounded-sm bg-[#D89B6E] px-2.5 py-1 text-[10px] font-semibold text-obsidian hover:bg-[#c98c60] cursor-pointer"
                >
                  <FileDown className="h-3 w-3" />
                  Finish &amp; Send
                </button>
              </div>

              {renderNotice ? (
                <div className="absolute inset-x-3 top-24 z-30 flex items-center justify-between rounded-sm border border-white/15 bg-obsidian/90 px-3 py-1.5 text-[10px]">
                  <span className="truncate">{renderNotice}</span>
                  <button type="button" onClick={() => setRenderNotice(null)} className="ml-2 cursor-pointer">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : null}

              {/* BOTTOM HUD: Active Item + Category Filter Chips + SKU Strip */}
              <div className="absolute inset-x-0 bottom-0 z-30 px-3 pb-3 pt-2">
                <div className="mb-2 flex items-center justify-between gap-2 rounded-sm border border-white/15 bg-obsidian/90 p-2 backdrop-blur-md">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{activeItem.title}</p>
                    <p className="font-mono text-[10px] text-stone-surface/75">
                      {activeItem.category.replace(/_/g, " ").toUpperCase()} ·{" "}
                      {formatMoney(activeItem.priceMinorUnits)} · {creditsLeft ?? "—"} cr (
                      {billingSource})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSizeOpen(true)}
                    className="h-9 shrink-0 rounded-sm bg-stone-surface px-3 text-xs font-semibold text-obsidian hover:bg-stone-muted cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {/* FULL WARDROBE CATEGORY FILTER BAR */}
                <div className="mb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {WARDROBE_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={cn(
                        "shrink-0 rounded-sm border px-2.5 py-1 font-mono text-[10px] font-medium whitespace-nowrap cursor-pointer",
                        categoryFilter === cat.id
                          ? "border-[#D89B6E] bg-[#D89B6E] text-obsidian"
                          : "border-white/20 bg-obsidian/75 text-stone-surface/85"
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* SORTED SKU THUMBNAIL STRIP */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {filteredItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSwitchItem(item)}
                      className={cn(
                        "flex shrink-0 items-center gap-2 rounded-sm border p-1.5 pr-2.5 cursor-pointer",
                        item.sku === activeItem.sku
                          ? "border-stone-surface bg-stone-surface text-obsidian"
                          : "border-white/20 bg-obsidian/75 text-stone-surface/90"
                      )}
                    >
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-10 w-8 rounded-[2px] object-cover object-top"
                      />
                      <div className="text-left">
                        <p className="max-w-[82px] truncate text-[10px] font-semibold">
                          {item.title}
                        </p>
                        <p
                          className={cn(
                            "font-mono text-[9px]",
                            item.sku === activeItem.sku ? "text-ink-secondary" : "text-stone-surface/65"
                          )}
                        >
                          {formatMoney(item.priceMinorUnits)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                <p className="mt-1 flex items-center justify-center gap-1 font-mono text-[9px] text-stone-surface/55">
                  <ShieldCheck className="h-2.5 w-2.5" />
                  Every click saved · Tap Finish &amp; Send for PDF / High-Res JPEG
                </p>
              </div>
            </div>

            {/* Session Tried-Items Tray */}
            {trayOpen ? (
              <div className="absolute inset-0 z-50 flex items-end bg-obsidian/70">
                <div className="flex max-h-[75%] w-full flex-col rounded-t-xl bg-stone-surface p-4 text-obsidian space-y-3">
                  <div className="flex items-center justify-between border-b border-stone-line pb-2.5">
                    <h3 className="text-sm font-semibold">
                      Saved Session Items ({triedItems.length})
                    </h3>
                    <button type="button" onClick={() => setTrayOpen(false)} className="cursor-pointer">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex-1 space-y-2 overflow-y-auto">
                    {triedItems.map((it) => (
                      <div
                        key={it.sku}
                        className="flex items-center gap-3 rounded-sm border border-stone-line bg-stone-canvas p-2 text-xs"
                      >
                        <img
                          src={it.thumbnailUrl}
                          alt={it.title}
                          className="h-10 w-8 rounded-[2px] object-cover object-top"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold">{it.title}</p>
                          <p className="font-mono text-[10px] text-ink-tertiary">
                            {it.category.replace(/_/g, " ")} · {it.sku} · {it.size}
                          </p>
                        </div>
                        <span className="font-mono font-medium">
                          {formatMoney(it.priceMinorUnits)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    onClick={() => {
                      setTrayOpen(false);
                      finishAndSaveLookbook();
                    }}
                  >
                    <FileDown className="h-4 w-4" />
                    Finish &amp; Send PDF / JPEG
                  </Button>
                </div>
              </div>
            ) : null}

            {/* End-of-Session Export & Delivery Modal */}
            {exportModalOpen ? (
              <div className="absolute inset-0 z-50 flex items-center justify-center bg-obsidian/80 p-4">
                <div className="w-full max-w-sm rounded-sm bg-stone-surface p-5 text-obsidian space-y-3.5 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-stone-line pb-2.5">
                    <div>
                      <h3 className="text-sm font-semibold">Session Lookbook Ready</h3>
                      <p className="font-mono text-[10px] text-ink-tertiary">
                        {triedItems.length} items · {preferredFormat.toUpperCase()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExportModalOpen(false)}
                      className="cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {savedLookbook ? (
                    <div className="rounded-sm border border-[#bddbcc] bg-status-verified-soft px-3 py-2 text-[11px] text-status-verified">
                      Saved as <strong className="font-mono">{savedLookbook.id}</strong> · Email:{" "}
                      {savedLookbook.emailStatus} · WhatsApp: {savedLookbook.whatsappStatus}
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="primary"
                      size="md"
                      disabled={exportBusy}
                      onClick={handleDownloadPdf}
                    >
                      <FileDown className="h-4 w-4" />
                      Save PDF
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      disabled={exportBusy}
                      onClick={handleDownloadJpeg}
                    >
                      <ImageIcon className="h-4 w-4" />
                      Save JPEG
                    </Button>
                  </div>

                  {savedLookbook?.whatsappUrl ? (
                    <a
                      href={savedLookbook.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-sm border border-[#1F5E46] bg-status-verified-soft text-xs font-semibold text-status-verified"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Send Lookbook on WhatsApp
                    </a>
                  ) : null}

                  {savedLookbook?.mailtoUrl ? (
                    <a
                      href={savedLookbook.mailtoUrl}
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-sm border border-stone-line-strong bg-stone-canvas text-xs font-semibold text-obsidian"
                    >
                      <Mail className="h-4 w-4" />
                      Send via Email
                    </a>
                  ) : null}

                  {savedLookbook ? (
                    <Link
                      href={`/lookbooks/${savedLookbook.id}`}
                      className="flex items-center justify-center gap-1 text-xs font-medium text-ink-secondary hover:text-obsidian"
                    >
                      Open Shareable Lookbook Page
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}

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
                            selectedColor === c.name
                              ? "border-obsidian ring-1 ring-obsidian"
                              : "border-stone-line"
                          )}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                    <div className="inline-flex items-center rounded-sm border border-stone-line-strong">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="p-2 cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center font-mono text-xs">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(activeItem.stockQty, q + 1))}
                        className="p-2 cursor-pointer"
                      >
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
                          <div
                            key={l.key}
                            className="flex items-center justify-between text-xs border-b border-stone-line pb-2"
                          >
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
                          <dd className="font-mono">
                            {delivery === 0 ? "Free" : formatMoney(delivery)}
                          </dd>
                        </div>
                        <div className="flex justify-between pt-1 font-semibold">
                          <dt>Est. Total (server verified)</dt>
                          <dd className="font-mono">{formatMoney(subtotal + gst + delivery)}</dd>
                        </div>
                      </dl>
                      {checkoutError ? (
                        <p className="text-[11px] text-status-alert">{checkoutError}</p>
                      ) : null}
                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        disabled={submitting}
                        className="w-full"
                      >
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
