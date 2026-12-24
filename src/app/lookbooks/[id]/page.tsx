"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  FileDown,
  Image as ImageIcon,
  MessageCircle,
  Mail,
  ArrowLeft,
} from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Button, Panel } from "@/components/ui/primitives";
import {
  downloadLookbookPdf,
  generateLookbookJpegDataUrl,
  triggerDataUrlDownload,
} from "@/lib/lookbook-export";
import { formatMoney } from "@/lib/utils";
import type { SessionLookbookRecord } from "@/lib/types";

export default function LookbookPage() {
  const params = useParams<{ id: string }>();
  const [lookbook, setLookbook] = React.useState<SessionLookbookRecord | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    fetch(`/api/lookbooks/${encodeURIComponent(params.id)}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) {
          setError(data.error || "Lookbook not found.");
          return;
        }
        setLookbook(data.lookbook);
      })
      .catch(() => setError("Unable to load lookbook."));
  }, [params.id]);

  const handleJpeg = async () => {
    if (!lookbook) return;
    setBusy(true);
    try {
      const url = await generateLookbookJpegDataUrl({
        brandName: lookbook.brandName,
        sceneTitle: lookbook.sceneTitle,
        lookbookId: lookbook.id,
        recipientEmail: lookbook.recipientEmailMasked,
        recipientPhone: lookbook.recipientPhoneMasked,
        snapshotDataUrl: lookbook.snapshotDataUrl,
        items: lookbook.items,
        createdAt: lookbook.createdAt,
      });
      triggerDataUrlDownload(url, `vetra-lookbook-${lookbook.id}.jpg`);
    } finally {
      setBusy(false);
    }
  };

  const handlePdf = async () => {
    if (!lookbook) return;
    setBusy(true);
    try {
      await downloadLookbookPdf({
        brandName: lookbook.brandName,
        sceneTitle: lookbook.sceneTitle,
        lookbookId: lookbook.id,
        recipientEmail: lookbook.recipientEmailMasked,
        recipientPhone: lookbook.recipientPhoneMasked,
        snapshotDataUrl: lookbook.snapshotDataUrl,
        items: lookbook.items,
        createdAt: lookbook.createdAt,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-canvas text-obsidian">
      <AppNav />

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-5">
        <Link
          href="/try/atelier-kora-aw26"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-obsidian"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Camera Try-On
        </Link>

        {error ? (
          <Panel className="p-8 text-center text-sm">{error}</Panel>
        ) : !lookbook ? (
          <Panel className="p-8 text-center text-xs text-ink-tertiary">Loading lookbook...</Panel>
        ) : (
          <Panel className="p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-line pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
                  {lookbook.brandName} · Session Lookbook
                </p>
                <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em]">
                  {lookbook.sceneTitle}
                </h1>
                <p className="mt-1 font-mono text-[11px] text-ink-tertiary">
                  ID: {lookbook.id} · {lookbook.items.length} items clicked
                </p>
              </div>
              <Badge tone="verified" mono>
                {lookbook.deliveryStatus.replace(/_/g, " ")}
              </Badge>
            </div>

            <div className="grid gap-5 md:grid-cols-[260px_minmax(0,1fr)]">
              <div className="overflow-hidden rounded-sm border border-stone-line bg-obsidian aspect-[3/4]">
                <img
                  src={lookbook.snapshotDataUrl || "/demo/baseline-shopper.jpg"}
                  alt="Captured session frame"
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div className="space-y-4">
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {lookbook.items.map((item, idx) => (
                    <div
                      key={`${item.sku}-${idx}`}
                      className="flex items-center gap-3 rounded-sm border border-stone-line bg-stone-canvas p-2.5 text-xs"
                    >
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-12 w-10 rounded-[2px] object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{item.title}</p>
                        <p className="font-mono text-[10px] text-ink-tertiary">
                          {item.sku} · {item.category.replace(/_/g, " ")} · {item.size}
                        </p>
                      </div>
                      <span className="font-mono font-medium">
                        {formatMoney(item.priceMinorUnits)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" size="md" disabled={busy} onClick={handlePdf}>
                    <FileDown className="h-4 w-4" />
                    Download PDF
                  </Button>
                  <Button variant="secondary" size="md" disabled={busy} onClick={handleJpeg}>
                    <ImageIcon className="h-4 w-4" />
                    Download High-Res JPEG
                  </Button>
                  {lookbook.whatsappUrl ? (
                    <a
                      href={lookbook.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-2 rounded-sm border border-[#1F5E46] bg-status-verified-soft px-4 text-sm font-medium text-status-verified"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Send on WhatsApp
                    </a>
                  ) : null}
                  {lookbook.mailtoUrl ? (
                    <a
                      href={lookbook.mailtoUrl}
                      className="inline-flex h-10 items-center gap-2 rounded-sm border border-stone-line-strong bg-stone-surface px-4 text-sm font-medium text-obsidian"
                    >
                      <Mail className="h-4 w-4" />
                      Open Email
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          </Panel>
        )}
      </main>
    </div>
  );
}
