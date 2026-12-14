import { normalizeCountryCode, normalizeReferrerHost } from "@/lib/analytics/dimensions";
import { isAutomatedUserAgent, normalizeAnalyticsPath } from "@/lib/analytics/paths";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";

export { isAutomatedUserAgent, normalizeAnalyticsPath };

export type AnalyticsEventType = "pageview" | "cv_download" | "inquiry_submit" | "cta_click";

export interface AnalyticsDailyPoint {
  day: string;
  pageviews: number;
  cvDownloads: number;
  inquiries: number;
}

export interface AnalyticsPathRank {
  path: string;
  count: number;
}

export interface AnalyticsDimensionRank {
  value: string;
  count: number;
}

export interface AnalyticsNoteReactionRank {
  slug: string;
  reactions: number;
  views: number;
}

export interface AnalyticsSubscriberBreakdown {
  total: number;
  confirmed: number;
  pending: number;
  unsubscribed: number;
  enCount: number;
  idCount: number;
  newConfirmedWindow: number;
}

const EMPTY_SUBSCRIBERS: AnalyticsSubscriberBreakdown = {
  total: 0,
  confirmed: 0,
  pending: 0,
  unsubscribed: 0,
  enCount: 0,
  idCount: 0,
  newConfirmedWindow: 0,
};

export interface AnalyticsSummary {
  windowDays: number;
  totals: {
    pageviews: number;
    cvDownloads: number;
    inquiries: number;
    ctaClicks: number;
    helpfulReactions: number;
    conversionRatePct: number;
  };
  subscribers: AnalyticsSubscriberBreakdown;
  dailySeries: AnalyticsDailyPoint[];
  topProjects: AnalyticsPathRank[];
  topNotes: AnalyticsPathRank[];
  topHelpfulNotes: AnalyticsNoteReactionRank[];
  topRoutes: AnalyticsPathRank[];
  topCountries: AnalyticsDimensionRank[];
  topReferrers: AnalyticsDimensionRank[];
}

/**
 * Privacy-first daily aggregated counter upsert (zero PII, zero cookies, zero IP storage).
 * Optionally records cookie-free daily country (CF-IPCountry) and external referrer hostname.
 */
export async function recordAnalyticsEvent(
  eventType: AnalyticsEventType,
  rawPath: string,
  meta?: { country?: string | null; referrer?: string | null }
): Promise<boolean> {
  const path = normalizeAnalyticsPath(rawPath);
  if (!path || !isDatabaseConfigured()) return false;

  try {
    await ensureDbReady();
    const pool = getDbPool();
    const queries: Array<Promise<unknown>> = [
      pool.query(
        `INSERT INTO analytics_events (day, event_type, path, count, updated_at)
         VALUES (CURRENT_DATE, $1, $2, 1, now())
         ON CONFLICT (day, event_type, path)
         DO UPDATE SET count = analytics_events.count + 1, updated_at = now()`,
        [eventType, path]
      ),
    ];

    if (eventType === "pageview") {
      const country = normalizeCountryCode(meta?.country);
      if (country) {
        queries.push(
          pool.query(
            `INSERT INTO analytics_dimensions (day, dimension, value, count, updated_at)
             VALUES (CURRENT_DATE, 'country', $1, 1, now())
             ON CONFLICT (day, dimension, value)
             DO UPDATE SET count = analytics_dimensions.count + 1, updated_at = now()`,
            [country]
          )
        );
      }

      const refHost = normalizeReferrerHost(meta?.referrer);
      if (refHost) {
        queries.push(
          pool.query(
            `INSERT INTO analytics_dimensions (day, dimension, value, count, updated_at)
             VALUES (CURRENT_DATE, 'referrer', $1, 1, now())
             ON CONFLICT (day, dimension, value)
             DO UPDATE SET count = analytics_dimensions.count + 1, updated_at = now()`,
            [refHost]
          )
        );
      }
    }

    await Promise.all(queries);
    return true;
  } catch {
    return false;
  }
}

