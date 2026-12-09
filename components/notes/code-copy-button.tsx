"use client";

import { useState } from "react";
import { useLocale } from "@/components/i18n/locale-provider";

export function CodeCopyButton({ code }: { code: string }): React.JSX.Element {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);

  const handleCopy = async (): Promise<void> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const el = document.createElement("textarea");
        el.value = code;
        el.setAttribute("readonly", "");
        el.style.position = "absolute";
        el.style.left = "-9999px";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => {
        void handleCopy();
      }}
      data-testid="code-copy-button"
      aria-label={copied ? t("notes.codeCopied") : t("notes.copyCode")}
      className="border-border-strong bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-accent-orange focus-visible:ring-accent-orange inline-flex cursor-pointer items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] uppercase transition-colors outline-none focus-visible:ring-2"
    >
      <span
        aria-hidden="true"
        className={
          copied ? "bg-accent-green size-1.5 shrink-0" : "bg-muted-foreground size-1.5 shrink-0"
        }
      />
      <span>{copied ? t("notes.codeCopied") : t("notes.copyCode")}</span>
    </button>
  );
}
