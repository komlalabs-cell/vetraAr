"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Box, Sparkles, Upload } from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Panel } from "@/components/ui/primitives";
import { cn, formatMoney } from "@/lib/utils";
import {
  SPATIA_VERTICALS,
  type SpatiaProduct,
  type SpatiaVertical,
} from "@/modules/catalog/spatia-types";

export default function SpatiaStorefrontPage() {
  const [vertical, setVertical] = React.useState<SpatiaVertical | "all">("all");
  const [products, setProducts] = React.useState<SpatiaProduct[]>([]);

  React.useEffect(() => {
    const q = vertical === "all" ? "" : `?vertical=${vertical}`;
    fetch(`/api/spatia/products${q}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products ?? []))
      .catch(() => {});
  }, [vertical]);

  return (
    <div className="min-h-screen bg-stone-canvas text-obsidian">
      <AppNav
        rightSlot={
          <Link
            href="/spatia/studio"
            className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-sm border border-stone-line-strong bg-stone-surface px-3 text-xs font-medium hover:bg-stone-muted"
          >
            <Upload className="h-3.5 w-3.5" />
            Merchant Studio
          </Link>
        }
      />

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 space-y-8">
        {/* Hero */}
        <section className="grid gap-6 border-b border-stone-line pb-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge tone="obsidian" mono>
                SPATIA AR
              </Badge>
              <Badge tone="sample" mono>
                Interior &amp; Exterior AI
              </Badge>
            </div>
            <h1 className="text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-5xl">
              Stage every room before you buy.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-secondary">
              IKEA-style spatial commerce for <strong>Furniture</strong>,{" "}
              <strong>Sanitary &amp; Bath</strong>, <strong>Rugs &amp; Flooring</strong>,{" "}
              <strong>Art &amp; Paintings</strong>, <strong>Nursery &amp; Plants</strong>, and{" "}
              <strong>Lighting &amp; Decor</strong>. Place true-to-scale items, instruct the AI
              stylist to complete the look, verify room-fit clearance, and share to WhatsApp or
              Instagram.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/spatia/ar"
                className="inline-flex h-11 items-center gap-2 rounded-sm bg-obsidian px-5 text-sm font-medium text-stone-surface hover:bg-obsidian-soft"
              >
                <Sparkles className="h-4 w-4 text-[#D89B6E]" />
                Launch AR Room Studio
              </Link>
              <Link
                href="/spatia/studio"
                className="inline-flex h-11 items-center gap-2 rounded-sm border border-stone-line-strong bg-stone-surface px-5 text-sm font-medium hover:bg-stone-muted"
              >
                <Upload className="h-4 w-4" />
                Upload 3D .GLB / Photo
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Link
              href="/spatia/ar"
              className="group relative block aspect-[16/10] overflow-hidden rounded-sm border border-stone-line bg-obsidian"
            >
              <img
                src="/spatia/room-living.jpg"
                alt="Empty Scandinavian room ready for AR placement"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-stone-surface">
                <span className="font-mono text-[10px] uppercase tracking-[0.08em]">
                  Room Photo + Live Camera + WebXR
                </span>
                <span className="inline-flex items-center gap-1 rounded-sm bg-stone-surface px-2.5 py-1 text-[11px] font-semibold text-obsidian">
                  Open Studio <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* Vertical Package Switcher */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {SPATIA_VERTICALS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVertical(v.id)}
              className={cn(
                "shrink-0 rounded-sm border px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer",
                vertical === v.id
                  ? "border-obsidian bg-obsidian text-stone-surface"
                  : "border-stone-line-strong bg-stone-surface text-obsidian hover:bg-stone-muted"
              )}
            >
              {v.label}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <Panel
              key={p.id}
              className="group flex flex-col overflow-hidden transition-colors hover:border-obsidian"
            >
              <div className="relative aspect-square overflow-hidden border-b border-stone-line bg-[#F4F2ED]">
                <img
                  src={p.imageUrl}
                  alt={p.title}
                  className="h-full w-full object-contain p-5 drop-shadow-[0_12px_18px_rgba(17,17,16,0.16)] transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <div className="absolute left-3 top-3 flex items-center gap-1.5">
                  <Badge tone="obsidian" mono>
                    {p.placementSurface}
                  </Badge>
                  <Badge tone="neutral" mono>
                    {p.assetType === "3d_pbr" ? "3D GLB" : "2D Cutout"}
                  </Badge>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-tertiary">
                  {p.sku} · {p.lengthCm} × {p.widthCm} × {p.heightCm} cm
                </p>
                <h2 className="mt-1 text-base font-semibold tracking-[-0.015em]">{p.title}</h2>
                <p className="mt-1 flex-1 text-xs leading-5 text-ink-secondary">{p.description}</p>

                <div className="mt-3 flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold">
                    {formatMoney(p.basePriceMinor)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {p.variants.map((v) => (
                      <span
                        key={v.id}
                        title={v.name}
                        className="h-3.5 w-3.5 rounded-full border border-stone-line-strong"
                        style={{ backgroundColor: v.colorHex }}
                      />
                    ))}
                  </div>
                </div>

                <Link
                  href={`/spatia/ar?add=${encodeURIComponent(p.sku)}`}
                  className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-obsidian text-xs font-medium text-stone-surface hover:bg-obsidian-soft"
                >
                  <Box className="h-3.5 w-3.5" />
                  View in Your Room (AR)
                </Link>
              </div>
            </Panel>
          ))}
        </section>
      </main>
    </div>
  );
}
