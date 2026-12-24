"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  MessageCircle,
  Copy,
  Check,
  Sparkles,
  ShoppingBag,
} from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Button, Panel } from "@/components/ui/primitives";
import { ROOM_FIT_DISCLAIMER } from "@/modules/measurements/room-fit";
import { formatMoney } from "@/lib/utils";
import type { SavedRoomRecord } from "@/modules/catalog/spatia-types";

export default function SavedRoomPage() {
  const params = useParams<{ shareSlug: string }>();
  const [room, setRoom] = React.useState<SavedRoomRecord | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    fetch(`/api/spatia/rooms/${encodeURIComponent(params.shareSlug)}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) {
          setError(data.error || "Saved room not found.");
          return;
        }
        setRoom(data.room);
      })
      .catch(() => setError("Unable to load saved room."));
  }, [params.shareSlug]);

  const totalMinor = room
    ? room.items.reduce((sum, it) => sum + it.priceMinor, 0)
    : 0;

  const shareUrl =
    typeof window !== "undefined" ? window.location.href : "";

  const waLink = room
    ? `https://wa.me/?text=${encodeURIComponent(
        `Check out my staged room "${room.title}" (${room.items.length} items, ${formatMoney(totalMinor)}): ${shareUrl}`
      )}`
    : "#";

  return (
    <div className="min-h-screen bg-stone-canvas text-obsidian">
      <AppNav />

      <main className="mx-auto max-w-5xl px-4 py-8 space-y-5">
        <Link
          href="/spatia/ar"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-obsidian"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to AR Room Studio
        </Link>

        {error ? (
          <Panel className="p-8 text-center text-sm">{error}</Panel>
        ) : !room ? (
          <Panel className="p-8 text-center text-xs text-ink-tertiary">
            Loading staged room...
          </Panel>
        ) : (
          <Panel className="p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-line pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
                  Spatia Shareable Room · {room.shareSlug}
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em]">{room.title}</h1>
                <p className="mt-1 font-mono text-[11px] text-ink-secondary">
                  Room {room.roomDims.lengthCm} × {room.roomDims.widthCm} × {room.roomDims.heightCm} cm ·{" "}
                  {room.items.length} staged items
                </p>
              </div>
              <Badge tone="verified" mono>
                {formatMoney(totalMinor)}
              </Badge>
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <div className="relative aspect-[16/10] overflow-hidden rounded-sm border border-stone-line bg-obsidian lg:col-span-7">
                <img
                  src={room.snapshotDataUrl || "/spatia/room-living.jpg"}
                  alt={room.title}
                  className="h-full w-full object-cover"
                />
                {!room.snapshotDataUrl &&
                  room.items.map((it) => {
                    if (it.hidden) return null;
                    const shadowPx = Math.round(((it.shadowPct ?? 48) / 100) * 28);
                    const shadowAlpha = (((it.shadowPct ?? 48) / 100) * 0.45).toFixed(2);
                    const filter = `hue-rotate(${it.hueDeg ?? 0}deg) saturate(${it.saturationPct ?? 100}%) brightness(${it.brightnessPct ?? 100}%) contrast(${it.contrastPct ?? 100}%) drop-shadow(0 ${Math.round(shadowPx * 0.6)}px ${shadowPx}px rgba(0,0,0,${shadowAlpha}))`;
                    return (
                      <img
                        key={it.instanceId}
                        src={it.imageUrl}
                        alt={it.title}
                        style={{
                          left: `${it.xPct}%`,
                          top: `${it.yPct}%`,
                          zIndex: it.zIndex,
                          opacity: (it.opacity ?? 100) / 100,
                          mixBlendMode: it.blendMode ?? "normal",
                          filter,
                          transform: `translate(-50%, -50%) perspective(900px) rotateX(${it.rotateXDeg ?? 0}deg) rotateY(${it.rotateYDeg ?? 0}deg) skewY(${it.skewYDeg ?? 0}deg) rotate(${it.rotationDeg}deg) scale(${it.scale}) scaleX(${it.flipX ? -1 : 1}) scaleY(${it.flipY ? -1 : 1})`,
                        }}
                        className="pointer-events-none absolute w-32 sm:w-44 object-contain"
                      />
                    );
                  })}
              </div>

              <div className="space-y-4 lg:col-span-5">
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {room.items.map((it) => (
                    <div
                      key={it.instanceId}
                      className="flex items-center gap-3 rounded-sm border border-stone-line bg-stone-canvas p-2.5 text-xs"
                    >
                      <img
                        src={it.imageUrl}
                        alt={it.title}
                        className="h-11 w-11 rounded-sm bg-[#F4F2ED] object-contain p-1"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{it.title}</p>
                        <p className="font-mono text-[10px] text-ink-tertiary">
                          {it.variantName} · {it.sku}
                        </p>
                      </div>
                      <span className="font-mono font-medium">{formatMoney(it.priceMinor)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/spatia/ar?room=${encodeURIComponent(room.shareSlug)}`}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-sm bg-obsidian px-4 text-xs font-medium text-stone-surface"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#D89B6E]" />
                    Load in My AR Studio
                  </Link>
                  <Link
                    href="/spatia"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-sm border border-stone-line-strong bg-stone-surface px-4 text-xs font-medium"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Shop More
                  </Link>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-sm border border-[#1F5E46] bg-status-verified-soft px-3 text-xs font-medium text-status-verified"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(shareUrl).catch(() => {});
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1800);
                    }}
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy Link"}
                  </Button>
                </div>

                <p className="font-mono text-[10px] leading-4 text-ink-tertiary">
                  {ROOM_FIT_DISCLAIMER}
                </p>
              </div>
            </div>
          </Panel>
        )}
      </main>
    </div>
  );
}
