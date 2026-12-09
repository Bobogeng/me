"use client";

import Link from "next/link";
import { RetroPanel } from "@/components/retro/retro-panel";
import type { AnalyticsSummary } from "@/lib/analytics/telemetry";

export function AnalyticsTab({ analytics }: { analytics: AnalyticsSummary }): React.JSX.Element {
  const maxPv = Math.max(1, ...analytics.dailySeries.map((pt) => pt.pageviews));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            code: "AN-01",
            label: `Pageviews (${analytics.windowDays}d)`,
            val: String(analytics.totals.pageviews),
          },
          {
            code: "AN-02",
            label: `CV Downloads (${analytics.windowDays}d)`,
            val: String(analytics.totals.cvDownloads),
          },
          {
            code: "AN-03",
            label: `Brief Submissions (${analytics.windowDays}d)`,
            val: String(analytics.totals.inquiries),
          },
          {
            code: "AN-04",
            label: "CV + Brief Conv.",
            val: `${analytics.totals.conversionRatePct}%`,
          },
        ].map((kpi) => (
          <div key={kpi.code} className="border-border bg-card border p-4">
            <p className="text-muted-foreground font-mono text-[10px] uppercase">{kpi.code}</p>
            <p className="font-display text-foreground mt-2 text-3xl font-semibold tabular-nums">
              {kpi.val}
            </p>
            <p className="text-text-secondary mt-1 font-mono text-xs">{kpi.label}</p>
          </div>
        ))}
      </div>

      <RetroPanel
        chamfer="sm"
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>TELEMETRY {"// 14-DAY PAGEVIEWS (COOKIE-FREE)"}</span>
          </>
        }
        headerRight={
          <Link href="/status" target="_blank" className="text-accent-orange hover:underline">
            LIVE /STATUS ↗
          </Link>
        }
        showVents={false}
      >
        <div className="p-5">
          <div className="grid h-44 grid-cols-14 items-end gap-2 pt-4">
            {analytics.dailySeries.map((pt) => {
              const heightPct = Math.max(4, Math.round((pt.pageviews / maxPv) * 100));
              return (
                <div
                  key={pt.day}
                  title={`${pt.day}: ${pt.pageviews} views · ${pt.cvDownloads} CV · ${pt.inquiries} briefs`}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span className="text-muted-foreground font-mono text-[9.5px] tabular-nums">
                    {pt.pageviews > 0 ? pt.pageviews : ""}
                  </span>
                  <div className="bg-surface-deep border-border flex h-full w-full items-end border p-0.5">
                    <div
                      className="bg-accent-orange w-full transition-all"
                      style={{
                        height: `${pt.pageviews > 0 ? heightPct : 3}%`,
                        opacity: pt.pageviews > 0 ? 0.92 : 0.25,
                      }}
                    />
                  </div>
                  <span className="text-muted-foreground font-mono text-[9.5px] tabular-nums">
                    {pt.day.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </RetroPanel>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <RetroPanel
          chamfer="sm"
          headerLeft={
            <>
              <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
              <span>TOP PROJECTS ({analytics.windowDays}D)</span>
            </>
          }
          showVents={false}
        >
          {analytics.topProjects.length === 0 ? (
            <p className="text-muted-foreground p-5 font-mono text-xs">
              No project pageviews logged in this window yet.
            </p>
          ) : (
            <ul className="divide-border divide-y font-mono text-xs">
              {analytics.topProjects.map((row) => (
                <li key={row.path} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-foreground truncate">{row.path}</span>
                  <span className="text-accent-orange shrink-0 tabular-nums">{row.count}</span>
                </li>
              ))}
            </ul>
          )}
        </RetroPanel>

        <RetroPanel
          chamfer="sm"
          headerLeft={
            <>
              <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
              <span>TOP ENGINEERING NOTES ({analytics.windowDays}D)</span>
            </>
          }
          showVents={false}
        >
          {analytics.topNotes.length === 0 ? (
            <p className="text-muted-foreground p-5 font-mono text-xs">
              No note pageviews logged in this window yet.
            </p>
          ) : (
            <ul className="divide-border divide-y font-mono text-xs">
              {analytics.topNotes.map((row) => (
                <li key={row.path} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-foreground truncate">{row.path}</span>
                  <span className="text-accent-orange shrink-0 tabular-nums">{row.count}</span>
                </li>
              ))}
            </ul>
          )}
        </RetroPanel>
      </div>
    </div>
  );
}
