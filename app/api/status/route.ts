import { NextResponse } from "next/server";
import { collectSystemStatus } from "@/lib/status/health";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const report = await collectSystemStatus();
  return NextResponse.json(report, {
    status: report.ok ? 200 : 503,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
