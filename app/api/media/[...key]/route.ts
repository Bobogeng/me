import path from "node:path";
import { NextResponse } from "next/server";
import { readLocalMediaObject } from "@/lib/storage/r2";

const MIME_MAP: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> }
): Promise<NextResponse> {
  const { key } = await context.params;
  const relKey = key.join("/");
  const buf = await readLocalMediaObject(relKey);
  if (!buf) {
    return NextResponse.json({ error: "Media not found." }, { status: 404 });
  }

  const ext = path.extname(relKey).toLowerCase();
  const contentType = MIME_MAP[ext] ?? "application/octet-stream";

  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=2592000, immutable",
    },
  });
}
