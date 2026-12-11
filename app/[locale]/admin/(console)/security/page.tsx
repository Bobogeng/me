import type { Metadata } from "next";
import { SecurityPageClient } from "@/components/admin/security-page-client";
import { getAdminSecurityData, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Security & Ops" };

export default async function AdminSecurityPage(): Promise<React.JSX.Element> {
  const session = await requireAdminSession();
  const data = await getAdminSecurityData(session.userId);

  return (
    <SecurityPageClient
      actorEmail={session.email}
      fullName={data.fullName}
      auditLogs={data.auditLogs}
      initialTotpEnabled={data.totpEnabled}
      initialRecoveryRemaining={data.recoveryRemaining}
    />
  );
}
