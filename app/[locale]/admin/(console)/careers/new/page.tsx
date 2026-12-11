import type { Metadata } from "next";
import { CareerEditorClient } from "@/components/admin/career-editor-client";
import { listAdminCareers, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "New Career Role" };

export default async function AdminNewCareerPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const allCareers = await listAdminCareers();

  return (
    <CareerEditorClient mode="create" existingTechStacks={allCareers.map((c) => c.techStack)} />
  );
}
