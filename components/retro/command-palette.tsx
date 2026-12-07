"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  RetroArrowUpRight,
  RetroCheckIcon,
  RetroCloseIcon,
  RetroCopyIcon,
  RetroDocumentIcon,
  RetroDownloadIcon,
  RetroSearchIcon,
  RetroSendIcon,
  RetroShieldIcon,
} from "@/components/icons/retro-ui-icons";
import { CV_PDF_FILENAME, CV_PDF_PATH } from "@/lib/cv";
import { cn } from "@/lib/utils";

export interface CommandPaletteProject {
  slug: string;
  title: string;
  category: string;
  year: number;
  workStatus: string;
  techStack: readonly string[];
}

export interface CommandPaletteCareer {
  id: string;
  role: string;
  company: string;
  period: string;
}

interface CommandPaletteProps {
  email: string;
  projects: CommandPaletteProject[];
  careers: CommandPaletteCareer[];
}

interface PaletteItem {
  id: string;
  group: "ACTIONS" | "SECTIONS" | "PROJECTS" | "EXPERIENCE";
  code: string;
  label: string;
  sublabel: string;
  keywords: string;
  badge?: string;
  icon: "doc" | "download" | "send" | "copy" | "shield" | "arrow";
  run: () => void;
}

export const OPEN_COMMAND_PALETTE_EVENT = "bobogeng:open-command-palette";
export const OPEN_INQUIRY_EVENT = "bobogeng:open-inquiry";

export function dispatchOpenCommandPalette(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
  }
}

export function dispatchOpenInquiry(subject?: string): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_INQUIRY_EVENT, { detail: { subject } }));
  }
}

