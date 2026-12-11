import { NextResponse } from "next/server";
import sharp from "sharp";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { ensureDbReady } from "@/lib/db/bootstrap";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import {
  deleteMediaObject,
  isR2Configured,
  listMediaObjects,
  uploadMediaObject,
} from "@/lib/storage/r2";

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp", "image/avif"]);

type MediaSlot = "front" | "back" | "inline" | "gallery" | "portrait";

function parseSlot(raw: FormDataEntryValue | null): MediaSlot {
  const val = String(raw ?? "front").toLowerCase();
  if (val === "back" || val === "inline" || val === "gallery" || val === "portrait") return val;
  return "front";
}

async function collectMediaReferences(): Promise<Array<{ label: string; haystack: string }>> {
  if (!isDatabaseConfigured()) return [];
  try {
    await ensureDbReady();
    const pool = getDbPool();
    const [projRes, notesRes, profileRes] = await Promise.all([
      pool.query<{ slug: string; payload_text: string }>(
        "SELECT slug, payload::text AS payload_text FROM projects"
      ),
      pool.query<{ slug: string; content_md: string; content_md_id: string | null }>(
        "SELECT slug, content_md, content_md_id FROM notes"
      ),
      pool.query<{ payload_text: string }>(
        "SELECT payload::text AS payload_text FROM site_profile WHERE id = 1 LIMIT 1"
      ),
    ]);

    const refs: Array<{ label: string; haystack: string }> = [];
    for (const p of projRes.rows) {
      refs.push({ label: `project:${p.slug}`, haystack: p.payload_text });
    }
    for (const n of notesRes.rows) {
      refs.push({
        label: `note:${n.slug}`,
        haystack: `${n.content_md}\n${n.content_md_id ?? ""}`,
      });
    }
    if (profileRes.rows[0]) {
      refs.push({ label: "site:profile", haystack: profileRes.rows[0].payload_text });
    }
    return refs;
  } catch {
    return [];
  }
}

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [objects, refs] = await Promise.all([listMediaObjects(), collectMediaReferences()]);
    const items = objects.map((obj) => {
      const usedBy = refs
        .filter((ref) => ref.haystack.includes(obj.url) || ref.haystack.includes(obj.key))
        .map((ref) => ref.label);
      return {
        ...obj,
        usedBy,
        inUse: usedBy.length > 0,
      };
    });

    return NextResponse.json({
      r2Configured: isR2Configured(),
      items,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list media objects." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Expected multipart/form-data upload." }, { status: 400 });
  }

  const file = form.get("file");
  const rawSlug = String(form.get("slug") ?? "general")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");
  const slot = parseSlot(form.get("slot"));

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required." }, { status: 400 });
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { error: "Only PNG, JPEG, WebP, or AVIF images are supported." },
      { status: 400 }
    );
  }
  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File must be between 1 byte and 8 MB." }, { status: 400 });
  }

  const inputBuf = Buffer.from(await file.arrayBuffer());
  const stamp = Date.now().toString(36);
  const slug = rawSlug || "general";

  // Auto-convert to optimized WebP (and Satori-compatible OG JPEG for front/back slots)
  const webpResult = await sharp(inputBuf)
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer({ resolveWithObject: true });

  const webpBuf = webpResult.data;
  const width = webpResult.info.width ?? null;
  const height = webpResult.info.height ?? null;

  if (slot === "inline" || slot === "gallery" || slot === "portrait") {
    const key =
      slot === "inline"
        ? `notes/${slug}/inline-${stamp}.webp`
        : slot === "portrait"
          ? `profile/portrait-${stamp}.webp`
          : `projects/${slug}/gallery-${stamp}.webp`;

    const webpUpload = await uploadMediaObject({
      key,
      body: webpBuf,
      contentType: "image/webp",
    });

    await writeAdminAuditLog({
      actorEmail: session.email,
      action: "media.uploaded",
      entityType: "media",
      entityId: webpUpload.key,
      metadata: { storage: webpUpload.storage, bytes: webpBuf.length, width, height, slug, slot },
    });

    return NextResponse.json(
      {
        ok: true,
        key: webpUpload.key,
        url: webpUpload.url,
        ogUrl: null,
        storage: webpUpload.storage,
        bytes: webpBuf.length,
        width,
        height,
      },
      { status: 201 }
    );
  }

  const ogJpgBuf = await sharp(inputBuf)
    .rotate()
    .resize(720, 450, { fit: "cover" })
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();

  const [webpUpload, ogUpload] = await Promise.all([
    uploadMediaObject({
      key: `projects/${slug}/${slot}-${stamp}.webp`,
      body: webpBuf,
      contentType: "image/webp",
    }),
    uploadMediaObject({
      key: `projects/${slug}/og-${slot}.jpg`,
      body: ogJpgBuf,
      contentType: "image/jpeg",
    }),
  ]);

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "media.uploaded",
    entityType: "media",
    entityId: webpUpload.key,
    metadata: { storage: webpUpload.storage, bytes: webpBuf.length, width, height, slug, slot },
  });

  return NextResponse.json(
    {
      ok: true,
      key: webpUpload.key,
      url: webpUpload.url,
      ogUrl: ogUpload.url,
      storage: webpUpload.storage,
      bytes: webpBuf.length,
      width,
      height,
    },
    { status: 201 }
  );
}

export async function DELETE(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const key = (new URL(request.url).searchParams.get("key") ?? "").trim();
  if (!key || key.includes("..") || key.startsWith("/")) {
    return NextResponse.json({ error: "Valid media object key is required." }, { status: 400 });
  }

  const deleted = await deleteMediaObject(key);
  if (!deleted) {
    return NextResponse.json({ error: "Could not delete media object." }, { status: 404 });
  }

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "media.deleted",
    entityType: "media",
    entityId: key,
  });

  return NextResponse.json({ ok: true, key });
}