export async function getAnalyticsSummary(windowDays = 30): Promise<AnalyticsSummary> {
  const clampedDays = Math.min(90, Math.max(7, Math.floor(windowDays)));
  const chartDays = clampedDays <= 14 ? clampedDays : clampedDays === 30 ? 30 : 30;
  const emptySeries = buildEmptyDailySeries(chartDays);

  if (!isDatabaseConfigured()) {
    return {
      windowDays: clampedDays,
      totals: {
        pageviews: 0,
        cvDownloads: 0,
        inquiries: 0,
        ctaClicks: 0,
        helpfulReactions: 0,
        conversionRatePct: 0,
      },
      subscribers: { ...EMPTY_SUBSCRIBERS },
      dailySeries: emptySeries,
      topProjects: [],
      topNotes: [],
      topHelpfulNotes: [],
      topRoutes: [],
      topCountries: [],
      topReferrers: [],
    };
  }

  try {
    await ensureDbReady();
    const pool = getDbPool();

    const [
      totalsRes,
      dailyRes,
      routesRes,
      dimsRes,
      reactionsTotalRes,
      reactionsRankRes,
      subscribersRes,
    ] = await Promise.all([
      pool.query<{ event_type: AnalyticsEventType; total: string }>(
        `SELECT event_type, COALESCE(SUM(count), 0)::text AS total
           FROM analytics_events
           WHERE day >= CURRENT_DATE - ($1::int - 1)
           GROUP BY event_type`,
        [clampedDays]
      ),
      pool.query<{ day: string; event_type: AnalyticsEventType; total: string }>(
        `SELECT to_char(day, 'YYYY-MM-DD') AS day, event_type, COALESCE(SUM(count), 0)::text AS total
           FROM analytics_events
           WHERE day >= CURRENT_DATE - ($1::int - 1)
           GROUP BY day, event_type
           ORDER BY day ASC`,
        [chartDays]
      ),
      pool.query<{ path: string; total: string }>(
        `SELECT path, COALESCE(SUM(count), 0)::text AS total
           FROM analytics_events
           WHERE event_type = 'pageview' AND day >= CURRENT_DATE - ($1::int - 1)
           GROUP BY path
           ORDER BY SUM(count) DESC
           LIMIT 40`,
        [clampedDays]
      ),
      pool.query<{ dimension: "country" | "referrer"; value: string; total: string }>(
        `SELECT dimension, value, COALESCE(SUM(count), 0)::text AS total
           FROM analytics_dimensions
           WHERE day >= CURRENT_DATE - ($1::int - 1)
           GROUP BY dimension, value
           ORDER BY SUM(count) DESC
           LIMIT 40`,
        [clampedDays]
      ),
      pool.query<{ total: string }>(`SELECT COUNT(*)::text AS total FROM note_reactions`),
      pool.query<{ note_slug: string; reactions: string }>(
        `SELECT note_slug, COUNT(*)::text AS reactions
           FROM note_reactions
           GROUP BY note_slug
           ORDER BY COUNT(*) DESC, note_slug ASC
           LIMIT 8`
      ),
      pool
        .query<{
          total: string;
          confirmed: string;
          pending: string;
          unsubscribed: string;
          en_count: string;
          id_count: string;
          new_confirmed_window: string;
        }>(
          `SELECT
             COUNT(*)::text AS total,
             COUNT(*) FILTER (WHERE status = 'confirmed')::text AS confirmed,
             COUNT(*) FILTER (WHERE status = 'pending')::text AS pending,
             COUNT(*) FILTER (WHERE status = 'unsubscribed')::text AS unsubscribed,
             COUNT(*) FILTER (WHERE status = 'confirmed' AND locale = 'en')::text AS en_count,
             COUNT(*) FILTER (WHERE status = 'confirmed' AND locale = 'id')::text AS id_count,
             COUNT(*) FILTER (WHERE status = 'confirmed' AND confirmed_at >= now() - ($1::int * interval '1 day'))::text AS new_confirmed_window
           FROM note_subscribers`,
          [clampedDays]
        )
        .catch(() => null),
    ]);

    const subRow = subscribersRes?.rows[0];
    const subscribers: AnalyticsSubscriberBreakdown = subRow
      ? {
          total: Number.parseInt(subRow.total, 10) || 0,
          confirmed: Number.parseInt(subRow.confirmed, 10) || 0,
          pending: Number.parseInt(subRow.pending, 10) || 0,
          unsubscribed: Number.parseInt(subRow.unsubscribed, 10) || 0,
          enCount: Number.parseInt(subRow.en_count, 10) || 0,
          idCount: Number.parseInt(subRow.id_count, 10) || 0,
          newConfirmedWindow: Number.parseInt(subRow.new_confirmed_window, 10) || 0,
        }
      : { ...EMPTY_SUBSCRIBERS };

    const totalsMap = new Map<AnalyticsEventType, number>();
    for (const row of totalsRes.rows) {
      totalsMap.set(row.event_type, Number.parseInt(row.total, 10) || 0);
    }

    const pageviews = totalsMap.get("pageview") ?? 0;
    const cvDownloads = totalsMap.get("cv_download") ?? 0;
    const inquiries = totalsMap.get("inquiry_submit") ?? 0;
    const ctaClicks = totalsMap.get("cta_click") ?? 0;
    const helpfulReactions = Number.parseInt(reactionsTotalRes.rows[0]?.total ?? "0", 10) || 0;
    const conversionRatePct =
      pageviews > 0 ? Math.round(((cvDownloads + inquiries) / pageviews) * 1000) / 10 : 0;

    const seriesMap = new Map<string, AnalyticsDailyPoint>(
      emptySeries.map((pt) => [pt.day, { ...pt }])
    );
    for (const row of dailyRes.rows) {
      const bucket = seriesMap.get(row.day);
      if (!bucket) continue;
      const val = Number.parseInt(row.total, 10) || 0;
      if (row.event_type === "pageview") bucket.pageviews = val;
      if (row.event_type === "cv_download") bucket.cvDownloads = val;
      if (row.event_type === "inquiry_submit") bucket.inquiries = val;
    }

    const ranked = routesRes.rows.map((r) => ({
      path: r.path,
      count: Number.parseInt(r.total, 10) || 0,
    }));
    const viewsByPath = new Map(ranked.map((r) => [r.path, r.count]));
    const topHelpfulNotes: AnalyticsNoteReactionRank[] = reactionsRankRes.rows.map((r) => ({
      slug: r.note_slug,
      reactions: Number.parseInt(r.reactions, 10) || 0,
      views: viewsByPath.get(`/notes/${r.note_slug}`) ?? 0,
    }));

    const topCountries: AnalyticsDimensionRank[] = [];
    const topReferrers: AnalyticsDimensionRank[] = [];
    for (const d of dimsRes.rows) {
      const item = { value: d.value, count: Number.parseInt(d.total, 10) || 0 };
      if (d.dimension === "country" && topCountries.length < 8) {
        topCountries.push(item);
      } else if (d.dimension === "referrer" && topReferrers.length < 8) {
        topReferrers.push(item);
      }
    }

    return {
      windowDays: clampedDays,
      totals: {
        pageviews,
        cvDownloads,
        inquiries,
        ctaClicks,
        helpfulReactions,
        conversionRatePct,
      },
      subscribers,
      dailySeries: Array.from(seriesMap.values()),
      topProjects: ranked.filter((r) => r.path.startsWith("/projects/")).slice(0, 8),
      topNotes: ranked.filter((r) => r.path.startsWith("/notes/")).slice(0, 8),
      topHelpfulNotes,
      topRoutes: ranked.slice(0, 10),
      topCountries,
      topReferrers,
    };
  } catch {
    return {
      windowDays: clampedDays,
      totals: {
        pageviews: 0,
        cvDownloads: 0,
        inquiries: 0,
        ctaClicks: 0,
        helpfulReactions: 0,
        conversionRatePct: 0,
      },
      subscribers: { ...EMPTY_SUBSCRIBERS },
      dailySeries: emptySeries,
      topProjects: [],
      topNotes: [],
      topHelpfulNotes: [],
      topRoutes: [],
      topCountries: [],
      topReferrers: [],
    };
  }
}

function buildEmptyDailySeries(days: number): AnalyticsDailyPoint[] {
  const out: AnalyticsDailyPoint[] = [];
  const now = new Date();
  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset)
    );
    out.push({
      day: d.toISOString().slice(0, 10),
      pageviews: 0,
      cvDownloads: 0,
      inquiries: 0,
    });
  }
  return out;
}
