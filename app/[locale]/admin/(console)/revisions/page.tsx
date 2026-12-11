import type { Metadata } from "next";
import { RevisionsPageClient } from "@/components/admin/revisions-page-client";
import { requireAdminSession } from "@/lib/admin/queries";
import { listContentRevisions } from "@/lib/admin/revisions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Revisions & Trash" };

export default async function AdminRevisionsPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const revisions = await listContentRevisions({ limit: 150 });
  return <RevisionsPageClient initialRevisions={revisions} />;
}
