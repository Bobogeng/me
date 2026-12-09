"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  VALID_ADMIN_TABS,
  type AdminAuditLogItem,
  type AdminInquiryItem,
  type AdminTab,
} from "@/components/admin/admin-types";
import { AnalyticsTab } from "@/components/admin/analytics-tab";
import { CareersTab } from "@/components/admin/careers-tab";
import { InquiriesTab } from "@/components/admin/inquiries-tab";
import { NdaTab } from "@/components/admin/nda-tab";
import { NotesTab } from "@/components/admin/notes-tab";
import { ProfileTab } from "@/components/admin/profile-tab";
import { ProjectsTab } from "@/components/admin/projects-tab";
import { SecurityAuditTab } from "@/components/admin/security-audit-tab";
import { RetroDownloadIcon } from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import type { AnalyticsSummary } from "@/lib/analytics/telemetry";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import type {
  CareerEntry,
  ConfidentialProject,
  PortfolioProject,
  SiteProfile,
} from "@/lib/content/schema";
import { CV_PDF_FILENAME, CV_PDF_PATH } from "@/lib/cv";
import { updateUrlSearchParams, useUrlSearchString } from "@/lib/hooks/use-url-table-state";
import { cn } from "@/lib/utils";

export type { AdminAuditLogItem, AdminInquiryItem };

interface AdminConsoleProps {
  actorEmail: string;
  initialProfile: SiteProfile;
  initialProjects: PortfolioProject[];
  initialNda: ConfidentialProject[];
  initialCareers: CareerEntry[];
  initialNotes: EngineeringNote[];
  initialInquiries: AdminInquiryItem[];
  initialAuditLogs: AdminAuditLogItem[];
  initialTotpEnabled: boolean;
  initialRecoveryRemaining: number;
  initialAnalytics: AnalyticsSummary;
  telegramConfigured: boolean;
  r2Configured: boolean;
}

const TAB_SCOPED_PARAMS = [
  "q",
  "sort",
  "dir",
  "page",
  "size",
  "edit",
  "status",
  "type",
  "cat",
  "work",
  "tech",
  "tag",
  "sector",
  "entity",
  "action",
] as const;

