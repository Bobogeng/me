"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { TechIcon } from "@/components/icons/tech-icons";
import { CodeCopyButton } from "@/components/notes/code-copy-button";
import {
  formatCodeBlock,
  highlightCodeLines,
  resolveLanguageMetadata,
  type CodeTokenType,
} from "@/lib/content/code-highlight";
import { cn } from "@/lib/utils";

const TOKEN_CLASSES: Record<CodeTokenType, string> = {
  plain: "text-foreground",
  comment: "text-[#7d766b] italic",
  string: "text-[#68d39f]",
  keyword: "text-[#ff8533] font-medium",
  type: "text-[#ecc974]",
  number: "text-[#f49b6e]",
  function: "text-[#86cce8]",
  property: "text-[#e8d5b5]",
  decorator: "text-[#d5a6f0]",
  operator: "text-[#b5aba0]",
  punctuation: "text-[#8d8478]",
};

export function RetroCodeBlock({ code, lang }: { code: string; lang?: string }): React.JSX.Element {
  const t = useTranslations("notes");
  const [wrapped, setWrapped] = useState(false);

  const meta = useMemo(() => resolveLanguageMetadata(lang), [lang]);
  const formatted = useMemo(() => formatCodeBlock(code, meta.id), [code, meta.id]);
  const lines = useMemo(() => highlightCodeLines(formatted, meta.id), [formatted, meta.id]);

  return (
    <div
      data-testid="retro-code-block"
      data-code-lang={meta.id}
      data-code-formatter={meta.formatterName}
      className="border-border-strong bg-surface-deep overflow-hidden border"
    >
      {/* Hardware header bar: TechIcon + Language + Per-Language Formatter Badge + Line Count + Controls */}
      <div className="border-border retro-hatch-header flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2 font-mono text-[10.5px] uppercase">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <TechIcon name={meta.iconName} className="text-accent-orange h-3.5 w-3.5 shrink-0" />
          <span className="text-foreground font-medium tracking-[0.04em]">{meta.label}</span>
          <span
            data-testid="code-formatter-badge"
            className="border-border bg-background/85 text-muted-foreground border px-1.5 py-0.5 text-[9.5px] leading-none tracking-[0.05em]"
          >
            {meta.formatterName}
          </span>
          <span className="text-muted-foreground hidden text-[9.5px] tabular-nums sm:inline">
            [{String(lines.length).padStart(2, "0")} LN]
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWrapped((prev) => !prev)}
            aria-pressed={wrapped}
            data-testid="code-wrap-toggle"
            className={cn(
              "focus-visible:ring-accent-orange inline-flex cursor-pointer items-center border px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] uppercase transition-colors outline-none focus-visible:ring-2",
              wrapped
                ? "border-accent-orange/70 bg-accent-orange/15 text-accent-orange"
                : "border-border-strong bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-foreground"
            )}
          >
            {wrapped ? t("unwrapLines") : t("wrapLines")}
          </button>
          <CodeCopyButton code={formatted} />
        </div>
      </div>

      {/* Highlighted code viewport with non-selectable tabular line-number gutter */}
      <div
        className={cn(
          "bg-[#0d0c0a] py-3.5 font-mono text-[13px] leading-6",
          !wrapped && "overflow-x-auto"
        )}
      >
        <pre className="m-0 bg-transparent p-0">
          <code className="block min-w-full">
            {lines.map((tokens, lineIdx) => (
              <span
                key={lineIdx}
                className="hover:bg-foreground/[0.03] grid grid-cols-[2.75rem_minmax(0,1fr)] transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="border-border/50 text-muted-foreground/55 border-r pr-3 text-right text-[11px] leading-6 tabular-nums select-none"
                >
                  {String(lineIdx + 1).padStart(2, "0")}
                </span>
                <span
                  className={cn(
                    "pr-4 pl-4",
                    wrapped ? "break-words whitespace-pre-wrap" : "whitespace-pre"
                  )}
                >
                  {tokens.length === 0
                    ? "\u00A0"
                    : tokens.map((tok, tokIdx) => (
                        <span
                          key={tokIdx}
                          data-token={tok.type}
                          className={TOKEN_CLASSES[tok.type]}
                        >
                          {tok.value}
                        </span>
                      ))}
                </span>
              </span>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
