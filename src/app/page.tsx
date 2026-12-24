import Link from "next/link";
import {
  ArrowRight,
  Layers,
  Smartphone,
  Truck,
  BarChart3,
  ShieldAlert,
  Lock,
} from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Panel } from "@/components/ui/primitives";

const MODULES = [
  {
    href: "/studio",
    tag: "DEPT 1 & 3",
    title: "Merchant Studio & QR / Embed SDK",
    desc: "Drag-and-drop multi-SKU scene editor backed by live APIs, real scannable SVG QR generator with brand overlay, and 1-line /embed.js widget.",
    icon: Layers,
    image: "/demo/look-blazer.jpg",
  },
  {
    href: "/try/atelier-kora-aw26",
    tag: "DEPT 2",
    title: "Shopper Scan-to-Try Camera HUD",
    desc: "360px-floor mobile experience with consent gate, live webcam opt-in, TryOnProvider adapter, before/after split compare, and server-computed checkout.",
    icon: Smartphone,
    image: "/demo/look-trench.jpg",
  },
  {
    href: "/dispatch",
    tag: "DEPT 4 & 5",
    title: "Order Dispatch & Rider OTP PWA",
    desc: "Strict state-machine Kanban board (confirmed -> packed -> assigned -> out_for_delivery -> delivered) plus mobile rider view with 4-digit OTP gate.",
    icon: Truck,
    image: "/demo/product-handbag.jpg",
  },
];

const OPS_LINKS = [
  {
    href: "/analytics",
    title: "Conversion Funnel & Credit Ledger",
    desc: "QR Scans -> Try-On Starts -> SKU Switches -> Cart Adds -> Orders + double-entry ledger.",
    icon: BarChart3,
  },
  {
    href: "/admin",
    title: "Super Admin Governance Console",
    desc: "Tenant suspension, global credit pricing rates, and DMCA moderation queue.",
    icon: ShieldAlert,
  },
  {
    href: "/login",
    title: "Unified 3-Way Authentication",
    desc: "Email/Mobile OTP, scrypt password auth, Google OAuth, HttpOnly session cookies.",
    icon: Lock,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-stone-canvas text-obsidian">
      <AppNav />

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:py-12">
        <section className="grid gap-8 border-b border-stone-line pb-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge tone="obsidian" mono>
                VETRA v1.0
              </Badge>
              <Badge tone="verified" mono>
                All 6 Phases Built
              </Badge>
            </div>
            <h1 className="max-w-3xl text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-5xl">
              Scan. Try On. Order. Deliver.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-ink-secondary sm:text-base">
              Multi-tenant B2B2C SaaS platform for Virtual Try-On Commerce. Ships with forward-only
              PostgreSQL migrations, modular monolith APIs, server-computed idempotent checkout,
              scannable QR + 1-line <span className="font-mono text-obsidian">/embed.js</span> SDK,
              and OTP-verified local delivery dispatch.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/try/atelier-kora-aw26"
                className="inline-flex h-11 items-center gap-2 rounded-sm bg-obsidian px-5 text-sm font-medium text-stone-surface hover:bg-obsidian-soft"
              >
                Fashion Try-On HUD
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/spatia"
                className="inline-flex h-11 items-center gap-2 rounded-sm border border-accent-bronze bg-accent-bronze-soft px-5 text-sm font-medium text-accent-bronze hover:bg-[#eddccf]"
              >
                Spatia Furniture &amp; Interior AR
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-sm border border-stone-line-strong bg-stone-surface px-5 text-sm font-medium text-obsidian hover:bg-stone-muted"
              >
                Sign In
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 lg:flex lg:justify-end">
            <Panel className="w-full max-w-sm p-4">
              <div className="flex items-center justify-between border-b border-stone-line pb-2.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
                  Platform Endpoints
                </span>
                <Badge tone="verified" mono>
                  Ready
                </Badge>
              </div>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-ink-secondary">Health Probe</dt>
                  <dd className="font-mono text-obsidian">/api/health</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-secondary">Embed SDK</dt>
                  <dd className="font-mono text-obsidian">/embed.js</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-secondary">SQL Migrations</dt>
                  <dd className="font-mono text-obsidian">0001..0004.sql</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-secondary">Phase 0 Prototypes</dt>
                  <dd className="font-mono">
                    <Link href="/prototype/studio" className="underline text-obsidian">
                      /prototype/*
                    </Link>
                  </dd>
                </div>
              </dl>
            </Panel>
          </div>
        </section>

        <section className="py-10">
          <div className="mb-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-tertiary">
              Core Commerce Surfaces
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em]">
              Live API-connected modules
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <Link
                  key={m.href}
                  href={m.href}
                  className="group flex flex-col overflow-hidden rounded-sm border border-stone-line bg-stone-surface transition-colors hover:border-obsidian"
                >
                  <div className="relative aspect-[4/3] overflow-hidden border-b border-stone-line bg-stone-muted">
                    <img
                      src={m.image}
                      alt={m.title}
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-sm bg-obsidian/90 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-stone-surface">
                      <Icon className="h-3 w-3" />
                      {m.tag}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-base font-semibold tracking-[-0.015em]">{m.title}</h3>
                    <p className="mt-2 flex-1 text-xs leading-5 text-ink-secondary">{m.desc}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-stone-line pt-3 text-xs font-medium text-obsidian">
                      <span>Open module</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="grid gap-3 border-t border-stone-line pt-8 md:grid-cols-3">
          {OPS_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-start gap-3 rounded-sm border border-stone-line bg-stone-surface p-4 transition-colors hover:border-obsidian"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-obsidian text-stone-surface">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-ink-secondary">{item.desc}</p>
                </div>
              </Link>
            );
          })}
        </section>
      </main>
    </div>
  );
}
