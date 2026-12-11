"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import { ProfileTab } from "@/components/admin/profile-tab";
import { useRouter } from "@/i18n/navigation";
import type { SiteProfile } from "@/lib/content/schema";

export function ProfilePageClient({
  initialProfile,
}: {
  initialProfile: SiteProfile;
}): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("admin.profile");
  const { showToast } = useAdminShell();
  const [profile, setProfile] = useState<SiteProfile>(initialProfile);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: t("title") }]}
        title={t("title")}
        subtitle={t("subtitle")}
      />

      <ProfileTab
        profile={profile}
        onProfileChange={(next) => {
          setProfile(next);
          if (next.updatedAt !== profile.updatedAt) {
            router.refresh();
          }
        }}
        showToast={showToast}
      />
    </div>
  );
}
