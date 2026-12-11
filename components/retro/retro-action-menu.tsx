"use client";

import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Menu } from "@base-ui/react/menu";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export type RetroActionMenuItem =
  | {
      type?: "item";
      id: string;
      label: string;
      icon?: ReactNode;
      tone?: "default" | "accent" | "positive" | "danger";
      disabled?: boolean;
      onSelect: () => void;
    }
  | {
      type: "link";
      id: string;
      label: string;
      href: string;
      external?: boolean;
      icon?: ReactNode;
    }
  | {
      type: "separator";
      id: string;
    };

export interface RetroActionMenuProps {
  label: string;
  menuTitle?: string;
  items: readonly RetroActionMenuItem[];
  align?: "start" | "center" | "end";
}

/**
 * Compact Amber CRT row-action overflow menu powered by @base-ui/react/menu.
 * Groups secondary and destructive actions behind a single accessible trigger so
 * data table Action columns stay compact and prevent accidental destructive clicks.
 */
export function RetroActionMenu({
  label,
  menuTitle = "ROW // ACTIONS",
  items,
  align = "end",
}: RetroActionMenuProps): React.JSX.Element {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label={label}
        data-action-menu-trigger="true"
        className="border-border bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground data-[popup-open]:border-accent-orange data-[popup-open]:text-accent-orange focus-visible:ring-accent-orange inline-flex size-8 cursor-pointer items-center justify-center border transition-colors outline-none focus-visible:ring-2"
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner sideOffset={5} align={align} className="z-[100] outline-none">
          <Menu.Popup className="border-accent-orange/60 bg-surface-deep min-w-[12.5rem] overflow-hidden border shadow-[6px_6px_0px_#060504] outline-none">
            <div
              aria-hidden="true"
              className="border-border retro-hatch-header text-muted-foreground flex items-center justify-between border-b px-3 py-1.5 font-mono text-[9.5px] tracking-[0.08em] uppercase"
            >
              <span>{menuTitle}</span>
            </div>

            <div className="py-1">
              {items.map((entry) => {
                if (entry.type === "separator") {
                  return <div key={entry.id} role="separator" className="bg-border my-1 h-px" />;
                }

                if (entry.type === "link") {
                  const isInternal = entry.href.startsWith("/") && !entry.external;
                  return (
                    <Menu.LinkItem
                      key={entry.id}
                      href={isInternal ? undefined : entry.href}
                      render={isInternal ? <Link href={entry.href} /> : undefined}
                      target={entry.external ? "_blank" : undefined}
                      rel={entry.external ? "noopener noreferrer" : undefined}
                      className="text-text-secondary data-[highlighted]:bg-accent-orange/15 data-[highlighted]:text-foreground flex cursor-pointer items-center gap-2.5 px-3 py-2 font-mono text-xs transition-colors outline-none select-none"
                    >
                      {entry.icon ? (
                        <span className="shrink-0 opacity-85" aria-hidden="true">
                          {entry.icon}
                        </span>
                      ) : null}
                      <span className="truncate">{entry.label}</span>
                    </Menu.LinkItem>
                  );
                }

                return (
                  <Menu.Item
                    key={entry.id}
                    disabled={entry.disabled}
                    onClick={entry.onSelect}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left font-mono text-xs transition-colors outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40",
                      entry.tone === "danger"
                        ? "text-destructive data-[highlighted]:bg-destructive/15"
                        : entry.tone === "positive"
                          ? "text-status-positive data-[highlighted]:bg-status-positive/15"
                          : entry.tone === "accent"
                            ? "text-accent-orange data-[highlighted]:bg-accent-orange/15"
                            : "text-text-secondary data-[highlighted]:bg-accent-orange/15 data-[highlighted]:text-foreground"
                    )}
                  >
                    {entry.icon ? (
                      <span className="shrink-0 opacity-85" aria-hidden="true">
                        {entry.icon}
                      </span>
                    ) : null}
                    <span className="truncate">{entry.label}</span>
                  </Menu.Item>
                );
              })}
            </div>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