export function CommandPalette({
  email,
  projects,
  careers,
}: CommandPaletteProps): React.JSX.Element | null {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  const items = useMemo<PaletteItem[]>(() => {
    const actions: PaletteItem[] = [
      {
        id: "act-inquiry",
        group: "ACTIONS",
        code: "ACT-01",
        label: "Send Project Brief / Inquiry",
        sublabel: "Open direct encrypted brief form for consulting or builds",
        keywords: "contact inquiry brief hire consult freelance project form email",
        badge: "DIRECT",
        icon: "send",
        run: () => {
          close();
          dispatchOpenInquiry();
        },
      },
      {
        id: "act-resume",
        group: "ACTIONS",
        code: "ACT-02",
        label: "Open Interactive /resume",
        sublabel: "Printable A4 ATS Curriculum Vitae dossier",
        keywords: "resume cv curriculum vitae print pdf experience",
        badge: "/resume",
        icon: "doc",
        run: () => {
          close();
          router.push("/resume");
        },
      },
      {
        id: "act-cv-pdf",
        group: "ACTIONS",
        code: "ACT-03",
        label: "Download ATS CV (PDF)",
        sublabel: CV_PDF_FILENAME,
        keywords: "download cv pdf resume ats file",
        badge: "A4 PDF",
        icon: "download",
        run: () => {
          const link = document.createElement("a");
          link.href = CV_PDF_PATH;
          link.download = CV_PDF_FILENAME;
          document.body.appendChild(link);
          link.click();
          link.remove();
          close();
        },
      },
      {
        id: "act-copy-email",
        group: "ACTIONS",
        code: "ACT-04",
        label: copiedEmail ? "Email Copied to Clipboard" : `Copy Email (${email})`,
        sublabel: "Direct comms address",
        keywords: `copy email mailto contact ${email}`,
        badge: copiedEmail ? "COPIED" : "CLIP",
        icon: "copy",
        run: () => {
          if (navigator.clipboard) {
            void navigator.clipboard.writeText(email);
            setCopiedEmail(true);
            window.setTimeout(() => setCopiedEmail(false), 2000);
          } else {
            window.location.href = `mailto:${email}`;
          }
        },
      },
      {
        id: "act-admin",
        group: "ACTIONS",
        code: "ACT-05",
        label: "Open Admin CMS Console",
        sublabel: "Protected PostgreSQL content & inquiries dashboard",
        keywords: "admin cms dashboard login postgres",
        badge: "/admin",
        icon: "shield",
        run: () => {
          close();
          router.push("/admin");
        },
      },
    ];

    const sections: PaletteItem[] = [
      {
        id: "sec-home",
        group: "SECTIONS",
        code: "CH-00",
        label: "Home — Command Deck",
        sublabel: "Hero viewport, metrics & Bayer 4×4 graphite rig",
        keywords: "home top hero overview metrics",
        icon: "arrow",
        run: () => {
          close();
          router.push("/#top");
        },
      },
      {
        id: "sec-about",
        group: "SECTIONS",
        code: "CH-01",
        label: "01 / About & Credentials",
        sublabel: "Profile specs, portrait & 7 verified awards",
        keywords: "about bio profile specs awards certifications",
        icon: "arrow",
        run: () => {
          close();
          router.push("/#about");
        },
      },
      {
        id: "sec-projects",
        group: "SECTIONS",
        code: "CH-02",
        label: "02 / Projects Archive",
        sublabel: `${projects.length} public systems + 4 NDA enterprise dossiers`,
        keywords: "projects portfolio archive work case study nda",
        icon: "arrow",
        run: () => {
          close();
          router.push("/#projects");
        },
      },
      {
        id: "sec-careers",
        group: "SECTIONS",
        code: "CH-03",
        label: "03 / Service Record (Careers)",
        sublabel: `${careers.length} engineering roles (2021 — 2026)`,
        keywords: "careers experience jobs history work timeline",
        icon: "arrow",
        run: () => {
          close();
          router.push("/#careers");
        },
      },
      {
        id: "sec-contact",
        group: "SECTIONS",
        code: "CH-04",
        label: "04 / Contact & Direct Channels",
        sublabel: "GitHub, LinkedIn, YouTube & direct inquiry",
        keywords: "contact socials github linkedin youtube footer",
        icon: "arrow",
        run: () => {
          close();
          router.push("/#contact");
        },
      },
    ];

    const projectItems: PaletteItem[] = projects.map((project, idx) => ({
      id: `proj-${project.slug}`,
      group: "PROJECTS",
      code: `MOD-${String(idx + 1).padStart(2, "0")}`,
      label: project.title,
      sublabel: project.techStack.slice(0, 5).join(" · "),
      keywords: `${project.title} ${project.slug} ${project.category} ${project.workStatus} ${project.year} ${project.techStack.join(" ")}`,
      badge: `${project.category} · ${project.year}`,
      icon: "arrow",
      run: () => {
        close();
        router.push(`/projects/${project.slug}`);
      },
    }));

    const careerItems: PaletteItem[] = careers.map((career, idx) => ({
      id: `car-${career.id}`,
      group: "EXPERIENCE",
      code: `LOG-${String(idx + 1).padStart(2, "0")}`,
      label: `${career.role} — ${career.company}`,
      sublabel: career.period,
      keywords: `${career.role} ${career.company} ${career.period} career experience`,
      badge: "ROLE",
      icon: "arrow",
      run: () => {
        close();
        router.push("/#careers");
      },
    }));

    return [...actions, ...sections, ...projectItems, ...careerItems];
  }, [careers, close, copiedEmail, email, projects, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    const tokens = q.split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      const hay = `${item.label} ${item.sublabel} ${item.code} ${item.keywords}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [items, query]);

  const safeActiveIndex = filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
        return;
      }
      if (e.key === "Escape" && open) {
        e.preventDefault();
        close();
      }
    };

    const onOpenEvent = (): void => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    };
  }, [close, open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-palette-idx="${safeActiveIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [open, safeActiveIndex]);

  if (!open) return null;

  const groupedOrder: Array<PaletteItem["group"]> = [
    "ACTIONS",
    "SECTIONS",
    "PROJECTS",
    "EXPERIENCE",
  ];
  const indexLookup = new Map<string, number>();
  filtered.forEach((item, idx) => indexLookup.set(item.id, idx));

  const renderIcon = (icon: PaletteItem["icon"], active: boolean): React.JSX.Element => {
    const cls = cn(
      "size-4 shrink-0 transition-colors",
      active ? "text-accent-orange" : "text-muted-foreground"
    );
    switch (icon) {
      case "doc":
        return <RetroDocumentIcon className={cls} />;
      case "download":
        return <RetroDownloadIcon className={cls} />;
      case "send":
        return <RetroSendIcon className={cls} />;
      case "copy":
        return copiedEmail ? (
          <RetroCheckIcon className="text-status-positive size-4 shrink-0" />
        ) : (
          <RetroCopyIcon className={cls} />
        );
      case "shield":
        return <RetroShieldIcon className={cls} />;
      default:
        return <RetroArrowUpRight className={cls} />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bobogeng Tactical Command Palette"
      className="fixed inset-0 z-[85] flex items-start justify-center bg-[#060504]/80 px-4 pt-[10vh] backdrop-blur-[2px] print:hidden"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="retro-chassis-shadow w-full max-w-2xl">
        <div data-chamfer="md" className="retro-chamfer-outer !bg-[rgba(255,102,0,0.62)]">
          <div className="retro-chamfer-inner bg-surface-deep flex max-h-[76vh] flex-col overflow-hidden">
            {/* Top hardware bezel */}
            <div className="border-border retro-hatch-header flex items-center justify-between gap-3 border-b px-4 py-2 font-mono text-[11px] uppercase tabular-nums">
              <span className="text-foreground inline-flex items-center gap-2">
                <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
                <span>CMD {"// TACTICAL LAUNCHER"}</span>
              </span>
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground">
                  [{String(filtered.length).padStart(2, "0")} MATCHES]
                </span>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close command palette"
                  className="text-muted-foreground hover:text-foreground focus-visible:ring-accent-orange inline-flex size-6 cursor-pointer items-center justify-center border border-transparent transition-colors outline-none focus-visible:ring-2"
                >
                  <RetroCloseIcon className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Search Input */}
            <div className="border-border bg-card flex items-center gap-3 border-b px-4 py-3">
              <RetroSearchIcon className="text-foreground size-4 shrink-0" />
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
                    setActiveIndex((prev) =>
                      filtered.length === 0 ? 0 : (prev + 1) % filtered.length
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveIndex((prev) =>
                      filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length
                    );
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    filtered[safeActiveIndex]?.run();
                  }
                }}
                placeholder="Search 20 projects, tech stack (Odoo 19, Flutter, Unity), /resume, or actions..."
                aria-label="Search commands and projects"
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
                  className="border-border bg-surface-deep text-muted-foreground hover:text-foreground cursor-pointer border px-1.5 py-0.5 font-mono text-[10px] uppercase"
                >
                  CLR
                </button>
              ) : (
                <kbd className="border-border bg-surface-deep text-muted-foreground hidden border px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                  ESC
                </kbd>
              )}
            </div>

            {/* Results List */}
            <div ref={listRef} className="min-h-[160px] flex-1 overflow-y-auto py-2">
              {filtered.length === 0 ? (
                <div className="px-6 py-10 text-center font-mono text-xs">
                  <p className="text-foreground">NO MATCH FOR &ldquo;{query}&rdquo;</p>
                  <p className="text-muted-foreground mt-1.5">
                    Try searching &ldquo;Odoo 19&rdquo;, &ldquo;Flutter&rdquo;, &ldquo;Unity&rdquo;,
                    &ldquo;resume&rdquo;, or &ldquo;brief&rdquo;.
                  </p>
                </div>
              ) : (
                groupedOrder.map((group) => {
                  const groupItems = filtered.filter((item) => item.group === group);
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={group} className="mb-2 last:mb-0">
                      <p className="text-muted-foreground px-4 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase">
                        {"// "}
                        {group}
                      </p>
                      <ul>
                        {groupItems.map((item) => {
                          const idx = indexLookup.get(item.id) ?? 0;
                          const isActive = idx === safeActiveIndex;
                          return (
                            <li key={item.id}>
                              <button
                                type="button"
                                data-palette-idx={idx}
                                onMouseEnter={() => setActiveIndex(idx)}
                                onClick={() => item.run()}
                                className={cn(
                                  "relative flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors outline-none",
                                  isActive
                                    ? "bg-accent-orange/14 text-foreground"
                                    : "text-text-secondary hover:bg-surface-raised/50"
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
                                      "w-12 shrink-0 font-mono text-[10.5px] tabular-nums",
                                      isActive ? "text-accent-orange" : "text-muted-foreground"
                                    )}
                                  >
                                    {item.code}
                                  </span>
                                  <span className="min-w-0">
                                    <span className="text-foreground block truncate text-sm font-medium">
                                      {item.label}
                                    </span>
                                    <span className="text-muted-foreground block truncate font-mono text-[11px]">
                                      {item.sublabel}
                                    </span>
                                  </span>
                                </span>

                                <span className="flex shrink-0 items-center gap-2.5">
                                  {item.badge ? (
                                    <span
                                      className={cn(
                                        "hidden border px-1.5 py-0.5 font-mono text-[10px] uppercase sm:inline-block",
                                        isActive
                                          ? "border-accent-orange/50 text-accent-orange"
                                          : "border-border text-muted-foreground"
                                      )}
                                    >
                                      {item.badge}
                                    </span>
                                  ) : null}
                                  {renderIcon(item.icon, isActive)}
                                </span>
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

            {/* Bottom Legend */}
            <div className="border-border bg-surface-deep text-muted-foreground flex items-center justify-between gap-3 border-t px-4 py-2 font-mono text-[10px] tracking-[0.06em] uppercase">
              <span>[↑↓] NAVIGATE · [ENTER] EXECUTE · [ESC] CLOSE</span>
              <span className="text-text-secondary hidden sm:inline">BOBOGENG // CTRL+K</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
