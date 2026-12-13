import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";

export interface NoteEngagementStats {
  views: number;
  helpfulCount: number;
  viewerReacted: boolean;
}

const globalFallback = globalThis as typeof globalThis & {
  __bobogengNoteReactionsFallback?: Map<string, Set<string>>;
};

function getMemoryReactions(): Map<string, Set<string>> {
  if (!globalFallback.__bobogengNoteReactionsFallback) {
    globalFallback.__bobogengNoteReactionsFallback = new Map();
  }
  return globalFallback.__bobogengNoteReactionsFallback;
}

export async function getNoteEngagement(
  slug: string,
  visitorHash: string
): Promise<NoteEngagementStats> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!isDatabaseConfigured()) {
    const voters = getMemoryReactions().get(cleanSlug);
    return {
      views: 1,
      helpfulCount: voters?.size ?? 0,
      viewerReacted: Boolean(voters?.has(visitorHash)),
    };
  }

  try {
    await ensureDbReady();
    const pool = getDbPool();
    const [viewsRes, reactionsRes] = await Promise.all([
      pool.query<{ total: string }>(
        `SELECT COALESCE(SUM(count), 0)::text AS total
         FROM analytics_events
         WHERE event_type = 'pageview' AND path = $1`,
        [`/notes/${cleanSlug}`]
      ),
      pool.query<{ total: string; reacted: boolean }>(
        `SELECT
           COUNT(*)::text AS total,
           COALESCE(BOOL_OR(visitor_hash = $2), false) AS reacted
         FROM note_reactions
         WHERE note_slug = $1`,
        [cleanSlug, visitorHash]
      ),
    ]);

    return {
      views: Number.parseInt(viewsRes.rows[0]?.total ?? "0", 10) || 0,
      helpfulCount: Number.parseInt(reactionsRes.rows[0]?.total ?? "0", 10) || 0,
      viewerReacted: Boolean(reactionsRes.rows[0]?.reacted),
    };
  } catch {
    return { views: 0, helpfulCount: 0, viewerReacted: false };
  }
}

export async function toggleNoteHelpfulReaction(
  slug: string,
  visitorHash: string
): Promise<NoteEngagementStats> {
  const cleanSlug = slug.trim().toLowerCase();

  if (!isDatabaseConfigured()) {
    const store = getMemoryReactions();
    let voters = store.get(cleanSlug);
    if (!voters) {
      voters = new Set();
      store.set(cleanSlug, voters);
    }
    if (voters.has(visitorHash)) {
      voters.delete(visitorHash);
    } else {
      voters.add(visitorHash);
    }
    return {
      views: 1,
      helpfulCount: voters.size,
      viewerReacted: voters.has(visitorHash),
    };
  }

  await ensureDbReady();
  const pool = getDbPool();
  const removed = await pool.query(
    `DELETE FROM note_reactions
     WHERE note_slug = $1 AND visitor_hash = $2`,
    [cleanSlug, visitorHash]
  );

  if ((removed.rowCount ?? 0) === 0) {
    await pool.query(
      `INSERT INTO note_reactions (note_slug, visitor_hash)
       VALUES ($1, $2)
       ON CONFLICT (note_slug, visitor_hash) DO NOTHING`,
      [cleanSlug, visitorHash]
    );
  }

  return getNoteEngagement(cleanSlug, visitorHash);
}
