import { createHash, createHmac } from "node:crypto";
import { mkdir, readdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export interface UploadResult {
  key: string;
  url: string;
  storage: "r2" | "local";
}

export interface StoredMediaObject {
  key: string;
  url: string;
  bytes: number;
  lastModified: string;
  storage: "r2" | "local";
  folder: string;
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

function getLocalUploadsBaseDir(): string {
  return (
    process.env.LOCAL_UPLOADS_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "uploads")
  );
}

function getR2PublicBase(): string {
  return (process.env.R2_MEDIA_PUBLIC_URL ?? "https://media.bobogeng.com").replace(/\/+$/, "");
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function buildCanonicalQueryString(query: Record<string, string>): string {
  return Object.entries(query)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");
}

function signR2Request(params: {
  method: "GET" | "PUT" | "DELETE";
  pathSuffix: string;
  query?: Record<string, string>;
  body?: Buffer;
  extraHeaders?: Record<string, string>;
}): { url: string; headers: Record<string, string> } {
  const endpoint = process.env.R2_ENDPOINT!.replace(/\/+$/, "");
  const bucket = process.env.R2_MEDIA_BUCKET!;
  const accessKey = process.env.R2_ACCESS_KEY_ID!;
  const secretKey = process.env.R2_SECRET_ACCESS_KEY!;
  const region = process.env.R2_REGION ?? "auto";
  const service = "s3";

  const cleanSuffix = params.pathSuffix.replace(/^\/+/, "");
  const baseUrl = cleanSuffix ? `${endpoint}/${bucket}/${cleanSuffix}` : `${endpoint}/${bucket}`;
  const canonicalQuery = params.query ? buildCanonicalQueryString(params.query) : "";
  const fullUrl = canonicalQuery ? `${baseUrl}?${canonicalQuery}` : baseUrl;
  const targetUrl = new URL(fullUrl);

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(params.body ?? "");

  const headerMap: Record<string, string> = {
    host: targetUrl.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (params.extraHeaders) {
    for (const [k, v] of Object.entries(params.extraHeaders)) {
      headerMap[k.toLowerCase()] = v;
    }
  }

  const sortedHeaderKeys = Object.keys(headerMap).sort();
  const canonicalHeaders = sortedHeaderKeys.map((k) => `${k}:${headerMap[k]}\n`).join("");
  const signedHeaders = sortedHeaderKeys.join(";");

  const canonicalRequest = [
    params.method,
    targetUrl.pathname,
    canonicalQuery,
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

  const outboundHeaders: Record<string, string> = {
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    Authorization: authorization,
    ...(params.extraHeaders ?? {}),
  };

  return { url: fullUrl, headers: outboundHeaders };
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseListObjectsXml(xml: string, publicBase: string): StoredMediaObject[] {
  const results: StoredMediaObject[] = [];
  const blockRe = /<Contents>([\s\S]*?)<\/Contents>/g;
  let match: RegExpExecArray | null;
  while ((match = blockRe.exec(xml)) !== null) {
    const block = match[1];
    const keyMatch = /<Key>([\s\S]*?)<\/Key>/.exec(block);
    const sizeMatch = /<Size>(\d+)<\/Size>/.exec(block);
    const modMatch = /<LastModified>([\s\S]*?)<\/LastModified>/.exec(block);
    if (!keyMatch) continue;
    const key = decodeXmlEntities(keyMatch[1].trim());
    if (!key || key.endsWith("/")) continue;
    const folder = key.includes("/") ? key.split("/")[0] : "root";
    results.push({
      key,
      url: `${publicBase}/${key}`,
      bytes: sizeMatch ? Number.parseInt(sizeMatch[1], 10) || 0 : 0,
      lastModified: modMatch ? modMatch[1].trim() : new Date().toISOString(),
      storage: "r2",
      folder,
    });
  }
  return results;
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
    const signed = signR2Request({
      method: "PUT",
      pathSuffix: safeKey,
      body: params.body,
      extraHeaders: {
        "Cache-Control": cacheControl,
        "Content-Type": params.contentType,
      },
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(signed.url, {
        method: "PUT",
        headers: signed.headers,
        body: new Uint8Array(params.body),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`R2 upload failed with HTTP ${res.status}`);
      }
    } finally {
      clearTimeout(timer);
    }

    return {
      key: safeKey,
      url: `${getR2PublicBase()}/${safeKey}`,
      storage: "r2",
    };
  }

  // Graceful local persistent volume fallback
  const baseDir = getLocalUploadsBaseDir();
  const absPath = path.join(/* turbopackIgnore: true */ baseDir, safeKey);
  await mkdir(path.dirname(absPath), { recursive: true });
  await writeFile(absPath, params.body);

  return {
    key: safeKey,
    url: `/api/media/${safeKey}`,
    storage: "local",
  };
}

async function scanLocalUploads(
  dir: string,
  baseDir: string,
  out: StoredMediaObject[]
): Promise<void> {
  let entries;
  try {
    entries = await readdir(/* turbopackIgnore: true */ dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(/* turbopackIgnore: true */ dir, entry.name);
    if (entry.isDirectory()) {
      await scanLocalUploads(fullPath, baseDir, out);
    } else if (entry.isFile()) {
      const info = await stat(/* turbopackIgnore: true */ fullPath).catch(() => null);
      if (!info) continue;
      const relKey = path.relative(baseDir, fullPath).replace(/\\/g, "/");
      const folder = relKey.includes("/") ? relKey.split("/")[0] : "root";
      out.push({
        key: relKey,
        url: `/api/media/${relKey}`,
        bytes: info.size,
        lastModified: info.mtime.toISOString(),
        storage: "local",
        folder,
      });
    }
  }
}

export async function listMediaObjects(prefix = ""): Promise<StoredMediaObject[]> {
  if (isR2Configured()) {
    const query: Record<string, string> = {
      "list-type": "2",
      "max-keys": "500",
    };
    if (prefix.trim()) query.prefix = prefix.trim();

    const signed = signR2Request({
      method: "GET",
      pathSuffix: "",
      query,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(signed.url, {
        method: "GET",
        headers: signed.headers,
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`R2 list failed with HTTP ${res.status}`);
      }
      const xml = await res.text();
      return parseListObjectsXml(xml, getR2PublicBase()).sort(
        (a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime()
      );
    } finally {
      clearTimeout(timer);
    }
  }

  const baseDir = getLocalUploadsBaseDir();
  const out: StoredMediaObject[] = [];
  await scanLocalUploads(baseDir, baseDir, out);
  return out
    .filter((item) => (!prefix ? true : item.key.startsWith(prefix)))
    .sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
}

export async function deleteMediaObject(key: string): Promise<boolean> {
  const safeKey = key.replace(/^\/+/, "").replace(/\.\.+/g, "");
  if (!safeKey || safeKey.includes("..")) return false;

  if (isR2Configured()) {
    const signed = signR2Request({
      method: "DELETE",
      pathSuffix: safeKey,
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(signed.url, {
        method: "DELETE",
        headers: signed.headers,
        signal: controller.signal,
      });
      return res.ok || res.status === 204 || res.status === 404;
    } finally {
      clearTimeout(timer);
    }
  }

  const baseDir = getLocalUploadsBaseDir();
  const absPath = path.resolve(/* turbopackIgnore: true */ baseDir, safeKey);
  const resolvedBase = path.resolve(/* turbopackIgnore: true */ baseDir);
  if (!absPath.startsWith(resolvedBase)) return false;
  try {
    await unlink(/* turbopackIgnore: true */ absPath);
    return true;
  } catch {
    return false;
  }
}

export async function readLocalMediaObject(key: string): Promise<Buffer | null> {
  const safeKey = key.replace(/^\/+/, "").replace(/\.\.+/g, "");
  const baseDir = getLocalUploadsBaseDir();
  const absPath = path.resolve(/* turbopackIgnore: true */ baseDir, safeKey);
  const resolvedBase = path.resolve(/* turbopackIgnore: true */ baseDir);
  if (!absPath.startsWith(resolvedBase)) return null;
  try {
    return await readFile(/* turbopackIgnore: true */ absPath);
  } catch {
    return null;
  }
}
