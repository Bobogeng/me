import { NextResponse } from "next/server";
import { getPublishedNotes, getSiteProfile } from "@/lib/content/repository";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(): Promise<NextResponse> {
  const [notes, profile] = await Promise.all([getPublishedNotes(), getSiteProfile()]);

  const lastBuildDate = new Date(
    notes[0]?.updatedAt ?? notes[0]?.publishedAt ?? profile.updatedAt
  ).toUTCString();

  const itemsXml = notes
    .map((note) => {
      const link = `${SITE_URL}/notes/${note.slug}`;
      const pubDate = new Date(note.publishedAt).toUTCString();
      const categoriesXml = [note.category, ...note.tags]
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");

      return [
        "    <item>",
        `      <title>${escapeXml(note.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <author>${escapeXml(`${profile.email} (${profile.fullName})`)}</author>`,
        `      <description>${escapeXml(note.excerpt)}</description>`,
        categoriesXml,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(`${SITE_NAME} — Engineering Notes`)}</title>`,
    `    <link>${escapeXml(`${SITE_URL}/notes`)}</link>`,
    `    <atom:link href="${escapeXml(`${SITE_URL}/rss.xml`)}" rel="self" type="application/rss+xml" />`,
    `    <description>${escapeXml("Production engineering write-ups and architecture field logs by Irsal Fathi Farhat (Bobogeng) on Odoo 19 ERP, Flutter Clean Architecture, and self-hosted Next.js 16 + PostgreSQL systems.")}</description>`,
    "    <language>en-us</language>",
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
