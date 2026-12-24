"use client";

import * as React from "react";
import {
  Package,
  Truck,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  UserCheck,
  X,
  ArrowRight,
  Clock,
  AlertCircle,
  Smartphone,
  LayoutGrid,
  Navigation,
} from "lucide-react";
import { ProtoTopNav } from "@/components/prototype/proto-nav";
import {
  DEMO_BRAND,
  DEMO_RIDERS,
  INITIAL_DEMO_ORDERS,
  ORDER_STATUS_META,
  type DemoOrder,
  type OrderStatus,
} from "@/components/prototype/sample-data";
import { Badge, Button, Panel, SampleDataPill } from "@/components/ui/primitives";
import { cn, formatMoney } from "@/lib/utils";

const BOARD_COLUMNS: { status: OrderStatus; title: string }[] = [
  { status: "confirmed", title: "Confirmed" },
  { status: "packed", title: "Packed" },
  { status: "assigned", title: "Assigned" },
  { status: "out_for_delivery", title: "Out for Delivery" },
  { status: "delivered", title: "Delivered" },
];

export function DispatchBoardPrototype() {
  const [orders, setOrders] = React.useState<DemoOrder[]>(INITIAL_DEMO_ORDERS);
  const [viewMode, setViewMode] = React.useState<"board" | "rider">("board");
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(null);
  const [assignModalOrderId, setAssignModalOrderId] = React.useState<string | null>(null);
  const [chosenRiderId, setChosenRiderId] = React.useState<string>(DEMO_RIDERS[0].id);
  const [otpTargetOrderId, setOtpTargetOrderId] = React.useState<string | null>(null);
  const [otpInput, setOtpInput] = React.useState("");
  const [otpError, setOtpError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;
  const otpOrder = orders.find((o) => o.id === otpTargetOrderId) ?? null;
  const activeRiderOrders = orders.filter(
    (o) => o.status === "assigned" || o.status === "out_for_delivery"
  );

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2400);
  };

  const nowTime = () => {
    const d = new Date();
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const transitionStatus = (orderId: string, nextStatus: OrderStatus, actor: string, event: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: nextStatus,
              etaLabel:
                nextStatus === "packed"
                  ? "Ready for rider pickup"
                  : nextStatus === "out_for_delivery"
                    ? "En route · live tracking"
                    : nextStatus === "delivered"
                      ? `Delivered · ${nowTime()}`
                      : o.etaLabel,
              audit: [{ at: nowTime(), actor, event }, ...o.audit],
            }
          : o
      )
    );
  };

  const handleAssignRider = () => {
    if (!assignModalOrderId) return;
    const rider = DEMO_RIDERS.find((r) => r.id === chosenRiderId);
    if (!rider) return;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === assignModalOrderId
          ? {
              ...o,
              status: "assigned",
              assignedRiderId: rider.id,
              etaLabel: `Pickup ETA · ${rider.name}`,
              audit: [
                {
                  at: nowTime(),
                  actor: "Store Staff",
                  event: `Assigned rider ${rider.name} · 4-digit OTP hashed`,
                },
                ...o.audit,
              ],
            }
          : o
      )
    );
    setAssignModalOrderId(null);
    flash(`Assigned ${rider.name} & generated delivery OTP`);
  };

  const handleVerifyOtp = () => {
    if (!otpOrder) return;
    if (otpInput.trim() !== otpOrder.demoOtp) {
      setOtpError(`OTP mismatch (HTTP 422). Demo helper OTP for this order is ${otpOrder.demoOtp}.`);
      return;
    }
    const rider = DEMO_RIDERS.find((r) => r.id === otpOrder.assignedRiderId);
    transitionStatus(
      otpOrder.id,
      "delivered",
      rider?.name ?? "Delivery Rider",
      "4-digit OTP verified · marked delivered"
    );
    setOtpTargetOrderId(null);
    setOtpInput("");
    setOtpError(null);
    flash(`${otpOrder.orderCode} verified & delivered`);
  };

  const counts = BOARD_COLUMNS.reduce<Record<string, number>>((acc, col) => {
    acc[col.status] = orders.filter((o) => o.status === col.status).length;
    return acc;
  }, {});
  const gmvMinor = orders.reduce((acc, o) => acc + o.totalMinorUnits, 0);

  return (
    <div className="min-h-screen flex flex-col bg-stone-canvas text-obsidian">
      <ProtoTopNav
        rightSlot={
          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded-sm border border-stone-line bg-stone-canvas p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("board")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium cursor-pointer",
                  viewMode === "board"
                    ? "bg-obsidian text-stone-surface"
                    : "text-ink-secondary hover:text-obsidian"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Staff Board</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("rider")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium cursor-pointer",
                  viewMode === "rider"
                    ? "bg-obsidian text-stone-surface"
                    : "text-ink-secondary hover:text-obsidian"
                )}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Rider PWA</span>
              </button>
            </div>
          </div>
        }
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-5 sm:px-5">
        {/* Header & KPI Strip */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-tertiary">
              {DEMO_BRAND.name} · {DEMO_BRAND.city}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em]">
              {viewMode === "board"
                ? "Order & Delivery Dispatch Board"
                : "Delivery Rider Mobile PWA"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {notice ? (
              <Badge tone="verified" mono>
                <CheckCircle2 className="h-3 w-3" />
                {notice}
              </Badge>
            ) : (
              <SampleDataPill />
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: "Confirmed", value: counts.confirmed ?? 0, sub: "Awaiting pack" },
            { label: "Packed", value: counts.packed ?? 0, sub: "Ready for rider" },
            { label: "Assigned / Out", value: (counts.assigned ?? 0) + (counts.out_for_delivery ?? 0), sub: "Active drops" },
            { label: "Delivered", value: counts.delivered ?? 0, sub: "OTP verified" },
            { label: "Sample GMV", value: formatMoney(gmvMinor), sub: "Server-computed", mono: true },
          ].map((kpi) => (
            <Panel key={kpi.label} className="p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-tertiary">
                {kpi.label}
              </p>
              <p className="mt-1 font-mono text-xl font-semibold tracking-[-0.02em] text-obsidian">
                {kpi.value}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-secondary">{kpi.sub}</p>
            </Panel>
          ))}
        </div>

        {viewMode === "board" ? (
          /* STAFF DISPATCH KANBAN BOARD */
          <div className="overflow-x-auto pb-4">
            <div className="grid min-w-[1160px] grid-cols-5 gap-3">
              {BOARD_COLUMNS.map((col) => {
                const colOrders = orders.filter((o) => o.status === col.status);
                return (
                  <section
                    key={col.status}
                    className="flex flex-col rounded-sm border border-stone-line bg-stone-muted/45"
                  >
                    <header className="flex items-center justify-between border-b border-stone-line bg-stone-surface px-3 py-2.5">
                      <span className="text-xs font-semibold tracking-[-0.01em] text-obsidian">
                        {col.title}
                      </span>
                      <span className="rounded-sm bg-stone-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-secondary">
                        {colOrders.length}
                      </span>
                    </header>

                    <div className="flex flex-1 flex-col gap-2.5 p-2.5">
                      {colOrders.length === 0 ? (
                        <div className="rounded-sm border border-dashed border-stone-line-strong px-3 py-8 text-center text-[11px] text-ink-tertiary">
                          No orders
                        </div>
                      ) : null}

                      {colOrders.map((order) => {
                        const rider = DEMO_RIDERS.find((r) => r.id === order.assignedRiderId);
                        return (
                          <article
                            key={order.id}
                            className="flex flex-col rounded-sm border border-stone-line bg-stone-surface p-3 transition-colors hover:border-obsidian"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedOrderId(order.id)}
                                className="text-left cursor-pointer group"
                              >
                                <p className="font-mono text-[11px] font-semibold text-obsidian group-hover:underline">
                                  {order.orderCode}
                                </p>
                                <p className="text-xs font-medium text-obsidian">
                                  {order.customerName}
                                </p>
                              </button>
                              <Badge
                                tone={order.paymentMethod === "COD" ? "bronze" : "verified"}
                                mono
                              >
                                {order.paymentMethod}
                              </Badge>
                            </div>

                            <div className="mt-2 flex items-center gap-2 border-y border-stone-line py-2">
                              <img
                                src={order.items[0].thumbnailUrl}
                                alt={order.items[0].title}
                                className="h-10 w-8 rounded-[2px] object-cover object-top"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[11px] font-medium text-obsidian">
                                  {order.items[0].title}
                                  {order.items.length > 1 ? ` +${order.items.length - 1}` : ""}
                                </p>
                                <p className="font-mono text-[10px] text-ink-tertiary">
                                  {formatMoney(order.totalMinorUnits)} · {order.distanceKm}
                                </p>
                              </div>
                            </div>

                            <p className="mt-2 flex items-center gap-1 text-[10px] text-ink-tertiary">
                              <Clock className="h-3 w-3 shrink-0" />
                              <span className="truncate">{order.etaLabel}</span>
                            </p>

                            {rider ? (
                              <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-obsidian">
                                <UserCheck className="h-3 w-3 shrink-0 text-status-verified" />
                                <span className="truncate">{rider.name}</span>
                              </p>
                            ) : null}

                            {/* Explicit State-Machine Action Button */}
                            <div className="mt-3">
                              {order.status === "confirmed" ? (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  className="w-full"
                                  onClick={() => {
                                    transitionStatus(
                                      order.id,
                                      "packed",
                                      "Store Staff",
                                      "Marked packed · QC seal applied"
                                    );
                                    flash(`${order.orderCode} marked Packed`);
                                  }}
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
                                  onClick={() => {
                                    setChosenRiderId(DEMO_RIDERS[0].id);
                                    setAssignModalOrderId(order.id);
                                  }}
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
                                  onClick={() => {
                                    transitionStatus(
                                      order.id,
                                      "out_for_delivery",
                                      rider?.name ?? "Delivery Rider",
                                      "Departed store · out for delivery"
                                    );
                                    flash(`${order.orderCode} is Out for Delivery`);
                                  }}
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
                                    setOtpTargetOrderId(order.id);
                                    setOtpInput("");
                                    setOtpError(null);
                                  }}
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  Verify 4-Digit OTP
                                </Button>
                              ) : null}

                              {order.status === "delivered" ? (
                                <div className="flex items-center justify-center gap-1.5 rounded-sm border border-[#bddbcc] bg-status-verified-soft py-1.5 text-[11px] font-medium text-status-verified">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  OTP Verified
                                </div>
                              ) : null}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        ) : (
          /* DELIVERY RIDER MOBILE PWA VIEW (360px Floor Preview) */
          <div className="flex flex-col items-center py-2">
            <div className="w-full max-w-[390px] overflow-hidden rounded-[24px] border-[5px] border-[#1c1c1a] bg-stone-canvas shadow-2xl">
              <div className="bg-obsidian px-4 py-4 text-stone-surface">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#D89B6E]">
                      Rider PWA · Online
                    </p>
                    <h2 className="text-base font-semibold">Active Drop-Offs</h2>
                  </div>
                  <Badge
                    tone="neutral"
                    mono
                    className="border-white/15 bg-obsidian-muted text-stone-surface"
                  >
                    {activeRiderOrders.length} active
                  </Badge>
                </div>
              </div>

              <div className="space-y-3 p-3.5 min-h-[480px]">
                {activeRiderOrders.length === 0 ? (
                  <Panel className="p-8 text-center">
                    <CheckCircle2 className="mx-auto h-8 w-8 text-status-verified" />
                    <p className="mt-2 text-sm font-semibold">All drops completed</p>
                    <p className="mt-1 text-xs text-ink-tertiary">
                      Assign a packed order on the Staff Board to push a new pickup here.
                    </p>
                  </Panel>
                ) : (
                  activeRiderOrders.map((order) => (
                    <Panel key={order.id} className="p-3.5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[11px] font-semibold">
                            {order.orderCode}
                          </span>
                          <h3 className="text-sm font-semibold text-obsidian">
                            {order.customerName}
                          </h3>
                          <p className="font-mono text-[11px] text-ink-tertiary">
                            {order.phoneMasked}
                          </p>
                        </div>
                        <Badge tone={ORDER_STATUS_META[order.status].tone} mono>
                          {ORDER_STATUS_META[order.status].label}
                        </Badge>
                      </div>

                      <div className="rounded-sm border border-stone-line bg-stone-canvas p-2.5 text-xs">
                        <div className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-bronze" />
                          <p className="leading-5 text-ink-secondary">{order.address}</p>
                        </div>
                        <div className="mt-2 flex items-center justify-between border-t border-stone-line pt-2 text-[11px]">
                          <span className="font-mono text-ink-tertiary">{order.distanceKm}</span>
                          <span className="inline-flex items-center gap-1 font-medium text-obsidian">
                            <Navigation className="h-3 w-3" /> Open Maps
                          </span>
                        </div>
                      </div>

                      {order.paymentMethod === "COD" ? (
                        <div className="rounded-sm border border-[#e4cab8] bg-accent-bronze-soft px-3 py-2 text-[11px] font-medium text-accent-bronze">
                          Collect Cash on Delivery: {formatMoney(order.totalMinorUnits)}
                        </div>
                      ) : null}

                      {order.status === "assigned" ? (
                        <Button
                          variant="primary"
                          size="lg"
                          className="w-full"
                          onClick={() =>
                            transitionStatus(
                              order.id,
                              "out_for_delivery",
                              "Delivery Rider",
                              "Departed store · out for delivery"
                            )
                          }
                        >
                          <Truck className="h-4 w-4" />
                          Mark Out for Delivery
                        </Button>
                      ) : (
                        <Button
                          variant="primary"
                          size="lg"
                          className="w-full"
                          onClick={() => {
                            setOtpTargetOrderId(order.id);
                            setOtpInput("");
                            setOtpError(null);
                          }}
                        >
                          <ShieldCheck className="h-4 w-4" />
                          Enter Customer 4-Digit OTP
                        </Button>
                      )}
                    </Panel>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ORDER DETAIL SLIDE-OVER DRAWER */}
      {selectedOrder ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-obsidian/55 backdrop-blur-xs"
          onClick={() => setSelectedOrderId(null)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-stone-line bg-stone-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-line px-5 py-4">
              <div>
                <p className="font-mono text-xs font-semibold text-obsidian">
                  {selectedOrder.orderCode}
                </p>
                <p className="text-[11px] text-ink-tertiary">{selectedOrder.sourceScene}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="rounded-sm p-1 text-ink-tertiary hover:bg-stone-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              <div className="flex items-center justify-between">
                <Badge tone={ORDER_STATUS_META[selectedOrder.status].tone} mono>
                  {ORDER_STATUS_META[selectedOrder.status].label}
                </Badge>
                <span className="font-mono text-[11px] text-ink-tertiary">
                  {selectedOrder.createdAt}
                </span>
              </div>

              <div>
                <h4 className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-tertiary">
                  Customer &amp; Drop-Off
                </h4>
                <p className="mt-1 font-medium text-obsidian">{selectedOrder.customerName}</p>
                <p className="font-mono text-[11px] text-ink-tertiary">
                  {selectedOrder.phoneMasked}
                </p>
                <p className="mt-1 leading-5 text-ink-secondary">{selectedOrder.address}</p>
              </div>

              <div>
                <h4 className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-tertiary">
                  Line Items
                </h4>
                <div className="mt-2 space-y-2">
                  {selectedOrder.items.map((it) => (
                    <div
                      key={`${it.sku}-${it.size}`}
                      className="flex items-center gap-3 rounded-sm border border-stone-line bg-stone-canvas p-2"
                    >
                      <img
                        src={it.thumbnailUrl}
                        alt={it.title}
                        className="h-12 w-10 rounded-[2px] object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-obsidian">{it.title}</p>
                        <p className="font-mono text-[10px] text-ink-tertiary">
                          {it.sku} · {it.size} · {it.color} × {it.qty}
                        </p>
                      </div>
                      <span className="font-mono font-medium">
                        {formatMoney(it.unitPriceMinorUnits * it.qty)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <dl className="space-y-1.5 rounded-sm border border-stone-line bg-stone-canvas p-3">
                <div className="flex justify-between text-ink-secondary">
                  <dt>Subtotal</dt>
                  <dd className="font-mono">{formatMoney(selectedOrder.subtotalMinorUnits)}</dd>
                </div>
                <div className="flex justify-between text-ink-secondary">
                  <dt>GST (12%)</dt>
                  <dd className="font-mono">{formatMoney(selectedOrder.gstMinorUnits)}</dd>
                </div>
                <div className="flex justify-between text-ink-secondary">
                  <dt>Delivery Fee</dt>
                  <dd className="font-mono">
                    {selectedOrder.deliveryFeeMinorUnits === 0
                      ? "Free"
                      : formatMoney(selectedOrder.deliveryFeeMinorUnits)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-stone-line pt-2 font-semibold text-obsidian">
                  <dt>Server-Computed Total</dt>
                  <dd className="font-mono">{formatMoney(selectedOrder.totalMinorUnits)}</dd>
                </div>
                <div className="flex justify-between pt-1 text-[10px] text-ink-tertiary">
                  <dt>Idempotency-Key</dt>
                  <dd className="font-mono">{selectedOrder.idempotencyKey}</dd>
                </div>
              </dl>

              <div>
                <h4 className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-tertiary">
                  Immutable Audit Timeline
                </h4>
                <ol className="mt-2 space-y-2 border-l border-stone-line pl-3">
                  {selectedOrder.audit.map((a, idx) => (
                    <li key={idx} className="space-y-0.5">
                      <p className="font-medium text-obsidian">{a.event}</p>
                      <p className="font-mono text-[10px] text-ink-tertiary">
                        {a.at} · {a.actor}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ASSIGN RIDER MODAL */}
      {assignModalOrderId ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-sm border border-stone-line bg-stone-surface p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-line pb-3">
              <h3 className="text-sm font-semibold">Assign Local Delivery Rider</h3>
              <button
                type="button"
                onClick={() => setAssignModalOrderId(null)}
                className="rounded-sm p-1 text-ink-tertiary hover:bg-stone-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {DEMO_RIDERS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setChosenRiderId(r.id)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-sm border p-3 text-left transition-colors cursor-pointer",
                    chosenRiderId === r.id
                      ? "border-obsidian bg-obsidian text-stone-surface"
                      : "border-stone-line bg-stone-canvas text-obsidian hover:border-stone-line-strong"
                  )}
                >
                  <div>
                    <p className="text-xs font-semibold">{r.name}</p>
                    <p
                      className={cn(
                        "font-mono text-[10px]",
                        chosenRiderId === r.id ? "text-stone-surface/75" : "text-ink-tertiary"
                      )}
                    >
                      {r.vehicle}
                    </p>
                    <p
                      className={cn(
                        "text-[10px]",
                        chosenRiderId === r.id ? "text-stone-surface/75" : "text-ink-tertiary"
                      )}
                    >
                      {r.zone}
                    </p>
                  </div>
                  <Badge tone={chosenRiderId === r.id ? "sample" : "neutral"} mono>
                    {r.activeDrops} drops
                  </Badge>
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setAssignModalOrderId(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleAssignRider}>
                Confirm &amp; Generate OTP
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 4-DIGIT DELIVERY OTP VERIFICATION MODAL */}
      {otpOrder ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-sm border border-stone-line bg-stone-surface p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-stone-line pb-3">
              <div>
                <h3 className="text-sm font-semibold">Verify Delivery OTP</h3>
                <p className="font-mono text-[10px] text-ink-tertiary">
                  {otpOrder.orderCode} · {otpOrder.customerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOtpTargetOrderId(null)}
                className="rounded-sm p-1 text-ink-tertiary hover:bg-stone-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <p className="text-xs leading-5 text-ink-secondary">
                Enter the 4-digit OTP shared by the customer. Verified server-side using constant-time hash comparison.
              </p>

              <div className="rounded-sm border border-[#e4cab8] bg-accent-bronze-soft px-3 py-2 font-mono text-[11px] text-accent-bronze">
                Sample helper OTP: <strong className="tracking-[0.2em]">{otpOrder.demoOtp}</strong>
              </div>

              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="0000"
                value={otpInput}
                onChange={(e) => {
                  setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 4));
                  setOtpError(null);
                }}
                className="h-14 w-full rounded-sm border border-stone-line-strong bg-stone-canvas text-center font-mono text-2xl font-semibold tracking-[0.5em] text-obsidian focus:border-obsidian focus:outline-none"
              />

              {otpError ? (
                <div className="flex items-start gap-2 rounded-sm border border-[#f2c4be] bg-status-alert-soft px-3 py-2 text-[11px] text-status-alert">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{otpError}</span>
                </div>
              ) : null}

              <Button
                variant="primary"
                size="lg"
                className="w-full"
                disabled={otpInput.length !== 4}
                onClick={handleVerifyOtp}
              >
                <ShieldCheck className="h-4 w-4" />
                Verify &amp; Mark Delivered
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
