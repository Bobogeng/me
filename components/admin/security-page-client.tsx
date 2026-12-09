"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import type { AdminAuditLogItem } from "@/components/admin/admin-types";
import { SecurityAuditTab } from "@/components/admin/security-audit-tab";

export function SecurityPageClient({
  actorEmail,
  fullName,
  auditLogs,
  initialTotpEnabled,
  initialRecoveryRemaining,
}: {
  actorEmail: string;
  fullName: string;
  auditLogs: readonly AdminAuditLogItem[];
  initialTotpEnabled: boolean;
  initialRecoveryRemaining: number;
}): React.JSX.Element {
  const router = useRouter();
  const { showToast, telegramConfigured, r2Configured } = useAdminShell();
  const [totpEnabled, setTotpEnabled] = useState(initialTotpEnabled);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Security & Ops" }]}
        title="Security, Alerts & Audit Trail"
        subtitle="Manage TOTP 2FA, rotate operator passphrases, test Telegram alerts, and audit every CMS mutation"
      />

      <SecurityAuditTab
        actorEmail={actorEmail}
        fullName={fullName}
        auditLogs={auditLogs}
        totpEnabled={totpEnabled}
        onTotpEnabledChange={(enabled) => {
          setTotpEnabled(enabled);
          router.refresh();
        }}
        initialRecoveryRemaining={initialRecoveryRemaining}
        telegramConfigured={telegramConfigured}
        r2Configured={r2Configured}
        showToast={showToast}
      />
    </div>
  );
}
