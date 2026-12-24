"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, Check, ShieldAlert } from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Button, Panel } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/utils";
import type { ModerationReportRecord } from "@/lib/types";

interface AdminTenant {
  id: string;
  name: string;
  slug: string;
  billingTier: string;
  status: "active" | "suspended" | "onboarding";
  walletBalance: number;
  sceneCount: number;
  orderCount: number;
}

export default function AdminGovernancePage() {
  const [tenants, setTenants] = React.useState<AdminTenant[]>([]);
  const [reports, setReports] = React.useState<ModerationReportRecord[]>([]);
  const [pricing, setPricing] = React.useState({
    creditUnitPriceMinor: 500,
    sessionBaseCredits: 2,
    creatorRevSharePct: 25,
  });
  const [revShare, setRevShare] = React.useState(0);
  const [authRequired, setAuthRequired] = React.useState(false);
  const [saved, setSaved] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.status === 401 || res.status === 403) {
      setAuthRequired(true);
      return;
    }
    const data = await res.json();
    setTenants(data.tenants ?? []);
    setReports(data.reports ?? []);
    setPricing(data.pricing);
    setRevShare(data.revShareBalance ?? 0);
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const toggleTenant = async (t: AdminTenant) => {
    const next = t.status === "suspended" ? "active" : "suspended";
    const res = await fetch(`/api/admin/tenants/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      setTenants((prev) => prev.map((x) => (x.id === t.id ? { ...x, status: next } : x)));
      setSaved(`${t.name} -> ${next}`);
    }
  };

  const resolveReport = async (id: string, status: "resolved" | "dismissed") => {
    const res = await fetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  };

  const savePricing = async () => {
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pricing),
    });
    if (res.ok) setSaved("Global credit pricing updated");
  };

  return (
    <div className="min-h-screen bg-stone-canvas text-obsidian">
      <AppNav
        rightSlot={
          saved ? (
            <Badge tone="verified" mono>
              <Check className="h-3 w-3" /> {saved}
            </Badge>
          ) : null
        }
      />

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 space-y-6">
        {authRequired ? (
          <Panel className="mx-auto max-w-lg p-6 text-center">
            <Lock className="mx-auto h-7 w-7" />
            <h1 className="mt-3 text-lg font-semibold">Super Admin access required</h1>
            <p className="mt-1.5 text-xs text-ink-secondary">
              Sign in with <span className="font-mono">admin@vetra.demo</span> to govern tenants,
              pricing, and DMCA moderation.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-flex h-10 items-center rounded-sm bg-obsidian px-5 text-xs font-medium text-stone-surface"
            >
              Sign In
            </Link>
          </Panel>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
                  Department 8 · Governance
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em]">
                  Super Admin Console
                </h1>
              </div>
              <Badge tone="obsidian" mono>
                Platform Rev-Share: {revShare} cr
              </Badge>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Tenants Table */}
              <Panel className="overflow-hidden lg:col-span-8">
                <div className="border-b border-stone-line px-4 py-3">
                  <h2 className="text-sm font-semibold">Multi-Tenant Stores</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-stone-line bg-stone-canvas font-mono text-[10px] uppercase text-ink-tertiary">
                      <tr>
                        <th className="px-4 py-2.5">Store</th>
                        <th className="px-4 py-2.5">Tier</th>
                        <th className="px-4 py-2.5 text-right">Credits</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-line">
                      {tenants.map((t) => (
                        <tr key={t.id}>
                          <td className="px-4 py-3">
                            <p className="font-medium">{t.name}</p>
                            <p className="font-mono text-[10px] text-ink-tertiary">{t.slug}</p>
                          </td>
                          <td className="px-4 py-3 capitalize">{t.billingTier}</td>
                          <td className="px-4 py-3 text-right font-mono">{t.walletBalance} cr</td>
                          <td className="px-4 py-3">
                            <Badge tone={t.status === "active" ? "verified" : "alert"} mono>
                              {t.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              variant={t.status === "suspended" ? "secondary" : "danger"}
                              size="sm"
                              onClick={() => toggleTenant(t)}
                            >
                              {t.status === "suspended" ? "Activate" : "Suspend"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>

              {/* Global Credit Pricing */}
              <Panel className="p-4 space-y-3 lg:col-span-4">
                <h2 className="text-sm font-semibold">Global Credit Pricing</h2>
                <div>
                  <label className="text-[11px] text-ink-secondary">
                    Credit Unit Price ({formatMoney(pricing.creditUnitPriceMinor)})
                  </label>
                  <input
                    type="number"
                    value={pricing.creditUnitPriceMinor}
                    onChange={(e) =>
                      setPricing((p) => ({ ...p, creditUnitPriceMinor: Number(e.target.value) }))
                    }
                    className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong px-3 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-ink-secondary">Base Credits / Session</label>
                  <input
                    type="number"
                    value={pricing.sessionBaseCredits}
                    onChange={(e) =>
                      setPricing((p) => ({ ...p, sessionBaseCredits: Number(e.target.value) }))
                    }
                    className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong px-3 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-ink-secondary">Creator Rev-Share (%)</label>
                  <input
                    type="number"
                    value={pricing.creatorRevSharePct}
                    onChange={(e) =>
                      setPricing((p) => ({ ...p, creatorRevSharePct: Number(e.target.value) }))
                    }
                    className="mt-1 h-9 w-full rounded-sm border border-stone-line-strong px-3 font-mono text-xs"
                  />
                </div>
                <Button variant="primary" size="sm" className="w-full" onClick={savePricing}>
                  Save Pricing Rules
                </Button>
              </Panel>
            </div>

            {/* DMCA Moderation Queue */}
            <Panel className="overflow-hidden">
              <div className="flex items-center gap-2 border-b border-stone-line px-4 py-3">
                <ShieldAlert className="h-4 w-4 text-accent-bronze" />
                <h2 className="text-sm font-semibold">Content Moderation &amp; DMCA Queue</h2>
              </div>
              <div className="divide-y divide-stone-line">
                {reports.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-medium">
                        {r.reason}{" "}
                        {r.sku ? <span className="font-mono text-ink-tertiary">({r.sku})</span> : null}
                      </p>
                      <p className="text-[11px] text-ink-secondary">{r.details}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={r.status === "open" ? "bronze" : "verified"} mono>
                        {r.status}
                      </Badge>
                      {r.status === "open" ? (
                        <>
                          <Button variant="secondary" size="sm" onClick={() => resolveReport(r.id, "dismissed")}>
                            Dismiss
                          </Button>
                          <Button variant="primary" size="sm" onClick={() => resolveReport(r.id, "resolved")}>
                            Resolve
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </>
        )}
      </main>
    </div>
  );
}