export function AdminConsole({
  actorEmail,
  initialProfile,
  initialProjects,
  initialNda,
  initialCareers,
  initialNotes,
  initialInquiries,
  initialAuditLogs,
  initialTotpEnabled,
  initialRecoveryRemaining,
  initialAnalytics,
  telegramConfigured,
  r2Configured,
}: AdminConsoleProps): React.JSX.Element {
  const router = useRouter();
  const urlSearch = useUrlSearchString();

  const tab = useMemo<AdminTab>(() => {
    const raw = new URLSearchParams(urlSearch).get("tab") ?? "";
    return VALID_ADMIN_TABS.includes(raw as AdminTab) ? (raw as AdminTab) : "inquiries";
  }, [urlSearch]);

  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [revalidating, setRevalidating] = useState(false);

  const [inquiries, setInquiries] = useState<AdminInquiryItem[]>(initialInquiries);
  const [projects, setProjects] = useState<PortfolioProject[]>(initialProjects);
  const [ndaList, setNdaList] = useState<ConfidentialProject[]>(initialNda);
  const [careers, setCareers] = useState<CareerEntry[]>(initialCareers);
  const [notes, setNotes] = useState<EngineeringNote[]>(initialNotes);
  const [profile, setProfile] = useState<SiteProfile>(initialProfile);
  const [auditLogs] = useState<AdminAuditLogItem[]>(initialAuditLogs);
  const [totpEnabled, setTotpEnabled] = useState(initialTotpEnabled);

  const showToast = useCallback((kind: "ok" | "err", text: string): void => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 4500);
  }, []);

  const handleSelectTab = (nextTab: AdminTab): void => {
    if (nextTab === tab) return;
    updateUrlSearchParams(
      (params) => {
        for (const key of TAB_SCOPED_PARAMS) {
          params.delete(key);
        }
        if (nextTab === "inquiries") {
          params.delete("tab");
        } else {
          params.set("tab", nextTab);
        }
      },
      { push: true }
    );
  };

  const newInquiryCount = inquiries.filter((i) => i.status === "new").length;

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
      showToast(
        "ok",
        "Portfolio cache invalidated across /, /resume, /notes, /llms.txt, and sitemap."
      );
    } catch {
      showToast("err", "Failed to revalidate cache.");
    } finally {
      setRevalidating(false);
    }
  };

  const handleInquiryStatus = async (
    id: string,
    status: "new" | "replied" | "archived"
  ): Promise<void> => {
    const res = await fetch("/api/admin/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) {
      showToast("err", "Could not update inquiry status.");
      return;
    }
    setInquiries((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    showToast("ok", `Inquiry marked as ${status.toUpperCase()}.`);
  };

  const handleInquiryDelete = async (id: string): Promise<void> => {
    const res = await fetch(`/api/admin/inquiries?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      showToast("err", "Could not delete inquiry.");
      return;
    }
    setInquiries((prev) => prev.filter((item) => item.id !== id));
    showToast("ok", "Inquiry removed.");
  };

  return (
    <div className="space-y-8">
      {/* Top Operator Telemetry Strip */}
      <div className="border-border bg-surface-deep flex flex-col justify-between gap-4 border p-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="text-accent-orange font-mono text-[11px] uppercase">
            CMS v2 // POSTGRESQL 16 · {r2Configured ? "R2 MEDIA ACTIVE" : "LOCAL MEDIA FALLBACK"} ·{" "}
            {totpEnabled ? "2FA AAL2" : "AAL1"}
          </p>
          <h1 className="font-display text-foreground mt-1 text-2xl font-semibold sm:text-3xl">
            Bobogeng Admin Workstation
          </h1>
          <p className="text-muted-foreground mt-1 font-mono text-xs">
            Signed in as <span className="text-foreground">{actorEmail}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <RetroButton href={CV_PDF_PATH} download={CV_PDF_FILENAME} variant="secondary" size="md">
            <RetroDownloadIcon className="size-4" />
            <span>Live CV PDF</span>
          </RetroButton>

          <RetroButton
            type="button"
            variant="secondary"
            size="md"
            disabled={revalidating}
            onClick={handleRevalidateAll}
          >
            <span>{revalidating ? "Revalidating..." : "Revalidate Cache"}</span>
          </RetroButton>

          <RetroButton type="button" variant="primary" size="md" onClick={handleSignOut}>
            <span>Sign out</span>
          </RetroButton>
        </div>
      </div>

      {/* Live Status Counters */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          {
            code: "DB-01",
            label: "New Inquiries",
            val: String(newInquiryCount).padStart(2, "0"),
            accent: newInquiryCount > 0,
          },
          {
            code: "DB-02",
            label: "Projects",
            val: String(projects.length).padStart(2, "0"),
            accent: false,
          },
          {
            code: "DB-03",
            label: "NDA Dossiers",
            val: String(ndaList.length).padStart(2, "0"),
            accent: false,
          },
          {
            code: "DB-04",
            label: "Eng. Notes",
            val: String(notes.length).padStart(2, "0"),
            accent: false,
          },
          {
            code: "DB-05",
            label: "2FA Status",
            val: totpEnabled ? "ON" : "OFF",
            accent: !totpEnabled,
          },
        ].map((stat) => (
          <div key={stat.code} className="border-border bg-card border p-4">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="text-muted-foreground">{stat.code}</span>
              <span
                aria-hidden="true"
                className={cn("size-1.5", stat.accent ? "bg-accent-orange" : "bg-status-positive")}
              />
            </div>
            <p className="font-display text-foreground mt-2 text-3xl font-semibold tabular-nums">
              {stat.val}
            </p>
            <p className="text-text-secondary mt-1 font-mono text-xs">{stat.label}</p>
          </div>
        ))}
      </div>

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

      {/* URL-Synced Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin CMS sections"
        className="border-border flex flex-wrap gap-2 border-b pb-3 font-mono text-xs uppercase"
      >
        {(
          [
            { id: "inquiries", label: `Inquiries (${newInquiryCount})` },
            { id: "analytics", label: `Analytics (${initialAnalytics.totals.pageviews})` },
            { id: "projects", label: `Projects (${projects.length})` },
            { id: "nda", label: `NDA (${ndaList.length})` },
            { id: "careers", label: `Careers (${careers.length})` },
            { id: "notes", label: `Notes (${notes.length})` },
            { id: "profile", label: "Profile" },
            { id: "security", label: "Security & Ops" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => handleSelectTab(item.id)}
            className={cn(
              "focus-visible:ring-accent-orange cursor-pointer border px-3.5 py-2 transition-colors outline-none focus-visible:ring-2",
              tab === item.id
                ? "border-accent-orange bg-accent-orange/15 text-foreground"
                : "border-border bg-surface-deep text-text-secondary hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "inquiries" ? (
        <InquiriesTab
          inquiries={inquiries}
          onUpdateStatus={handleInquiryStatus}
          onDelete={handleInquiryDelete}
          showToast={showToast}
        />
      ) : null}

      {tab === "analytics" ? <AnalyticsTab analytics={initialAnalytics} /> : null}

      {tab === "projects" ? (
        <ProjectsTab
          projects={projects}
          onProjectsChange={setProjects}
          r2Configured={r2Configured}
          showToast={showToast}
        />
      ) : null}

      {tab === "nda" ? (
        <NdaTab ndaList={ndaList} onNdaListChange={setNdaList} showToast={showToast} />
      ) : null}

      {tab === "careers" ? (
        <CareersTab careers={careers} onCareersChange={setCareers} showToast={showToast} />
      ) : null}

      {tab === "notes" ? (
        <NotesTab
          notes={notes}
          onNotesChange={setNotes}
          r2Configured={r2Configured}
          showToast={showToast}
        />
      ) : null}

      {tab === "profile" ? (
        <ProfileTab profile={profile} onProfileChange={setProfile} showToast={showToast} />
      ) : null}

      {tab === "security" ? (
        <SecurityAuditTab
          actorEmail={actorEmail}
          fullName={profile.fullName}
          auditLogs={auditLogs}
          totpEnabled={totpEnabled}
          onTotpEnabledChange={setTotpEnabled}
          initialRecoveryRemaining={initialRecoveryRemaining}
          telegramConfigured={telegramConfigured}
          r2Configured={r2Configured}
          showToast={showToast}
        />
      ) : null}
    </div>
  );
}
