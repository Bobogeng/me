import { NextResponse } from "next/server";
import { getAnalyticsSummary } from "@/lib/analytics/telemetry";
import { getCurrentAdminSession } from "@/lib/auth/session";

const ALLOWED_WINDOWS = new Set([7, 14, 30, 90]);

export async function GET(request: Request): Promise<NextResponse> {
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rawDays = Number.parseInt(new URL(request.url).searchParams.get("days") ?? "30", 10);
  const days = ALLOWED_WINDOWS.has(rawDays) ? rawDays : 30;
  const analytics = await getAnalyticsSummary(days);
  return NextResponse.json({ analytics });
}
