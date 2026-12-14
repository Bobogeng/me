export const DEFAULT_REVISION_RETENTION_DAYS = 90;
export const MIN_REVISION_RETENTION_DAYS = 30;
export const MAX_REVISION_RETENTION_DAYS = 365;
export const DEFAULT_MIN_REVISIONS_PER_ENTITY = 5;

export function parseRetentionDays(raw: unknown): number {
  const parsed =
    typeof raw === "number"
      ? Math.floor(raw)
      : typeof raw === "string"
        ? Number.parseInt(raw.trim(), 10)
        : Number.NaN;
  if (!Number.isFinite(parsed)) return DEFAULT_REVISION_RETENTION_DAYS;
  return Math.min(MAX_REVISION_RETENTION_DAYS, Math.max(MIN_REVISION_RETENTION_DAYS, parsed));
}
