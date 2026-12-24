"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, Smartphone, Truck, LayoutGrid } from "lucide-react";
import { SampleDataPill } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutGrid },
  { href: "/prototype/studio", label: "Studio", icon: Layers },
  { href: "/prototype/tryon", label: "Try-On HUD", icon: Smartphone },
  { href: "/prototype/dispatch", label: "Dispatch", icon: Truck },
];

export function ProtoTopNav({ rightSlot }: { rightSlot?: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-stone-line bg-stone-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-5">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-obsidian text-stone-surface">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
                <path
                  d="M5 5L12 19L19 5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="square"
                />
                <rect x="10.5" y="4" width="3" height="3" fill="#B57B4C" />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-[-0.02em] text-obsidian">
              VETRA
            </span>
          </Link>

          <span className="hidden h-4 w-px bg-stone-line sm:inline-block" aria-hidden="true" />

          <nav className="hidden md:flex items-center gap-1" aria-label="Prototype views">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap",
                    active
                      ? "bg-obsidian text-stone-surface"
                      : "text-ink-secondary hover:bg-stone-muted hover:text-obsidian"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <SampleDataPill className="hidden sm:inline-flex" />
          {rightSlot}
        </div>
      </div>

      {/* Mobile horizontal sub-nav (360px floor safe) */}
      <nav
        className="flex md:hidden items-center gap-1 overflow-x-auto no-scrollbar border-t border-stone-line px-3 py-1.5"
        aria-label="Prototype views mobile"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap",
                active
                  ? "bg-obsidian text-stone-surface"
                  : "text-ink-secondary hover:bg-stone-muted hover:text-obsidian"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
        <SampleDataPill className="ml-auto shrink-0 sm:hidden" />
      </nav>
    </header>
  );
}
