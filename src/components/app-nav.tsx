"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Layers,
  Smartphone,
  Truck,
  BarChart3,
  ShieldAlert,
  Settings2,
  Armchair,
  LogOut,
  LogIn,
} from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { SessionContext } from "@/lib/types";

const LINKS = [
  { href: "/studio", label: "Studio", icon: Layers },
  { href: "/try/atelier-kora-aw26", label: "Try-On HUD", icon: Smartphone },
  { href: "/spatia", label: "Spatia Room AR", icon: Armchair },
  { href: "/settings", label: "Settings", icon: Settings2 },
  { href: "/dispatch", label: "Dispatch", icon: Truck },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin", label: "Admin", icon: ShieldAlert },
];

export function AppNav({ rightSlot }: { rightSlot?: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = React.useState<SessionContext | null>(null);
  const [persistence, setPersistence] = React.useState<"LIVE_DB" | "DEMO_SANDBOX">("DEMO_SANDBOX");

  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        setSession(data.session ?? null);
        if (data.persistence) setPersistence(data.persistence);
      })
      .catch(() => {});
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession(null);
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-line bg-stone-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="flex shrink-0 items-center gap-2">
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
            <span className="text-sm font-semibold tracking-[-0.02em]">VETRA</span>
          </Link>

          <span className="hidden h-4 w-px bg-stone-line lg:inline-block" aria-hidden="true" />

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            {LINKS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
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

        <div className="flex shrink-0 items-center gap-2">
          <Badge tone={persistence === "LIVE_DB" ? "verified" : "sample"} mono className="hidden sm:inline-flex">
            {persistence === "LIVE_DB" ? "LIVE DB" : "SANDBOX"}
          </Badge>
          {rightSlot}
          {session ? (
            <div className="flex items-center gap-1.5">
              <span className="hidden md:inline-flex flex-col text-right leading-tight">
                <span className="text-[11px] font-medium text-obsidian">{session.fullName}</span>
                <span className="font-mono text-[9px] uppercase text-ink-tertiary">
                  {session.role.replace(/_/g, " ")}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-stone-line-strong bg-stone-surface text-obsidian hover:bg-stone-muted cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-obsidian px-3 text-xs font-medium text-stone-surface hover:bg-obsidian-soft"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </Link>
          )}
        </div>
      </div>

      <nav
        className="flex lg:hidden items-center gap-1 overflow-x-auto no-scrollbar border-t border-stone-line px-3 py-1.5"
        aria-label="Mobile navigation"
      >
        {LINKS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium whitespace-nowrap",
                active
                  ? "bg-obsidian text-stone-surface"
                  : "text-ink-secondary hover:bg-stone-muted"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
