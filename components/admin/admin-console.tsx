"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  RetroArrowUpRight,
  RetroCheckIcon,
  RetroCopyIcon,
  RetroDownloadIcon,
  RetroShieldIcon,
} from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import { RetroPanel } from "@/components/retro/retro-panel";
import {
  checkHibpPwned,
  evaluatePasswordPolicy,
  generateStrongPassword,
  type HibpCheckResult,
} from "@/lib/auth/password-policy";
import type {
  CareerEntry,
  PortfolioProject,
  ProjectCategory,
  ProjectWorkStatus,
  SiteProfile,
} from "@/lib/content/schema";
import { CV_PDF_FILENAME, CV_PDF_PATH } from "@/lib/cv";
import { cn } from "@/lib/utils";

export interface AdminInquiryItem {
  id: string;
  ticketId: string;
  name: string;
  email: string;
  company: string;
  projectType: string;
  budgetRange: string;
  message: string;
  status: "new" | "replied" | "archived";
  createdAt: string;
}

export interface AdminAuditLogItem {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

interface AdminConsoleProps {
  actorEmail: string;
  initialProfile: SiteProfile;
  initialProjects: PortfolioProject[];
  initialCareers: CareerEntry[];
  initialInquiries: AdminInquiryItem[];
  initialAuditLogs: AdminAuditLogItem[];
}

type AdminTab = "inquiries" | "projects" | "careers" | "profile" | "security";

const CATEGORIES: ProjectCategory[] = ["Web", "Mobile", "ERP", "Game", "Tools", "UI/UX"];
const WORK_STATUSES: ProjectWorkStatus[] = ["Production", "Shipped", "In development"];

export function AdminConsole({
  actorEmail,
  initialProfile,
  initialProjects,
  initialCareers,
  initialInquiries,
  initialAuditLogs,
}: AdminConsoleProps): React.JSX.Element {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("inquiries");
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [inquiries, setInquiries] = useState<AdminInquiryItem[]>(initialInquiries);
  const [inquiryFilter, setInquiryFilter] = useState<"all" | "new" | "replied" | "archived">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [projects, setProjects] = useState<PortfolioProject[]>(initialProjects);
  const [projectSearch, setProjectSearch] = useState("");
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [creatingProject, setCreatingProject] = useState(false);
  const [newProj, setNewProj] = useState({
    title: "",
    slug: "",
    category: "Web" as ProjectCategory,
    workStatus: "Production" as ProjectWorkStatus,
    year: 2026,
    summary: "",
    techStack: "",
    featured: false,
  });

  const [careers, setCareers] = useState<CareerEntry[]>(initialCareers);
  const [editingCareer, setEditingCareer] = useState<CareerEntry | null>(null);

  const [profile, setProfile] = useState<SiteProfile>(initialProfile);
  const [savingProfile, setSavingProfile] = useState(false);

  const [auditLogs] = useState<AdminAuditLogItem[]>(initialAuditLogs);
  const [revalidating, setRevalidating] = useState(false);

  // NIST SP 800-63B-4 / OWASP ASVS Password Rotation State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [hibpRecord, setHibpRecord] = useState<{
    password: string;
    result: HibpCheckResult;
  } | null>(null);
  const [rotatingPw, setRotatingPw] = useState(false);

