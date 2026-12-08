import { createHash, createHmac } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface UploadResult {
  key: string;
  url: string;
  storage: "r2" | "local";
}

function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ENDPOINT &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_MEDIA_BUCKET
  );
}

/**
 * Uploads an object to Cloudflare R2 via pure-Node AWS Signature V4 PUT
 * (zero heavy @aws-sdk dependency). Falls back cleanly to mounted local disk
 * (`/app/uploads` served via `/api/media/[...key]`) when R2 keys are not yet configured.
 */
export async function uploadMediaObject(params: {
  key: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
}): Promise<UploadResult> {
  const safeKey = params.key.replace(/^\/+/, "").replace(/\.\.+/g, "");
  const cacheControl = params.cacheControl ?? "public, max-age=2592000, immutable";

  if (isR2Configured()) {
    const endpoint = process.env.R2_ENDPOINT!.replace(/\/+$/, "");
    const bucket = process.env.R2_MEDIA_BUCKET!;
    const accessKey = process.env.R2_ACCESS_KEY_ID!;
    const secretKey = process.env.R2_SECRET_ACCESS_KEY!;
    const region = process.env.R2_REGION ?? "auto";
    const service = "s3";

    const targetUrl = new URL(`${endpoint}/${bucket}/${safeKey}`);
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = sha256Hex(params.body);

    const canonicalHeaders =
      `cache-control:${cacheControl}\n` +
      `content-type:${params.contentType}\n` +
      `host:${targetUrl.host}\n` +
      `x-amz-content-sha256:${payloadHash}\n` +
      `x-amz-date:${amzDate}\n`;
    const signedHeaders = "cache-control;content-type;host;x-amz-content-sha256;x-amz-date";

    const canonicalRequest = [
      "PUT",
      targetUrl.pathname,
      "",
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join("\n");

    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join("\n");

    const kDate = hmacSha256(`AWS4${secretKey}`, dateStamp);
    const kRegion = hmacSha256(kDate, region);
    const kService = hmacSha256(kRegion, service);
    const kSigning = hmacSha256(kService, "aws4_request");
    const signature = createHmac("sha256", kSigning).update(stringToSign).digest("hex");

    const authorization = `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(targetUrl.toString(), {
        method: "PUT",
        headers: {
          "Cache-Control": cacheControl,
          "Content-Type": params.contentType,
          "x-amz-content-sha256": payloadHash,
          "x-amz-date": amzDate,
          Authorization: authorization,
        },
        body: new Uint8Array(params.body),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`R2 upload failed with HTTP ${res.status}`);
      }
    } finally {
      clearTimeout(timer);
    }

    const publicBase = (process.env.R2_MEDIA_PUBLIC_URL ?? "https://media.bobogeng.com").replace(
      /\/+$/,
      ""
    );
    return {
      key: safeKey,
      url: `${publicBase}/${safeKey}`,
      storage: "r2",
    };
  }

  // Graceful local persistent volume fallback
  const baseDir =
    process.env.LOCAL_UPLOADS_DIR ||
    path.join(/* turbopackIgnore: true */ process.cwd(), "uploads");
  const absPath = path.join(/* turbopackIgnore: true */ baseDir, safeKey);
  await mkdir(path.dirname(absPath), { recursive: true });
  await writeFile(absPath, params.body);

  return {
    key: safeKey,
    url: `/api/media/${safeKey}`,
    storage: "local",
  };
}

export async function readLocalMediaObject(key: string): Promise<Buffer | null> {
  const safeKey = key.replace(/^\/+/, "").replace(/\.\.+/g, "");
  const baseDir =
    process.env.LOCAL_UPLOADS_DIR ||
    path.join(/* turbopackIgnore: true */ process.cwd(), "uploads");
  const absPath = path.resolve(/* turbopackIgnore: true */ baseDir, safeKey);
  const resolvedBase = path.resolve(/* turbopackIgnore: true */ baseDir);
  if (!absPath.startsWith(resolvedBase)) return null;
  try {
    return await readFile(/* turbopackIgnore: true */ absPath);
  } catch {
    return null;
  }
}
