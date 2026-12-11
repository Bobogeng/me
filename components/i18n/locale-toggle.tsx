"use client";

import { useTransition } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { SUPPORTED_LOCALES, type AppLocale } from "@/lib/i18n/locale-text";
import { cn } from "@/lib/utils";

/**
 * Tactile Amber CRT hardware toggle switch [EN | ID] backed by next-intl
 * locale-aware routing (preserves query string and hash across navigation).
 */
export function LocaleToggle({ className }: { className?: string }): React.JSX.Element {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSwitch = (nextLocale: AppLocale): void => {
    if (nextLocale === locale) return;
    const search = typeof window !== "undefined" ? window.location.search : "";
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const target = `${pathname}${search}${hash}`;
    startTransition(() => {
      router.replace(target, { locale: nextLocale });
    });
  };

  return (
    <div
      role="group"
      aria-label="Language switch"
      data-pending={isPending ? "true" : undefined}
      className={cn(
        "border-border-strong bg-card inline-flex h-9 shrink-0 items-center border p-0.5 font-mono text-[11px]",
        className
      )}
    >
      {SUPPORTED_LOCALES.map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => handleSwitch(code)}
            disabled={isPending}
            aria-pressed={active}
            aria-label={code === "en" ? "Switch language to English" : "Ganti bahasa ke Indonesia"}
            className={cn(
              "focus-visible:ring-accent-orange inline-flex h-full cursor-pointer items-center justify-center px-2 uppercase transition-colors outline-none focus-visible:ring-2",
              active
                ? "bg-accent-orange text-accent-orange-foreground font-semibold"
                : "text-text-secondary hover:text-foreground"
            )}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}
