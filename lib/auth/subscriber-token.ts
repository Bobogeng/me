import { createHmac, timingSafeEqual } from "node:crypto";

const CONFIRM_DEFAULT_TTL_SECONDS = 72 * 60 * 60; // 72 hours

export type SubscriberTokenPurpose = "confirm" | "unsubscribe";

interface SubscriberTokenPayload {
  /** Normalized lowercase email */
  m: string;
  /** Token purpose */
  p: SubscriberTokenPurpose;
  /** Subscriber locale */
  l: "en" | "id";
  /** Unix expiry timestamp in seconds, or 0 for non-expiring unsubscribe links */
  e: number;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeSubscriberEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidSubscriberEmail(raw: string): boolean {
  const email = normalizeSubscriberEmail(raw);
  return email.length >= 5 && email.length <= 160 && EMAIL_RE.test(email);
}

function getSubscriberSigningSecret(overrideSecret?: string): string {
  if (overrideSecret) return overrideSecret;
  return (
    process.env.SUBSCRIBER_TOKEN_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    "bobogeng-local-subscriber-signing-key"
  );
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(`note-subscriber:v1:${encodedPayload}`)
    .digest("base64url");
}

export function createSubscriberToken(
  email: string,
  purpose: SubscriberTokenPurpose,
  locale: "en" | "id" = "en",
  options?: { ttlSeconds?: number; nowMs?: number; secret?: string }
): { token: string; expiresAt: string | null } {
  const cleanEmail = normalizeSubscriberEmail(email);
  const nowSec = Math.floor((options?.nowMs ?? Date.now()) / 1000);
  const exp =
    purpose === "unsubscribe"
      ? 0
      : nowSec + Math.max(60, Math.floor(options?.ttlSeconds ?? CONFIRM_DEFAULT_TTL_SECONDS));

  const payload: SubscriberTokenPayload = {
    m: cleanEmail,
    p: purpose,
    l: locale === "id" ? "id" : "en",
    e: exp,
  };

  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded, getSubscriberSigningSecret(options?.secret));

  return {
    token: `${encoded}.${sig}`,
    expiresAt: exp > 0 ? new Date(exp * 1000).toISOString() : null,
  };
}

export function verifySubscriberToken(
  token: string,
  expectedPurpose: SubscriberTokenPurpose,
  options?: { nowMs?: number; secret?: string }
): { valid: boolean; email?: string; locale?: "en" | "id" } {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return { valid: false };

  const expectedSig = signPayload(encoded, getSubscriberSigningSecret(options?.secret));
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { valid: false };
  }

  let parsed: SubscriberTokenPayload;
  try {
    const raw = Buffer.from(encoded, "base64url").toString("utf8");
    parsed = JSON.parse(raw) as SubscriberTokenPayload;
  } catch {
    return { valid: false };
  }

  if (
    typeof parsed.m !== "string" ||
    !isValidSubscriberEmail(parsed.m) ||
    parsed.p !== expectedPurpose ||
    (parsed.l !== "en" && parsed.l !== "id") ||
    typeof parsed.e !== "number" ||
    !Number.isFinite(parsed.e)
  ) {
    return { valid: false };
  }

  if (expectedPurpose === "confirm") {
    const nowSec = Math.floor((options?.nowMs ?? Date.now()) / 1000);
    if (parsed.e <= nowSec) {
      return { valid: false };
    }
  }

  return {
    valid: true,
    email: parsed.m,
    locale: parsed.l,
  };
}
