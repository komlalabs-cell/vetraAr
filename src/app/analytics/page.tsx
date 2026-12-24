"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, Plus } from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Button, Panel } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/utils";
import type { CreditLedgerEntry, CreditWalletRecord } from "@/lib/types";

interface AnalyticsPayload {
  funnel: {
    scans: number;
    tryonStarts: number;
    skuSwitches: number;
    addToCart: number;
    paidOrders: number;
    revenueMinorUnits: number;
  };
  topSkus: { sku: string; switches: number; cartAdds: number; orders: number }[];
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = React.useState<AnalyticsPayload | null>(null);
  const [wallet, setWallet] = React.useState<CreditWalletRecord | null>(null);
  const [ledger, setLedger] = React.useState<CreditLedgerEntry[]>([]);
  const [authRequired, setAuthRequired] = React.useState(false);

  const load = React.useCallback(async () => {
    const [aRes, cRes] = await Promise.all([fetch("/api/analytics"), fetch("/api/credits")]);
    if (aRes.status === 401 || aRes.status === 403) {
      setAuthRequired(true);
      return;
    }
    const aData = await aRes.json();
    const cData = await cRes.json();
    setAnalytics(aData);
    setWallet(cData.wallet);
    setLedger(cData.ledger ?? []);
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const topUp = async () => {
    await fetch("/api/credits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amountCredits: 250 }),
    });
    load();
  };

  return (
    <div className="min-h-screen bg-stone-canvas text-obsidian">
      <AppNav />

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 space-y-6">
        {authRequired ? (
          <Panel className="mx-auto max-w-lg p-6 text-center">
            <Lock className="mx-auto h-7 w-7" />
            <h1 className="mt-3 text-lg font-semibold">Merchant sign-in required</h1>
            <p className="mt-1.5 text-xs text-ink-secondary">
              Sign in as a store owner, staff, or admin to inspect conversion metrics and credit ledger entries.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-flex h-10 items-center rounded-sm bg-obsidian px-5 text-xs font-medium text-stone-surface"
            >
              Sign In
            </Link>
          </Panel>
        ) : !analytics ? (
          <p className="py-12 text-center text-xs text-ink-tertiary">Loading intelligence...</p>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
                  Department 6 &amp; 7
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em]">
                  Conversion Funnel &amp; Credit Ledger
                </h1>
              </div>
              <div className="flex items-center gap-3">
                <Panel className="flex items-center gap-3 px-4 py-2">
                  <div>
                    <p className="font-mono text-[10px] uppercase text-ink-tertiary">Wallet Balance</p>
                    <p className="font-mono text-lg font-semibold">
                      {wallet?.balanceCredits ?? 0} cr
                    </p>
                  </div>
                  <Button variant="primary" size="sm" onClick={topUp}>
                    <Plus className="h-3.5 w-3.5" />
                    Top Up 250
                  </Button>
                </Panel>
              </div>
            </div>

            {/* Funnel Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "QR Scans", val: analytics.funnel.scans },
                { label: "Try-On Starts", val: analytics.funnel.tryonStarts },
                { label: "SKU Switches", val: analytics.funnel.skuSwitches },
                { label: "Cart Adds", val: analytics.funnel.addToCart },
                { label: "Paid Orders", val: analytics.funnel.paidOrders },
                { label: "Revenue", val: formatMoney(analytics.funnel.revenueMinorUnits) },
              ].map((m) => (
                <Panel key={m.label} className="p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-tertiary">
                    {m.label}
                  </p>
                  <p className="mt-1 font-mono text-xl font-semibold">{m.val}</p>
                </Panel>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Panel className="overflow-hidden">
                <div className="border-b border-stone-line px-4 py-3">
                  <h2 className="text-sm font-semibold">Top-Performing SKUs</h2>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-line bg-stone-canvas font-mono text-[10px] uppercase text-ink-tertiary">
                    <tr>
                      <th className="px-4 py-2.5">SKU</th>
                      <th className="px-4 py-2.5 text-right">Switches</th>
                      <th className="px-4 py-2.5 text-right">Cart Adds</th>
                      <th className="px-4 py-2.5 text-right">Orders</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-line">
                    {analytics.topSkus.map((row) => (
                      <tr key={row.sku}>
                        <td className="px-4 py-2.5 font-mono font-medium">{row.sku}</td>
                        <td className="px-4 py-2.5 text-right font-mono">{row.switches}</td>
                        <td className="px-4 py-2.5 text-right font-mono">{row.cartAdds}</td>
                        <td className="px-4 py-2.5 text-right font-mono">{row.orders}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Panel>

              <Panel className="overflow-hidden">
                <div className="border-b border-stone-line px-4 py-3">
                  <h2 className="text-sm font-semibold">Immutable Double-Entry Credit Ledger</h2>
                </div>
                <div className="divide-y divide-stone-line max-h-[340px] overflow-y-auto">
                  {ledger.map((e) => (
                    <div key={e.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{e.note}</p>
                        <p className="font-mono text-[10px] text-ink-tertiary">
                          {e.reason} · jrn:{e.journalId.slice(0, 8)}
                        </p>
                      </div>
                      <Badge tone={e.direction === "credit" ? "verified" : "bronze"} mono>
                        {e.direction === "credit" ? "+" : "-"}
                        {e.amountCredits} cr
                      </Badge>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
