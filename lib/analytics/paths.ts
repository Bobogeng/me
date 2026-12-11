const ALLOWED_EXACT_PATHS = new Set([
  "/",
  "/notes",
  "/resume",
  "/uses",
  "/status",
  "/api/cv",
  "/api/contact",
  "/rss.xml",
]);

const ALLOWED_DYNAMIC_RE = /^\/(?:projects|notes)\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Normalizes and strictly allowlists public paths so arbitrary junk or admin
 * routes never enter first-party aggregated counters.
 */
export function normalizeAnalyticsPath(raw: string): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().split("?")[0]?.split("#")[0] ?? "";
  if (!trimmed || trimmed.length > 120 || !trimmed.startsWith("/")) return null;
  const strippedLocale = trimmed.replace(/^\/(?:en|id)(?=\/|$)/, "") || "/";
  const normalized = strippedLocale.length > 1 ? strippedLocale.replace(/\/+$/, "") : "/";
  if (ALLOWED_EXACT_PATHS.has(normalized)) return normalized;
  if (ALLOWED_DYNAMIC_RE.test(normalized)) return normalized;
  return null;
}

export function isAutomatedUserAgent(userAgent: string): boolean {
  if (!userAgent) return false;
  return /bot|crawl|spider|slurp|lighthouse|headless|curl|wget|python-requests|go-http-client|uptime|kuma|pingdom/i.test(
    userAgent
  );
}
