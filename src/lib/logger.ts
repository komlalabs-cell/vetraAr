type LogLevel = "debug" | "info" | "warn" | "error";

const REDACTED_KEYS = new Set([
  "password",
  "passwordhash",
  "password_hash",
  "otp",
  "otphash",
  "otp_hash",
  "authorization",
  "cookie",
  "set-cookie",
  "token",
  "secret",
  "sessionsecret",
  "apikey",
  "api_key",
  "delivery_otp",
]);

const EMAIL_RE = /([a-zA-Z0-9._%+-])[a-zA-Z0-9._%+-]*(@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
const PHONE_RE = /\+?\d[\d\s-]{6,}\d/g;

function scrubString(value: string): string {
  return value
    .replace(EMAIL_RE, "$1***$2")
    .replace(PHONE_RE, (match) => {
      const digits = match.replace(/\D/g, "");
      if (digits.length < 7) return match;
      return `***${digits.slice(-4)}`;
    });
}

export function scrubPii(input: unknown, depth = 0): unknown {
  if (depth > 5) return "[TRUNCATED]";
  if (typeof input === "string") return scrubString(input);
  if (input === null || input === undefined) return input;
  if (typeof input !== "object") return input;
  if (Array.isArray(input)) return input.map((item) => scrubPii(item, depth + 1));

  const output: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(k.toLowerCase())) {
      output[k] = "[REDACTED]";
    } else {
      output[k] = scrubPii(v, depth + 1);
    }
  }
  return output;
}

function emit(level: LogLevel, message: string, context?: Record<string, unknown>) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    service: "vetra",
    msg: scrubString(message),
    ...(context ? { ctx: scrubPii(context) } : {}),
  };
  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (msg: string, ctx?: Record<string, unknown>) => emit("debug", msg, ctx),
  info: (msg: string, ctx?: Record<string, unknown>) => emit("info", msg, ctx),
  warn: (msg: string, ctx?: Record<string, unknown>) => emit("warn", msg, ctx),
  error: (msg: string, ctx?: Record<string, unknown>) => emit("error", msg, ctx),
};
