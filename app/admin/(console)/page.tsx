import Link from "next/link";
import { redirect } from "next/navigation";
import { AnalyticsTab } from "@/components/admin/analytics-tab";
import { RetroArrowUpRight } from "@/components/icons/retro-ui-icons";
import { RetroPanel } from "@/components/retro/retro-panel";
import { RetroRollingNumber } from "@/components/retro/retro-rolling-number";
import { getAdminOverviewData, getAdminShellStats, requireAdminSession } from "@/lib/admin/queries";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const LEGACY_TAB_ROUTES: Record<string, string> = {
  inquiries: "/admin/inquiries",
  projects: "/admin/projects",
  notes: "/admin/notes",
  nda: "/admin/nda",
  careers: "/admin/careers",
  profile: "/admin/profile",
  security: "/admin/security",
};

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; edit?: string }>;
}): Promise<React.JSX.Element> {
  const params = await searchParams;
  if (params.tab && LEGACY_TAB_ROUTES[params.tab]) {
    const base = LEGACY_TAB_ROUTES[params.tab];
    if (params.edit && ["projects", "notes", "nda", "careers", "inquiries"].includes(params.tab)) {
      redirect(`${base}/${encodeURIComponent(params.edit)}`);
    }
    redirect(base);
  }

  const session = await requireAdminSession();
  const [stats, overview] = await Promise.all([
    getAdminShellStats(session.userId),
    getAdminOverviewData(),
  ]);

  const kpiCards = [
    {
      code: "DB-01",
      label: "New Inquiries",
      val: String(stats.newInquiries).padStart(2, "0"),
      href: "/admin/inquiries",
      accent: stats.newInquiries > 0,
    },
    {
      code: "DB-02",
      label: "Projects",
      val: String(stats.projects).padStart(2, "0"),
      href: "/admin/projects",
      accent: false,
    },
    {
      code: "DB-03",
      label: "NDA Dossiers",
      val: String(stats.nda).padStart(2, "0"),
      href: "/admin/nda",
      accent: false,
    },
    {
      code: "DB-04",
      label: "Eng. Notes",
      val: String(stats.notes).padStart(2, "0"),
      href: "/admin/notes",
      accent: false,
    },
    {
      code: "DB-05",
      label: "2FA Status",
      val: stats.totpEnabled ? "ON" : "OFF",
      href: "/admin/security",
      accent: !stats.totpEnabled,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Clickable Live Status Counters */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {kpiCards.map((stat, idx) => (
          <Link
            key={stat.code}
            href={stat.href}
            className="border-border bg-card hover:border-accent-orange group block border p-4 transition-colors"
          >
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-muted-foreground">{stat.code}</span>
              <span
                aria-hidden="true"
                className={cn("size-1.5", stat.accent ? "bg-accent-orange" : "bg-status-positive")}
              />
            </div>
            <p className="font-display text-foreground mt-2 text-3xl font-semibold tabular-nums">
              <RetroRollingNumber
                value={stat.val}
                delayMs={60 + idx * 80}
                durationMs={880}
                triggerOnView={false}
              />
            </p>
            <p className="text-text-secondary group-hover:text-accent-orange mt-1 inline-flex items-center gap-1 font-mono text-xs transition-colors">
              <span>{stat.label}</span>
              <RetroArrowUpRight className="size-3" />
            </p>
          </Link>
        ))}
      </div>

      {/* 14-day Cookie-Free Telemetry */}
      <AnalyticsTab analytics={overview.analytics} />

      {/* Latest Inquiries Quick Queue */}
      <RetroPanel
        chamfer="sm"
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>RECENT INQUIRIES // LATEST 05</span>
          </>
        }
        headerRight={
          <Link href="/admin/inquiries" className="text-accent-orange hover:underline">
            VIEW ALL INQUIRIES ↗
          </Link>
        }
        showVents={false}
      >
        {overview.recentInquiries.length === 0 ? (
          <p className="text-muted-foreground p-5 font-mono text-xs">
            No project inquiries yet. Submissions from bobogeng.com/#contact appear here instantly.
          </p>
        ) : (
          <ul className="divide-border divide-y">
            {overview.recentInquiries.map((inq) => (
              <li key={inq.id}>
                <Link
                  href={`/admin/inquiries/${inq.id}`}
                  className="hover:bg-surface-deep/80 flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="text-accent-orange font-semibold">{inq.ticketId}</span>
                      <span className="text-muted-foreground uppercase">{inq.status}</span>
                      <span className="text-muted-foreground truncate">· {inq.projectType}</span>
                    </div>
                    <p className="text-foreground mt-0.5 truncate text-sm font-medium">
                      {inq.name} {inq.company ? `· ${inq.company}` : ""}
                    </p>
                  </div>
                  <span className="text-muted-foreground shrink-0 font-mono text-[11px] tabular-nums">
                    {new Date(inq.createdAt).toLocaleDateString()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </RetroPanel>
    </div>
  );
}
