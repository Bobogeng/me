"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { RetroCloseIcon } from "@/components/icons/retro-ui-icons";
import { usePathname } from "@/i18n/navigation";
import { OPEN_SHORTCUTS_EVENT } from "@/lib/events";

interface ShortcutRow {
  keys: readonly string[];
  label: string;
}

interface ShortcutGroup {
  heading: string;
  rows: readonly ShortcutRow[];
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

export function KeyboardShortcutsModal({
  initialOpen = false,
}: {
  initialOpen?: boolean;
}): React.JSX.Element | null {
  const t = useTranslations("common.shortcuts");
  const pathname = usePathname();
  const [open, setOpen] = useState(initialOpen);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (pathname?.startsWith("/admin")) return;
      if (e.key === "Escape" && open) {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === "?" && !e.metaKey && !e.ctrlKey && !e.altKey && !isEditableTarget(e.target)) {
        if (!open && document.querySelector('[role="dialog"]')) return;
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    const onOpenEvent = (): void => {
      if (pathname?.startsWith("/admin")) return;
      setOpen(true);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_SHORTCUTS_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_SHORTCUTS_EVENT, onOpenEvent);
    };
  }, [close, open, pathname]);

  if (!open) return null;

  const groups: readonly ShortcutGroup[] = [
    {
      heading: t("groupGlobal"),
      rows: [
        { keys: ["⌘", "K"], label: t("cmdPalette") },
        { keys: ["?"], label: t("openHud") },
        { keys: ["ESC"], label: t("closeModal") },
      ],
    },
    {
      heading: t("groupDrawer"),
      rows: [
        { keys: ["0", "–", "4"], label: t("drawerJump") },
        { keys: ["↑", "↓"], label: t("drawerArrows") },
        { keys: ["ENTER"], label: t("drawerDeploy") },
      ],
    },
    {
      heading: t("groupReader"),
      rows: [
        { keys: ["←", "K"], label: t("prevItem") },
        { keys: ["→", "J"], label: t("nextItem") },
      ],
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("title")}
      data-testid="keyboard-shortcuts-modal"
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="border-accent-orange/65 bg-surface-deep flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden border shadow-[8px_8px_0px_#060504]">
        <div className="border-border retro-hatch-header flex items-center justify-between gap-3 border-b px-4 py-2.5 font-mono text-[11px] uppercase">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span className="text-foreground font-semibold">{t("header")}</span>
          </span>
          <button
            type="button"
            onClick={close}
            aria-label={t("closeAria")}
            className="border-border bg-card text-muted-foreground hover:border-accent-orange hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center border transition-colors"
          >
            <RetroCloseIcon className="size-3.5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6">
          <h2 className="font-display text-foreground text-2xl font-semibold tracking-[-0.015em]">
            {t("title")}
          </h2>
          <p className="text-text-secondary mt-1.5 text-sm leading-6">{t("subtitle")}</p>

          <div className="mt-6 space-y-5">
            {groups.map((group) => (
              <div key={group.heading} className="border-border bg-card border">
                <p className="border-border bg-surface-deep/75 text-accent-orange border-b px-3.5 py-2 font-mono text-[10px] tracking-[0.08em] uppercase">
                  {group.heading}
                </p>
                <ul className="divide-border divide-y">
                  {group.rows.map((row) => (
                    <li
                      key={row.label}
                      className="flex items-center justify-between gap-4 px-3.5 py-2.5 text-sm"
                    >
                      <span className="text-foreground/90">{row.label}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px]">
                        {row.keys.map((key, idx) =>
                          key === "–" ? (
                            <span key={idx} className="text-muted-foreground px-0.5">
                              –
                            </span>
                          ) : (
                            <kbd
                              key={idx}
                              className="border-border-strong bg-surface-deep text-accent-orange min-w-[1.6rem] border px-1.5 py-0.5 text-center font-semibold"
                            >
                              {key}
                            </kbd>
                          )
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="border-border bg-card flex items-center justify-between gap-3 border-t px-4 py-2.5 font-mono text-[10.5px] uppercase">
          <span className="text-muted-foreground">{t("footerTip")}</span>
          <kbd className="border-border bg-surface-deep text-foreground border px-1.5 py-0.5">
            ESC
          </kbd>
        </div>
      </div>
    </div>
  );
}
