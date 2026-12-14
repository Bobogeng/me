"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import type { AdminAuditLogItem } from "@/components/admin/admin-types";
import { SecurityAuditTab } from "@/components/admin/security-audit-tab";
import { useRouter } from "@/i18n/navigation";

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
  const t = useTranslations("admin.security");
  const {
    showToast,
    telegramConfigured,
    r2Configured,
    emailConfigured,
    emailProvider,
    confirmedSubscribers,
  } = useAdminShell();
  const [totpEnabled, setTotpEnabled] = useState(initialTotpEnabled);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: t("title") }]}
        title={t("title")}
        subtitle={t("subtitle")}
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
        emailConfigured={emailConfigured}
        emailProvider={emailProvider}
        confirmedSubscribers={confirmedSubscribers}
        showToast={showToast}
      />
    </div>
  );
}
