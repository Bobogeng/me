export interface ParsedRollingMetric {
  numeric: number;
  decimals: number;
  minIntDigits: number;
  prefix: string;
  suffix: string;
  useGrouping: boolean;
}

const SINGLE_METRIC_RE = /^([^0-9+-]*)([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)([^0-9]*)$/;

/**
 * Parses a single numeric display metric such as "5", "26+", "3.95", "04", "12.5%",
 * "1,240", or "14 ms" into structured formatting parameters for @number-flow/react.
 * Returns null for non-numeric or multi-number strings (e.g., "ON", "2021 — 2026").
 */
export function parseRollingMetric(raw: string | number): ParsedRollingMetric | null {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return null;
    const rawStr = String(raw);
    const dotIdx = rawStr.indexOf(".");
    const decimals = dotIdx === -1 ? 0 : rawStr.length - dotIdx - 1;
    return {
      numeric: raw,
      decimals,
      minIntDigits: 1,
      prefix: "",
      suffix: "",
      useGrouping: Math.abs(raw) >= 1000,
    };
  }

  const trimmed = raw.trim();
  if (!trimmed) return null;

  const match = SINGLE_METRIC_RE.exec(trimmed);
  if (!match) return null;

  const [, prefix, numberToken, suffix] = match;
  const normalizedToken = numberToken.replace(/,/g, "");
  const numeric = Number.parseFloat(normalizedToken);
  if (!Number.isFinite(numeric)) return null;

  const unsigned = normalizedToken.replace(/^[+-]/, "");
  const [intPart, fracPart = ""] = unsigned.split(".");
  const hasLeadingZeroPad = intPart.length > 1 && intPart.startsWith("0");

  return {
    numeric,
    decimals: fracPart.length,
    minIntDigits: hasLeadingZeroPad ? intPart.length : 1,
    prefix,
    suffix,
    useGrouping: numberToken.includes(",") || Math.abs(numeric) >= 1000,
  };
}

/**
 * Formats a parsed metric using the exact en-US Intl rules used by NumberFlow
 * so SSR width reservation and accessible sr-only labels stay character-identical.
 */
export function formatRollingMetric(
  metric: ParsedRollingMetric,
  value: number = metric.numeric
): string {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumIntegerDigits: metric.minIntDigits,
    minimumFractionDigits: metric.decimals,
    maximumFractionDigits: metric.decimals,
    useGrouping: metric.useGrouping,
  }).format(value);

  return `${metric.prefix}${formatted}${metric.suffix}`;
}
