import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { getStore } from "@/lib/store";
import { maskIdentifier } from "@/modules/auth/crypto";
import { formatMoney } from "@/lib/utils";

const itemSchema = z.object({
  sku: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  priceMinorUnits: z.number().int().min(0),
  size: z.string().default("M"),
  color: z.string().default("Default"),
  thumbnailUrl: z.string().default("/demo/baseline-shopper.jpg"),
  clickedAt: z.string().optional(),
});

const createLookbookSchema = z.object({
  sessionId: z.string().nullable().optional().default(null),
  sceneSlug: z.string().min(2),
  email: z.string().email().or(z.literal("")).optional().default(""),
  phone: z.string().max(24).optional().default(""),
  preferredFormat: z.enum(["pdf", "jpeg", "both"]).default("both"),
  deliveryChannel: z.enum(["whatsapp", "email", "both"]).default("both"),
  snapshotDataUrl: z.string().max(3_500_000).nullable().optional().default(null),
  items: z.array(itemSchema).min(1).max(40),
});

export async function POST(request: NextRequest) {
  const parsed = createLookbookSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid lookbook payload.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const store = getStore();
  const scene = store.scenes.find((s) => s.slug === parsed.data.sceneSlug);
  const tenant = scene ? store.tenants.find((t) => t.id === scene.tenantId) : store.tenants[0];
  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || request.nextUrl.origin;

  const id = `lb-${crypto.randomUUID().slice(0, 8)}`;
  const lookbookUrl = `${origin}/lookbooks/${id}`;
  const now = new Date().toISOString();

  const totalMinor = parsed.data.items.reduce((sum, i) => sum + i.priceMinorUnits, 0);
  const summaryLines = parsed.data.items.map(
    (it, idx) =>
      `${idx + 1}. ${it.title} (${it.sku}, ${it.size}) — ${formatMoney(it.priceMinorUnits)}`
  );
  const messageText = [
    `Your ${tenant?.name || "Vetra"} Virtual Try-On Lookbook`,
    `Format: ${parsed.data.preferredFormat.toUpperCase()}`,
    "",
    ...summaryLines,
    "",
    `Total Value: ${formatMoney(totalMinor)}`,
    `Open / Download PDF & High-Res JPEG: ${lookbookUrl}`,
  ].join("\n");

  const phoneDigits = parsed.data.phone.replace(/\D/g, "");
  const wantsWhatsapp =
    parsed.data.deliveryChannel === "whatsapp" || parsed.data.deliveryChannel === "both";
  const wantsEmail =
    parsed.data.deliveryChannel === "email" || parsed.data.deliveryChannel === "both";

  const whatsappUrl =
    wantsWhatsapp && phoneDigits.length >= 8
      ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(messageText)}`
      : null;

  const mailtoUrl =
    wantsEmail && parsed.data.email
      ? `mailto:${encodeURIComponent(parsed.data.email)}?subject=${encodeURIComponent(
          `${tenant?.name || "Vetra"} Try-On Session Lookbook`
        )}&body=${encodeURIComponent(messageText)}`
      : null;

  // Optional real Resend email delivery when RESEND_API_KEY is configured in Vercel
  let emailStatus: "skipped" | "queued_sandbox" | "sent" = wantsEmail && parsed.data.email ? "queued_sandbox" : "skipped";
  if (wantsEmail && parsed.data.email && process.env.RESEND_API_KEY) {
    try {
      const fromAddr = process.env.EMAIL_FROM || "Vetra <onboarding@resend.dev>";
      const mailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [parsed.data.email],
          subject: `Your ${tenant?.name || "Vetra"} Try-On Session Lookbook`,
          text: messageText,
        }),
      });
      if (mailRes.ok) emailStatus = "sent";
    } catch {
      emailStatus = "queued_sandbox";
    }
  }

  // Optional real WhatsApp Cloud API delivery when credentials are configured
  let whatsappStatus: "skipped" | "link_ready" | "sent" = wantsWhatsapp && phoneDigits.length >= 8 ? "link_ready" : "skipped";
  if (
    wantsWhatsapp &&
    phoneDigits.length >= 8 &&
    process.env.WHATSAPP_CLOUD_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID
  ) {
    try {
      const waRes = await fetch(
        `https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.WHATSAPP_CLOUD_TOKEN}`,
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: phoneDigits,
            type: "text",
            text: { body: messageText },
          }),
        }
      );
      if (waRes.ok) whatsappStatus = "sent";
    } catch {
      whatsappStatus = "link_ready";
    }
  }

  const record = {
    id,
    sessionId: parsed.data.sessionId ?? null,
    tenantId: tenant?.id ?? store.tenants[0].id,
    brandName: tenant?.name ?? "Vetra Store",
    sceneSlug: parsed.data.sceneSlug,
    sceneTitle: scene?.title ?? "Try-On Session",
    recipientEmailMasked: parsed.data.email ? maskIdentifier(parsed.data.email) : "",
    recipientPhoneMasked: parsed.data.phone ? maskIdentifier(parsed.data.phone) : "",
    preferredFormat: parsed.data.preferredFormat,
    deliveryChannel: parsed.data.deliveryChannel,
    items: parsed.data.items.map((it) => ({
      ...it,
      category: it.category as never,
      clickedAt: it.clickedAt || now,
    })),
    snapshotDataUrl: parsed.data.snapshotDataUrl,
    deliveryStatus:
      emailStatus === "sent" || whatsappStatus === "sent"
        ? ("sent" as const)
        : ("queued_sandbox" as const),
    emailStatus,
    whatsappStatus,
    whatsappUrl,
    mailtoUrl,
    createdAt: now,
  };

  store.lookbooks.unshift(record);
  logger.info("Session lookbook saved", {
    lookbookId: id,
    itemCount: record.items.length,
    emailStatus,
    whatsappStatus,
  });

  return NextResponse.json(
    {
      lookbook: record,
      lookbookUrl,
    },
    { status: 201 }
  );
}
