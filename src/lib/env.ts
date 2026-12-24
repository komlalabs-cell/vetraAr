import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().optional().default(""),
  SESSION_SECRET: z.string().min(16).optional(),
  OTP_PEPPER: z.string().min(8).optional(),
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  TRYON_PROVIDER: z.enum(["mock", "photo_vton", "realtime_stream"]).default("mock"),
  VTON_API_URL: z.string().optional().default(""),
  VTON_API_KEY: z.string().optional().default(""),
  RAZORPAY_KEY_ID: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
  STRIPE_SECRET_KEY: z.string().optional().default(""),
  STORAGE_BUCKET: z.string().default("vetra-media"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    return {
      NODE_ENV: "development",
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      DATABASE_URL: "",
      TRYON_PROVIDER: "mock",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
      VTON_API_URL: "",
      VTON_API_KEY: "",
      RAZORPAY_KEY_ID: "",
      RAZORPAY_KEY_SECRET: "",
      STRIPE_SECRET_KEY: "",
      STORAGE_BUCKET: "vetra-media",
      LOG_LEVEL: "info",
    };
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function getSessionSecret(): string {
  return process.env.SESSION_SECRET || "vetra-dev-sandbox-session-secret-change-in-prod-32b";
}

export function getOtpPepper(): string {
  return process.env.OTP_PEPPER || "vetra-dev-sandbox-otp-pepper-change-in-prod";
}

export function getPersistenceMode(): "LIVE_DB" | "DEMO_SANDBOX" {
  return process.env.DATABASE_URL ? "LIVE_DB" : "DEMO_SANDBOX";
}
