"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { RetroPanel } from "@/components/retro/retro-panel";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import { Link } from "@/i18n/navigation";
import type { AnalyticsSummary } from "@/lib/analytics/telemetry";
import { cn } from "@/lib/utils";

const WINDOW_OPTIONS = [7, 14, 30, 90] as const;

export function AnalyticsTab({
  analytics: initialAnalytics,
}: {
  analytics: AnalyticsSummary;
}): React.JSX.Element {
  const t = useTranslations("admin.analytics");
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(initialAnalytics);
  const [loadingWindow, setLoadingWindow] = useState<number | null>(null);
  const [barsReady, setBarsReady] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setBarsReady(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handleWindowChange = async (days: number): Promise<void> => {
    if (days === analytics.windowDays || loadingWindow !== null) return;
    setLoadingWindow(days);
    try {
      const res = await fetch(`/api/admin/analytics?days=${days}`);
      if (!res.ok) return;
      const data = (await res.json()) as { analytics?: AnalyticsSummary };
      if (data.analytics) setAnalytics(data.analytics);
    } finally {
      setLoadingWindow(null);
    }
  };

  const maxPv = Math.max(1, ...analytics.dailySeries.map((pt) => pt.pageviews));
  const seriesCount = analytics.dailySeries.length;

  return (
    <div className="space-y-6">
      {/* Window Selector + KPI Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground font-mono text-xs uppercase">
          {t("title")} · {t("windowLabel")}{" "}
          <span className="text-accent-orange">[{analytics.windowDays}D]</span>
        </p>
        <div
          role="group"
          aria-label="Analytics time range"
          className="border-border bg-surface-deep inline-flex border font-mono text-[11px]"
        >
          {WINDOW_OPTIONS.map((days) => {
            const active = analytics.windowDays === days;
            return (
              <button
                key={days}
                type="button"
                disabled={loadingWindow !== null}
                aria-pressed={active}
                onClick={() => void handleWindowChange(days)}
                className={cn(
                  "cursor-pointer px-3 py-1.5 uppercase transition-colors disabled:opacity-50",
                  active
                    ? "bg-accent-orange text-accent-orange-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {loadingWindow === days ? "…" : `${days}D`}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          {
            code: "AN-01",
            label: `${t("totalViews")} (${analytics.windowDays}d)`,
            val: analytics.totals.pageviews,
            suffix: undefined as string | undefined,
          },
          {
            code: "AN-02",
            label: `${t("cvDownloads")} (${analytics.windowDays}d)`,
            val: analytics.totals.cvDownloads,
            suffix: undefined as string | undefined,
          },
          {
            code: "AN-03",
            label: `${t("briefClicks")} (${analytics.windowDays}d)`,
            val: analytics.totals.inquiries,
            suffix: undefined as string | undefined,
          },
          {
            code: "AN-04",
            label: t("helpfulReactions"),
            val: analytics.totals.helpfulReactions,
            suffix: undefined as string | undefined,
          },
          {
            code: "AN-05",
            label: "CV + Brief Conv.",
            val: analytics.totals.conversionRatePct,
            suffix: "%",
          },
        ].map((kpi, idx) => (
          <div key={kpi.code} className="border-border bg-card border p-4">
            <p className="text-muted-foreground font-mono text-[10px] uppercase">{kpi.code}</p>
            <p className="font-display text-foreground mt-2 text-3xl font-semibold tabular-nums">
              <RetroRollingNumber
                value={kpi.val}
                suffix={kpi.suffix}
                delayMs={160 + idx * 85}
                durationMs={940}
                triggerOnView={false}
              />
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
            <span>TELEMETRY // LAST {seriesCount} DAYS PAGEVIEWS (COOKIE-FREE)</span>
          </>
        }
        headerRight={
          <Link href="/status" target="_blank" className="text-accent-orange hover:underline">
            LIVE /STATUS ↗
          </Link>
        }
        showVents={false}
      >
        <div className="overflow-x-auto p-5">
          <div
            className="grid h-44 min-w-[320px] items-end gap-1.5 pt-4 sm:gap-2"
            style={{ gridTemplateColumns: `repeat(${seriesCount}, minmax(0, 1fr))` }}
          >
            {analytics.dailySeries.map((pt, idx) => {
              const heightPct = Math.max(4, Math.round((pt.pageviews / maxPv) * 100));
              const showDayLabel = seriesCount <= 14 || idx % 2 === 0 || idx === seriesCount - 1;
              return (
                <div
                  key={pt.day}
                  title={`${pt.day}: ${pt.pageviews} views · ${pt.cvDownloads} CV · ${pt.inquiries} briefs`}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span className="text-muted-foreground font-mono text-[9px] tabular-nums">
                    {pt.pageviews > 0 && seriesCount <= 14 ? (
                      <RetroRollingNumber
                        value={pt.pageviews}
                        delayMs={180 + idx * 30}
                        durationMs={700}
                        triggerOnView={false}
                      />
                    ) : pt.pageviews > 0 ? (
                      pt.pageviews
                    ) : (
                      ""
                    )}
                  </span>
                  <div className="bg-surface-deep border-border flex h-full w-full items-end border p-0.5">
                    <div
                      className="bg-accent-orange w-full transition-[height] duration-700 ease-out motion-reduce:transition-none"
                      style={{
                        height: barsReady ? `${pt.pageviews > 0 ? heightPct : 3}%` : "3%",
                        transitionDelay: `${Math.min(idx * 20, 360)}ms`,
                        opacity: pt.pageviews > 0 ? 0.92 : 0.25,
                      }}
                    />
                  </div>
                  <span className="text-muted-foreground h-3 font-mono text-[9px] tabular-nums">
                    {showDayLabel ? pt.day.slice(8) : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </RetroPanel>

      {/* Top Content + Audience Dimensions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <RetroPanel
          chamfer="sm"
          headerLeft={
            <>
              <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
              <span>
                {t("topProjectsHeading")} ({analytics.windowDays}D)
              </span>
            </>
          }
          showVents={false}
        >
          {analytics.topProjects.length === 0 ? (
            <p className="text-muted-foreground p-5 font-mono text-xs">{t("noData")}</p>
          ) : (
            <ul className="divide-border divide-y font-mono text-xs">
              {analytics.topProjects.map((row, idx) => (
                <li key={row.path} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-foreground truncate">{row.path}</span>
                  <span className="text-accent-orange shrink-0 tabular-nums">
                    <RetroRollingNumber
                      value={row.count}
                      align="right"
                      delayMs={80 + idx * 55}
                      durationMs={760}
                    />
                  </span>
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
              <span>
                {t("topNotesHeading")} ({analytics.windowDays}D)
              </span>
            </>
          }
          showVents={false}
        >
          {analytics.topNotes.length === 0 ? (
            <p className="text-muted-foreground p-5 font-mono text-xs">{t("noData")}</p>
          ) : (
            <ul className="divide-border divide-y font-mono text-xs">
              {analytics.topNotes.map((row, idx) => (
                <li key={row.path} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-foreground truncate">{row.path}</span>
                  <span className="text-accent-orange shrink-0 tabular-nums">
                    <RetroRollingNumber
                      value={row.count}
                      align="right"
                      delayMs={80 + idx * 55}
                      durationMs={760}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </RetroPanel>

        <RetroPanel
          chamfer="sm"
          headerLeft={
            <>
              <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
              <span>
                {t("topReferrers")} ({analytics.windowDays}D)
              </span>
            </>
          }
          showVents={false}
        >
          {analytics.topReferrers.length === 0 ? (
            <p className="text-muted-foreground p-5 font-mono text-xs">
              External referrer hostnames appear here once visitors arrive from GitHub, LinkedIn, or
              search engines (zero PII stored).
            </p>
          ) : (
            <ul className="divide-border divide-y font-mono text-xs">
              {analytics.topReferrers.map((row, idx) => (
                <li key={row.value} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-foreground truncate">{row.value}</span>
                  <span className="text-accent-orange shrink-0 tabular-nums">
                    <RetroRollingNumber
                      value={row.count}
                      align="right"
                      delayMs={80 + idx * 55}
                      durationMs={760}
                    />
                  </span>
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
              <span>
                {t("topCountries")} ({analytics.windowDays}D)
              </span>
            </>
          }
          showVents={false}
        >
          {analytics.topCountries.length === 0 ? (
            <p className="text-muted-foreground p-5 font-mono text-xs">
              Aggregated ISO country counts populate automatically from Cloudflare&apos;s edge
              header without storing IP addresses.
            </p>
          ) : (
            <ul className="divide-border divide-y font-mono text-xs">
              {analytics.topCountries.map((row, idx) => (
                <li key={row.value} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="text-foreground font-semibold">{row.value}</span>
                  <span className="text-accent-orange shrink-0 tabular-nums">
                    <RetroRollingNumber
                      value={row.count}
                      align="right"
                      delayMs={80 + idx * 55}
                      durationMs={760}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </RetroPanel>
      </div>
      {/* Notes Subscribers Growth & Locale Split */}
      <RetroPanel
        chamfer="sm"
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>{t("subscribersPanelTitle")}</span>
          </>
        }
        headerRight={
          <Link href="/admin/subscribers" className="text-accent-orange hover:underline">
            {t("manageSubscribers")} ↗
          </Link>
        }
        showVents={false}
      >
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="border-border bg-surface-deep/65 border p-3">
              <p className="text-muted-foreground font-mono text-[10px] uppercase">SUB-01</p>
              <p className="font-display text-status-positive mt-1 text-2xl font-semibold tabular-nums">
                <RetroRollingNumber
                  value={analytics.subscribers.confirmed}
                  delayMs={120}
                  triggerOnView={false}
                />
              </p>
              <p className="text-text-secondary mt-0.5 font-mono text-[11px]">
                {t("subConfirmed")}
              </p>
            </div>
            <div className="border-border bg-surface-deep/65 border p-3">
              <p className="text-muted-foreground font-mono text-[10px] uppercase">SUB-02</p>
              <p className="font-display text-accent-orange mt-1 text-2xl font-semibold tabular-nums">
                <RetroRollingNumber
                  value={analytics.subscribers.pending}
                  delayMs={180}
                  triggerOnView={false}
                />
              </p>
              <p className="text-text-secondary mt-0.5 font-mono text-[11px]">{t("subPending")}</p>
            </div>
            <div className="border-border bg-surface-deep/65 border p-3">
              <p className="text-muted-foreground font-mono text-[10px] uppercase">SUB-03</p>
              <p className="font-display text-foreground mt-1 text-2xl font-semibold tabular-nums">
                <RetroRollingNumber
                  value={analytics.subscribers.newConfirmedWindow}
                  delayMs={240}
                  triggerOnView={false}
                />
              </p>
              <p className="text-text-secondary mt-0.5 font-mono text-[11px]">
                {t("subNewWindow", { days: analytics.windowDays })}
              </p>
            </div>
            <div className="border-border bg-surface-deep/65 border p-3">
              <p className="text-muted-foreground font-mono text-[10px] uppercase">SUB-04</p>
              <p className="font-display text-muted-foreground mt-1 text-2xl font-semibold tabular-nums">
                <RetroRollingNumber
                  value={analytics.subscribers.unsubscribed}
                  delayMs={300}
                  triggerOnView={false}
                />
              </p>
              <p className="text-text-secondary mt-0.5 font-mono text-[11px]">
                {t("subUnsubscribed")}
              </p>
            </div>
          </div>

          {analytics.subscribers.confirmed > 0 ? (
            <div className="border-border bg-surface-deep/45 space-y-2 border p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tabular-nums">
                <span className="text-muted-foreground">{t("subLocaleSplit")}</span>
                <span className="text-foreground">
                  EN {analytics.subscribers.enCount} · ID {analytics.subscribers.idCount}
                </span>
              </div>
              <div className="border-border bg-background flex h-2.5 w-full overflow-hidden border">
                <div
                  className="bg-accent-orange h-full transition-all duration-500"
                  style={{
                    width: `${Math.round(
                      (analytics.subscribers.enCount /
                        Math.max(1, analytics.subscribers.confirmed)) *
                        100
                    )}%`,
                  }}
                />
                <div
                  className="bg-status-positive h-full transition-all duration-500"
                  style={{
                    width: `${Math.round(
                      (analytics.subscribers.idCount /
                        Math.max(1, analytics.subscribers.confirmed)) *
                        100
                    )}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground font-mono text-xs">{t("subEmptyHint")}</p>
          )}
        </div>
      </RetroPanel>

      {/* Most Helpful Notes Ranking */}
      <RetroPanel
        chamfer="sm"
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
            <span>{t("mostHelpfulNotes")}</span>
          </>
        }
        headerRight={
          <span className="text-muted-foreground font-mono text-[10px]">
            {analytics.totals.helpfulReactions} TOTAL VOTES
          </span>
        }
        showVents={false}
      >
        {analytics.topHelpfulNotes.length === 0 ? (
          <p className="text-muted-foreground p-5 font-mono text-xs">{t("noReactionsYet")}</p>
        ) : (
          <ul className="divide-border divide-y font-mono text-xs">
            {analytics.topHelpfulNotes.map((row, idx) => (
              <li
                key={row.slug}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
              >
                <Link
                  href={`/notes/${row.slug}`}
                  target="_blank"
                  className="text-foreground hover:text-accent-orange truncate transition-colors"
                >
                  /notes/{row.slug}
                </Link>
                <div className="flex shrink-0 items-center gap-4 tabular-nums">
                  <span className="text-muted-foreground text-[11px]">
                    {row.views} {t("viewsShort")}
                  </span>
                  <span className="text-status-positive font-semibold">
                    ▲{" "}
                    <RetroRollingNumber
                      value={row.reactions}
                      align="right"
                      delayMs={80 + idx * 55}
                      durationMs={760}
                    />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </RetroPanel>
    </div>
  );
}
