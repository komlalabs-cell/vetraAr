"use client";

import * as React from "react";
import Link from "next/link";
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  QrCode,
  Check,
  Copy,
  X,
  ExternalLink,
  Upload,
  Lock,
  Save,
} from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Button, Panel } from "@/components/ui/primitives";
import { cn, formatMoney } from "@/lib/utils";
import type { BillingMode, SceneRecord } from "@/lib/types";

interface QrPayload {
  sceneSlug: string;
  mobileUrl: string;
  kioskUrl: string;
  embedSnippet: string;
  qrSvg: string;
}

export default function LiveStudioPage() {
  const [scenes, setScenes] = React.useState<SceneRecord[]>([]);
  const [selectedSceneId, setSelectedSceneId] = React.useState<string>("");
  const [selectedItemId, setSelectedItemId] = React.useState<string>("");
  const [authRequired, setAuthRequired] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [qrModal, setQrModal] = React.useState<QrPayload | null>(null);
  const [copied, setCopied] = React.useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = React.useState<string | null>(null);

  const loadScenes = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/scenes");
      if (res.status === 401 || res.status === 403) {
        setAuthRequired(true);
        return;
      }
      const data = await res.json();
      const list: SceneRecord[] = data.scenes ?? [];
      setScenes(list);
      if (list.length > 0) {
        setSelectedSceneId((prev) => prev || list[0].id);
        setSelectedItemId((prev) => prev || list[0].items[0]?.id || "");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadScenes();
  }, [loadScenes]);

  const activeScene = scenes.find((s) => s.id === selectedSceneId) ?? scenes[0] ?? null;
  const activeItem =
    activeScene?.items.find((i) => i.id === selectedItemId) ?? activeScene?.items[0] ?? null;

  const flash = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(null), 2400);
  };

  const persistReorder = async (sceneId: string, nextItems: SceneRecord["items"]) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, items: nextItems } : s))
    );
    const res = await fetch(`/api/scenes/${sceneId}/items/reorder`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemIds: nextItems.map((i) => i.id) }),
    });
    if (res.ok) flash("Sort order persisted");
    else flash("Failed to save order");
  };

  const moveItem = (fromIdx: number, toIdx: number) => {
    if (!activeScene || toIdx < 0 || toIdx >= activeScene.items.length || fromIdx === toIdx) return;
    const next = [...activeScene.items];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    persistReorder(activeScene.id, next);
  };

  const saveSceneSettings = async (patch: {
    billingMode?: BillingMode;
    sceneCreditCap?: number;
    perUserCreditCap?: number;
    requireSignIn?: boolean;
    itemUpdate?: { id: string; aiPrompt?: string; durationSec?: number; externalLink?: string };
  }) => {
    if (!activeScene) return;
    const res = await fetch(`/api/scenes/${activeScene.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      setScenes((prev) => prev.map((s) => (s.id === activeScene.id ? data.scene : s)));
      flash("Saved to server");
    } else {
      const err = await res.json().catch(() => ({}));
      flash(err.error || "Save failed");
    }
  };

  const openQrGenerator = async () => {
    if (!activeScene) return;
    const res = await fetch(`/api/scenes/${activeScene.id}/qr`);
    if (res.ok) setQrModal(await res.json());
  };

  const handleFileCheck = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", file.type.startsWith("video/") ? "video" : "image");
    const res = await fetch("/api/upload/validate", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setUploadStatus(`Magic bytes verified: ${data.mediaType} (${Math.round(data.sizeBytes / 1024)} KB)`);
    } else {
      setUploadStatus(`Rejected: ${data.error}`);
    }
  };

  const copyText = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopied(key);
    window.setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-canvas text-obsidian">
      <AppNav
        rightSlot={
          statusMsg ? (
            <Badge tone="verified" mono className="hidden md:inline-flex">
              <Check className="h-3 w-3" />
              {statusMsg}
            </Badge>
          ) : null
        }
      />

      {loading ? (
        <main className="mx-auto max-w-4xl px-4 py-16 text-center text-xs text-ink-tertiary">
          Loading Merchant Studio...
        </main>
      ) : authRequired ? (
        <main className="mx-auto max-w-lg px-4 py-16">
          <Panel className="p-6 text-center">
            <Lock className="mx-auto h-7 w-7 text-obsidian" />
            <h1 className="mt-3 text-lg font-semibold">Merchant sign-in required</h1>
            <p className="mt-1.5 text-xs leading-5 text-ink-secondary">
              Sign in as a <span className="font-mono">store_owner</span>,{" "}
              <span className="font-mono">store_staff</span>, or{" "}
              <span className="font-mono">super_admin</span> to author scenes and generate QR codes.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-flex h-10 items-center rounded-sm bg-obsidian px-5 text-xs font-medium text-stone-surface hover:bg-obsidian-soft"
            >
              Sign In
            </Link>
          </Panel>
        </main>
      ) : !activeScene ? (
        <main className="mx-auto max-w-4xl px-4 py-16 text-center text-xs text-ink-tertiary">
          No scenes found for your tenant.
        </main>
      ) : (
        <>
          <div className="border-b border-stone-line bg-stone-surface px-4 py-3">
            <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-tertiary">
                  Merchant Studio
                </span>
                <span className="text-stone-line-strong">/</span>
                <h1 className="text-sm font-semibold">{activeScene.title}</h1>
                <Badge tone="verified" mono>
                  {activeScene.status}
                </Badge>
                <Badge tone="neutral" mono>
                  {activeScene.billingMode} billing
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={openQrGenerator}>
                  <QrCode className="h-3.5 w-3.5" />
                  QR &amp; Embed SDK
                </Button>
                <Link
                  href={`/try/${activeScene.slug}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-obsidian px-3 text-xs font-medium text-stone-surface hover:bg-obsidian-soft"
                >
                  Open Live HUD
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>

          <div className="mx-auto grid w-full max-w-[1600px] flex-1 lg:grid-cols-[300px_minmax(0,1fr)_350px]">
            {/* Left Rail: Persistent Drag-and-Drop SKU Reordering */}
            <aside className="border-r border-stone-line bg-stone-surface p-3 space-y-2">
              <div className="flex items-center justify-between px-1 pb-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em]">
                  Scene SKUs ({activeScene.items.length})
                </span>
                <span className="font-mono text-[10px] text-ink-tertiary">PATCH reorder</span>
              </div>

              {activeScene.items.map((item, idx) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDraggingId(item.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (!draggingId || draggingId === item.id) return;
                    const from = activeScene.items.findIndex((i) => i.id === draggingId);
                    moveItem(from, idx);
                    setDraggingId(null);
                  }}
                  onClick={() => setSelectedItemId(item.id)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-sm border p-2 transition-colors",
                    activeItem?.id === item.id
                      ? "border-obsidian bg-stone-canvas"
                      : "border-stone-line hover:border-stone-line-strong"
                  )}
                >
                  <GripVertical className="h-4 w-4 shrink-0 text-ink-tertiary cursor-grab" />
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="h-12 w-10 shrink-0 rounded-[2px] object-cover object-top"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{item.title}</p>
                    <p className="font-mono text-[10px] text-ink-tertiary">
                      #{idx + 1} · {item.sku} · {formatMoney(item.priceMinorUnits)}
                    </p>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveItem(idx, idx - 1);
                      }}
                      className="p-0.5 text-ink-tertiary hover:text-obsidian disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeScene.items.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveItem(idx, idx + 1);
                      }}
                      className="p-0.5 text-ink-tertiary hover:text-obsidian disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </aside>

            {/* Center Stage */}
            <section className="flex flex-col items-center justify-center bg-obsidian p-6 text-stone-surface">
              {activeItem ? (
                <div className="w-full max-w-[360px] space-y-3">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-sm border border-white/15 bg-[#191918]">
                    <img
                      src={activeItem.referenceImageUrl}
                      alt={activeItem.title}
                      className={cn(
                        "h-full w-full",
                        activeItem.category === "eyewear" || activeItem.category === "bags"
                          ? "object-contain bg-[#ECEAE4] p-8"
                          : "object-cover object-top"
                      )}
                    />
                    <span className="absolute left-3 top-3 rounded-sm bg-obsidian/85 px-2 py-1 font-mono text-[10px] text-stone-surface">
                      {activeItem.sku} · {activeItem.durationSec}s
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-sm border border-white/15 bg-obsidian-soft p-3 text-center">
                    <div>
                      <p className="font-mono text-[9px] uppercase text-stone-surface/55">Spent</p>
                      <p className="font-mono text-xs">{activeScene.creditsSpentTotal} cr</p>
                    </div>
                    <div>
                      <p className="font-mono text-[9px] uppercase text-stone-surface/55">Scene Cap</p>
                      <p className="font-mono text-xs">{activeScene.sceneCreditCap} cr</p>
                    </div>
                    <div>
                      <p className="font-mono text-[9px] uppercase text-stone-surface/55">User Cap</p>
                      <p className="font-mono text-xs">{activeScene.perUserCreditCap} cr</p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-stone-surface/65">Select a SKU to preview</p>
              )}
            </section>

            {/* Right Inspector */}
            <aside className="border-l border-stone-line bg-stone-surface p-4 space-y-5">
              {activeItem ? (
                <>
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-[0.06em]">
                      Prompt &amp; Slot Settings
                    </h2>
                    <p className="font-mono text-[11px] text-ink-tertiary">{activeItem.sku}</p>
                    <textarea
                      rows={4}
                      maxLength={1000}
                      value={activeItem.aiPrompt}
                      onChange={(e) => {
                        const val = e.target.value;
                        setScenes((prev) =>
                          prev.map((s) =>
                            s.id === activeScene.id
                              ? {
                                  ...s,
                                  items: s.items.map((i) =>
                                    i.id === activeItem.id ? { ...i, aiPrompt: val } : i
                                  ),
                                }
                              : s
                          )
                        );
                      }}
                      className="mt-2 w-full rounded-sm border border-stone-line-strong p-2.5 text-xs leading-5 focus:border-obsidian focus:outline-none"
                    />
                    <div className="mt-1 flex items-center justify-between">
                      <span className="font-mono text-[10px] text-ink-tertiary">
                        {activeItem.aiPrompt.length} / 1000 chars
                      </span>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          saveSceneSettings({
                            itemUpdate: {
                              id: activeItem.id,
                              aiPrompt: activeItem.aiPrompt,
                              durationSec: activeItem.durationSec,
                            },
                          })
                        }
                      >
                        <Save className="h-3 w-3" />
                        Save Prompt
                      </Button>
                    </div>
                  </div>

                  {/* Billing Mode Controls */}
                  <div className="border-t border-stone-line pt-4">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                      3-Mode Billing
                    </h3>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {(["merchant", "mixed", "shopper"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => saveSceneSettings({ billingMode: m })}
                          className={cn(
                            "rounded-sm border py-1.5 text-[11px] font-medium capitalize cursor-pointer",
                            activeScene.billingMode === m
                              ? "border-obsidian bg-obsidian text-stone-surface"
                              : "border-stone-line bg-stone-canvas text-obsidian"
                          )}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Magic-Byte Upload Validator */}
                  <div className="border-t border-stone-line pt-4">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                      Magic-Byte Upload Check
                    </h3>
                    <p className="mt-1 text-[11px] text-ink-tertiary">
                      Validates JPG/PNG/WebP (&lt;=5 MB) or MP4 (&lt;=100 MB) header signatures.
                    </p>
                    <label className="mt-2 flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-stone-line-strong bg-stone-canvas text-xs font-medium hover:bg-stone-muted">
                      <Upload className="h-3.5 w-3.5" />
                      Verify Image / Video File
                      <input type="file" className="hidden" onChange={handleFileCheck} />
                    </label>
                    {uploadStatus ? (
                      <p className="mt-2 font-mono text-[10px] text-ink-secondary">{uploadStatus}</p>
                    ) : null}
                  </div>
                </>
              ) : null}
            </aside>
          </div>
        </>
      )}

      {/* Real Scannable QR & Embed Modal */}
      {qrModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/65 p-4 backdrop-blur-xs"
          onClick={() => setQrModal(null)}
        >
          <div
            className="w-full max-w-2xl rounded-sm border border-stone-line bg-stone-surface p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-line pb-3">
              <div>
                <h2 className="text-sm font-semibold">Scannable Branded QR &amp; Embed SDK</h2>
                <p className="font-mono text-[10px] text-ink-tertiary">
                  Error Correction Level H · Live /embed.js widget
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrModal(null)}
                className="rounded-sm p-1 text-ink-tertiary hover:bg-stone-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-5 sm:grid-cols-[230px_minmax(0,1fr)]">
              <div className="flex flex-col items-center">
                <div
                  className="h-52 w-52 overflow-hidden rounded-sm border border-stone-line bg-white [&>svg]:h-full [&>svg]:w-full"
                  dangerouslySetInnerHTML={{ __html: qrModal.qrSvg }}
                />
                <a
                  href={`/api/scenes/${qrModal.sceneSlug}/qr?format=svg`}
                  download={`${qrModal.sceneSlug}-qr.svg`}
                  className="mt-3 inline-flex h-8 w-full items-center justify-center rounded-sm border border-stone-line-strong bg-stone-canvas text-xs font-medium hover:bg-stone-muted"
                >
                  Download Print SVG
                </a>
              </div>

              <div className="min-w-0 space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                      1-Line Embed Snippet
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText("embed", qrModal.embedSnippet)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                    >
                      {copied === "embed" ? <Check className="h-3 w-3 text-status-verified" /> : <Copy className="h-3 w-3" />}
                      {copied === "embed" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <pre className="mt-1.5 overflow-x-auto rounded-sm bg-obsidian p-3 font-mono text-[11px] text-stone-surface">
                    <code>{qrModal.embedSnippet}</code>
                  </pre>
                </div>

                <div>
                  <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                    Mobile Shopper URL
                  </span>
                  <div className="mt-1 truncate rounded-sm border border-stone-line bg-stone-canvas px-3 py-2 font-mono text-[11px]">
                    {qrModal.mobileUrl}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                    Smart Mirror / Kiosk URL
                  </span>
                  <div className="mt-1 truncate rounded-sm border border-stone-line bg-stone-canvas px-3 py-2 font-mono text-[11px]">
                    {qrModal.kioskUrl}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
