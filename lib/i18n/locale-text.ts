export const SUPPORTED_LOCALES = ["en", "id"] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = "en";

export function isAppLocale(value: string | undefined | null): value is AppLocale {
  return value === "en" || value === "id";
}

export function pickLocaleText(locale: string, en: string, id?: string | null): string {
  return locale === "id" && id && id.trim().length > 0 ? id : en;
}
