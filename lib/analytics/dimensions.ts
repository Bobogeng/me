/**
 * Pure privacy-preserving dimension normalizers for cookie-free telemetry.
 * Zero PII, zero IPs, zero full query-string URLs are ever stored.
 */

const SELF_HOSTS = new Set(["bobogeng.com", "www.bobogeng.com", "localhost", "127.0.0.1"]);
const ISO_COUNTRY_RE = /^[A-Z]{2}$/;

export function normalizeCountryCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  if (!ISO_COUNTRY_RE.test(code)) return null;
  // Cloudflare uses XX (unknown) and T1 (Tor)
  if (code === "XX") return null;
  return code;
}

export function normalizeReferrerHost(rawReferrer: string | null | undefined): string | null {
  if (!rawReferrer) return null;
  const trimmed = rawReferrer.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!host || SELF_HOSTS.has(host) || host.endsWith(".bobogeng.com")) return null;
    if (host.length > 100) return host.slice(0, 100);
    return host;
  } catch {
    return null;
  }
}
