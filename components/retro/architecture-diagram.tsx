"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { RetroPanel } from "@/components/retro/retro-panel";
import { getArchitectureBlueprint } from "@/lib/content/architecture-blueprints";
import { pickLocaleText } from "@/lib/i18n/locale-text";
import { cn } from "@/lib/utils";

const TIERS = ["EDGE / CLIENT", "CORE ENGINE", "DATA / INFRA"] as const;

export function ArchitectureDiagram({ slug }: { slug: string }): React.JSX.Element | null {
  const locale = useLocale();
  const blueprint = getArchitectureBlueprint(slug);
  const [selectedId, setSelectedId] = useState<string>(blueprint?.nodes[0]?.id ?? "");

  if (!blueprint) return null;

  const activeNode = blueprint.nodes.find((n) => n.id === selectedId) ?? blueprint.nodes[0];
  const connectedIds = new Set<string>([
    ...(activeNode?.connectsTo ?? []),
    ...blueprint.nodes.filter((n) => n.connectsTo.includes(activeNode?.id ?? "")).map((n) => n.id),
  ]);

  return (
    <div data-testid="architecture-diagram">
      <RetroPanel
        chamfer="md"
        footerRule
        headerLeft={
          <>
            <span aria-hidden="true" className="bg-accent-orange size-1.5 shrink-0" />
            <span className="text-foreground">{blueprint.code}</span>
          </>
        }
        headerRight={
          <span className="text-muted-foreground font-mono text-[10px] uppercase">
            {locale === "id" ? "KLIK MODUL UNTUK INSPEKSI" : "CLICK NODE TO INSPECT"}
          </span>
        }
      >
        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <h3 className="font-display text-foreground text-xl font-semibold tracking-[-0.015em]">
              {pickLocaleText(locale, blueprint.titleEn, blueprint.titleId)}
            </h3>
            <p className="text-text-secondary mt-1 text-sm">
              {pickLocaleText(locale, blueprint.subtitleEn, blueprint.subtitleId)}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {TIERS.map((tier, tierIdx) => {
              const tierNodes = blueprint.nodes.filter((n) => n.tier === tier);
              return (
                <div
                  key={tier}
                  className="border-border bg-surface-deep/75 flex flex-col border p-3.5"
                >
                  <div className="border-border mb-3 flex items-center justify-between border-b pb-2 font-mono text-[10px] uppercase">
                    <span className="text-accent-orange">
                      0{tierIdx + 1} {"//"} {tier}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      [{String(tierNodes.length).padStart(2, "0")}]
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-2.5">
                    {tierNodes.map((node) => {
                      const isSelected = node.id === activeNode?.id;
                      const isLinked = !isSelected && connectedIds.has(node.id);
                      return (
                        <button
                          key={node.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedId(node.id)}
                          className={cn(
                            "focus-visible:ring-accent-orange cursor-pointer border p-3 text-left transition-colors outline-none focus-visible:ring-2",
                            isSelected
                              ? "border-accent-orange bg-accent-orange/12"
                              : isLinked
                                ? "border-status-positive/55 bg-status-positive/8"
                                : "border-border bg-card hover:border-border-strong"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase">
                            <span
                              className={cn(
                                isSelected
                                  ? "text-accent-orange"
                                  : isLinked
                                    ? "text-status-positive"
                                    : "text-muted-foreground"
                              )}
                            >
                              {node.code}
                            </span>
                            {isLinked ? (
                              <span className="text-status-positive">LINKED</span>
                            ) : isSelected ? (
                              <span className="text-accent-orange">ACTIVE</span>
                            ) : null}
                          </div>
                          <p className="text-foreground mt-1 text-sm leading-snug font-medium">
                            {node.title}
                          </p>
                          <p className="text-muted-foreground mt-0.5 font-mono text-[11px]">
                            {node.tech}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {activeNode ? (
            <div className="border-accent-orange/45 bg-surface-deep border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase">
                <span className="text-accent-orange">
                  INSPECTOR {"//"} {activeNode.code} · {activeNode.title}
                </span>
                <span className="text-muted-foreground">{activeNode.tech}</span>
              </div>
              <p className="text-text-secondary mt-2 text-sm leading-6">
                {pickLocaleText(locale, activeNode.detailEn, activeNode.detailId)}
              </p>
              {activeNode.connectsTo.length > 0 ? (
                <p className="text-muted-foreground mt-2.5 font-mono text-[11px]">
                  {locale === "id" ? "ALUR SINYAL KE: " : "SIGNAL TARGETS: "}
                  <span className="text-foreground">
                    {activeNode.connectsTo
                      .map((id) => blueprint.nodes.find((n) => n.id === id)?.title ?? id)
                      .join(" · ")}
                  </span>
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </RetroPanel>
    </div>
  );
}
