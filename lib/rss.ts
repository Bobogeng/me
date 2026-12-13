import { NextResponse } from "next/server";
import { getPublishedNotes, getSiteProfile } from "@/lib/content/repository";
import { pickLocaleText, type AppLocale } from "@/lib/i18n/locale-text";
import { localizePath, SITE_NAME, SITE_URL } from "@/lib/seo";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function buildRssFeedResponse(locale: AppLocale): Promise<NextResponse> {
  const [notes, profile] = await Promise.all([getPublishedNotes(), getSiteProfile()]);

  const lastBuildDate = new Date(
    notes[0]?.updatedAt ?? notes[0]?.publishedAt ?? profile.updatedAt
  ).toUTCString();

  const isId = locale === "id";
  const channelTitle = isId ? `${SITE_NAME} — Catatan Teknis` : `${SITE_NAME} — Engineering Notes`;
  const channelDescription = isId
    ? "Catatan lapangan dan bedah arsitektur produksi oleh Irsal Fathi Farhat (Bobogeng) mengenai ERP Odoo 19, Flutter Clean Architecture, Tauri + Rust, dan Next.js 16 + PostgreSQL self-hosted."
    : "Production engineering write-ups and architecture field logs by Irsal Fathi Farhat (Bobogeng) on Odoo 19 ERP, Flutter Clean Architecture, Tauri + Rust, and self-hosted Next.js 16 + PostgreSQL systems.";
  const feedUrl = `${SITE_URL}${isId ? "/id/rss.xml" : "/rss.xml"}`;
  const notesUrl = `${SITE_URL}${localizePath(locale, "/notes")}`;

  const itemsXml = notes
    .map((note) => {
      const link = `${SITE_URL}${localizePath(locale, `/notes/${note.slug}`)}`;
      const pubDate = new Date(note.publishedAt).toUTCString();
      const title = pickLocaleText(locale, note.title, note.titleId);
      const excerpt = pickLocaleText(locale, note.excerpt, note.excerptId);
      const categoriesXml = [note.category, ...note.tags]
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");

      return [
        "    <item>",
        `      <title>${escapeXml(title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <author>${escapeXml(`${profile.email} (${profile.fullName})`)}</author>`,
        `      <description>${escapeXml(excerpt)}</description>`,
        categoriesXml,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(channelTitle)}</title>`,
    `    <link>${escapeXml(notesUrl)}</link>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    `    <description>${escapeXml(channelDescription)}</description>`,
    `    <language>${isId ? "id-id" : "en-us"}</language>`,
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    "    <ttl>60</ttl>",
    itemsXml,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
