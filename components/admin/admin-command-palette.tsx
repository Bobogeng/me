"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FileText,
  FolderKanban,
  History,
  Image as ImageIcon,
  Inbox,
  Lock,
  Plus,
  Search,
  Shield,
  User,
  Briefcase,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

interface SearchIndex {
  projects: Array<{ id: string; slug: string; title: string; category: string; status: string }>;
  notes: Array<{ id: string; slug: string; title: string; category: string; status: string }>;
  nda: Array<{ id: string; title: string; sector: string; status: string }>;
  careers: Array<{ id: string; role: string; company: string; period: string }>;
  inquiries: Array<{
    id: string;
    ticketId: string;
    name: string;
    projectType: string;
    status: string;
  }>;
}

interface AdminPaletteEntry {
  id: string;
  group: "CREATE" | "SECTIONS" | "PROJECTS" | "NOTES" | "INQUIRIES" | "NDA & CAREERS";
  code: string;
  label: string;
  sublabel: string;
  keywords: string;
  href: string;
  badge?: string;
}

export function AdminCommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): React.JSX.Element | null {
  const router = useRouter();
  const tPal = useTranslations("admin.palette");
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [loading, setLoading] = useState(false);

  const close = useCallback(() => {
    onOpenChange(false);
    setQuery("");
    setActiveIndex(0);
  }, [onOpenChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close, onOpenChange, open]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    if (!index && !loading) {
      let cancelled = false;
      const fetchIndex = async (): Promise<void> => {
        setLoading(true);
        try {
          const res = await fetch("/api/admin/search");
          if (!res.ok || cancelled) return;
          const data = (await res.json()) as SearchIndex;
          if (!cancelled) setIndex(data);
        } finally {
          if (!cancelled) setLoading(false);
        }
      };
      void fetchIndex();
      return () => {
        cancelled = true;
        window.clearTimeout(focusTimer);
      };
    }
    return () => window.clearTimeout(focusTimer);
  }, [index, loading, open]);

  const entries = useMemo<AdminPaletteEntry[]>(() => {
    const createItems: AdminPaletteEntry[] = [
      {
        id: "new-project",
        group: "CREATE",
        code: "NEW-01",
        label: "+ Create New Project",
        sublabel: "/admin/projects/new",
        keywords: "new add create project case study",
        href: "/admin/projects/new",
        badge: "CREATE",
      },
      {
        id: "new-note",
        group: "CREATE",
        code: "NEW-02",
        label: "+ Compose Engineering Note",
        sublabel: "/admin/notes/new",
        keywords: "new add write compose note markdown article blog",
        href: "/admin/notes/new",
        badge: "CREATE",
      },
      {
        id: "new-nda",
        group: "CREATE",
        code: "NEW-03",
        label: "+ Add NDA Dossier",
        sublabel: "/admin/nda/new",
        keywords: "new add confidential nda dossier",
        href: "/admin/nda/new",
        badge: "CREATE",
      },
      {
        id: "new-career",
        group: "CREATE",
        code: "NEW-04",
        label: "+ Add Career Role",
        sublabel: "/admin/careers/new",
        keywords: "new add career role job resume cv",
        href: "/admin/careers/new",
        badge: "CREATE",
      },
    ];

    const sectionItems: AdminPaletteEntry[] = [
      {
        id: "sec-overview",
        group: "SECTIONS",
        code: "ADM-00",
        label: "Admin Overview & Analytics",
        sublabel: "/admin",
        keywords: "overview dashboard analytics telemetry kpi home",
        href: "/admin",
      },
      {
        id: "sec-inquiries",
        group: "SECTIONS",
        code: "ADM-01",
        label: "Project Inquiries",
        sublabel: "/admin/inquiries",
        keywords: "inquiries briefs messages leads clients csv",
        href: "/admin/inquiries",
      },
      {
        id: "sec-projects",
        group: "SECTIONS",
        code: "ADM-02",
        label: "Portfolio Projects",
        sublabel: "/admin/projects",
        keywords: "projects portfolio catalog gallery",
        href: "/admin/projects",
      },
      {
        id: "sec-notes",
        group: "SECTIONS",
        code: "ADM-03",
        label: "Engineering Notes",
        sublabel: "/admin/notes",
        keywords: "notes markdown articles blog",
        href: "/admin/notes",
      },
      {
        id: "sec-subscribers",
        group: "SECTIONS",
        code: "ADM-03B",
        label: "Notes Email Subscribers",
        sublabel: "/admin/subscribers",
        keywords: "subscribers newsletter email double opt-in resend csv export",
        href: "/admin/subscribers",
      },
      {
        id: "sec-nda",
        group: "SECTIONS",
        code: "ADM-04",
        label: "Confidential NDA Dossiers",
        sublabel: "/admin/nda",
        keywords: "nda confidential enterprise",
        href: "/admin/nda",
      },
      {
        id: "sec-careers",
        group: "SECTIONS",
        code: "ADM-05",
        label: "Career Timeline",
        sublabel: "/admin/careers",
        keywords: "careers jobs experience cv resume",
        href: "/admin/careers",
      },
      {
        id: "sec-media",
        group: "SECTIONS",
        code: "ADM-06",
        label: "R2 Media Library",
        sublabel: "/admin/media",
        keywords: "media images uploads r2 bucket orphan assets",
        href: "/admin/media",
      },
      {
        id: "sec-revisions",
        group: "SECTIONS",
        code: "ADM-07",
        label: "Revision History & Trash Restore",
        sublabel: "/admin/revisions",
        keywords: "revisions history trash restore undo backup deleted",
        href: "/admin/revisions",
      },
      {
        id: "sec-profile",
        group: "SECTIONS",
        code: "ADM-08",
        label: "Site Profile & Hero Metrics",
        sublabel: "/admin/profile",
        keywords: "profile bio tagline stats awards portrait bilingual",
        href: "/admin/profile",
      },
      {
        id: "sec-security",
        group: "SECTIONS",
        code: "ADM-09",
        label: "Security, Passkeys, 2FA & Audit Logs",
        sublabel: "/admin/security",
        keywords: "security passkey webauthn totp 2fa password audit telegram",
        href: "/admin/security",
      },
    ];

    if (!index) return [...createItems, ...sectionItems];

    const projectItems: AdminPaletteEntry[] = index.projects.map((p, i) => ({
      id: `p-${p.id}`,
      group: "PROJECTS",
      code: `PRJ-${String(i + 1).padStart(2, "0")}`,
      label: p.title,
      sublabel: `/projects/${p.slug}`,
      keywords: `project edit ${p.title} ${p.slug} ${p.category} ${p.status}`,
      href: `/admin/projects/${encodeURIComponent(p.id)}`,
      badge: p.category,
    }));

    const noteItems: AdminPaletteEntry[] = index.notes.map((n, i) => ({
      id: `n-${n.id}`,
      group: "NOTES",
      code: `LOG-${String(i + 1).padStart(2, "0")}`,
      label: n.title,
      sublabel: `/notes/${n.slug}`,
      keywords: `note edit markdown ${n.title} ${n.slug} ${n.category} ${n.status}`,
      href: `/admin/notes/${encodeURIComponent(n.id)}`,
      badge: n.category,
    }));

    const inquiryItems: AdminPaletteEntry[] = index.inquiries.map((inq) => ({
      id: `inq-${inq.id}`,
      group: "INQUIRIES",
      code: inq.ticketId,
      label: `${inq.name} — ${inq.projectType}`,
      sublabel: `/admin/inquiries/${inq.id}`,
      keywords: `inquiry brief ${inq.ticketId} ${inq.name} ${inq.projectType} ${inq.status}`,
      href: `/admin/inquiries/${encodeURIComponent(inq.id)}`,
      badge: inq.status.toUpperCase(),
    }));

    const miscItems: AdminPaletteEntry[] = [
      ...index.nda.map((d, i) => ({
        id: `nda-${d.id}`,
        group: "NDA & CAREERS" as const,
        code: `NDA-${String(i + 1).padStart(2, "0")}`,
        label: d.title,
        sublabel: `NDA · ${d.sector}`,
        keywords: `nda confidential edit ${d.title} ${d.sector}`,
        href: `/admin/nda/${encodeURIComponent(d.id)}`,
        badge: "NDA",
      })),
      ...index.careers.map((c, i) => ({
        id: `car-${c.id}`,
        group: "NDA & CAREERS" as const,
        code: `CAR-${String(i + 1).padStart(2, "0")}`,
        label: `${c.role} — ${c.company}`,
        sublabel: c.period,
        keywords: `career role edit ${c.role} ${c.company} ${c.period}`,
        href: `/admin/careers/${encodeURIComponent(c.id)}`,
        badge: "CAREER",
      })),
    ];

    return [
      ...createItems,
      ...sectionItems,
      ...inquiryItems,
      ...projectItems,
      ...noteItems,
      ...miscItems,
    ];
  }, [index]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 28);
    const tokens = q.split(/\s+/).filter(Boolean);
    return entries.filter((item) => {
      const hay = `${item.code} ${item.label} ${item.sublabel} ${item.keywords}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [entries, query]);

  const safeIdx = filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-admin-pal-idx="${safeIdx}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [open, safeIdx]);

  if (!open) return null;

  const groups: Array<AdminPaletteEntry["group"]> = [
    "CREATE",
    "SECTIONS",
    "INQUIRIES",
    "PROJECTS",
    "NOTES",
    "NDA & CAREERS",
  ];
  const idxMap = new Map<string, number>();
  filtered.forEach((item, idx) => idxMap.set(item.id, idx));

  const renderGroupIcon = (group: AdminPaletteEntry["group"], id: string) => {
    if (group === "CREATE") return <Plus className="size-3.5 shrink-0" aria-hidden="true" />;
    if (id === "sec-media") return <ImageIcon className="size-3.5 shrink-0" aria-hidden="true" />;
    if (id === "sec-revisions") return <History className="size-3.5 shrink-0" aria-hidden="true" />;
    if (id === "sec-profile") return <User className="size-3.5 shrink-0" aria-hidden="true" />;
    if (id === "sec-security") return <Shield className="size-3.5 shrink-0" aria-hidden="true" />;
    if (group === "INQUIRIES" || id === "sec-inquiries")
      return <Inbox className="size-3.5 shrink-0" aria-hidden="true" />;
    if (group === "NOTES" || id === "sec-notes")
      return <FileText className="size-3.5 shrink-0" aria-hidden="true" />;
    if (id.startsWith("nda-") || id === "sec-nda")
      return <Lock className="size-3.5 shrink-0" aria-hidden="true" />;
    if (id.startsWith("car-") || id === "sec-careers")
      return <Briefcase className="size-3.5 shrink-0" aria-hidden="true" />;
    return <FolderKanban className="size-3.5 shrink-0" aria-hidden="true" />;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Admin Workstation Command Palette"
      className="fixed inset-0 z-[105] flex items-start justify-center bg-[#060504]/80 px-4 pt-[10vh] backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="border-accent-orange/75 bg-surface-deep flex max-h-[75vh] w-full max-w-2xl flex-col overflow-hidden border shadow-[8px_8px_0px_#060504]">
        <div className="border-border retro-hatch-header flex items-center justify-between gap-3 border-b px-4 py-2 font-mono text-[11px] uppercase tabular-nums">
          <span className="text-foreground inline-flex items-center gap-2">
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span>ADMIN WORKSTATION // QUICK JUMP (⌘ K)</span>
          </span>
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground">
              {loading ? "INDEXING..." : `[${String(filtered.length).padStart(2, "0")} MATCHES]`}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="Close admin palette"
              className="text-muted-foreground hover:text-foreground inline-flex size-6 cursor-pointer items-center justify-center"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="border-border bg-card flex items-center gap-3 border-b px-4 py-3">
          <Search className="text-accent-orange size-4 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((p) => (filtered.length === 0 ? 0 : (p + 1) % filtered.length));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((p) =>
                  filtered.length === 0 ? 0 : (p - 1 + filtered.length) % filtered.length
                );
              } else if (e.key === "Enter") {
                e.preventDefault();
                const target = filtered[safeIdx];
                if (target) {
                  close();
                  router.push(target.href);
                }
              }
            }}
            placeholder={tPal("placeholder")}
            aria-label="Search admin workstation"
            className="text-foreground placeholder:text-muted-foreground w-full bg-transparent font-mono text-sm outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="border-border bg-surface-deep text-muted-foreground hover:text-foreground cursor-pointer border px-1.5 py-0.5 font-mono text-[10px]"
            >
              CLR
            </button>
          ) : (
            <kbd className="border-border bg-surface-deep text-muted-foreground border px-1.5 py-0.5 font-mono text-[10px]">
              ESC
            </kbd>
          )}
        </div>

        <div ref={listRef} className="min-h-[160px] flex-1 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <p className="text-muted-foreground px-6 py-10 text-center font-mono text-xs">
              {tPal("empty")}
            </p>
          ) : (
            groups.map((group) => {
              const items = filtered.filter((e) => e.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="mb-2 last:mb-0">
                  <p className="text-muted-foreground px-4 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase">
                    {"// "}
                    {group}
                  </p>
                  <ul>
                    {items.map((item) => {
                      const idx = idxMap.get(item.id) ?? 0;
                      const isActive = idx === safeIdx;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            data-admin-pal-idx={idx}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => {
                              close();
                              router.push(item.href);
                            }}
                            className={cn(
                              "relative flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left transition-colors",
                              isActive
                                ? "bg-accent-orange/15 text-foreground"
                                : "text-text-secondary hover:bg-card/80"
                            )}
                          >
                            {isActive ? (
                              <span
                                aria-hidden="true"
                                className="bg-accent-orange absolute inset-y-0 left-0 w-0.5"
                              />
                            ) : null}
                            <span className="flex min-w-0 items-center gap-3">
                              <span
                                className={cn(
                                  "shrink-0",
                                  isActive ? "text-accent-orange" : "text-muted-foreground"
                                )}
                              >
                                {renderGroupIcon(item.group, item.id)}
                              </span>
                              <span className="text-muted-foreground hidden w-14 shrink-0 font-mono text-[10px] tabular-nums sm:inline">
                                {item.code}
                              </span>
                              <span className="min-w-0">
                                <span className="text-foreground block truncate text-xs font-medium sm:text-sm">
                                  {item.label}
                                </span>
                                <span className="text-muted-foreground block truncate font-mono text-[10.5px]">
                                  {item.sublabel}
                                </span>
                              </span>
                            </span>
                            {item.badge ? (
                              <span className="border-border text-muted-foreground shrink-0 border px-1.5 py-0.5 font-mono text-[9.5px] uppercase">
                                {item.badge}
                              </span>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </div>

        <div className="border-border bg-surface-deep text-muted-foreground flex items-center justify-between gap-3 border-t px-4 py-2 font-mono text-[10px] uppercase">
          <span>{tPal("hint")}</span>
          <span className="text-text-secondary hidden sm:inline">CMS WORKSTATION // ⌘ K</span>
        </div>
      </div>
    </div>
  );
}