  const showToast = (kind: "ok" | "err", text: string): void => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 4000);
  };

  const pwEval = useMemo(
    () => evaluatePasswordPolicy(newPassword, { email: actorEmail, name: profile.fullName }),
    [actorEmail, newPassword, profile.fullName]
  );

  const hibpState = hibpRecord && hibpRecord.password === newPassword ? hibpRecord.result : null;
  const hibpChecking = Boolean(newPassword && pwEval.valid && !hibpState);

  // Debounced live HIBP k-Anonymity check only once local OWASP rules pass
  useEffect(() => {
    if (!newPassword || !pwEval.valid) return;

    let cancelled = false;
    const targetPassword = newPassword;
    const timer = window.setTimeout(async () => {
      const result = await checkHibpPwned(targetPassword);
      if (!cancelled) {
        setHibpRecord({ password: targetPassword, result });
      }
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [newPassword, pwEval.valid]);

  const newInquiryCount = inquiries.filter((i) => i.status === "new").length;
  const filteredInquiries =
    inquiryFilter === "all" ? inquiries : inquiries.filter((i) => i.status === inquiryFilter);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) =>
      `${p.title} ${p.slug} ${p.category} ${p.techStack.join(" ")}`.toLowerCase().includes(q)
    );
  }, [projectSearch, projects]);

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
        "Portfolio cache invalidated across /, /resume, /llms.txt, and /sitemap.xml."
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

  const handleSaveProject = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!editingProject) return;
    const res = await fetch("/api/admin/projects", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editingProject,
        expectedUpdatedAt: editingProject.updatedAt,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; project?: PortfolioProject; error?: string };
    if (!res.ok || !data.project) {
      showToast("err", data.error ?? "Failed to update project.");
      return;
    }
    setProjects((prev) => prev.map((p) => (p.id === data.project!.id ? data.project! : p)));
    setEditingProject(null);
    showToast("ok", `Saved "${data.project.title}" & revalidated live portfolio.`);
  };

  const handleCreateProject = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    const res = await fetch("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newProj,
        techStack: newProj.techStack
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    const data = (await res.json()) as { ok?: boolean; project?: PortfolioProject; error?: string };
    if (!res.ok || !data.project) {
      showToast("err", data.error ?? "Failed to create project.");
      return;
    }
    setProjects((prev) => [...prev, data.project!]);
    setCreatingProject(false);
    setNewProj({
      title: "",
      slug: "",
      category: "Web",
      workStatus: "Production",
      year: 2026,
      summary: "",
      techStack: "",
      featured: false,
    });
    showToast("ok", `Created "${data.project.title}" & revalidated live portfolio.`);
  };

  const handleSaveCareer = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!editingCareer) return;
    const res = await fetch("/api/admin/careers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editingCareer,
        expectedUpdatedAt: editingCareer.updatedAt,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; career?: CareerEntry; error?: string };
    if (!res.ok || !data.career) {
      showToast("err", data.error ?? "Failed to update career entry.");
      return;
    }
    setCareers((prev) => prev.map((c) => (c.id === data.career!.id ? data.career! : c)));
    setEditingCareer(null);
    showToast("ok", `Updated "${data.career.role}" & revalidated cache.`);
  };

  const handleSaveProfile = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: profile.role,
          tagline: profile.tagline,
          availabilityLabel: profile.availabilityLabel,
          availabilityDetail: profile.availabilityDetail,
          availabilityNote: profile.availabilityNote,
          aboutLead: profile.aboutLead,
          location: profile.location,
          email: profile.email,
          expectedUpdatedAt: profile.updatedAt,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; profile?: SiteProfile; error?: string };
      if (!res.ok || !data.profile) {
        showToast("err", data.error ?? "Failed to update profile.");
        return;
      }
      setProfile(data.profile);
      showToast("ok", "Site profile saved & live cache revalidated.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRotatePassword = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!pwEval.valid || hibpState?.status === "pwned") {
      showToast("err", "Resolve all password policy and breach checks before rotating.");
      return;
    }
    setRotatingPw(true);
    try {
      const res = await fetch("/api/admin/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        showToast("err", data.error ?? "Password rotation failed.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setHibpRecord(null);
      showToast("ok", "Operator passphrase rotated; all other sessions revoked.");
    } finally {
      setRotatingPw(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Operator Telemetry Strip */}
      <div className="border-border bg-surface-deep flex flex-col justify-between gap-4 border p-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="text-accent-orange font-mono text-[11px] uppercase">
            CMS // SELF-HOSTED POSTGRESQL 16 · OPERATOR CONSOLE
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
            <span>CV PDF</span>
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
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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
            label: "Career Roles",
            val: String(careers.length).padStart(2, "0"),
            accent: false,
          },
          {
            code: "DB-04",
            label: "Audit Events",
            val: String(auditLogs.length).padStart(2, "0"),
            accent: false,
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

      {/* Navigation Tabs */}
      <div className="border-border flex flex-wrap gap-2 border-b pb-3 font-mono text-xs uppercase">
        {(
          [
            { id: "inquiries", label: `Inquiries (${newInquiryCount} new)` },
            { id: "projects", label: `Projects (${projects.length})` },
            { id: "careers", label: `Careers (${careers.length})` },
            { id: "profile", label: "Profile & Availability" },
            { id: "security", label: "Security & Audit" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "cursor-pointer border px-3.5 py-2 transition-colors",
              tab === item.id
                ? "border-accent-orange bg-accent-orange/15 text-foreground"
                : "border-border bg-surface-deep text-text-secondary hover:text-foreground"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: INQUIRIES */}
      {tab === "inquiries" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono text-xs uppercase">
              {(["all", "new", "replied", "archived"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setInquiryFilter(st)}
                  className={cn(
                    "cursor-pointer border px-2.5 py-1",
                    inquiryFilter === st
                      ? "border-accent-orange text-accent-orange"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
            <span className="text-muted-foreground font-mono text-xs">
              {filteredInquiries.length} RECORD(S)
            </span>
          </div>

          {filteredInquiries.length === 0 ? (
            <div className="border-border bg-surface-deep text-muted-foreground border p-8 text-center font-mono text-xs">
              No inquiries in this view yet. Submissions from bobogeng.com/#contact appear here
              instantly.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredInquiries.map((inq) => (
                <RetroPanel
                  key={inq.id}
                  chamfer="sm"
                  headerLeft={
                    <>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1.5 shrink-0",
                          inq.status === "new"
                            ? "bg-accent-orange"
                            : inq.status === "replied"
                              ? "bg-status-positive"
                              : "bg-muted-foreground"
                        )}
                      />
                      <span className="text-foreground">{inq.ticketId}</span>
                      <span className="text-muted-foreground">
                        {"// "}
                        {inq.projectType}
                      </span>
                    </>
                  }
                  headerRight={
                    <span className="text-muted-foreground uppercase">{inq.status}</span>
                  }
                  showVents={false}
                >
                  <div className="space-y-3 p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="text-foreground text-base font-semibold">
                          {inq.name}{" "}
                          {inq.company ? (
                            <span className="text-text-secondary font-normal">· {inq.company}</span>
                          ) : null}
                        </p>
                        <p className="text-accent-orange font-mono text-xs">{inq.email}</p>
                      </div>
                      <span className="text-muted-foreground font-mono text-[11px]">
                        {new Date(inq.createdAt).toLocaleString()}
                      </span>
                    </div>

                    {inq.budgetRange ? (
                      <p className="text-muted-foreground font-mono text-xs">
                        SCOPE / BUDGET: <span className="text-foreground">{inq.budgetRange}</span>
                      </p>
                    ) : null}

                    <p className="border-border bg-surface-deep/70 text-text-secondary border p-3.5 text-sm leading-relaxed whitespace-pre-wrap">
                      {inq.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1 font-mono text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(inq.email);
                          setCopiedId(inq.id);
                          window.setTimeout(() => setCopiedId(null), 1800);
                        }}
                        className="border-border bg-surface-deep text-foreground hover:border-accent-orange inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1.5"
                      >
                        {copiedId === inq.id ? (
                          <RetroCheckIcon className="text-status-positive size-3.5" />
                        ) : (
                          <RetroCopyIcon className="size-3.5" />
                        )}
                        <span>{copiedId === inq.id ? "COPIED" : "COPY EMAIL"}</span>
                      </button>

                      {inq.status !== "replied" ? (
                        <button
                          type="button"
                          onClick={() => void handleInquiryStatus(inq.id, "replied")}
                          className="border-status-positive/40 bg-status-positive/10 text-status-positive cursor-pointer border px-2.5 py-1.5"
                        >
                          MARK REPLIED
                        </button>
                      ) : null}

                      {inq.status !== "archived" ? (
                        <button
                          type="button"
                          onClick={() => void handleInquiryStatus(inq.id, "archived")}
                          className="border-border text-text-secondary hover:text-foreground cursor-pointer border px-2.5 py-1.5"
                        >
                          ARCHIVE
                        </button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => void handleInquiryDelete(inq.id)}
                        className="border-destructive/40 text-destructive hover:bg-destructive/10 ml-auto cursor-pointer border px-2.5 py-1.5"
                      >
                        DELETE
                      </button>
                    </div>
                  </div>
                </RetroPanel>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 2: PROJECTS */}
      {tab === "projects" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              placeholder="Filter projects by title, slug, or tech stack..."
              className="border-border bg-card text-foreground placeholder:text-muted-foreground focus:border-accent-orange w-full max-w-md border px-3.5 py-2 font-mono text-xs outline-none"
            />
            <RetroButton
              type="button"
              variant="primary"
              size="md"
              onClick={() => setCreatingProject((prev) => !prev)}
            >
              <span>{creatingProject ? "Close Form" : "+ New Project"}</span>
            </RetroButton>
          </div>

          {creatingProject ? (
            <form
              onSubmit={handleCreateProject}
              className="border-accent-orange/50 bg-card space-y-4 border p-5"
            >
              <p className="text-accent-orange font-mono text-xs uppercase">CREATE NEW PROJECT</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  required
                  placeholder="Project title"
                  value={newProj.title}
                  onChange={(e) => setNewProj({ ...newProj, title: e.target.value })}
                  className="border-border bg-surface-deep text-foreground border px-3 py-2 text-sm outline-none"
                />
                <input
                  required
                  placeholder="slug-lowercase-hyphen"
                  value={newProj.slug}
                  onChange={(e) => setNewProj({ ...newProj, slug: e.target.value })}
                  className="border-border bg-surface-deep text-foreground border px-3 py-2 font-mono text-sm outline-none"
                />
                <select
                  value={newProj.category}
                  onChange={(e) =>
                    setNewProj({ ...newProj, category: e.target.value as ProjectCategory })
                  }
                  className="border-border bg-surface-deep text-foreground border px-3 py-2 text-sm outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={newProj.workStatus}
                  onChange={(e) =>
                    setNewProj({ ...newProj, workStatus: e.target.value as ProjectWorkStatus })
                  }
                  className="border-border bg-surface-deep text-foreground border px-3 py-2 text-sm outline-none"
                >
                  {WORK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                required
                rows={3}
                placeholder="Project summary..."
                value={newProj.summary}
                onChange={(e) => setNewProj({ ...newProj, summary: e.target.value })}
                className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
              />
              <input
                placeholder="Tech stack comma-separated (Next.js, TypeScript, PostgreSQL)"
                value={newProj.techStack}
                onChange={(e) => setNewProj({ ...newProj, techStack: e.target.value })}
                className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 font-mono text-xs outline-none"
              />
              <RetroButton type="submit" variant="primary" size="md">
                <span>Publish Project</span>
              </RetroButton>
            </form>
          ) : null}

          {editingProject ? (
            <form
              onSubmit={handleSaveProject}
              className="border-accent-orange bg-card space-y-4 border p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-accent-orange font-mono text-xs uppercase">
                  EDITING // {editingProject.slug}
                </p>
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer font-mono text-xs uppercase"
                >
                  CANCEL
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1 block font-mono text-[10.5px] uppercase">
                    Title
                  </label>
                  <input
                    value={editingProject.title}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, title: e.target.value })
                    }
                    className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-muted-foreground mb-1 block font-mono text-[10.5px] uppercase">
                      Status
                    </label>
                    <select
                      value={editingProject.status}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          status: e.target.value as "published" | "draft",
                        })
                      }
                      className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
                    >
                      <option value="published">published</option>
                      <option value="draft">draft</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-muted-foreground mb-1 block font-mono text-[10.5px] uppercase">
                      Work Status
                    </label>
                    <select
                      value={editingProject.workStatus}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          workStatus: e.target.value as ProjectWorkStatus,
                        })
                      }
                      className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
                    >
                      {WORK_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-muted-foreground mb-1 block font-mono text-[10.5px] uppercase">
                  Summary
                </label>
                <textarea
                  rows={3}
                  value={editingProject.summary}
                  onChange={(e) =>
                    setEditingProject({ ...editingProject, summary: e.target.value })
                  }
                  className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs">
                  <input
                    type="checkbox"
                    checked={editingProject.featured}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, featured: e.target.checked })
                    }
                  />
                  <span>FEATURED ON HOMEPAGE</span>
                </label>

                <RetroButton type="submit" variant="primary" size="md">
                  <span>Save &amp; Revalidate</span>
                </RetroButton>
              </div>
            </form>
          ) : null}

          <div className="border-border divide-border divide-y border">
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                className="bg-surface-deep/60 flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span className="text-accent-orange">
                      #{String(project.sortOrder).padStart(2, "0")}
                    </span>
                    <span className="border-border text-muted-foreground border px-1.5 py-0.5 uppercase">
                      {project.category}
                    </span>
                    <span
                      className={cn(
                        "uppercase",
                        project.status === "published"
                          ? "text-status-positive"
                          : "text-muted-foreground"
                      )}
                    >
                      {project.status}
                    </span>
                    {project.featured ? (
                      <span className="text-accent-orange uppercase">★ FEATURED</span>
                    ) : null}
                  </div>
                  <p className="text-foreground mt-1 truncate text-sm font-semibold">
                    {project.title}
                  </p>
                  <p className="text-muted-foreground mt-0.5 truncate font-mono text-[11px]">
                    /projects/{project.slug} · {project.workStatus} · {project.year}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2 font-mono text-xs">
                  <Link
                    href={`/projects/${project.slug}`}
                    target="_blank"
                    className="border-border text-text-secondary hover:text-foreground inline-flex items-center gap-1 border px-2.5 py-1.5"
                  >
                    <span>VIEW</span>
                    <RetroArrowUpRight className="size-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setEditingProject(project)}
                    className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 cursor-pointer border px-3 py-1.5"
                  >
                    EDIT
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 3: CAREERS */}
      {tab === "careers" ? (
        <div className="space-y-5">
          {editingCareer ? (
            <form
              onSubmit={handleSaveCareer}
              className="border-accent-orange bg-card space-y-4 border p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-accent-orange font-mono text-xs uppercase">
                  EDITING CAREER // {editingCareer.company}
                </p>
                <button
                  type="button"
                  onClick={() => setEditingCareer(null)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer font-mono text-xs uppercase"
                >
                  CANCEL
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  value={editingCareer.role}
                  onChange={(e) => setEditingCareer({ ...editingCareer, role: e.target.value })}
                  className="border-border bg-surface-deep text-foreground border px-3 py-2 text-sm outline-none"
                />
                <input
                  value={editingCareer.company}
                  onChange={(e) => setEditingCareer({ ...editingCareer, company: e.target.value })}
                  className="border-border bg-surface-deep text-foreground border px-3 py-2 text-sm outline-none"
                />
                <input
                  value={editingCareer.period}
                  onChange={(e) => setEditingCareer({ ...editingCareer, period: e.target.value })}
                  className="border-border bg-surface-deep text-foreground border px-3 py-2 font-mono text-xs outline-none"
                />
                <input
                  value={editingCareer.location}
                  onChange={(e) => setEditingCareer({ ...editingCareer, location: e.target.value })}
                  className="border-border bg-surface-deep text-foreground border px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1 block font-mono text-[10.5px] uppercase">
                  Highlights (1 per line)
                </label>
                <textarea
                  rows={4}
                  value={editingCareer.highlights.join("\n")}
                  onChange={(e) =>
                    setEditingCareer({
                      ...editingCareer,
                      highlights: e.target.value.split("\n"),
                    })
                  }
                  className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
                />
              </div>
              <RetroButton type="submit" variant="primary" size="md">
                <span>Save Career &amp; Revalidate</span>
              </RetroButton>
            </form>
          ) : null}

          <div className="border-border divide-border divide-y border">
            {careers.map((entry) => (
              <div
                key={entry.id}
                className="bg-surface-deep/60 flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-foreground text-sm font-semibold">{entry.role}</p>
                  <p className="text-text-secondary mt-0.5 text-xs">
                    {entry.company} · {entry.location} ({entry.employmentType})
                  </p>
                  <p className="text-accent-orange mt-1 font-mono text-[11px]">{entry.period}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingCareer(entry)}
                  className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 shrink-0 cursor-pointer border px-3 py-1.5 font-mono text-xs"
                >
                  EDIT
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 4: PROFILE */}
      {tab === "profile" ? (
        <form onSubmit={handleSaveProfile} className="border-border bg-card space-y-4 border p-6">
          <p className="text-accent-orange font-mono text-xs uppercase">
            SITE PROFILE &amp; AVAILABILITY TELEMETRY
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-muted-foreground mb-1 block font-mono text-[11px] uppercase">
                Availability Label (Hero Bezel)
              </label>
              <input
                value={profile.availabilityLabel}
                onChange={(e) => setProfile({ ...profile, availabilityLabel: e.target.value })}
                className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1 block font-mono text-[11px] uppercase">
                Contact Email
              </label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 font-mono text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-muted-foreground mb-1 block font-mono text-[11px] uppercase">
              Role Headline
            </label>
            <input
              value={profile.role}
              onChange={(e) => setProfile({ ...profile, role: e.target.value })}
              className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
            />
          </div>

          <div>
            <label className="text-muted-foreground mb-1 block font-mono text-[11px] uppercase">
              Hero Tagline
            </label>
            <textarea
              rows={2}
              value={profile.tagline}
              onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
              className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
            />
          </div>

          <div>
            <label className="text-muted-foreground mb-1 block font-mono text-[11px] uppercase">
              About Lead Statement
            </label>
            <textarea
              rows={2}
              value={profile.aboutLead}
              onChange={(e) => setProfile({ ...profile, aboutLead: e.target.value })}
              className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-muted-foreground mb-1 block font-mono text-[11px] uppercase">
                Footer Availability Detail
              </label>
              <textarea
                rows={2}
                value={profile.availabilityDetail}
                onChange={(e) => setProfile({ ...profile, availabilityDetail: e.target.value })}
                className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1 block font-mono text-[11px] uppercase">
                Footer Availability Note
              </label>
              <textarea
                rows={2}
                value={profile.availabilityNote}
                onChange={(e) => setProfile({ ...profile, availabilityNote: e.target.value })}
                className="border-border bg-surface-deep text-foreground w-full border px-3 py-2 text-sm outline-none"
              />
            </div>
          </div>

          <RetroButton type="submit" variant="primary" size="md" disabled={savingProfile}>
            <span>{savingProfile ? "Saving..." : "Save Profile & Revalidate"}</span>
          </RetroButton>
        </form>
      ) : null}

      {/* TAB 5: SECURITY & AUDIT */}
      {tab === "security" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* NIST SP 800-63B-4 / OWASP ASVS Password Rotation */}
          <form
            onSubmit={handleRotatePassword}
            className="border-border bg-card space-y-4 border p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-accent-orange inline-flex items-center gap-2 font-mono text-xs uppercase">
                <RetroShieldIcon className="size-4" />
                <span>ROTATE OPERATOR PASSPHRASE</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  const generated = generateStrongPassword(20);
                  setNewPassword(generated);
                  setShowNewPw(true);
                }}
                className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground cursor-pointer border px-2.5 py-1 font-mono text-[10.5px] uppercase"
              >
                GENERATE CSPRNG
              </button>
            </div>

            <div>
              <label
                htmlFor="sec-cur-pw"
                className="text-muted-foreground mb-1 block font-mono text-[11px] uppercase"
              >
                Current Passphrase
              </label>
              <div className="relative flex items-center">
                <input
                  id="sec-cur-pw"
                  type={showCurrentPw ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="border-border bg-surface-deep text-foreground focus:border-accent-orange w-full border py-2 pr-14 pl-3 font-mono text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((p) => !p)}
                  aria-label={showCurrentPw ? "Hide current passphrase" : "Show current passphrase"}
                  className="text-muted-foreground hover:text-foreground absolute right-2 cursor-pointer px-1.5 font-mono text-[10px] uppercase"
                >
                  {showCurrentPw ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="sec-new-pw"
                className="text-muted-foreground mb-1 block font-mono text-[11px] uppercase"
              >
                New Passphrase (12–128 chars, paste supported)
              </label>
              <div className="relative flex items-center">
                <input
                  id="sec-new-pw"
                  type={showNewPw ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="border-border bg-surface-deep text-foreground focus:border-accent-orange w-full border py-2 pr-14 pl-3 font-mono text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((p) => !p)}
                  aria-label={showNewPw ? "Hide new passphrase" : "Show new passphrase"}
                  className="text-muted-foreground hover:text-foreground absolute right-2 cursor-pointer px-1.5 font-mono text-[10px] uppercase"
                >
                  {showNewPw ? "HIDE" : "SHOW"}
                </button>
              </div>

              {/* Segmented Strength Meter — neutral empty state when empty */}
              <div className="mt-2.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4].map((seg) => (
                  <span
                    key={seg}
                    className={cn(
                      "h-1.5 transition-colors",
                      newPassword.length === 0
                        ? "bg-border"
                        : pwEval.score >= seg
                          ? pwEval.score >= 3
                            ? "bg-status-positive"
                            : "bg-accent-orange"
                          : "bg-border"
                    )}
                  />
                ))}
              </div>

              {/* Checklist — strictly neutral when newPassword === "" */}
              <ul className="mt-3 space-y-1.5 font-mono text-[11px]">
                {pwEval.rules.map((rule) => {
                  const initiated = newPassword.length > 0;
                  return (
                    <li
                      key={rule.id}
                      className={cn(
                        "flex items-center gap-2",
                        !initiated
                          ? "text-muted-foreground"
                          : rule.passed
                            ? "text-status-positive"
                            : "text-accent-orange"
                      )}
                    >
                      <span>{!initiated ? "○" : rule.passed ? "✓" : "✕"}</span>
                      <span>{rule.label}</span>
                    </li>
                  );
                })}
                <li
                  className={cn(
                    "flex items-center gap-2",
                    !newPassword || !pwEval.valid
                      ? "text-muted-foreground"
                      : hibpChecking
                        ? "text-text-secondary"
                        : hibpState?.status === "pwned"
                          ? "text-destructive"
                          : "text-status-positive"
                  )}
                >
                  <span>
                    {!newPassword || !pwEval.valid
                      ? "○"
                      : hibpChecking
                        ? "…"
                        : hibpState?.status === "pwned"
                          ? "✕"
                          : "✓"}
                  </span>
                  <span>
                    {!newPassword || !pwEval.valid
                      ? "HIBP k-Anonymity breach screening (runs once rules pass)"
                      : hibpChecking
                        ? "Checking HIBP k-Anonymity prefix..."
                        : hibpState?.status === "pwned"
                          ? `Breached in ${hibpState.count.toLocaleString("en-US")} dumps — choose another`
                          : hibpState?.status === "skipped"
                            ? "HIBP unavailable — local OWASP rules enforced"
                            : "Not found in known HIBP password breaches"}
                  </span>
                </li>
              </ul>
            </div>

            <RetroButton
              type="submit"
              variant="primary"
              size="md"
              disabled={
                rotatingPw || !currentPassword || !pwEval.valid || hibpState?.status === "pwned"
              }
            >
              <span>{rotatingPw ? "Rotating..." : "Update Passphrase"}</span>
            </RetroButton>
          </form>

          {/* Audit Logs */}
          <div className="border-border bg-card border p-6">
            <p className="text-accent-orange mb-4 font-mono text-xs uppercase">
              RECENT ADMIN AUDIT LOGS
            </p>
            {auditLogs.length === 0 ? (
              <p className="text-muted-foreground font-mono text-xs">No audit events yet.</p>
            ) : (
              <ul className="divide-border max-h-[420px] divide-y overflow-y-auto font-mono text-xs">
                {auditLogs.map((log) => (
                  <li key={log.id} className="py-2.5 first:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-foreground font-semibold">{log.action}</span>
                      <span className="text-muted-foreground text-[10.5px]">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-muted-foreground mt-0.5 text-[11px]">
                      {log.actorEmail} · {log.entityType}:{log.entityId}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
