import { NextResponse } from "next/server";
import sharp from "sharp";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { uploadMediaObject } from "@/lib/storage/r2";

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp", "image/avif"]);

type MediaSlot = "front" | "back" | "inline";

function parseSlot(raw: FormDataEntryValue | null): MediaSlot {
  const val = String(raw ?? "front").toLowerCase();
  if (val === "back" || val === "inline") return val;
  return "front";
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

  // Auto-convert to optimized WebP (and Satori-compatible OG JPEG for project slots)
  const webpResult = await sharp(inputBuf)
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer({ resolveWithObject: true });

  const webpBuf = webpResult.data;
  const width = webpResult.info.width ?? null;
  const height = webpResult.info.height ?? null;

  if (slot === "inline") {
    const webpUpload = await uploadMediaObject({
      key: `notes/${slug}/inline-${stamp}.webp`,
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
