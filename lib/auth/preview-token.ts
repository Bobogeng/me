import { createHmac, timingSafeEqual } from "node:crypto";

const DEFAULT_TTL_SECONDS = 72 * 60 * 60; // 72 hours
const MIN_TTL_SECONDS = 5 * 60;
const MAX_TTL_SECONDS = 7 * 24 * 60 * 60;

interface PreviewTokenPayload {
  /** Note slug bound to this signed token */
  s: string;
  /** Expiry unix timestamp (seconds) */
  e: number;
}

function getPreviewSigningSecret(overrideSecret?: string): string {
  if (overrideSecret) return overrideSecret;
  return (
    process.env.PREVIEW_TOKEN_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    "bobogeng-local-preview-signing-key"
  );
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(`draft-preview:v1:${encodedPayload}`)
    .digest("base64url");
}

export function createDraftPreviewToken(
  slug: string,
  options?: { ttlSeconds?: number; nowMs?: number; secret?: string }
): { token: string; expiresAt: string } {
  const cleanSlug = slug.trim().toLowerCase();
  const ttl = Math.min(
    MAX_TTL_SECONDS,
    Math.max(MIN_TTL_SECONDS, Math.floor(options?.ttlSeconds ?? DEFAULT_TTL_SECONDS))
  );
  const nowSec = Math.floor((options?.nowMs ?? Date.now()) / 1000);
  const exp = nowSec + ttl;

  const payload: PreviewTokenPayload = { s: cleanSlug, e: exp };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded, getPreviewSigningSecret(options?.secret));

  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

export function verifyDraftPreviewToken(
  token: string,
  expectedSlug: string,
  options?: { nowMs?: number; secret?: string }
): { valid: boolean; expiresAt?: string } {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return { valid: false };

  const expectedSig = signPayload(encoded, getPreviewSigningSecret(options?.secret));
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { valid: false };
  }

  let parsed: PreviewTokenPayload;
  try {
    const raw = Buffer.from(encoded, "base64url").toString("utf8");
    parsed = JSON.parse(raw) as PreviewTokenPayload;
  } catch {
    return { valid: false };
  }

  if (typeof parsed.s !== "string" || typeof parsed.e !== "number" || !Number.isFinite(parsed.e)) {
    return { valid: false };
  }

  if (parsed.s !== expectedSlug.trim().toLowerCase()) {
    return { valid: false };
  }

  const nowSec = Math.floor((options?.nowMs ?? Date.now()) / 1000);
  if (parsed.e <= nowSec) {
    return { valid: false };
  }

  return {
    valid: true,
    expiresAt: new Date(parsed.e * 1000).toISOString(),
  };
}
