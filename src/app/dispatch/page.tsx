"use client";

import * as React from "react";
import Link from "next/link";
import {
  Package,
  Truck,
  ShieldCheck,
  CheckCircle2,
  UserCheck,
  Lock,
  X,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Button, Panel } from "@/components/ui/primitives";
import { cn, formatMoney } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

interface LiveOrder {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhoneMasked: string;
  deliveryAddress: string;
  distanceKm: string;
  paymentMethod: string;
  status: OrderStatus;
  totalMinorUnits: number;
  assignedRiderName: string | null;
  sandboxOtpHint?: string;
  items: { sku: string; title: string; qty: number; thumbnailUrl: string }[];
}

interface Rider {
  id: string;
  name: string;
  vehicle: string;
  zone: string;
  activeDrops: number;
}

const COLS: { status: OrderStatus; label: string }[] = [
  { status: "confirmed", label: "Confirmed" },
  { status: "packed", label: "Packed" },
  { status: "assigned", label: "Assigned" },
  { status: "out_for_delivery", label: "Out for Delivery" },
  { status: "delivered", label: "Delivered" },
];

export default function LiveDispatchPage() {
  const [orders, setOrders] = React.useState<LiveOrder[]>([]);
  const [riders, setRiders] = React.useState<Rider[]>([]);
  const [authRequired, setAuthRequired] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [assignId, setAssignId] = React.useState<string | null>(null);
  const [riderId, setRiderId] = React.useState("");
  const [otpOrder, setOtpOrder] = React.useState<LiveOrder | null>(null);
  const [otp, setOtp] = React.useState("");
  const [otpErr, setOtpErr] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders");
      if (res.status === 401 || res.status === 403) {
        setAuthRequired(true);
        return;
      }
      const data = await res.json();
      setOrders(data.orders ?? []);
      setRiders(data.riders ?? []);
      if (data.riders?.[0]) setRiderId((p) => p || data.riders[0].id);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const transition = async (orderId: string, nextStatus: OrderStatus) => {
    const res = await fetch(`/api/orders/${orderId}/transition`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash(data.error || "Transition failed");
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    flash(`${data.order.orderCode} -> ${nextStatus}`);
  };

  const assignRider = async () => {
    if (!assignId || !riderId) return;
    const res = await fetch(`/api/orders/${assignId}/assign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ riderId }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash(data.error || "Assign failed");
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === assignId ? data.order : o)));
    setAssignId(null);
    flash(`Rider assigned & OTP hashed`);
  };

  const verifyOtp = async () => {
    if (!otpOrder) return;
    setOtpErr(null);
    const res = await fetch(`/api/orders/${otpOrder.id}/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ otp }),
    });
    const data = await res.json();
    if (!res.ok) {
      setOtpErr(data.error || "OTP rejected");
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === otpOrder.id ? data.order : o)));
    setOtpOrder(null);
    setOtp("");
    flash(`${data.order.orderCode} verified & delivered`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-canvas text-obsidian">
      <AppNav
        rightSlot={
          notice ? (
            <Badge tone="verified" mono>
              {notice}
            </Badge>
          ) : null
        }
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6">
        {loading ? (
          <p className="py-16 text-center text-xs text-ink-tertiary">Loading dispatch queue...</p>
        ) : authRequired ? (
          <Panel className="mx-auto max-w-lg p-6 text-center">
            <Lock className="mx-auto h-7 w-7 text-obsidian" />
            <h1 className="mt-3 text-lg font-semibold">Staff or Rider sign-in required</h1>
            <p className="mt-1.5 text-xs text-ink-secondary">
              Sign in as <span className="font-mono">store_owner</span>,{" "}
              <span className="font-mono">store_staff</span>, or{" "}
              <span className="font-mono">delivery_rider</span> to manage live orders.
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
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
                  Live OMS &amp; Delivery State Machine
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em]">
                  Order &amp; Rider Dispatch
                </h1>
              </div>
              <Button variant="secondary" size="sm" onClick={load}>
                Refresh Queue
              </Button>
            </div>

            <div className="overflow-x-auto pb-4">
              <div className="grid min-w-[1120px] grid-cols-5 gap-3">
                {COLS.map((col) => {
                  const colOrders = orders.filter((o) => o.status === col.status);
                  return (
                    <section
                      key={col.status}
                      className="rounded-sm border border-stone-line bg-stone-muted/45"
                    >
                      <header className="flex items-center justify-between border-b border-stone-line bg-stone-surface px-3 py-2.5">
                        <span className="text-xs font-semibold">{col.label}</span>
                        <span className="font-mono text-[10px] text-ink-tertiary">
                          {colOrders.length}
                        </span>
                      </header>
                      <div className="space-y-2.5 p-2.5">
                        {colOrders.map((order) => (
                          <Panel key={order.id} className="p-3 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/orders/${order.orderCode}`}
                                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold hover:underline"
                              >
                                {order.orderCode}
                                <ExternalLink className="h-2.5 w-2.5" />
                              </Link>
                              <Badge tone={order.paymentMethod === "COD" ? "bronze" : "verified"} mono>
                                {order.paymentMethod}
                              </Badge>
                            </div>
                            <p className="text-xs font-medium">{order.customerName}</p>
                            <p className="font-mono text-[11px] text-ink-secondary">
                              {formatMoney(order.totalMinorUnits)}
                            </p>
                            {order.assignedRiderName ? (
                              <p className="text-[10px] text-status-verified font-medium">
                                Rider: {order.assignedRiderName}
                              </p>
                            ) : null}

                            {order.status === "confirmed" ? (
                              <Button
                                variant="primary"
                                size="sm"
                                className="w-full"
                                onClick={() => transition(order.id, "packed")}
                              >
                                <Package className="h-3.5 w-3.5" />
                                Pack Order
                              </Button>
                            ) : null}
                            {order.status === "packed" ? (
                              <Button
                                variant="bronze"
                                size="sm"
                                className="w-full"
                                onClick={() => setAssignId(order.id)}
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                Assign Rider
                              </Button>
                            ) : null}
                            {order.status === "assigned" ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                className="w-full"
                                onClick={() => transition(order.id, "out_for_delivery")}
                              >
                                <Truck className="h-3.5 w-3.5" />
                                Start Delivery
                              </Button>
                            ) : null}
                            {order.status === "out_for_delivery" ? (
                              <Button
                                variant="primary"
                                size="sm"
                                className="w-full"
                                onClick={() => {
                                  setOtpOrder(order);
                                  setOtp("");
                                  setOtpErr(null);
                                }}
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Verify 4-Digit OTP
                              </Button>
                            ) : null}
                            {order.status === "delivered" ? (
                              <div className="flex items-center justify-center gap-1 rounded-sm bg-status-verified-soft py-1.5 text-[11px] font-medium text-status-verified">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Delivered
                              </div>
                            ) : null}
                          </Panel>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </main>

      {assignId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/65 p-4">
          <Panel className="w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Assign Delivery Rider</h3>
              <button type="button" onClick={() => setAssignId(null)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              {riders.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRiderId(r.id)}
                  className={cn(
                    "w-full rounded-sm border p-3 text-left cursor-pointer",
                    riderId === r.id
                      ? "border-obsidian bg-obsidian text-stone-surface"
                      : "border-stone-line bg-stone-canvas"
                  )}
                >
                  <p className="text-xs font-semibold">{r.name}</p>
                  <p className="font-mono text-[10px] opacity-75">
                    {r.vehicle} · {r.activeDrops} active
                  </p>
                </button>
              ))}
            </div>
            <Button variant="primary" size="md" className="w-full" onClick={assignRider}>
              Assign &amp; Generate Hashed OTP
            </Button>
          </Panel>
        </div>
      ) : null}

      {otpOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/65 p-4">
          <Panel className="w-full max-w-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Verify Delivery OTP</h3>
              <button type="button" onClick={() => setOtpOrder(null)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="font-mono text-[11px] text-ink-tertiary">{otpOrder.orderCode}</p>
            {otpOrder.sandboxOtpHint ? (
              <div className="rounded-sm bg-accent-bronze-soft px-3 py-2 font-mono text-[11px] text-accent-bronze">
                Sandbox OTP helper: <strong>{otpOrder.sandboxOtpHint}</strong>
              </div>
            ) : null}
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="0000"
              className="h-12 w-full rounded-sm border border-stone-line-strong text-center font-mono text-xl tracking-[0.4em]"
            />
            {otpErr ? (
              <div className="flex items-center gap-1.5 text-xs text-status-alert">
                <AlertCircle className="h-3.5 w-3.5" />
                {otpErr}
              </div>
            ) : null}
            <Button
              variant="primary"
              size="lg"
              disabled={otp.length !== 4}
              onClick={verifyOtp}
              className="w-full"
            >
              Verify &amp; Close Drop-Off
            </Button>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
