"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Mail,
  MessageCircle,
  FileDown,
  AlertCircle,
} from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Button, Panel } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { DeliveryChannel, ExportFormat } from "@/lib/types";

export default function SessionSettingsPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [preferredFormat, setPreferredFormat] = React.useState<ExportFormat>("both");
  const [deliveryChannel, setDeliveryChannel] = React.useState<DeliveryChannel>("both");
  const [autoSend, setAutoSend] = React.useState(true);
  const [consent, setConsent] = React.useState(true);
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/sessions/profile")
      .then((r) => r.json())
      .then((data) => {
        if (data.profile) {
          setEmail(data.profile.email || "");
          setPhone(data.profile.phone || "");
          setPreferredFormat(data.profile.preferredFormat || "both");
          setDeliveryChannel(data.profile.deliveryChannel || "both");
          setAutoSend(Boolean(data.profile.autoSendOnComplete));
        }
      })
      .catch(() => {});
  }, []);

  const saveProfile = async (launchCamera: boolean) => {
    setError(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/sessions/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          phone,
          preferredFormat,
          deliveryChannel,
          autoSendOnComplete: autoSend,
          consentAccepted: consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save settings.");
        return;
      }
      setSavedMsg("Profile saved — every try-on session will export automatically.");
      if (launchCamera) {
        router.push("/try/atelier-kora-aw26");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-canvas text-obsidian">
      <AppNav />

      <main className="mx-auto max-w-2xl px-4 py-10">
        <Panel className="p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-line pb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
                Pre-Session Delivery Profile
              </p>
              <h1 className="mt-1 text-xl font-semibold tracking-[-0.02em]">
                Email &amp; WhatsApp Lookbook Settings
              </h1>
              <p className="mt-1 text-xs leading-5 text-ink-secondary">
                Save your contact once before opening the camera. Every item you click is tracked
                and packaged as a high-resolution JPEG or PDF when your session finishes.
              </p>
            </div>
            <Badge tone="verified" mono>
              Auto-Save
            </Badge>
          </div>

          {error ? (
            <div className="flex items-start gap-2 rounded-sm border border-[#f2c4be] bg-status-alert-soft px-3 py-2 text-xs text-status-alert">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {savedMsg ? (
            <div className="flex items-start gap-2 rounded-sm border border-[#bddbcc] bg-status-verified-soft px-3 py-2 text-xs text-status-verified">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                <Mail className="h-3.5 w-3.5" />
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 h-10 w-full rounded-sm border border-stone-line-strong bg-stone-surface px-3 text-sm focus:border-obsidian focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp / Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1.5 h-10 w-full rounded-sm border border-stone-line-strong bg-stone-surface px-3 text-sm focus:border-obsidian focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
              <FileDown className="h-3.5 w-3.5" />
              Export Format
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "pdf", label: "PDF Lookbook" },
                  { id: "jpeg", label: "High-Res JPEG" },
                  { id: "both", label: "Both (PDF + JPEG)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPreferredFormat(opt.id)}
                  className={cn(
                    "h-10 rounded-sm border text-xs font-medium cursor-pointer",
                    preferredFormat === opt.id
                      ? "border-obsidian bg-obsidian text-stone-surface"
                      : "border-stone-line-strong bg-stone-canvas text-obsidian"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
              Send Session To
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "whatsapp", label: "WhatsApp" },
                  { id: "email", label: "Email" },
                  { id: "both", label: "WhatsApp + Email" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDeliveryChannel(opt.id)}
                  className={cn(
                    "h-10 rounded-sm border text-xs font-medium cursor-pointer",
                    deliveryChannel === opt.id
                      ? "border-obsidian bg-obsidian text-stone-surface"
                      : "border-stone-line-strong bg-stone-canvas text-obsidian"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between rounded-sm border border-stone-line bg-stone-canvas p-3 cursor-pointer">
            <div>
              <p className="text-xs font-medium">Auto-send every completed session</p>
              <p className="text-[11px] text-ink-tertiary">
                Automatically queue lookbook export when you finish trying items.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoSend}
              onChange={(e) => setAutoSend(e.target.checked)}
              className="h-4 w-4 accent-obsidian"
            />
          </label>

          <label className="flex items-start gap-2.5 text-xs text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-obsidian"
            />
            <span>
              I consent to saving my try-on items and sending the session summary to my provided
              email or WhatsApp number.
            </span>
          </label>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="lg"
              disabled={saving || !consent}
              onClick={() => saveProfile(false)}
              className="flex-1"
            >
              Save Settings Only
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={saving || !consent}
              onClick={() => saveProfile(true)}
              className="flex-1"
            >
              <Camera className="h-4 w-4" />
              Save &amp; Open Video Try-On
            </Button>
          </div>
        </Panel>
      </main>
    </div>
  );
}
