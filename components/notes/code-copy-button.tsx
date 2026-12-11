"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { RetroCheckIcon, RetroCopyIcon } from "@/components/icons/retro-ui-icons";
import { cn } from "@/lib/utils";

export function CodeCopyButton({ code }: { code: string }): React.JSX.Element {
  const t = useTranslations("notes");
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
      aria-label={copied ? t("codeCopied") : t("copyCode")}
      className={cn(
        "focus-visible:ring-accent-orange inline-flex cursor-pointer items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] tracking-[0.06em] uppercase transition-colors outline-none focus-visible:ring-2",
        copied
          ? "border-accent-green/60 bg-accent-green/12 text-accent-green"
          : "border-border-strong bg-surface-deep text-text-secondary hover:border-accent-orange hover:text-accent-orange"
      )}
    >
      {copied ? (
        <RetroCheckIcon className="text-accent-green size-3 shrink-0" />
      ) : (
        <RetroCopyIcon className="size-3 shrink-0" />
      )}
      <span>{copied ? t("codeCopied") : t("copyCode")}</span>
    </button>
  );
}
