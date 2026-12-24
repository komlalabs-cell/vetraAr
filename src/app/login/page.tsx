"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Mail, Globe, AlertCircle, CheckCircle2 } from "lucide-react";
import { AppNav } from "@/components/app-nav";
import { Badge, Button, Panel } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const DEMO_ACCOUNTS = [
  {
    label: "Store Owner",
    sub: "Atelier Kora",
    email: "owner@atelierkora.demo",
    password: "VetraOwner2026!",
    redirect: "/studio",
  },
  {
    label: "Store Staff",
    sub: "Atelier Kora",
    email: "staff@atelierkora.demo",
    password: "VetraStaff2026!",
    redirect: "/dispatch",
  },
  {
    label: "Delivery Rider",
    sub: "Arjun Nair",
    email: "rider@atelierkora.demo",
    password: "VetraRider2026!",
    redirect: "/dispatch",
  },
  {
    label: "Super Admin",
    sub: "Governance",
    email: "admin@vetra.demo",
    password: "VetraAdmin2026!",
    redirect: "/admin",
  },
  {
    label: "Store Owner (Solis)",
    sub: "Cross-tenant test",
    email: "owner@solis.demo",
    password: "SolisOwner2026!",
    redirect: "/studio",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = React.useState<"password" | "otp">("password");
  const [identifier, setIdentifier] = React.useState("owner@atelierkora.demo");
  const [password, setPassword] = React.useState("VetraOwner2026!");
  const [otpChannel, setOtpChannel] = React.useState<"email" | "phone">("email");
  const [otpSent, setOtpSent] = React.useState(false);
  const [otpCode, setOtpCode] = React.useState("");
  const [otpHint, setOtpHint] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const loginPassword = async (email: string, pwd: string, nextPath?: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: email, password: pwd }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed.");
        return;
      }
      router.push(nextPath || (data.session?.role === "super_admin" ? "/admin" : "/studio"));
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const requestOtp = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, channel: otpChannel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
        return;
      }
      setOtpSent(true);
      setOtpHint(data.sandboxOtpPreview ?? null);
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, code: otpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid OTP code.");
        return;
      }
      router.push("/try/atelier-kora-aw26");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-canvas text-obsidian">
      <AppNav />

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-6 px-4 py-10 lg:grid-cols-12 lg:items-start">
        <Panel className="p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
                Unified 3-Way Auth
              </p>
              <h1 className="mt-1 text-xl font-semibold tracking-[-0.02em]">
                Sign in to Vetra
              </h1>
            </div>
            <Badge tone="neutral" mono>
              HttpOnly Cookie
            </Badge>
          </div>

          <div className="mt-5 grid grid-cols-2 rounded-sm border border-stone-line bg-stone-canvas p-0.5">
            <button
              type="button"
              onClick={() => {
                setMode("password");
                setError(null);
              }}
              className={cn(
                "inline-flex h-8 items-center justify-center gap-1.5 rounded-sm text-xs font-medium cursor-pointer",
                mode === "password" ? "bg-obsidian text-stone-surface" : "text-ink-secondary"
              )}
            >
              <KeyRound className="h-3.5 w-3.5" />
              Password
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("otp");
                setError(null);
              }}
              className={cn(
                "inline-flex h-8 items-center justify-center gap-1.5 rounded-sm text-xs font-medium cursor-pointer",
                mode === "otp" ? "bg-obsidian text-stone-surface" : "text-ink-secondary"
              )}
            >
              <Mail className="h-3.5 w-3.5" />
              Email / Mobile OTP
            </button>
          </div>

          {error ? (
            <div className="mt-4 flex items-start gap-2 rounded-sm border border-[#f2c4be] bg-status-alert-soft px-3 py-2 text-xs text-status-alert">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {mode === "password" ? (
            <form
              className="mt-5 space-y-3.5"
              onSubmit={(e) => {
                e.preventDefault();
                loginPassword(identifier, password);
              }}
            >
              <div>
                <label className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                  Email or Username
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-stone-line-strong bg-stone-surface px-3 text-sm focus:border-obsidian focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 h-10 w-full rounded-sm border border-stone-line-strong bg-stone-surface px-3 text-sm focus:border-obsidian focus:outline-none"
                />
              </div>
              <Button variant="primary" size="lg" type="submit" disabled={loading} className="w-full">
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          ) : (
            <div className="mt-5 space-y-3.5">
              <div className="flex gap-2">
                {(["email", "phone"] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setOtpChannel(ch)}
                    className={cn(
                      "rounded-sm border px-3 py-1 text-[11px] font-medium capitalize cursor-pointer",
                      otpChannel === ch
                        ? "border-obsidian bg-obsidian text-stone-surface"
                        : "border-stone-line-strong text-ink-secondary"
                    )}
                  >
                    {ch}
                  </button>
                ))}
              </div>
              <div>
                <label className="text-[11px] font-medium uppercase tracking-[0.05em] text-ink-secondary">
                  {otpChannel === "email" ? "Email address" : "Mobile number"}
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={otpChannel === "email" ? "you@brand.com" : "+919876543210"}
                  className="mt-1 h-10 w-full rounded-sm border border-stone-line-strong bg-stone-surface px-3 text-sm focus:border-obsidian focus:outline-none"
                />
              </div>

              {!otpSent ? (
                <Button variant="primary" size="lg" onClick={requestOtp} disabled={loading} className="w-full">
                  Send 6-Digit OTP
                </Button>
              ) : (
                <div className="space-y-3">
                  {otpHint ? (
                    <div className="flex items-center gap-2 rounded-sm border border-[#e4cab8] bg-accent-bronze-soft px-3 py-2 font-mono text-[11px] text-accent-bronze">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Sandbox OTP (expires 5 min): <strong>{otpHint}</strong>
                    </div>
                  ) : null}
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    className="h-12 w-full rounded-sm border border-stone-line-strong bg-stone-canvas text-center font-mono text-xl tracking-[0.4em] focus:border-obsidian focus:outline-none"
                  />
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={verifyOtp}
                    disabled={loading || otpCode.length !== 6}
                    className="w-full"
                  >
                    Verify OTP &amp; Continue
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="my-5 flex items-center gap-3 text-[11px] text-ink-tertiary">
            <span className="h-px flex-1 bg-stone-line" />
            <span>or</span>
            <span className="h-px flex-1 bg-stone-line" />
          </div>

          <a
            href="/api/auth/oauth/google?demo=1"
            className="flex h-10 w-full items-center justify-center gap-2 rounded-sm border border-stone-line-strong bg-stone-surface text-xs font-medium text-obsidian hover:bg-stone-muted"
          >
            <Globe className="h-4 w-4" />
            Continue with Google OAuth
          </a>
        </Panel>

        <Panel className="p-6 lg:col-span-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-tertiary">
            RBAC Role Matrix · Sandbox Credentials
          </p>
          <h2 className="mt-1 text-base font-semibold tracking-[-0.015em]">
            One-click role testing
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-ink-secondary">
            Every account below authenticates through the real server-side scrypt password check
            and receives an HMAC-signed <span className="font-mono">HttpOnly</span> cookie. Zero
            tokens are stored in <span className="font-mono">localStorage</span>.
          </p>

          <div className="mt-4 space-y-2">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                disabled={loading}
                onClick={() => {
                  setIdentifier(acct.email);
                  setPassword(acct.password);
                  loginPassword(acct.email, acct.password, acct.redirect);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-sm border border-stone-line bg-stone-canvas px-3.5 py-2.5 text-left transition-colors hover:border-obsidian cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-obsidian">{acct.label}</p>
                  <p className="font-mono text-[11px] text-ink-tertiary truncate">{acct.email}</p>
                </div>
                <Badge tone="neutral" mono>
                  {acct.sub}
                </Badge>
              </button>
            ))}
          </div>
        </Panel>
      </main>
    </div>
  );
}
