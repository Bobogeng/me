"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronRight, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { AdminCommandPalette } from "@/components/admin/admin-command-palette";
import type { ShowToastFn } from "@/components/admin/admin-types";
import { RetroDownloadIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { AdminShellStats } from "@/lib/admin/queries";
import { getCvDownloadProps } from "@/lib/cv";
import { cn } from "@/lib/utils";

interface AdminShellContextValue {
  showToast: ShowToastFn;
  r2Configured: boolean;
  telegramConfigured: boolean;
  emailConfigured: boolean;
  emailProvider: string;
  confirmedSubscribers: number;
}

const AdminShellContext = createContext<AdminShellContextValue | null>(null);

export function useAdminShell(): AdminShellContextValue {
  const ctx = useContext(AdminShellContext);
  if (!ctx) {
    throw new Error("useAdminShell must be used inside AdminShell");
  }
  return ctx;
}

export interface AdminBreadcrumbItem {
  label: string;
  href?: string;
}

export function AdminPageHeader({
  breadcrumbs,
  title,
  subtitle,
  backHref,
  backLabel = "Back to list",
  actions,
}: {
  breadcrumbs: readonly AdminBreadcrumbItem[];
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
}): React.JSX.Element {
  return (
    <div className="border-border flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-end">
      <div className="min-w-0 space-y-1.5">
        <nav
          aria-label="Admin breadcrumb"
          className="text-muted-foreground flex flex-wrap items-center gap-1.5 font-mono text-[11px] uppercase"
        >
          {breadcrumbs.map((item, idx) => (
            <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 ? <ChevronRight className="size-3 opacity-60" aria-hidden="true" /> : null}
              {item.href ? (
                <Link href={item.href} className="hover:text-accent-orange transition-colors">
                  {item.label}
                </Link>
              ) : (
                <span className="text-accent-orange">{item.label}</span>
              )}
            </span>
          ))}
        </nav>

        <h2 className="font-display text-foreground truncate text-xl font-semibold sm:text-2xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="text-muted-foreground truncate font-mono text-xs">{subtitle}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
        {backHref ? (
          <Link
            href={backHref}
            className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex h-10 items-center gap-1.5 border px-3 font-mono text-xs uppercase transition-colors"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        ) : null}
        {actions}
      </div>
    </div>
  );
}

export function AdminShell({
  actorEmail,
  stats,
  children,
}: {
  actorEmail: string;
  stats: AdminShellStats;
  children: ReactNode;
}): React.JSX.Element {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("admin.shell");
  const cvDownload = getCvDownloadProps(locale);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [revalidating, setRevalidating] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback<ShowToastFn>((kind, text) => {
    setToast({ kind, text });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast(null);
    }, 4500);
  }, []);

  const handleSignOut = async (): Promise<void> => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  const handleRevalidateAll = async (): Promise<void> => {
    setRevalidating(true);
    try {
      const res = await fetch("/api/admin/revalidate", { method: "POST" });
      if (!res.ok) throw new Error();
      showToast("ok", t("cachePurged"));
    } catch {
      showToast("err", t("cachePurgeFailed"));
    } finally {
      setRevalidating(false);
    }
  };

  const navItems = [
    {
      href: "/admin",
      label: t("navOverview"),
      exact: true,
      count: null as number | null,
      accent: false,
    },
    {
      href: "/admin/inquiries",
      label: t("navInquiries"),
      exact: false,
      count: stats.newInquiries,
      accent: stats.newInquiries > 0,
    },
    {
      href: "/admin/projects",
      label: t("navProjects"),
      exact: false,
      count: stats.projects,
      accent: false,
    },
    {
      href: "/admin/notes",
      label: t("navNotes"),
      exact: false,
      count: stats.notes,
      accent: false,
    },
    {
      href: "/admin/subscribers",
      label: t("navSubscribers"),
      exact: false,
      count: stats.confirmedSubscribers,
      accent: false,
    },
    { href: "/admin/nda", label: t("navNda"), exact: false, count: stats.nda, accent: false },
    {
      href: "/admin/careers",
      label: t("navCareers"),
      exact: false,
      count: stats.careers,
      accent: false,
    },
    {
      href: "/admin/media",
      label: t("navMedia"),
      exact: false,
      count: null as number | null,
      accent: false,
    },
    {
      href: "/admin/revisions",
      label: t("navRevisions"),
      exact: false,
      count: stats.deletedRevisions > 0 ? stats.deletedRevisions : null,
      accent: stats.deletedRevisions > 0,
    },
    {
      href: "/admin/profile",
      label: t("navProfile"),
      exact: false,
      count: null as number | null,
      accent: false,
    },
    {
      href: "/admin/security",
      label: t("navSecurity"),
      exact: false,
      count: null as number | null,
      accent: !stats.totpEnabled,
    },
  ] as const;

  return (
    <AdminShellContext.Provider
      value={{
        showToast,
        r2Configured: stats.r2Configured,
        telegramConfigured: stats.telegramConfigured,
        emailConfigured: stats.emailConfigured,
        emailProvider: stats.emailProvider,
        confirmedSubscribers: stats.confirmedSubscribers,
      }}
    >
      <div className="space-y-6">
        {/* Top Operator Telemetry Strip */}
        <div className="border-border bg-surface-deep flex flex-col justify-between gap-4 border p-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="text-accent-orange font-mono text-[11px] uppercase">
              CMS v2 // POSTGRESQL 16 ·{" "}
              {stats.r2Configured ? "R2 MEDIA ACTIVE" : "LOCAL MEDIA FALLBACK"} ·{" "}
              {stats.totpEnabled ? "2FA AAL2" : "AAL1"}
            </p>
            <h1 className="font-display text-foreground mt-1 text-2xl font-semibold sm:text-3xl">
              <Link href="/admin" className="hover:text-accent-orange transition-colors">
                Bobogeng Admin Workstation
              </Link>
            </h1>
            <p className="text-muted-foreground mt-1 font-mono text-xs">
              {t("operatorPrefix")} <span className="text-foreground">{actorEmail}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="border-border bg-card text-text-secondary hover:border-accent-orange hover:text-foreground inline-flex h-10 cursor-pointer items-center gap-2 border px-3 font-mono text-xs uppercase transition-colors"
            >
              <Search className="text-accent-orange size-3.5" aria-hidden="true" />
              <span>{t("jumpShortcut")}</span>
            </button>

            <RetroButton
              href={cvDownload.href}
              download={cvDownload.download}
              variant="secondary"
              size="md"
            >
              <RetroDownloadIcon className="size-4" />
              <span>{locale === "id" ? "CV PDF Live" : "Live CV PDF"}</span>
            </RetroButton>

            <RetroButton
              type="button"
              variant="secondary"
              size="md"
              disabled={revalidating}
              onClick={handleRevalidateAll}
            >
              <span>{revalidating ? t("purgingCache") : t("purgeCache")}</span>
            </RetroButton>

            <RetroButton type="button" variant="primary" size="md" onClick={handleSignOut}>
              <span>{t("signOut")}</span>
            </RetroButton>
          </div>
        </div>

        {/* Multi-Route App Router Navigation Bar */}
        <nav
          aria-label="Admin CMS sections"
          className="border-border flex flex-wrap gap-2 border-b pb-3.5 font-mono text-xs uppercase"
        >
          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "focus-visible:ring-accent-orange inline-flex items-center gap-2 border px-3.5 py-2 transition-colors outline-none focus-visible:ring-2",
                  isActive
                    ? "border-accent-orange bg-accent-orange/15 text-foreground"
                    : "border-border bg-surface-deep text-text-secondary hover:border-border-strong hover:text-foreground"
                )}
              >
                <span>{item.label}</span>
                {item.count !== null ? (
                  <span
                    className={cn(
                      "py-0.2 px-1.5 text-[10px] tabular-nums",
                      item.accent
                        ? "bg-accent-orange text-accent-orange-foreground font-semibold"
                        : "text-muted-foreground"
                    )}
                  >
                    {item.count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Global Persistent Toast */}
        {toast ? (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "border px-4 py-3 font-mono text-xs",
              toast.kind === "ok"
                ? "border-status-positive/50 bg-status-positive/10 text-status-positive"
                : "border-destructive/60 bg-destructive/10 text-foreground"
            )}
          >
            {toast.text}
          </div>
        ) : null}

        {/* Active Route Content */}
        <div>{children}</div>

        <AdminCommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      </div>
    </AdminShellContext.Provider>
  );
}
