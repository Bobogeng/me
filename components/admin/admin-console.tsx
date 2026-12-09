"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  RetroArrowUpRight,
  RetroCheckIcon,
  RetroCopyIcon,
  RetroDownloadIcon,
  RetroSendIcon,
  RetroShieldIcon,
} from "@/components/icons/retro-ui-icons";
import { RetroButton } from "@/components/retro/retro-button";
import {
  RetroCheckbox,
  RetroInput,
  RetroOtpInput,
  RetroSelect,
  RetroTextarea,
  type RetroSelectOption,
} from "@/components/retro/retro-form-controls";
import { RetroPanel } from "@/components/retro/retro-panel";
import {
  checkHibpPwned,
  evaluatePasswordPolicy,
  generateStrongPassword,
  type HibpCheckResult,
} from "@/lib/auth/password-policy";
import type { AnalyticsSummary } from "@/lib/analytics/telemetry";
import type { EngineeringNote } from "@/lib/content/notes-seed";
import type {
  CareerEntry,
  ConfidentialProject,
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

type AdminTab =
  | "inquiries"
  | "analytics"
  | "projects"
  | "nda"
  | "careers"
  | "notes"
  | "profile"
  | "security";

const CATEGORY_OPTIONS: readonly RetroSelectOption[] = [
  { value: "Web", label: "Web" },
  { value: "Mobile", label: "Mobile" },
  { value: "ERP", label: "ERP" },
  { value: "Game", label: "Game" },
  { value: "Tools", label: "Tools" },
  { value: "UI/UX", label: "UI/UX" },
];

const WORK_STATUS_OPTIONS: readonly RetroSelectOption[] = [
  { value: "Production", label: "Production" },
  { value: "Shipped", label: "Shipped" },
  { value: "In development", label: "In development" },
];

const PUBLISH_STATUS_OPTIONS: readonly RetroSelectOption[] = [
  { value: "published", label: "Published", meta: "LIVE" },
  { value: "draft", label: "Draft", meta: "HIDDEN" },
];

const NOTE_CATEGORY_OPTIONS: readonly RetroSelectOption[] = [
  { value: "ERP", label: "ERP" },
  { value: "Mobile", label: "Mobile" },
  { value: "Infrastructure", label: "Infrastructure" },
  { value: "Web", label: "Web" },
  { value: "Game", label: "Game" },
];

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
  const [tab, setTab] = useState<AdminTab>("inquiries");
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [inquiries, setInquiries] = useState<AdminInquiryItem[]>(initialInquiries);
  const [inquiryFilter, setInquiryFilter] = useState<"all" | "new" | "replied" | "archived">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Projects state + rich editing + media upload
  const [projects, setProjects] = useState<PortfolioProject[]>(initialProjects);
  const [projectSearch, setProjectSearch] = useState("");
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<"front" | "back" | null>(null);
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

  // NDA Confidential Projects
  const [ndaList, setNdaList] = useState<ConfidentialProject[]>(initialNda);
  const [editingNda, setEditingNda] = useState<ConfidentialProject | null>(null);
  const [creatingNda, setCreatingNda] = useState(false);
  const [newNda, setNewNda] = useState({
    title: "",
    sector: "",
    year: "2026",
    summary: "",
    techStack: "",
  });

  // Careers
  const [careers, setCareers] = useState<CareerEntry[]>(initialCareers);
  const [editingCareer, setEditingCareer] = useState<CareerEntry | null>(null);

  // Engineering Notes
  const [notes, setNotes] = useState<EngineeringNote[]>(initialNotes);
  const [editingNote, setEditingNote] = useState<EngineeringNote | null>(null);
  const [creatingNote, setCreatingNote] = useState(false);
  const [newNote, setNewNote] = useState({
    title: "",
    slug: "",
    category: "Infrastructure" as EngineeringNote["category"],
    status: "published" as "published" | "draft",
    excerpt: "",
    tags: "",
    contentMd: "",
  });

  // Profile
  const [profile, setProfile] = useState<SiteProfile>(initialProfile);
  const [savingProfile, setSavingProfile] = useState(false);

  // Security, 2FA & Alerts
  const [auditLogs] = useState<AdminAuditLogItem[]>(initialAuditLogs);
  const [revalidating, setRevalidating] = useState(false);
  const [testingAlert, setTestingAlert] = useState(false);

  const [totpEnabled, setTotpEnabled] = useState(initialTotpEnabled);
  const [recoveryRemaining, setRecoveryRemaining] = useState(initialRecoveryRemaining);
  const [totpSetup, setTotpSetup] = useState<{ secret: string; qrSvg: string } | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState("");
  const [freshRecoveryCodes, setFreshRecoveryCodes] = useState<string[] | null>(null);
  const [totpActionPw, setTotpActionPw] = useState("");
  const [totpBusy, setTotpBusy] = useState(false);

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
    window.setTimeout(() => setToast(null), 4500);
  };

  const pwEval = useMemo(
    () => evaluatePasswordPolicy(newPassword, { email: actorEmail, name: profile.fullName }),
    [actorEmail, newPassword, profile.fullName]
  );

  const hibpState = hibpRecord && hibpRecord.password === newPassword ? hibpRecord.result : null;
  const hibpChecking = Boolean(newPassword && pwEval.valid && !hibpState);

  useEffect(() => {
    if (!newPassword || !pwEval.valid) return;
    let cancelled = false;
    const targetPassword = newPassword;
    const timer = window.setTimeout(async () => {
      const result = await checkHibpPwned(targetPassword);
      if (!cancelled) setHibpRecord({ password: targetPassword, result });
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
        "Portfolio cache invalidated across /, /resume, /notes, /llms.txt, and sitemap."
      );
    } catch {
      showToast("err", "Failed to revalidate cache.");
    } finally {
      setRevalidating(false);
    }
  };

  const handleTestTelegram = async (): Promise<void> => {
    setTestingAlert(true);
    try {
      const res = await fetch("/api/admin/alerts/test", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        showToast("err", data.error ?? "Test alert failed.");
        return;
      }
      showToast("ok", "Test Telegram notification delivered.");
    } finally {
      setTestingAlert(false);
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

  const handleProjectMediaUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    slot: "front" | "back"
  ): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !editingProject) return;
    setUploadingSlot(slot);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("slug", editingProject.slug);
      fd.append("slot", slot);
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        storage?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        showToast("err", data.error ?? "Upload failed.");
        return;
      }
      setEditingProject((prev) => {
        if (!prev) return prev;
        const curFront = prev.shots?.front ?? prev.previewImage ?? "";
        const curBack = prev.shots?.back ?? data.url!;
        return {
          ...prev,
          previewImage: slot === "front" ? data.url : (prev.previewImage ?? data.url),
          shots: {
            front: slot === "front" ? data.url! : curFront || data.url!,
            back: slot === "back" ? data.url! : curBack,
          },
        };
      });
      showToast(
        "ok",
        `Uploaded & converted to WebP (${data.storage?.toUpperCase()}). Save project to publish.`
      );
    } finally {
      setUploadingSlot(null);
      e.target.value = "";
    }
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
    setProjects((prev) =>
      prev
        .map((p) => (p.id === data.project!.id ? data.project! : p))
        .sort((a, b) => a.sortOrder - b.sortOrder)
    );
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

  const handleSaveNda = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!editingNda) return;
    const res = await fetch("/api/admin/confidential", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingNda),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      item?: ConfidentialProject;
      error?: string;
    };
    if (!res.ok || !data.item) {
      showToast("err", data.error ?? "Failed to update NDA entry.");
      return;
    }
    setNdaList((prev) => prev.map((x) => (x.id === data.item!.id ? data.item! : x)));
    setEditingNda(null);
    showToast("ok", `Updated NDA dossier "${data.item.title}".`);
  };

  const handleCreateNda = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    const res = await fetch("/api/admin/confidential", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newNda,
        techStack: newNda.techStack
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      item?: ConfidentialProject;
      error?: string;
    };
    if (!res.ok || !data.item) {
      showToast("err", data.error ?? "Failed to add NDA dossier.");
      return;
    }
    setNdaList((prev) => [...prev, data.item!]);
    setCreatingNda(false);
    setNewNda({ title: "", sector: "", year: "2026", summary: "", techStack: "" });
    showToast("ok", `Added NDA dossier "${data.item.title}".`);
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
    showToast("ok", `Updated "${data.career.role}" & revalidated live CV / resume.`);
  };

  const handleCreateNote = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    const res = await fetch("/api/admin/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newNote,
        tags: newNote.tags
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    const data = (await res.json()) as { ok?: boolean; note?: EngineeringNote; error?: string };
    if (!res.ok || !data.note) {
      showToast("err", data.error ?? "Failed to create engineering note.");
      return;
    }
    setNotes((prev) => [data.note!, ...prev]);
    setCreatingNote(false);
    setNewNote({
      title: "",
      slug: "",
      category: "Infrastructure",
      status: "published",
      excerpt: "",
      tags: "",
      contentMd: "",
    });
    showToast("ok", `Published note "${data.note.title}" to /notes.`);
  };

  const handleSaveNote = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!editingNote) return;
    const res = await fetch("/api/admin/notes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editingNote,
        expectedUpdatedAt: editingNote.updatedAt,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; note?: EngineeringNote; error?: string };
    if (!res.ok || !data.note) {
      showToast("err", data.error ?? "Failed to update note.");
      return;
    }
    setNotes((prev) => prev.map((n) => (n.id === data.note!.id ? data.note! : n)));
    setEditingNote(null);
    showToast("ok", `Saved "${data.note.title}" & revalidated /notes.`);
  };

  const handleDeleteNote = async (id: string): Promise<void> => {
    const res = await fetch(`/api/admin/notes?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("err", "Failed to delete note.");
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== id));
    showToast("ok", "Note deleted.");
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
          taglineId: profile.taglineId ?? "",
          availabilityLabel: profile.availabilityLabel,
          availabilityLabelId: profile.availabilityLabelId ?? "",
          availabilityDetail: profile.availabilityDetail,
          availabilityDetailId: profile.availabilityDetailId ?? "",
          availabilityNote: profile.availabilityNote,
          availabilityNoteId: profile.availabilityNoteId ?? "",
          aboutLead: profile.aboutLead,
          aboutLeadId: profile.aboutLeadId ?? "",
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
      showToast("ok", "Site profile saved & live cache + CV revalidated.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleStartTotpSetup = async (): Promise<void> => {
    setTotpBusy(true);
    try {
      const res = await fetch("/api/admin/auth/totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setup" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        secret?: string;
        qrSvg?: string;
        error?: string;
      };
      if (!res.ok || !data.secret || !data.qrSvg) {
        showToast("err", data.error ?? "Could not initialize 2FA setup.");
        return;
      }
      setTotpSetup({ secret: data.secret, qrSvg: data.qrSvg });
      setTotpVerifyCode("");
      setFreshRecoveryCodes(null);
    } finally {
      setTotpBusy(false);
    }
  };

  const handleEnableTotp = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setTotpBusy(true);
    try {
      const res = await fetch("/api/admin/auth/totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "enable", code: totpVerifyCode }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        recoveryCodes?: string[];
        error?: string;
      };
      if (!res.ok || !data.recoveryCodes) {
        showToast("err", data.error ?? "Code verification failed.");
        return;
      }
      setTotpEnabled(true);
      setTotpSetup(null);
      setFreshRecoveryCodes(data.recoveryCodes);
      setRecoveryRemaining(data.recoveryCodes.length);
      showToast("ok", "TOTP 2FA enabled! Save your 8 single-use recovery codes below.");
    } finally {
      setTotpBusy(false);
    }
  };

  const handleTotpProtectedAction = async (
    action: "disable" | "regenerate-codes"
  ): Promise<void> => {
    if (!totpActionPw) {
      showToast("err", "Enter your current passphrase to confirm.");
      return;
    }
    setTotpBusy(true);
    try {
      const res = await fetch("/api/admin/auth/totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, currentPassword: totpActionPw }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        recoveryCodes?: string[];
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error ?? "Action failed.");
        return;
      }
      setTotpActionPw("");
      if (action === "disable") {
        setTotpEnabled(false);
        setRecoveryRemaining(0);
        setFreshRecoveryCodes(null);
        showToast("ok", "TOTP 2FA disabled.");
      } else if (data.recoveryCodes) {
        setFreshRecoveryCodes(data.recoveryCodes);
        setRecoveryRemaining(data.recoveryCodes.length);
        showToast("ok", "8 fresh single-use recovery codes issued.");
      }
    } finally {
      setTotpBusy(false);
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

      {/* TAB 1B: FIRST-PARTY PRIVACY-FRIENDLY ANALYTICS */}
      {tab === "analytics" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              {
                code: "AN-01",
                label: `Pageviews (${initialAnalytics.windowDays}d)`,
                val: String(initialAnalytics.totals.pageviews),
              },
              {
                code: "AN-02",
                label: `CV Downloads (${initialAnalytics.windowDays}d)`,
                val: String(initialAnalytics.totals.cvDownloads),
              },
              {
                code: "AN-03",
                label: `Brief Submissions (${initialAnalytics.windowDays}d)`,
                val: String(initialAnalytics.totals.inquiries),
              },
              {
                code: "AN-04",
                label: "CV + Brief Conv.",
                val: `${initialAnalytics.totals.conversionRatePct}%`,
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
              {(() => {
                const maxPv = Math.max(
                  1,
                  ...initialAnalytics.dailySeries.map((pt) => pt.pageviews)
                );
                return (
                  <div className="grid h-44 grid-cols-14 items-end gap-2 pt-4">
                    {initialAnalytics.dailySeries.map((pt) => {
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
                          <span className="text-muted-foreground font-mono text-[9px] tabular-nums">
                            {pt.day.slice(8)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </RetroPanel>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <RetroPanel
              chamfer="sm"
              headerLeft={
                <>
                  <span aria-hidden="true" className="bg-status-positive size-1.5 shrink-0" />
                  <span>TOP PROJECTS ({initialAnalytics.windowDays}D)</span>
                </>
              }
              showVents={false}
            >
              {initialAnalytics.topProjects.length === 0 ? (
                <p className="text-muted-foreground p-5 font-mono text-xs">
                  No project pageviews logged in this window yet.
                </p>
              ) : (
                <ul className="divide-border divide-y font-mono text-xs">
                  {initialAnalytics.topProjects.map((row) => (
                    <li
                      key={row.path}
                      className="flex items-center justify-between gap-3 px-4 py-2.5"
                    >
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
                  <span>TOP ENGINEERING NOTES ({initialAnalytics.windowDays}D)</span>
                </>
              }
              showVents={false}
            >
              {initialAnalytics.topNotes.length === 0 ? (
                <p className="text-muted-foreground p-5 font-mono text-xs">
                  No note pageviews logged in this window yet.
                </p>
              ) : (
                <ul className="divide-border divide-y font-mono text-xs">
                  {initialAnalytics.topNotes.map((row) => (
                    <li
                      key={row.path}
                      className="flex items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <span className="text-foreground truncate">{row.path}</span>
                      <span className="text-accent-orange shrink-0 tabular-nums">{row.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </RetroPanel>
          </div>
        </div>
      ) : null}

      {/* TAB 2: PROJECTS (FULL RICH EDITOR + R2 MEDIA UPLOAD) */}
      {tab === "projects" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <RetroInput
              type="text"
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              placeholder="Filter projects by title, slug, or tech stack..."
              className="max-w-md font-mono text-xs"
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
                <RetroInput
                  required
                  placeholder="Project title"
                  value={newProj.title}
                  onChange={(e) => setNewProj({ ...newProj, title: e.target.value })}
                />
                <RetroInput
                  required
                  placeholder="slug-lowercase-hyphen"
                  value={newProj.slug}
                  onChange={(e) => setNewProj({ ...newProj, slug: e.target.value })}
                  className="font-mono"
                />
                <RetroSelect
                  label="Category"
                  menuTitle="PROJECT // CATEGORY"
                  value={newProj.category}
                  onValueChange={(v) => setNewProj({ ...newProj, category: v as ProjectCategory })}
                  options={CATEGORY_OPTIONS}
                />
                <RetroSelect
                  label="Work Status"
                  menuTitle="PROJECT // STATUS"
                  value={newProj.workStatus}
                  onValueChange={(v) =>
                    setNewProj({ ...newProj, workStatus: v as ProjectWorkStatus })
                  }
                  options={WORK_STATUS_OPTIONS}
                />
              </div>
              <RetroTextarea
                required
                rows={3}
                placeholder="Project summary..."
                value={newProj.summary}
                onChange={(e) => setNewProj({ ...newProj, summary: e.target.value })}
              />
              <RetroInput
                placeholder="Tech stack comma-separated (Next.js, TypeScript, PostgreSQL)"
                value={newProj.techStack}
                onChange={(e) => setNewProj({ ...newProj, techStack: e.target.value })}
                className="font-mono text-xs"
              />
              <div className="flex flex-wrap items-center justify-between gap-4">
                <RetroCheckbox
                  checked={newProj.featured}
                  onCheckedChange={(checked) => setNewProj({ ...newProj, featured: checked })}
                  label="Featured on Homepage"
                />
                <RetroButton type="submit" variant="primary" size="md">
                  <span>Publish Project</span>
                </RetroButton>
              </div>
            </form>
          ) : null}

          {editingProject ? (
            <form
              onSubmit={handleSaveProject}
              className="border-accent-orange bg-card space-y-5 border p-5 sm:p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-accent-orange font-mono text-xs uppercase">
                  RICH EDITOR // {editingProject.slug}
                </p>
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer font-mono text-xs uppercase"
                >
                  CANCEL
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Title
                  </label>
                  <RetroInput
                    value={editingProject.title}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, title: e.target.value })
                    }
                  />
                </div>
                <RetroSelect
                  label="Category"
                  menuTitle="PROJECT // CATEGORY"
                  value={editingProject.category}
                  onValueChange={(v) =>
                    setEditingProject({ ...editingProject, category: v as ProjectCategory })
                  }
                  options={CATEGORY_OPTIONS}
                />
                <RetroSelect
                  label="Visibility"
                  menuTitle="PUBLISH // STATE"
                  value={editingProject.status}
                  onValueChange={(v) =>
                    setEditingProject({ ...editingProject, status: v as "published" | "draft" })
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <RetroSelect
                  label="Work Status"
                  menuTitle="DELIVERY // STATE"
                  value={editingProject.workStatus}
                  onValueChange={(v) =>
                    setEditingProject({ ...editingProject, workStatus: v as ProjectWorkStatus })
                  }
                  options={WORK_STATUS_OPTIONS}
                />
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Year
                  </label>
                  <RetroInput
                    type="number"
                    value={editingProject.year}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        year: Number.parseInt(e.target.value, 10) || 2026,
                      })
                    }
                    className="font-mono"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Sort Order
                  </label>
                  <RetroInput
                    type="number"
                    value={editingProject.sortOrder}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        sortOrder: Number.parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Role
                  </label>
                  <RetroInput
                    value={editingProject.role ?? ""}
                    onChange={(e) => setEditingProject({ ...editingProject, role: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Scope
                  </label>
                  <RetroInput
                    value={editingProject.scope ?? ""}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, scope: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (EN)
                  </label>
                  <RetroTextarea
                    rows={2}
                    value={editingProject.summary}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, summary: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Summary (ID — Optional Override)
                  </label>
                  <RetroTextarea
                    rows={2}
                    placeholder="Kosongkan untuk memakai terjemahan bawaan sistem..."
                    value={editingProject.summaryId ?? ""}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, summaryId: e.target.value })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Overview Paragraphs (blank line separates paragraphs)
                </label>
                <RetroTextarea
                  rows={4}
                  value={(editingProject.overview ?? []).join("\n\n")}
                  onChange={(e) =>
                    setEditingProject({
                      ...editingProject,
                      overview: e.target.value
                        .split(/\n\s*\n/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Tech Stack (comma-separated)
                  </label>
                  <RetroInput
                    value={editingProject.techStack.join(", ")}
                    onChange={(e) =>
                      setEditingProject({
                        ...editingProject,
                        techStack: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                    Architecture Note
                  </label>
                  <RetroInput
                    value={editingProject.architectureNote}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, architectureNote: e.target.value })
                    }
                    className="font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Key Outcomes (1 per line)
                </label>
                <RetroTextarea
                  rows={3}
                  value={(editingProject.outcomes ?? []).join("\n")}
                  onChange={(e) =>
                    setEditingProject({
                      ...editingProject,
                      outcomes: e.target.value.split("\n"),
                    })
                  }
                />
              </div>

              {/* Media Upload Box (Sharp -> WebP + OG JPG -> Cloudflare R2 / Local) */}
              <div className="border-border bg-surface-deep/75 space-y-3 border p-4">
                <p className="text-accent-orange font-mono text-[11px] uppercase">
                  MEDIA UPLOAD // AUTO-WEBP + OG-JPG (
                  {r2Configured ? "CLOUDFLARE R2" : "LOCAL VOLUME"})
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-muted-foreground block font-mono text-[10.5px] uppercase">
                      VIEW-01 (Front Screenshot)
                    </label>
                    <RetroInput
                      value={editingProject.shots?.front ?? editingProject.previewImage ?? ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          previewImage: e.target.value,
                          shots: {
                            front: e.target.value,
                            back: editingProject.shots?.back ?? e.target.value,
                          },
                        })
                      }
                      placeholder="/images/projects/... or https://media.bobogeng.com/..."
                      className="font-mono text-xs"
                    />
                    <label className="border-border-strong bg-card text-foreground hover:border-accent-orange inline-flex cursor-pointer items-center gap-2 border px-3 py-1.5 font-mono text-[11px] uppercase">
                      <span>
                        {uploadingSlot === "front" ? "Uploading..." : "Upload Front Image"}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        className="sr-only"
                        disabled={uploadingSlot !== null}
                        onChange={(e) => void handleProjectMediaUpload(e, "front")}
                      />
                    </label>
                  </div>

                  <div className="space-y-2">
                    <label className="text-muted-foreground block font-mono text-[10.5px] uppercase">
                      VIEW-02 (Back Screenshot)
                    </label>
                    <RetroInput
                      value={editingProject.shots?.back ?? ""}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          shots: {
                            front: editingProject.shots?.front ?? editingProject.previewImage ?? "",
                            back: e.target.value,
                          },
                        })
                      }
                      placeholder="/images/projects/... or https://media.bobogeng.com/..."
                      className="font-mono text-xs"
                    />
                    <label className="border-border-strong bg-card text-foreground hover:border-accent-orange inline-flex cursor-pointer items-center gap-2 border px-3 py-1.5 font-mono text-[11px] uppercase">
                      <span>{uploadingSlot === "back" ? "Uploading..." : "Upload Back Image"}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        className="sr-only"
                        disabled={uploadingSlot !== null}
                        onChange={(e) => void handleProjectMediaUpload(e, "back")}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <RetroCheckbox
                  checked={editingProject.featured}
                  onCheckedChange={(checked) =>
                    setEditingProject({ ...editingProject, featured: checked })
                  }
                  label="Featured on Homepage"
                />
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

      {/* TAB 3: NDA CONFIDENTIAL DOSSIERS */}
      {tab === "nda" ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-muted-foreground font-mono text-xs uppercase">
              CONFIDENTIAL ENTERPRISE DOSSIERS ({ndaList.length})
            </p>
            <RetroButton
              type="button"
              variant="primary"
              size="md"
              onClick={() => setCreatingNda((p) => !p)}
            >
              <span>{creatingNda ? "Close Form" : "+ Add NDA Dossier"}</span>
            </RetroButton>
          </div>

          {creatingNda ? (
            <form
              onSubmit={handleCreateNda}
              className="border-accent-orange/50 bg-card space-y-4 border p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <RetroInput
                  required
                  placeholder="NDA System Title"
                  value={newNda.title}
                  onChange={(e) => setNewNda({ ...newNda, title: e.target.value })}
                  className="sm:col-span-2"
                />
                <RetroInput
                  required
                  placeholder="Sector (e.g. FinTech)"
                  value={newNda.sector}
                  onChange={(e) => setNewNda({ ...newNda, sector: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <RetroInput
                  placeholder="Year (e.g. 2025 — 2026)"
                  value={newNda.year}
                  onChange={(e) => setNewNda({ ...newNda, year: e.target.value })}
                  className="font-mono"
                />
                <RetroInput
                  placeholder="Tech stack comma-separated"
                  value={newNda.techStack}
                  onChange={(e) => setNewNda({ ...newNda, techStack: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>
              <RetroTextarea
                required
                rows={3}
                placeholder="Redacted engineering summary..."
                value={newNda.summary}
                onChange={(e) => setNewNda({ ...newNda, summary: e.target.value })}
              />
              <RetroButton type="submit" variant="primary" size="md">
                <span>Save NDA Dossier</span>
              </RetroButton>
            </form>
          ) : null}

          {editingNda ? (
            <form
              onSubmit={handleSaveNda}
              className="border-accent-orange bg-card space-y-4 border p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-accent-orange font-mono text-xs uppercase">
                  EDITING NDA // {editingNda.id}
                </p>
                <button
                  type="button"
                  onClick={() => setEditingNda(null)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer font-mono text-xs uppercase"
                >
                  CANCEL
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <RetroInput
                  value={editingNda.title}
                  onChange={(e) => setEditingNda({ ...editingNda, title: e.target.value })}
                  className="sm:col-span-2"
                />
                <RetroSelect
                  value={editingNda.status}
                  onValueChange={(v) =>
                    setEditingNda({ ...editingNda, status: v as "published" | "draft" })
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                  menuTitle="NDA // STATUS"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <RetroInput
                  value={editingNda.sector}
                  onChange={(e) => setEditingNda({ ...editingNda, sector: e.target.value })}
                />
                <RetroInput
                  value={editingNda.year}
                  onChange={(e) => setEditingNda({ ...editingNda, year: e.target.value })}
                  className="font-mono"
                />
              </div>
              <RetroTextarea
                rows={3}
                value={editingNda.summary}
                onChange={(e) => setEditingNda({ ...editingNda, summary: e.target.value })}
              />
              <RetroButton type="submit" variant="primary" size="md">
                <span>Save NDA &amp; Revalidate</span>
              </RetroButton>
            </form>
          ) : null}

          <div className="border-border divide-border divide-y border">
            {ndaList.map((item) => (
              <div
                key={item.id}
                className="bg-surface-deep/60 flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-foreground text-sm font-semibold">{item.title}</p>
                  <p className="text-muted-foreground mt-0.5 font-mono text-[11px]">
                    {item.sector} · {item.year} · {item.status.toUpperCase()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingNda(item)}
                  className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 shrink-0 cursor-pointer border px-3 py-1.5 font-mono text-xs"
                >
                  EDIT
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 4: CAREERS */}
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
                <RetroInput
                  value={editingCareer.role}
                  onChange={(e) => setEditingCareer({ ...editingCareer, role: e.target.value })}
                />
                <RetroInput
                  value={editingCareer.company}
                  onChange={(e) => setEditingCareer({ ...editingCareer, company: e.target.value })}
                />
                <RetroInput
                  value={editingCareer.period}
                  onChange={(e) => setEditingCareer({ ...editingCareer, period: e.target.value })}
                  className="font-mono text-xs"
                />
                <RetroSelect
                  value={editingCareer.status}
                  onValueChange={(v) =>
                    setEditingCareer({ ...editingCareer, status: v as "published" | "draft" })
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                  menuTitle="CAREER // VISIBILITY"
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Highlights (1 per line)
                </label>
                <RetroTextarea
                  rows={4}
                  value={editingCareer.highlights.join("\n")}
                  onChange={(e) =>
                    setEditingCareer({ ...editingCareer, highlights: e.target.value.split("\n") })
                  }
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

      {/* TAB 5: ENGINEERING NOTES (/notes MARKDOWN CRUD) */}
      {tab === "notes" ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-muted-foreground font-mono text-xs uppercase">
              ENGINEERING NOTES // POSTGRESQL MARKDOWN ({notes.length})
            </p>
            <RetroButton
              type="button"
              variant="primary"
              size="md"
              onClick={() => setCreatingNote((p) => !p)}
            >
              <span>{creatingNote ? "Close Editor" : "+ New Engineering Note"}</span>
            </RetroButton>
          </div>

          {creatingNote ? (
            <form
              onSubmit={handleCreateNote}
              className="border-accent-orange/50 bg-card space-y-4 border p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <RetroInput
                  required
                  placeholder="Article title"
                  value={newNote.title}
                  onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                />
                <RetroInput
                  required
                  placeholder="article-slug-lowercase"
                  value={newNote.slug}
                  onChange={(e) => setNewNote({ ...newNote, slug: e.target.value })}
                  className="font-mono"
                />
                <RetroSelect
                  label="Category"
                  menuTitle="NOTE // CATEGORY"
                  value={newNote.category}
                  onValueChange={(v) =>
                    setNewNote({ ...newNote, category: v as EngineeringNote["category"] })
                  }
                  options={NOTE_CATEGORY_OPTIONS}
                />
                <RetroSelect
                  label="Publish Status"
                  menuTitle="NOTE // STATUS"
                  value={newNote.status}
                  onValueChange={(v) =>
                    setNewNote({ ...newNote, status: v as "published" | "draft" })
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                />
              </div>
              <RetroInput
                placeholder="Tags comma-separated (Odoo 19, PostgreSQL, Docker)"
                value={newNote.tags}
                onChange={(e) => setNewNote({ ...newNote, tags: e.target.value })}
                className="font-mono text-xs"
              />
              <RetroTextarea
                required
                rows={2}
                placeholder="Short excerpt for /notes card & SEO description..."
                value={newNote.excerpt}
                onChange={(e) => setNewNote({ ...newNote, excerpt: e.target.value })}
              />
              <RetroTextarea
                required
                rows={10}
                placeholder="Write Markdown body (## Headings, ```code blocks```, > callouts, - lists)..."
                value={newNote.contentMd}
                onChange={(e) => setNewNote({ ...newNote, contentMd: e.target.value })}
                className="font-mono text-xs"
              />
              <RetroButton type="submit" variant="primary" size="md">
                <span>Publish Note</span>
              </RetroButton>
            </form>
          ) : null}

          {editingNote ? (
            <form
              onSubmit={handleSaveNote}
              className="border-accent-orange bg-card space-y-4 border p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-accent-orange font-mono text-xs uppercase">
                  EDITING NOTE // /notes/{editingNote.slug}
                </p>
                <button
                  type="button"
                  onClick={() => setEditingNote(null)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer font-mono text-xs uppercase"
                >
                  CANCEL
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <RetroInput
                  value={editingNote.title}
                  onChange={(e) => setEditingNote({ ...editingNote, title: e.target.value })}
                  className="sm:col-span-2"
                />
                <RetroSelect
                  value={editingNote.status}
                  onValueChange={(v) =>
                    setEditingNote({ ...editingNote, status: v as "published" | "draft" })
                  }
                  options={PUBLISH_STATUS_OPTIONS}
                  menuTitle="NOTE // STATUS"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <RetroSelect
                  value={editingNote.category}
                  onValueChange={(v) =>
                    setEditingNote({
                      ...editingNote,
                      category: v as EngineeringNote["category"],
                    })
                  }
                  options={NOTE_CATEGORY_OPTIONS}
                  menuTitle="NOTE // CATEGORY"
                />
                <RetroInput
                  value={editingNote.tags.join(", ")}
                  onChange={(e) =>
                    setEditingNote({
                      ...editingNote,
                      tags: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="font-mono text-xs"
                />
              </div>
              <RetroTextarea
                rows={2}
                value={editingNote.excerpt}
                onChange={(e) => setEditingNote({ ...editingNote, excerpt: e.target.value })}
              />
              <RetroTextarea
                rows={12}
                value={editingNote.contentMd}
                onChange={(e) => setEditingNote({ ...editingNote, contentMd: e.target.value })}
                className="font-mono text-xs"
              />
              <RetroButton type="submit" variant="primary" size="md">
                <span>Save Note &amp; Revalidate</span>
              </RetroButton>
            </form>
          ) : null}

          <div className="border-border divide-border divide-y border">
            {notes.map((note) => (
              <div
                key={note.id}
                className="bg-surface-deep/60 flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span className="border-border text-accent-orange border px-1.5 py-0.5 uppercase">
                      {note.category}
                    </span>
                    <span className="text-status-positive uppercase">{note.status}</span>
                    <span className="text-muted-foreground">{note.readingMinutes} min read</span>
                  </div>
                  <p className="text-foreground mt-1 truncate text-sm font-semibold">
                    {note.title}
                  </p>
                  <p className="text-muted-foreground mt-0.5 truncate font-mono text-[11px]">
                    /notes/{note.slug}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 font-mono text-xs">
                  <Link
                    href={`/notes/${note.slug}`}
                    target="_blank"
                    className="border-border text-text-secondary hover:text-foreground inline-flex items-center gap-1 border px-2.5 py-1.5"
                  >
                    <span>READ</span>
                    <RetroArrowUpRight className="size-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setEditingNote(note)}
                    className="border-accent-orange/50 text-accent-orange hover:bg-accent-orange/15 cursor-pointer border px-3 py-1.5"
                  >
                    EDIT
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteNote(note.id)}
                    className="border-destructive/40 text-destructive hover:bg-destructive/10 cursor-pointer border px-2.5 py-1.5"
                  >
                    DEL
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 6: PROFILE */}
      {tab === "profile" ? (
        <form onSubmit={handleSaveProfile} className="border-border bg-card space-y-4 border p-6">
          <p className="text-accent-orange font-mono text-xs uppercase">
            SITE PROFILE &amp; AVAILABILITY TELEMETRY
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                Availability Label (Hero Bezel)
              </label>
              <RetroInput
                value={profile.availabilityLabel}
                onChange={(e) => setProfile({ ...profile, availabilityLabel: e.target.value })}
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                Contact Email
              </label>
              <RetroInput
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="font-mono"
              />
            </div>
          </div>

          <div>
            <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
              Role Headline
            </label>
            <RetroInput
              value={profile.role}
              onChange={(e) => setProfile({ ...profile, role: e.target.value })}
            />
          </div>

          <div>
            <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
              Hero Tagline
            </label>
            <RetroTextarea
              rows={2}
              value={profile.tagline}
              onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
            />
          </div>

          <div>
            <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
              About Lead Statement
            </label>
            <RetroTextarea
              rows={2}
              value={profile.aboutLead}
              onChange={(e) => setProfile({ ...profile, aboutLead: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                Footer Availability Detail
              </label>
              <RetroTextarea
                rows={2}
                value={profile.availabilityDetail}
                onChange={(e) => setProfile({ ...profile, availabilityDetail: e.target.value })}
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase">
                Footer Availability Note
              </label>
              <RetroTextarea
                rows={2}
                value={profile.availabilityNote}
                onChange={(e) => setProfile({ ...profile, availabilityNote: e.target.value })}
              />
            </div>
          </div>

          <div className="border-border bg-surface-deep/75 space-y-4 border p-4">
            <p className="text-accent-orange font-mono text-[11px] uppercase">
              BILINGUAL OVERRIDES // BAHASA INDONESIA (OPTIONAL)
            </p>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                Availability Label (ID)
              </label>
              <RetroInput
                placeholder="Terbuka untuk proyek selektif"
                value={profile.availabilityLabelId ?? ""}
                onChange={(e) => setProfile({ ...profile, availabilityLabelId: e.target.value })}
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                Hero Tagline (ID)
              </label>
              <RetroTextarea
                rows={2}
                placeholder="Kosongkan untuk memakai terjemahan Indonesia bawaan..."
                value={profile.taglineId ?? ""}
                onChange={(e) => setProfile({ ...profile, taglineId: e.target.value })}
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                About Lead Statement (ID)
              </label>
              <RetroTextarea
                rows={2}
                placeholder="Kosongkan untuk memakai terjemahan Indonesia bawaan..."
                value={profile.aboutLeadId ?? ""}
                onChange={(e) => setProfile({ ...profile, aboutLeadId: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Footer Availability Detail (ID)
                </label>
                <RetroTextarea
                  rows={2}
                  placeholder="Kosongkan untuk default bawaan..."
                  value={profile.availabilityDetailId ?? ""}
                  onChange={(e) => setProfile({ ...profile, availabilityDetailId: e.target.value })}
                />
              </div>
              <div>
                <label className="text-muted-foreground mb-1.5 block font-mono text-[10.5px] uppercase">
                  Footer Availability Note (ID)
                </label>
                <RetroTextarea
                  rows={2}
                  placeholder="Kosongkan untuk default bawaan..."
                  value={profile.availabilityNoteId ?? ""}
                  onChange={(e) => setProfile({ ...profile, availabilityNoteId: e.target.value })}
                />
              </div>
            </div>
          </div>

          <RetroButton type="submit" variant="primary" size="md" disabled={savingProfile}>
            <span>{savingProfile ? "Saving..." : "Save Profile & Revalidate"}</span>
          </RetroButton>
        </form>
      ) : null}

      {/* TAB 7: SECURITY, TOTP 2FA, TELEGRAM ALERTS & AUDIT LOGS */}
      {tab === "security" ? (
        <div className="space-y-6">
          {/* Ops & Telegram Alerting Bar */}
          <div className="border-border bg-card flex flex-col justify-between gap-4 border p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-accent-orange font-mono text-xs uppercase">
                OPS TELEMETRY // ALERTS &amp; LIVE CV
              </p>
              <p className="text-text-secondary mt-1.5 font-mono text-xs">
                Telegram Bot:{" "}
                <span
                  className={telegramConfigured ? "text-status-positive" : "text-accent-orange"}
                >
                  {telegramConfigured ? "CONFIGURED" : "AWAITING TELEGRAM_BOT_TOKEN IN VPS .ENV"}
                </span>{" "}
                · R2 Media:{" "}
                <span className={r2Configured ? "text-status-positive" : "text-text-secondary"}>
                  {r2Configured ? "ACTIVE (media.bobogeng.com)" : "LOCAL FALLBACK"}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <RetroButton
                type="button"
                variant="secondary"
                size="md"
                disabled={testingAlert}
                onClick={handleTestTelegram}
              >
                <RetroSendIcon className="size-4" />
                <span>{testingAlert ? "Sending..." : "Send Test Telegram Alert"}</span>
              </RetroButton>
              <RetroButton href="/api/cv?inline=1" target="_blank" variant="secondary" size="md">
                <span>Preview Live CV PDF</span>
                <RetroArrowUpRight className="size-3.5" />
              </RetroButton>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* TOTP 2FA Panel */}
            <div className="border-border bg-card space-y-4 border p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-accent-orange inline-flex items-center gap-2 font-mono text-xs uppercase">
                  <RetroShieldIcon className="size-4" />
                  <span>TWO-FACTOR AUTHENTICATION (TOTP 2FA)</span>
                </p>
                <span
                  className={cn(
                    "border px-2 py-0.5 font-mono text-[10px] uppercase",
                    totpEnabled
                      ? "border-status-positive/45 bg-status-positive/10 text-status-positive"
                      : "border-border text-muted-foreground"
                  )}
                >
                  {totpEnabled ? `ENABLED · ${recoveryRemaining} CODES LEFT` : "OPT-IN · OFF"}
                </span>
              </div>

              {!totpEnabled && !totpSetup ? (
                <div className="space-y-4">
                  <p className="text-text-secondary text-sm leading-relaxed">
                    Protect your Admin CMS with Google Authenticator, 1Password, or Bitwarden TOTP
                    plus 8 single-use Crockford recovery codes stored strictly as SHA-256 hashes.
                  </p>
                  <RetroButton
                    type="button"
                    variant="primary"
                    size="md"
                    disabled={totpBusy}
                    onClick={handleStartTotpSetup}
                  >
                    <span>{totpBusy ? "Generating..." : "Enroll Authenticator App"}</span>
                  </RetroButton>
                </div>
              ) : null}

              {totpSetup ? (
                <form onSubmit={handleEnableTotp} className="space-y-4">
                  <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    <div
                      className="border-accent-orange/50 shrink-0 border bg-[#f5f0e6] p-2"
                      dangerouslySetInnerHTML={{ __html: totpSetup.qrSvg }}
                    />
                    <div className="min-w-0 space-y-2">
                      <p className="text-foreground text-sm font-medium">
                        1. Scan QR in your Authenticator App
                      </p>
                      <p className="text-muted-foreground font-mono text-[11px] break-all">
                        Manual key: <span className="text-accent-orange">{totpSetup.secret}</span>
                      </p>
                      <p className="text-text-secondary text-xs">
                        2. Enter the 6-digit code below to verify and activate 2FA.
                      </p>
                    </div>
                  </div>
                  <RetroOtpInput
                    value={totpVerifyCode}
                    onChange={setTotpVerifyCode}
                    disabled={totpBusy}
                  />
                  <div className="flex items-center gap-3">
                    <RetroButton
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={totpBusy || totpVerifyCode.length < 6}
                    >
                      <span>{totpBusy ? "Activating..." : "Verify & Enable 2FA"}</span>
                    </RetroButton>
                    <RetroButton
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={() => setTotpSetup(null)}
                    >
                      <span>Cancel</span>
                    </RetroButton>
                  </div>
                </form>
              ) : null}

              {freshRecoveryCodes ? (
                <div className="border-accent-orange/60 bg-surface-deep space-y-3 border p-4">
                  <p className="text-accent-orange font-mono text-xs font-semibold uppercase">
                    SAVE THESE 8 RECOVERY CODES NOW (SHOWN ONCE)
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    {freshRecoveryCodes.map((code) => (
                      <div
                        key={code}
                        className="border-border bg-card text-foreground border px-2.5 py-1.5 text-center tracking-[0.12em]"
                      >
                        {code}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(freshRecoveryCodes.join("\n"));
                      showToast("ok", "Recovery codes copied to clipboard.");
                    }}
                    className="border-border text-text-secondary hover:text-foreground cursor-pointer border px-3 py-1.5 font-mono text-[11px] uppercase"
                  >
                    Copy all 8 codes
                  </button>
                </div>
              ) : null}

              {totpEnabled ? (
                <div className="border-border space-y-3 border-t pt-4">
                  <label className="text-muted-foreground block font-mono text-[11px] uppercase">
                    Confirm Passphrase to Rotate Codes or Disable 2FA
                  </label>
                  <RetroInput
                    type="password"
                    value={totpActionPw}
                    onChange={(e) => setTotpActionPw(e.target.value)}
                    placeholder="Current operator passphrase"
                    className="font-mono"
                  />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <RetroButton
                      type="button"
                      variant="secondary"
                      size="md"
                      disabled={totpBusy || !totpActionPw}
                      onClick={() => void handleTotpProtectedAction("regenerate-codes")}
                    >
                      <span>Regenerate 8 Codes</span>
                    </RetroButton>
                    <RetroButton
                      type="button"
                      variant="secondary"
                      size="md"
                      disabled={totpBusy || !totpActionPw}
                      onClick={() => void handleTotpProtectedAction("disable")}
                    >
                      <span>Disable 2FA</span>
                    </RetroButton>
                  </div>
                </div>
              ) : null}
            </div>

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
                  className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                >
                  Current Passphrase
                </label>
                <div className="relative flex items-center">
                  <RetroInput
                    id="sec-cur-pw"
                    type={showCurrentPw ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="pr-14 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((p) => !p)}
                    aria-label={
                      showCurrentPw ? "Hide current passphrase" : "Show current passphrase"
                    }
                    className="text-muted-foreground hover:text-foreground absolute right-2 cursor-pointer px-1.5 font-mono text-[10px] uppercase"
                  >
                    {showCurrentPw ? "HIDE" : "SHOW"}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="sec-new-pw"
                  className="text-muted-foreground mb-1.5 block font-mono text-[11px] uppercase"
                >
                  New Passphrase (12–128 chars, paste supported)
                </label>
                <div className="relative flex items-center">
                  <RetroInput
                    id="sec-new-pw"
                    type={showNewPw ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pr-14 font-mono"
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

                {/* Segmented Strength Meter — strictly neutral when empty */}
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
          </div>

          {/* Audit Logs */}
          <div className="border-border bg-card border p-6">
            <p className="text-accent-orange mb-4 font-mono text-xs uppercase">
              RECENT ADMIN AUDIT LOGS
            </p>
            {auditLogs.length === 0 ? (
              <p className="text-muted-foreground font-mono text-xs">No audit events yet.</p>
            ) : (
              <ul className="divide-border max-h-[340px] divide-y overflow-y-auto font-mono text-xs">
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
