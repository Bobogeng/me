import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { RetroPanel } from "@/components/retro/retro-panel";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import { SectionFrame } from "@/components/retro/section-frame";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import {
  buildBreadcrumbJsonLd,
  buildLocaleAlternates,
  localizePath,
  serializeJsonLd,
  SITE_NAME,
} from "@/lib/seo";
import { collectSystemStatus } from "@/lib/status/health";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = hasLocale(routing.locales, rawLocale) ? rawLocale : routing.defaultLocale;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "portfolio.status" });
  const title = t("metaTitle");
  const description = t("metaDescription");

  return {
    title,
    description,
    alternates: buildLocaleAlternates(locale, "/status"),
    openGraph: {
      title: `${title} — ${SITE_NAME}`,
      description,
      url: localizePath(locale, "/status"),
      siteName: SITE_NAME,
      locale: locale === "id" ? "id_ID" : "en_US",
      alternateLocale: locale === "id" ? ["en_US"] : ["id_ID"],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — ${SITE_NAME}`,
      description,
    },
  };
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function StatusBadge({ status, label }: { status: string; label: string }): React.JSX.Element {
  const isOk = status === "operational";
  const isWarn =
    status === "fallback" ||
    status === "unverified" ||
    status === "unconfigured" ||
    status === "standby";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10.5px] uppercase",
        isOk
          ? "border-status-positive/45 bg-status-positive/10 text-status-positive"
          : isWarn
            ? "border-accent-orange/45 bg-accent-orange/10 text-accent-orange"
            : "border-destructive/50 bg-destructive/10 text-destructive"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 shrink-0",
          isOk ? "bg-status-positive" : isWarn ? "bg-accent-orange" : "bg-destructive"
        )}
      />
      <span>{label}</span>
    </span>
  );
}

export default async function StatusPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<React.JSX.Element> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [report, t] = await Promise.all([
    collectSystemStatus(),
    getTranslations({ locale, namespace: "portfolio.status" }),
  ]);
  const checkedDisplay = new Date(report.checkedAt).toISOString().replace("T", " ").slice(0, 19);

  const statusLabel = (raw: string): string => {
    switch (raw) {
      case "operational":
        return t("badgeOperational");
      case "standby":
        return t("badgeStandby");
      case "fallback":
        return t("badgeFallback");
      case "unverified":
        return t("badgeUnverified");
      case "unconfigured":
        return t("badgeUnconfigured");
      default:
        return t("badgeDegraded");
    }
  };

  const emailProviderLabel =
    report.services.emailAutoReply.provider === "Standby (Optional)"
      ? t("valStandbyOptional")
      : report.services.emailAutoReply.provider;

  const breadcrumbLd = buildBreadcrumbJsonLd(
    [
      { name: locale === "id" ? "Beranda" : "Home", path: "/" },
      { name: t("heading"), path: "/status" },
    ],
    locale
  );

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbLd) }}
      />
      <SectionFrame
        surfaceClassName="bg-background"
        marksBottom
        borderBottom
        outerClassName="pt-16"
        innerClassName="relative flex flex-col"
      >
        <div className="border-border bg-surface-deep/95 flex flex-wrap items-center justify-between gap-3 border-b px-6 py-2.5 font-mono text-xs sm:px-10">
          <Link
            href="/"
            className="text-text-secondary hover:text-accent-orange focus-visible:ring-accent-orange inline-flex items-center gap-2 rounded-sm transition-colors outline-none focus-visible:ring-2"
          >
            <span aria-hidden="true" className="text-accent-orange">
              ←
            </span>
            <span>{t("backPortfolio")}</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground text-[11px] uppercase tabular-nums">
              {t("telemetryTag")}
            </span>
            <a
              href="/api/status"
              target="_blank"
              rel="noopener noreferrer"
              className="border-border-strong bg-background text-text-secondary hover:border-accent-orange hover:text-accent-orange inline-flex items-center gap-1 border px-2 py-0.5 text-[10.5px] uppercase transition-colors"
            >
              <span>JSON</span>
              <RetroArrowUpRight className="size-3" />
            </a>
          </div>
        </div>

        <header className="px-6 py-12 sm:px-10 sm:py-14">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase">
            <StatusBadge
              status={report.ok ? "operational" : "degraded"}
              label={report.ok ? t("allOperational") : t("degraded")}
            />
            <span className="text-muted-foreground tabular-nums">
              {t("checkedPrefix")} {checkedDisplay} UTC
            </span>
          </div>

          <h1 className="font-display text-foreground mt-4 text-3xl font-semibold tracking-[-0.02em] sm:text-5xl">
            {t("heading")}
          </h1>

          <p className="text-text-secondary mt-3 max-w-2xl text-[15px] leading-7">
            {t("subtitle")}
          </p>
        </header>
      </SectionFrame>

      <SectionFrame
        surfaceClassName="bg-background"
        borderBottom
        innerClassName="px-6 py-12 sm:px-10 sm:py-14"
      >
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <RetroPanel
              chamfer="sm"
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
                  <span>{t("svcDbTitle")}</span>
                </>
              }
              headerRight={
                <StatusBadge
                  status={report.services.database.status}
                  label={statusLabel(report.services.database.status)}
                />
              }
              showVents={false}
            >
              <dl className="divide-border divide-y p-5 font-mono text-xs">
                <div className="flex items-center justify-between py-2 first:pt-0">
                  <dt className="text-muted-foreground uppercase">{t("rowEngine")}</dt>
                  <dd className="text-foreground">{report.services.database.engine}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted-foreground uppercase">{t("rowPingLatency")}</dt>
                  <dd className="text-accent-orange tabular-nums">
                    {report.services.database.latencyMs !== null ? (
                      <RetroRollingNumber
                        value={report.services.database.latencyMs}
                        suffix=" ms"
                        delayMs={120}
                        durationMs={780}
                        triggerOnView={false}
                      />
                    ) : (
                      t("valStaticSeed")
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2 last:pb-0">
                  <dt className="text-muted-foreground uppercase">{t("rowNetworkIsolation")}</dt>
                  <dd className="text-foreground">{t("valPrivateBridge")}</dd>
                </div>
              </dl>
            </RetroPanel>

            <RetroPanel
              chamfer="sm"
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
                  <span>{t("svcMediaTitle")}</span>
                </>
              }
              headerRight={
                <StatusBadge
                  status={report.services.r2Media.status}
                  label={statusLabel(report.services.r2Media.status)}
                />
              }
              showVents={false}
            >
              <dl className="divide-border divide-y p-5 font-mono text-xs">
                <div className="flex items-center justify-between py-2 first:pt-0">
                  <dt className="text-muted-foreground uppercase">{t("rowEdgeHost")}</dt>
                  <dd className="text-foreground">{report.services.r2Media.publicHost}</dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted-foreground uppercase">{t("rowPipeline")}</dt>
                  <dd className="text-foreground">{t("valPipeline")}</dd>
                </div>
                <div className="flex items-center justify-between py-2 last:pb-0">
                  <dt className="text-muted-foreground uppercase">{t("rowEdgeSecurity")}</dt>
                  <dd className="text-foreground">{t("valEdgeSecurity")}</dd>
                </div>
              </dl>
            </RetroPanel>

            <RetroPanel
              chamfer="sm"
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                  <span>{t("svcBackupTitle")}</span>
                </>
              }
              headerRight={
                <StatusBadge
                  status={report.services.offSiteBackup.status}
                  label={statusLabel(report.services.offSiteBackup.status)}
                />
              }
              showVents={false}
            >
              <dl className="divide-border divide-y p-5 font-mono text-xs">
                <div className="flex items-center justify-between gap-4 py-2 first:pt-0">
                  <dt className="text-muted-foreground shrink-0 uppercase">
                    {t("rowLatestSnapshot")}
                  </dt>
                  <dd className="text-foreground truncate tabular-nums">
                    {report.services.offSiteBackup.latestSnapshot ?? t("valScheduledVps")}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted-foreground uppercase">{t("rowSnapshotSize")}</dt>
                  <dd className="text-foreground tabular-nums">
                    {formatBytes(report.services.offSiteBackup.latestSnapshotBytes)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2 last:pb-0">
                  <dt className="text-muted-foreground shrink-0 uppercase">
                    {t("rowLastRestoreDrill")}
                  </dt>
                  <dd
                    className={cn(
                      "truncate tabular-nums",
                      report.services.offSiteBackup.restoreDrill?.ok
                        ? "text-status-positive"
                        : "text-text-secondary"
                    )}
                  >
                    {report.services.offSiteBackup.restoreDrill
                      ? `${report.services.offSiteBackup.restoreDrill.ok ? t("valVerified") : t("valFailed")} · ${report.services.offSiteBackup.restoreDrill.checkedAt.slice(0, 10)}`
                      : t("valWeeklyDrill")}
                  </dd>
                </div>
              </dl>
            </RetroPanel>

            <RetroPanel
              chamfer="sm"
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                  <span>{t("svcRuntimeTitle")}</span>
                </>
              }
              headerRight={
                <StatusBadge
                  status={report.services.alerting.status}
                  label={statusLabel(report.services.alerting.status)}
                />
              }
              showVents={false}
            >
              <dl className="divide-border divide-y p-5 font-mono text-xs">
                <div className="flex items-center justify-between py-2 first:pt-0">
                  <dt className="text-muted-foreground uppercase">{t("rowRuntime")}</dt>
                  <dd className="text-foreground tabular-nums">
                    Next.js 16 Standalone · Node {report.runtime.nodeVersion}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted-foreground uppercase">{t("rowContainerUptime")}</dt>
                  <dd className="text-accent-orange tabular-nums">
                    {formatUptime(report.runtime.uptimeSeconds)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2">
                  <dt className="text-muted-foreground uppercase">{t("rowAlertChannel")}</dt>
                  <dd className="text-foreground">{report.services.alerting.channel}</dd>
                </div>
                <div className="flex items-center justify-between py-2 last:pb-0">
                  <dt className="text-muted-foreground uppercase">{t("rowInquiryAutoReply")}</dt>
                  <dd className="text-foreground">{emailProviderLabel}</dd>
                </div>
              </dl>
            </RetroPanel>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              {
                code: "CAT-01",
                label: t("catProjects"),
                val: report.catalog.projects,
              },
              {
                code: "CAT-02",
                label: t("catNda"),
                val: report.catalog.ndaSystems,
              },
              {
                code: "CAT-03",
                label: t("catCareers"),
                val: report.catalog.careers,
              },
              {
                code: "CAT-04",
                label: t("catNotes"),
                val: report.catalog.notes,
              },
            ].map((item, idx) => (
              <div key={item.code} className="border-border bg-card border p-4">
                <p className="text-muted-foreground font-mono text-[10px] uppercase">{item.code}</p>
                <p className="font-display text-foreground mt-2 text-3xl font-semibold tabular-nums">
                  <RetroRollingNumber
                    value={item.val}
                    padZero={2}
                    delayMs={100 + idx * 80}
                    durationMs={900}
                    triggerOnView={false}
                  />
                </p>
                <p className="text-text-secondary mt-1 font-mono text-xs">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </SectionFrame>
    </main>
  );
}
