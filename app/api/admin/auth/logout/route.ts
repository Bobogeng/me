import { NextResponse } from "next/server";
import {
  assertSameOrigin,
  getCurrentAdminSession,
  revokeCurrentAdminSession,
  writeAdminAuditLog,
} from "@/lib/auth/session";

export async function POST(request: Request): Promise<NextResponse> {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const session = await getCurrentAdminSession();
  await revokeCurrentAdminSession();

  if (session) {
    await writeAdminAuditLog({
      actorEmail: session.email,
      action: "auth.logout",
      entityType: "admin_session",
      entityId: session.sessionId,
    });
  }

  return NextResponse.json({ ok: true });
}
