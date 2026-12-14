"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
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
import { usePathname, useRouter } from "@/i18n/navigation";
import { getCvDownloadProps } from "@/lib/cv";
import {
  OPEN_COMMAND_PALETTE_EVENT,
  OPEN_INQUIRY_EVENT,
  dispatchOpenCommandPalette,
  dispatchOpenInquiry,
  dispatchOpenShortcuts,
} from "@/lib/events";
import { getPwaInstallSnapshot, subscribePwaInstall, triggerPwaInstallPrompt } from "@/lib/pwa";
import { scrollToHashTarget, setPendingHomeHash } from "@/lib/scroll-anchor";
import { cn } from "@/lib/utils";

export {
  OPEN_COMMAND_PALETTE_EVENT,
  OPEN_INQUIRY_EVENT,
  dispatchOpenCommandPalette,
  dispatchOpenInquiry,
};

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

export interface CommandPaletteNote {
  slug: string;
  title: string;
  category: string;
  readingMinutes: number;
  tags: readonly string[];
}

interface CommandPaletteProps {
  email: string;
  projects: CommandPaletteProject[];
  careers: CommandPaletteCareer[];
  notes?: CommandPaletteNote[];
  initialOpen?: boolean;
}

interface PaletteItem {
  id: string;
  group: "ACTIONS" | "SECTIONS" | "NOTES" | "PROJECTS" | "EXPERIENCE";
  code: string;
  label: string;
  sublabel: string;
  keywords: string;
  badge?: string;
  icon: "doc" | "download" | "send" | "copy" | "shield" | "arrow";
  run: () => void;
}

