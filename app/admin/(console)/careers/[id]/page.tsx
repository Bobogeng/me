import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CareerEditorClient } from "@/components/admin/career-editor-client";
import { getAdminCareerById, listAdminCareers, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit Career Entry" };

export default async function AdminEditCareerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  await requireAdminSession();
  const { id } = await params;
  const [entry, allCareers] = await Promise.all([
    getAdminCareerById(decodeURIComponent(id)),
    listAdminCareers(),
  ]);
  if (!entry) notFound();

  return (
    <CareerEditorClient
      mode="edit"
      initialEntry={entry}
      existingTechStacks={allCareers.map((c) => c.techStack)}
    />
  );
}
