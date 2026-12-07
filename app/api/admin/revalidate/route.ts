import { NextResponse } from "next/server";
import { assertSameOrigin, getCurrentAdminSession, writeAdminAuditLog } from "@/lib/auth/session";
import { revalidatePortfolioContent } from "@/lib/content/repository";

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const session = await getCurrentAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  revalidatePortfolioContent("all");

  await writeAdminAuditLog({
    actorEmail: session.email,
    action: "cache.revalidated",
    entityType: "portfolio",
    entityId: "all",
  });

  return NextResponse.json({ ok: true, revalidatedAt: new Date().toISOString() });
}
