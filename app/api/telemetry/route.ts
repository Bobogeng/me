import { NextResponse } from "next/server";
import {
  isAutomatedUserAgent,
  normalizeAnalyticsPath,
  recordAnalyticsEvent,
  type AnalyticsEventType,
} from "@/lib/analytics/telemetry";
import { assertSameOrigin } from "@/lib/auth/session";
import { checkRateLimit, extractClientIp, hashClientIp } from "@/lib/security/rate-limit";

const PUBLIC_ALLOWED_EVENTS = new Set<AnalyticsEventType>(["pageview", "cta_click"]);

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const ua = request.headers.get("user-agent") ?? "";
  if (isAutomatedUserAgent(ua)) {
    return new NextResponse(null, { status: 204 });
  }

  const ipHash = hashClientIp(extractClientIp(request.headers));
  const limit = checkRateLimit(`telemetry:${ipHash}`, 80, 5 * 60 * 1000);
  if (!limit.allowed) {
    return new NextResponse(null, { status: 429 });
  }

  let body: { eventType?: unknown; path?: unknown; referrer?: unknown };
  try {
    body = (await request.json()) as { eventType?: unknown; path?: unknown; referrer?: unknown };
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const eventType =
    typeof body.eventType === "string" &&
    PUBLIC_ALLOWED_EVENTS.has(body.eventType as AnalyticsEventType)
      ? (body.eventType as AnalyticsEventType)
      : null;
  const path = typeof body.path === "string" ? normalizeAnalyticsPath(body.path) : null;

  if (!eventType || !path) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const country = request.headers.get("cf-ipcountry");
  const referrer =
    typeof body.referrer === "string" ? body.referrer : request.headers.get("referer");

  await recordAnalyticsEvent(eventType, path, { country, referrer });
  return new NextResponse(null, { status: 204 });
}
