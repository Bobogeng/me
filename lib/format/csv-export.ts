/**
 * RFC 4180 CSV encoder with spreadsheet formula-injection protection
 * (prefixes leading =, +, -, @, tab, CR with a single quote).
 */

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

export function escapeCsvCell(raw: unknown): string {
  const str = raw === null || raw === undefined ? "" : String(raw);
  const safe = FORMULA_PREFIX_RE.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvDocument<T extends Record<string, unknown>>(
  columns: readonly { key: keyof T; header: string }[],
  rows: readonly T[]
): string {
  const headerLine = columns.map((col) => escapeCsvCell(col.header)).join(",");
  const dataLines = rows.map((row) => columns.map((col) => escapeCsvCell(row[col.key])).join(","));
  return [headerLine, ...dataLines].join("\r\n") + "\r\n";
}
