import type { Metadata } from "next";
import { ProfilePageClient } from "@/components/admin/profile-page-client";
import { getAdminProfile, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Site Profile" };

export default async function AdminProfilePage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const profile = await getAdminProfile();
  return <ProfilePageClient initialProfile={profile} />;
}
