import { NextResponse } from "next/server";
import { getNoteBySlug } from "@/lib/content/repository";
import { getNoteEngagement, toggleNoteHelpfulReaction } from "@/lib/notes/engagement";
import { checkRateLimit, extractClientIp, hashClientIp } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(request: Request, context: RouteContext): Promise<NextResponse> {
  const { slug: rawSlug } = await context.params;
  const slug = rawSlug.trim().toLowerCase();
  if (!SLUG_RE.test(slug)) {
    return NextResponse.json({ error: "Invalid note slug." }, { status: 400 });
  }

  const note = await getNoteBySlug(slug);
  if (!note) {
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  }

  const visitorHash = hashClientIp(extractClientIp(request.headers));
  const stats = await getNoteEngagement(note.slug, visitorHash);

  return NextResponse.json(
    { ok: true, slug: note.slug, ...stats },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
  const { slug: rawSlug } = await context.params;
  const slug = rawSlug.trim().toLowerCase();
  if (!SLUG_RE.test(slug)) {
    return NextResponse.json({ error: "Invalid note slug." }, { status: 400 });
  }

  const visitorHash = hashClientIp(extractClientIp(request.headers));
  const limit = checkRateLimit(`note-react:${visitorHash}`, 20, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many reaction requests. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  const note = await getNoteBySlug(slug);
  if (!note) {
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  }

  const stats = await toggleNoteHelpfulReaction(note.slug, visitorHash);

  return NextResponse.json(
    { ok: true, slug: note.slug, ...stats },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
