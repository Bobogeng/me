import type { CSSProperties } from "react";
import { RetroPanel } from "@/components/retro/retro-panel";
import { cn } from "@/lib/utils";

export interface RetroSpecRow {
  label: string;
  value: string;
  code?: string;
}

interface RetroSpecTableProps {
  /** Top bezel title code, e.g. "SPEC-01 // PROFILE MATRIX" */
  title: string;
  /** Accessible caption / aria-label */
  caption: string;
  keyHeader?: string;
  valueHeader?: string;
  rowsSuffix?: string;
  rows: readonly RetroSpecRow[];
  className?: string;
}

/**
 * Industrial hardware specification table framed inside a chamfered RetroPanel.
 * Renders a semantic HTML <table> with indexed monochrome rows, vertical column
 * hairlines, subtle row alternation, and #FF6600 hover telemetry rails.
 */
export function RetroSpecTable({
  title,
  caption,
  keyHeader = "PARAMETER",
  valueHeader = "SPECIFICATION",
  rowsSuffix = "ROWS",
  rows,
  className,
}: RetroSpecTableProps): React.JSX.Element {
  return (
    <RetroPanel
      chamfer="md"
      headerLeft={
        <>
          <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
          <span className="text-foreground/90 truncate">{title}</span>
        </>
      }
      headerRight={
        <span className="text-muted-foreground">
          [{String(rows.length).padStart(2, "0")} {rowsSuffix}]
        </span>
      }
      footerRule
      className={className}
    >
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-border bg-surface-deep/75 text-muted-foreground border-b font-mono text-[10px] tracking-[0.08em] uppercase">
              <th
                scope="col"
                className="border-border w-11 border-r px-3 py-2 text-center font-normal"
              >
                NO.
              </th>
              <th
                scope="col"
                className="border-border w-[132px] border-r px-3.5 py-2 font-normal sm:w-[152px]"
              >
                {keyHeader}
              </th>
              <th scope="col" className="px-4 py-2 font-normal">
                {valueHeader}
              </th>
            </tr>
          </thead>

          <tbody className="divide-border divide-y">
            {rows.map((row, idx) => (
              <tr
                key={row.label}
                style={{ "--row-idx": idx } as CSSProperties}
                className={cn(
                  "ledger-row group/row hover:bg-surface-raised/65 transition-colors duration-150",
                  idx % 2 === 1 ? "bg-surface-deep/40" : "bg-transparent"
                )}
              >
                <td className="border-border text-muted-foreground group-hover/row:text-accent-orange relative border-r px-3 py-3 text-center font-mono text-[11px] tabular-nums transition-colors duration-150">
                  <span
                    aria-hidden="true"
                    className="bg-accent-orange absolute inset-y-0 left-0 w-0.5 opacity-0 transition-opacity duration-150 group-hover/row:opacity-100"
                  />
                  {row.code ?? String(idx + 1).padStart(2, "0")}
                </td>
                <th
                  scope="row"
                  className="border-border text-text-secondary border-r px-3.5 py-3 align-top font-mono text-xs font-normal whitespace-nowrap"
                >
                  {row.label}
                </th>
                <td className="text-foreground px-4 py-3 align-top text-sm leading-6 font-medium">
                  {row.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </RetroPanel>
  );
}
