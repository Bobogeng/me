"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AdminPageHeader, useAdminShell } from "@/components/admin/admin-shell";
import { ProfileTab } from "@/components/admin/profile-tab";
import type { SiteProfile } from "@/lib/content/schema";

export function ProfilePageClient({
  initialProfile,
}: {
  initialProfile: SiteProfile;
}): React.JSX.Element {
  const router = useRouter();
  const { showToast } = useAdminShell();
  const [profile, setProfile] = useState<SiteProfile>(initialProfile);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Site Profile" }]}
        title="Site Profile & Bilingual Overrides"
        subtitle="Edits propagate to Homepage Hero, About, Footer, /resume, and Live ATS CV PDF"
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
