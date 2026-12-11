import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import enAdmin from "@/messages/en/admin.json";
import enCommon from "@/messages/en/common.json";
import enNotes from "@/messages/en/notes.json";
import enPortfolio from "@/messages/en/portfolio.json";
import idAdmin from "@/messages/id/admin.json";
import idCommon from "@/messages/id/common.json";
import idNotes from "@/messages/id/notes.json";
import idPortfolio from "@/messages/id/portfolio.json";
import { routing, type AppLocale } from "./routing";

const PUBLIC_MESSAGES = {
  en: { common: enCommon, portfolio: enPortfolio, notes: enNotes },
  id: { common: idCommon, portfolio: idPortfolio, notes: idNotes },
} as const;

const ALL_MESSAGES = {
  en: { ...PUBLIC_MESSAGES.en, admin: enAdmin },
  id: { ...PUBLIC_MESSAGES.id, admin: idAdmin },
} as const;

export type AppMessages = typeof ALL_MESSAGES.en;

export function getPublicMessages(locale: AppLocale) {
  return PUBLIC_MESSAGES[locale];
}

export function getAllMessages(locale: AppLocale) {
  return ALL_MESSAGES[locale];
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale: AppLocale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    timeZone: "Asia/Jakarta",
    messages: getAllMessages(locale),
  };
});
