import { hashPassword } from "@/lib/auth/crypto";
import { NOTES_SEED } from "@/lib/content/notes-seed";
import {
  CAREERS_SEED,
  CONFIDENTIAL_PROJECTS_SEED,
  PROJECTS_SEED,
  SITE_PROFILE_SEED,
} from "@/lib/content/seed";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";

const globalBootstrap = globalThis as typeof globalThis & {
  __bobogengDbBootstrapped?: Promise<void>;
};

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS site_profile (
  id smallint PRIMARY KEY CHECK (id = 1),
  payload jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS projects (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  status text NOT NULL CHECK (status IN ('published', 'draft')),
  work_status text NOT NULL,
  year integer NOT NULL,
  featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL,
  payload jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS projects_status_sort_idx ON projects (status, sort_order);

CREATE TABLE IF NOT EXISTS confidential_projects (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  status text NOT NULL CHECK (status IN ('published', 'draft')),
  sort_order integer NOT NULL,
  payload jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS confidential_projects_status_sort_idx ON confidential_projects (status, sort_order);

CREATE TABLE IF NOT EXISTS careers (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  status text NOT NULL CHECK (status IN ('published', 'draft')),
  sort_order integer NOT NULL,
  payload jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS careers_status_sort_idx ON careers (status, sort_order);

CREATE TABLE IF NOT EXISTS inquiries (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  company text NOT NULL DEFAULT '',
  project_type text NOT NULL,
  budget_range text NOT NULL DEFAULT '',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'replied', 'archived')),
  ip_hash text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS inquiries_status_created_idx ON inquiries (status, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  user_id bigint NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  ip_hash text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_sessions_user_id_idx ON admin_sessions (user_id);
CREATE INDEX IF NOT EXISTS admin_sessions_expires_at_idx ON admin_sessions (expires_at);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_email text NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_audit_logs_created_idx ON admin_audit_logs (created_at DESC);

ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS totp_secret text;
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS totp_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS admin_recovery_codes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_recovery_codes_user_idx ON admin_recovery_codes (user_id, used_at);

CREATE TABLE IF NOT EXISTS admin_login_challenges (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  user_id bigint NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_login_challenges_expires_idx ON admin_login_challenges (expires_at);

CREATE TABLE IF NOT EXISTS notes (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  excerpt text NOT NULL,
  category text NOT NULL,
  tags jsonb NOT NULL DEFAULT '[]'::jsonb,
  content_md text NOT NULL,
  reading_minutes integer NOT NULL DEFAULT 5,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  published_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notes_status_published_idx ON notes (status, published_at DESC);

CREATE TABLE IF NOT EXISTS analytics_events (
  day date NOT NULL DEFAULT CURRENT_DATE,
  event_type text NOT NULL CHECK (event_type IN ('pageview', 'cv_download', 'inquiry_submit', 'cta_click')),
  path text NOT NULL,
  count integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, event_type, path)
);
CREATE INDEX IF NOT EXISTS analytics_events_day_idx ON analytics_events (day DESC);

ALTER TABLE notes ADD COLUMN IF NOT EXISTS title_id text;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS excerpt_id text;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS content_md_id text;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS scheduled_publish_at timestamptz;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS scheduled_notified_at timestamptz;

CREATE TABLE IF NOT EXISTS note_reactions (
  note_slug text NOT NULL,
  visitor_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (note_slug, visitor_hash)
);
CREATE INDEX IF NOT EXISTS note_reactions_slug_idx ON note_reactions (note_slug);

CREATE TABLE IF NOT EXISTS inquiry_replies (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  inquiry_id bigint NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  actor_email text NOT NULL,
  recipient_email text NOT NULL,
  subject text NOT NULL,
  body text NOT NULL,
  provider text NOT NULL DEFAULT 'resend',
  provider_message_id text NOT NULL DEFAULT '',
  sent_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS inquiry_replies_inquiry_idx ON inquiry_replies (inquiry_id, sent_at DESC);

CREATE TABLE IF NOT EXISTS note_subscribers (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'id')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'unsubscribed')),
  subscribed_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS note_subscribers_status_idx ON note_subscribers (status, updated_at DESC);

CREATE TABLE IF NOT EXISTS content_revisions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entity_type text NOT NULL CHECK (entity_type IN ('project', 'note', 'nda', 'career', 'profile')),
  entity_id text NOT NULL,
  entity_slug text NOT NULL DEFAULT '',
  entity_title text NOT NULL DEFAULT '',
  reason text NOT NULL CHECK (reason IN ('before_update', 'before_delete', 'before_restore')),
  actor_email text NOT NULL,
  snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS content_revisions_entity_idx ON content_revisions (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS content_revisions_reason_idx ON content_revisions (reason, created_at DESC);

CREATE TABLE IF NOT EXISTS analytics_dimensions (
  day date NOT NULL DEFAULT CURRENT_DATE,
  dimension text NOT NULL CHECK (dimension IN ('country', 'referrer')),
  value text NOT NULL,
  count integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, dimension, value)
);
CREATE INDEX IF NOT EXISTS analytics_dimensions_day_idx ON analytics_dimensions (day DESC, dimension);

CREATE TABLE IF NOT EXISTS admin_passkeys (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  credential_id text NOT NULL UNIQUE,
  public_key_spki text NOT NULL,
  algorithm integer NOT NULL DEFAULT -7,
  counter bigint NOT NULL DEFAULT 0,
  label text NOT NULL DEFAULT 'Passkey',
  transports jsonb NOT NULL DEFAULT '[]'::jsonb,
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_passkeys_user_idx ON admin_passkeys (user_id);

CREATE TABLE IF NOT EXISTS admin_webauthn_challenges (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  challenge text NOT NULL UNIQUE,
  purpose text NOT NULL CHECK (purpose IN ('register', 'authenticate')),
  user_id bigint REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_webauthn_challenges_expires_idx ON admin_webauthn_challenges (expires_at);
`;

async function runBootstrap(): Promise<void> {
  const pool = getDbPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(SCHEMA_SQL);

    // Seed site_profile if empty
    const profileCount = await client.query<{ cnt: string }>(
      "SELECT count(*)::text AS cnt FROM site_profile"
    );
    if (profileCount.rows[0]?.cnt === "0") {
      await client.query(
        "INSERT INTO site_profile (id, payload, updated_at) VALUES (1, $1::jsonb, $2::timestamptz) ON CONFLICT (id) DO NOTHING",
        [JSON.stringify(SITE_PROFILE_SEED), SITE_PROFILE_SEED.updatedAt]
      );
    }

    // Seed projects if empty
    const projectCount = await client.query<{ cnt: string }>(
      "SELECT count(*)::text AS cnt FROM projects"
    );
    if (projectCount.rows[0]?.cnt === "0") {
      for (const p of PROJECTS_SEED) {
        await client.query(
          `INSERT INTO projects (id, slug, title, category, status, work_status, year, featured, sort_order, payload, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::timestamptz)
           ON CONFLICT (id) DO NOTHING`,
          [
            p.id,
            p.slug,
            p.title,
            p.category,
            p.status,
            p.workStatus,
            p.year,
            p.featured,
            p.sortOrder,
            JSON.stringify(p),
            p.updatedAt,
          ]
        );
      }
    }

    // Seed confidential_projects if empty
    const ndaCount = await client.query<{ cnt: string }>(
      "SELECT count(*)::text AS cnt FROM confidential_projects"
    );
    if (ndaCount.rows[0]?.cnt === "0") {
      for (const c of CONFIDENTIAL_PROJECTS_SEED) {
        await client.query(
          `INSERT INTO confidential_projects (id, slug, status, sort_order, payload, updated_at)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6::timestamptz)
           ON CONFLICT (id) DO NOTHING`,
          [c.id, c.slug, c.status, c.sortOrder, JSON.stringify(c), SITE_PROFILE_SEED.updatedAt]
        );
      }
    }

    // Seed careers if empty
    const careerCount = await client.query<{ cnt: string }>(
      "SELECT count(*)::text AS cnt FROM careers"
    );
    if (careerCount.rows[0]?.cnt === "0") {
      for (const entry of CAREERS_SEED) {
        await client.query(
          `INSERT INTO careers (id, slug, status, sort_order, payload, updated_at)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6::timestamptz)
           ON CONFLICT (id) DO NOTHING`,
          [
            entry.id,
            entry.slug,
            entry.status,
            entry.sortOrder,
            JSON.stringify(entry),
            entry.updatedAt,
          ]
        );
      }
    }

    // Ensure all built-in seed notes exist (idempotent: never overwrites edited notes)
    for (const note of NOTES_SEED) {
      await client.query(
        `INSERT INTO notes (id, slug, title, excerpt, category, tags, content_md, reading_minutes, status, published_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10::timestamptz, $11::timestamptz)
         ON CONFLICT (id) DO NOTHING`,
        [
          note.id,
          note.slug,
          note.title,
          note.excerpt,
          note.category,
          JSON.stringify(note.tags),
          note.contentMd,
          note.readingMinutes,
          note.status,
          note.publishedAt,
          note.updatedAt,
        ]
      );
    }

    // Bootstrap initial admin user if table is empty and env credentials are provided
    const adminEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD;
    if (adminEmail && adminPassword && adminPassword.length >= 12) {
      const adminCount = await client.query<{ cnt: string }>(
        "SELECT count(*)::text AS cnt FROM admin_users"
      );
      if (adminCount.rows[0]?.cnt === "0") {
        await client.query(
          `INSERT INTO admin_users (email, password_hash)
           VALUES ($1, $2)
           ON CONFLICT (email) DO NOTHING`,
          [adminEmail, hashPassword(adminPassword)]
        );
      }
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export async function ensureDbReady(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (!globalBootstrap.__bobogengDbBootstrapped) {
    globalBootstrap.__bobogengDbBootstrapped = runBootstrap().catch((err) => {
      globalBootstrap.__bobogengDbBootstrapped = undefined;
      throw err;
    });
  }
  await globalBootstrap.__bobogengDbBootstrapped;
  return true;
}
