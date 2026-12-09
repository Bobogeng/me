"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  LOCALE_COOKIE,
  translate,
  type Locale,
  type TranslationKey,
} from "@/lib/i18n/translations";
import { cn } from "@/lib/utils";

const LOCALE_EVENT = "bobogeng:locale-change";

function readClientLocale(): Locale {
  if (typeof document === "undefined") return "en";
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LOCALE_COOKIE}=`));
  const raw = match ? decodeURIComponent(match.slice(LOCALE_COOKIE.length + 1)) : "";
  return raw === "id" ? "id" : "en";
}

function getServerLocale(): Locale {
  return "en";
}

function subscribeLocale(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (): void => callback();
  window.addEventListener(LOCALE_EVENT, handler);
  return () => window.removeEventListener(LOCALE_EVENT, handler);
}

export function setClientLocale(next: Locale): void {
  if (typeof document === "undefined") return;
  document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
  document.documentElement.lang = next;
  window.dispatchEvent(new CustomEvent(LOCALE_EVENT));
}

export function useLocale(): {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: TranslationKey) => string;
} {
  const locale = useSyncExternalStore(subscribeLocale, readClientLocale, getServerLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setClientLocale(next);
  }, []);

  const t = useCallback((key: TranslationKey) => translate(locale, key), [locale]);

  return { locale, setLocale, t };
}

/**
 * Tiny client leaf so Server Components (Hero, About, Resume, Notes) keep full
 * static ISR rendering while still translating UI chrome instantaneously on toggle.
 */
export function T({ k }: { k: TranslationKey }): React.JSX.Element {
  const { t } = useLocale();
  return <>{t(k)}</>;
}

export function pickLocaleText(locale: Locale, en: string, id?: string): string {
  return locale === "id" && id && id.trim().length > 0 ? id : en;
}

/**
 * Bilingual content leaf for Server Components: stays 100% static-ISR friendly
 * (SSR renders `en`) and flips instantly to `id` when user switches locale.
 */
export function BiText({ en, id }: { en: string; id?: string }): React.JSX.Element {
  const { locale } = useLocale();
  return <>{pickLocaleText(locale, en, id)}</>;
}

/**
 * Tactile Amber CRT hardware toggle switch [EN | ID] for the top navigation bezel.
 */
export function LocaleToggle({ className }: { className?: string }): React.JSX.Element {
  const { locale, setLocale } = useLocale();

  return (
    <div
      role="group"
      aria-label="Language switch"
      className={cn(
        "border-border-strong bg-card inline-flex h-9 shrink-0 items-center border p-0.5 font-mono text-[11px]",
        className
      )}
    >
      {(["en", "id"] as const).map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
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