export function CommandPalette({
  email,
  projects,
  careers,
  notes = [],
  initialOpen = false,
}: CommandPaletteProps): React.JSX.Element | null {
  const router = useRouter();
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("common");
  const [open, setOpen] = useState(initialOpen);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [canInstallPwa, setCanInstallPwa] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sync = (): void => setCanInstallPwa(getPwaInstallSnapshot().canPrompt);
    const raf = window.requestAnimationFrame(sync);
    const unsub = subscribePwaInstall(sync);
    return () => {
      window.cancelAnimationFrame(raf);
      unsub();
    };
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  const items = useMemo<PaletteItem[]>(() => {
    const cvDownload = getCvDownloadProps(locale);
    const actions: PaletteItem[] = [
      {
        id: "act-inquiry",
        group: "ACTIONS",
        code: "ACT-01",
        label: t("palette.sendBrief"),
        sublabel: t("palette.sendBriefSub"),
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
        label: t("palette.openResume"),
        sublabel: t("palette.openResumeSub"),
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
        label: t("palette.downloadCv"),
        sublabel: cvDownload.download,
        keywords: "download cv pdf resume ats file",
        badge: locale === "id" ? "PDF ID" : "A4 PDF",
        icon: "download",
        run: () => {
          const link = document.createElement("a");
          link.href = cvDownload.href;
          link.download = cvDownload.download;
          document.body.appendChild(link);
          link.click();
          link.remove();
          close();
        },
      },
      {
        id: "act-notes",
        group: "ACTIONS",
        code: "ACT-04",
        label: t("palette.openNotes"),
        sublabel: t("palette.openNotesSub"),
        keywords: "notes blog articles engineering odoo flutter docker tauri unity writeups",
        badge: "/notes",
        icon: "doc",
        run: () => {
          close();
          router.push("/notes");
        },
      },
      {
        id: "act-uses",
        group: "ACTIONS",
        code: "ACT-05",
        label: t("palette.openUses"),
        sublabel: t("palette.openUsesSub"),
        keywords: "uses hardware workstation editor tools stack docker unity tauri",
        badge: "/uses",
        icon: "doc",
        run: () => {
          close();
          router.push("/uses");
        },
      },
      {
        id: "act-status",
        group: "ACTIONS",
        code: "ACT-06",
        label: t("palette.openStatus"),
        sublabel: t("palette.openStatusSub"),
        keywords: "status health uptime postgres r2 backup telemetry live",
        badge: "/status",
        icon: "shield",
        run: () => {
          close();
          router.push("/status");
        },
      },
      {
        id: "act-copy-email",
        group: "ACTIONS",
        code: "ACT-07",
        label: copiedEmail ? t("palette.emailCopied") : `${t("palette.copyEmail")} (${email})`,
        sublabel: t("palette.copyEmailSub"),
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
        code: "ACT-08",
        label: t("palette.openAdmin"),
        sublabel: t("palette.openAdminSub"),
        keywords: "admin cms dashboard login postgres",
        badge: "/admin",
        icon: "shield",
        run: () => {
          close();
          router.push("/admin");
        },
      },
      {
        id: "act-shortcuts",
        group: "ACTIONS",
        code: "ACT-09",
        label: t("palette.openShortcuts"),
        sublabel: t("palette.openShortcutsSub"),
        keywords: "keyboard shortcuts hotkeys help hud pintasan tombol cepat ?",
        badge: "?",
        icon: "doc",
        run: () => {
          close();
          dispatchOpenShortcuts();
        },
      },
      ...(canInstallPwa
        ? [
            {
              id: "act-install-pwa",
              group: "ACTIONS" as const,
              code: "ACT-10",
              label: t("pwa.installApp"),
              sublabel: t("pwa.installSub"),
              keywords: "install pwa app desktop mobile homescreen offline standalone",
              badge: "PWA",
              icon: "download" as const,
              run: () => {
                close();
                void triggerPwaInstallPrompt();
              },
            },
          ]
        : []),
    ];

    const jumpToSection = (hashId: string): void => {
      close();
      if (pathname === "/" && scrollToHashTarget(hashId, { waitForUnlock: true })) {
        return;
      }
      setPendingHomeHash(hashId);
      router.push("/", { scroll: false });
    };

    const sections: PaletteItem[] = [
      {
        id: "sec-home",
        group: "SECTIONS",
        code: "CH-00",
        label: t("palette.homeLabel"),
        sublabel: t("palette.homeSub"),
        keywords: "home top hero overview metrics beranda",
        icon: "arrow",
        run: () => jumpToSection("top"),
      },
      {
        id: "sec-about",
        group: "SECTIONS",
        code: "CH-01",
        label: `01 / ${t("nav.about")}`,
        sublabel: t("palette.aboutSub"),
        keywords: "about bio profile specs awards certifications tentang",
        icon: "arrow",
        run: () => jumpToSection("about"),
      },
      {
        id: "sec-projects",
        group: "SECTIONS",
        code: "CH-02",
        label: `02 / ${t("nav.projects")}`,
        sublabel: t("palette.projectsSub", { count: projects.length }),
        keywords: "projects portfolio archive work case study nda proyek",
        icon: "arrow",
        run: () => jumpToSection("projects"),
      },
      {
        id: "sec-careers",
        group: "SECTIONS",
        code: "CH-03",
        label: `03 / ${t("nav.careers")}`,
        sublabel: t("palette.careersSub", { count: careers.length }),
        keywords: "careers experience jobs history work timeline karier",
        icon: "arrow",
        run: () => jumpToSection("careers"),
      },
      {
        id: "sec-contact",
        group: "SECTIONS",
        code: "CH-04",
        label: `04 / ${t("nav.contact")}`,
        sublabel: t("palette.contactSub"),
        keywords: "contact socials github linkedin youtube footer kontak",
        icon: "arrow",
        run: () => jumpToSection("contact"),
      },
      {
        id: "sec-notes",
        group: "SECTIONS",
        code: "CH-05",
        label: `05 / ${t("nav.notes")}`,
        sublabel: t("palette.notesSub", { count: notes.length }),
        keywords: "notes blog articles catatan teknis",
        icon: "arrow",
        run: () => {
          close();
          router.push("/notes");
        },
      },
    ];

    const noteItems: PaletteItem[] = notes.map((note, idx) => ({
      id: `note-${note.slug}`,
      group: "NOTES",
      code: `LOG-${String(idx + 1).padStart(2, "0")}`,
      label: note.title,
      sublabel: note.tags.slice(0, 5).join(" · "),
      keywords: `${note.title} ${note.slug} ${note.category} ${note.tags.join(" ")} note article`,
      badge: `${note.category} · ${note.readingMinutes}M`,
      icon: "doc",
      run: () => {
        close();
        router.push(`/notes/${note.slug}`);
      },
    }));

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
      code: `EXP-${String(idx + 1).padStart(2, "0")}`,
      label: `${career.role} — ${career.company}`,
      sublabel: career.period,
      keywords: `${career.role} ${career.company} ${career.period} career experience`,
      badge: "ROLE",
      icon: "arrow",
      run: () => jumpToSection("careers"),
    }));

    return [...actions, ...sections, ...noteItems, ...projectItems, ...careerItems];
  }, [
    canInstallPwa,
    careers,
    close,
    copiedEmail,
    email,
    locale,
    notes,
    pathname,
    projects,
    router,
    t,
  ]);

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
        // Yield Ctrl+K / Cmd+K to AdminCommandPalette on /admin/* routes
        if (pathname?.startsWith("/admin")) return;
        e.preventDefault();
        setOpen((prev) => !prev);
        return;
      }
      if (e.key === "Escape" && open) {
        e.preventDefault();
        close();
      }
    };

    const onOpenEvent = (): void => {
      if (pathname?.startsWith("/admin")) return;
      setOpen(true);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    };
  }, [close, open, pathname]);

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
    "NOTES",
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
                placeholder={t("palette.placeholder")}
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
                  <p className="text-foreground">
                    {t("palette.noMatch")} &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-muted-foreground mt-1.5">{t("palette.noMatchHint")}</p>
                </div>
              ) : (
                groupedOrder.map((group) => {
                  const groupItems = filtered.filter((item) => item.group === group);
                  if (groupItems.length === 0) return null;
                  const groupHeading =
                    group === "ACTIONS"
                      ? t("palette.groupActions")
                      : group === "SECTIONS"
                        ? t("palette.groupSections")
                        : group === "NOTES"
                          ? t("palette.groupNotes")
                          : group === "PROJECTS"
                            ? t("palette.groupProjects")
                            : t("palette.groupCareers");
                  return (
                    <div key={group} className="mb-2 last:mb-0">
                      <p className="text-muted-foreground px-4 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase">
                        {"// "}
                        {groupHeading}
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
