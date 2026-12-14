import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { revalidatePortfolioContent } from "@/lib/content/repository";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import { sendTelegramOpsAlert } from "@/lib/notifications/telegram";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

function extractCronToken(request: Request): string {
  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  return request.headers.get("x-cron-secret")?.trim() ?? "";
}

function timingSafeEqualsText(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request): Promise<NextResponse> {
  const provided = extractCronToken(request);
  if (!provided) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const expected = process.env.CRON_SECRET?.trim() || process.env.SESSION_SECRET?.trim() || "";
  if (!expected) {
    return NextResponse.json(
      { ok: false, error: "Cron authentication secret is not configured." },
      { status: 503 }
    );
  }

  if (!timingSafeEqualsText(provided, expected)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const checkedAt = new Date().toISOString();
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      ok: true,
      checkedAt,
      publishedCount: 0,
      slugs: [],
      dbConfigured: false,
    });
  }

  await ensureDbReady();
  const pool = getDbPool();

  // Atomically claim newly due scheduled notes so concurrent cron triggers never double-fire
  const dueRes = await pool.query<{ slug: string; title: string }>(
    `UPDATE notes
     SET scheduled_notified_at = now(), updated_at = now()
     WHERE status = 'published'
       AND scheduled_publish_at IS NOT NULL
       AND scheduled_publish_at <= now()
       AND scheduled_notified_at IS NULL
     RETURNING slug, title`
  );

  const published = dueRes.rows;
  for (const row of published) {
    revalidatePortfolioContent("notes", row.slug);
  }

  if (published.length > 0) {
    void sendTelegramOpsAlert({
      title: `SCHEDULED NOTES PUBLISHED (${published.length})`,
      lines: [
        ...published.map((row) => `• ${row.title}\n  ${SITE_URL}/notes/${row.slug}`),
        "",
        `ISR cache revalidated automatically at ${checkedAt}.`,
      ],
    }).catch(() => undefined);
  }

  return NextResponse.json({
    ok: true,
    checkedAt,
    publishedCount: published.length,
    slugs: published.map((row) => row.slug),
  });
}
