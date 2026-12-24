"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
  ArrowLeft,
} from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Panel } from "@/components/ui/primitives";
import { cn, formatMoney } from "@/lib/utils";

interface PublicOrder {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhoneMasked: string;
  deliveryAddress: string;
  paymentMethod: string;
  paymentStatus: string;
  idempotencyKey: string;
  status: string;
  subtotalMinorUnits: number;
  gstMinorUnits: number;
  deliveryFeeMinorUnits: number;
  totalMinorUnits: number;
  assignedRiderName: string | null;
  sandboxOtpHint?: string;
  deliveredAt: string | null;
  items: {
    sku: string;
    title: string;
    size: string;
    color: string;
    qty: number;
    unitPriceMinorUnits: number;
    thumbnailUrl: string;
  }[];
  audit: { at: string; actor: string; event: string }[];
}

const STEPS = [
  { key: "confirmed", label: "Confirmed", icon: CheckCircle2 },
  { key: "packed", label: "Packed", icon: Package },
  { key: "assigned", label: "Rider Assigned", icon: Clock },
  { key: "out_for_delivery", label: "Out for Delivery", icon: Truck },
  { key: "delivered", label: "Delivered", icon: ShieldCheck },
];

export default function OrderTrackingPage() {
  const params = useParams<{ orderCode: string }>();
  const [order, setOrder] = React.useState<PublicOrder | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const load = () => {
      fetch(`/api/orders/${encodeURIComponent(params.orderCode)}`)
        .then(async (r) => {
          const data = await r.json();
          if (!r.ok) {
            setError(data.error || "Order not found.");
            return;
          }
          setOrder(data.order);
        })
        .catch(() => setError("Unable to load order."));
    };
    load();
    const id = window.setInterval(load, 8000);
    return () => window.clearInterval(id);
  }, [params.orderCode]);

  const currentIdx = order ? STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <div className="min-h-screen bg-stone-canvas text-obsidian">
      <AppNav />

      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link
          href="/try/atelier-kora-aw26"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-obsidian"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Try-On
        </Link>

        {error ? (
          <Panel className="mt-4 p-8 text-center">
            <p className="text-sm font-semibold">{error}</p>
          </Panel>
        ) : !order ? (
          <Panel className="mt-4 p-8 text-center text-xs text-ink-tertiary">
            Loading live order tracking...
          </Panel>
        ) : (
          <div className="mt-4 space-y-5">
            <Panel className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-line pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
                    Live Order Tracking
                  </p>
                  <h1 className="mt-1 font-mono text-2xl font-semibold">{order.orderCode}</h1>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {order.customerName} · {order.paymentMethod} ({order.paymentStatus.replace(/_/g, " ")})
                  </p>
                </div>
                <Badge tone={order.status === "delivered" ? "verified" : "bronze"} mono>
                  {order.status.replace(/_/g, " ")}
                </Badge>
              </div>

              {/* Status progress */}
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const done = idx <= currentIdx;
                  return (
                    <div
                      key={step.key}
                      className={cn(
                        "rounded-sm border p-2.5 text-center",
                        done
                          ? "border-obsidian bg-obsidian text-stone-surface"
                          : "border-stone-line bg-stone-canvas text-ink-tertiary"
                      )}
                    >
                      <Icon className="mx-auto h-4 w-4" />
                      <p className="mt-1 text-[10px] font-medium">{step.label}</p>
                    </div>
                  );
                })}
              </div>

              {order.sandboxOtpHint && order.status !== "delivered" ? (
                <div className="mt-4 rounded-sm border border-[#e4cab8] bg-accent-bronze-soft px-3.5 py-2.5 text-xs text-accent-bronze">
                  Share this 4-digit OTP with your rider upon delivery:{" "}
                  <strong className="font-mono tracking-[0.2em]">{order.sandboxOtpHint}</strong>
                </div>
              ) : null}

              <div className="mt-4 flex items-start gap-2 rounded-sm border border-stone-line bg-stone-canvas p-3 text-xs">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-bronze" />
                <div>
                  <p className="font-medium text-obsidian">{order.deliveryAddress}</p>
                  {order.assignedRiderName ? (
                    <p className="mt-1 text-[11px] text-ink-secondary">
                      Assigned Rider: <strong>{order.assignedRiderName}</strong>
                    </p>
                  ) : null}
                </div>
              </div>
            </Panel>

            <Panel className="p-5">
              <h2 className="text-sm font-semibold">Order Summary (Server-Verified)</h2>
              <div className="mt-3 space-y-2">
                {order.items.map((item) => (
                  <div
                    key={`${item.sku}-${item.size}`}
                    className="flex items-center gap-3 rounded-sm border border-stone-line bg-stone-canvas p-2.5"
                  >
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="h-14 w-11 rounded-[2px] object-cover object-top"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{item.title}</p>
                      <p className="font-mono text-[10px] text-ink-tertiary">
                        {item.sku} · {item.size} · {item.color} × {item.qty}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-medium">
                      {formatMoney(item.unitPriceMinorUnits * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <dl className="mt-4 space-y-1.5 border-t border-stone-line pt-3 text-xs">
                <div className="flex justify-between text-ink-secondary">
                  <dt>Subtotal</dt>
                  <dd className="font-mono">{formatMoney(order.subtotalMinorUnits)}</dd>
                </div>
                <div className="flex justify-between text-ink-secondary">
                  <dt>GST (12%)</dt>
                  <dd className="font-mono">{formatMoney(order.gstMinorUnits)}</dd>
                </div>
                <div className="flex justify-between text-ink-secondary">
                  <dt>Local Delivery</dt>
                  <dd className="font-mono">
                    {order.deliveryFeeMinorUnits === 0
                      ? "Free"
                      : formatMoney(order.deliveryFeeMinorUnits)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-stone-line pt-2 font-semibold">
                  <dt>Total Paid / Due</dt>
                  <dd className="font-mono">{formatMoney(order.totalMinorUnits)}</dd>
                </div>
                <div className="flex justify-between pt-1 text-[10px] text-ink-tertiary">
                  <dt>Idempotency-Key</dt>
                  <dd className="font-mono">{order.idempotencyKey}</dd>
                </div>
              </dl>
            </Panel>

            <Panel className="p-5">
              <h2 className="text-sm font-semibold">Fulfillment Audit Log</h2>
              <ol className="mt-3 space-y-2 border-l border-stone-line pl-3 text-xs">
                {order.audit.map((a, idx) => (
                  <li key={idx}>
                    <p className="font-medium text-obsidian">{a.event}</p>
                    <p className="font-mono text-[10px] text-ink-tertiary">
                      {a.at} · {a.actor}
                    </p>
                  </li>
                ))}
              </ol>
            </Panel>
          </div>
        )}
      </main>
    </div>
  );
}
