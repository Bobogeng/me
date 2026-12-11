import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NdaEditorClient } from "@/components/admin/nda-editor-client";
import { getAdminNdaById, listAdminNda, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit NDA Dossier" };

export default async function AdminEditNdaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  await requireAdminSession();
  const { id } = await params;
  const [item, allNda] = await Promise.all([
    getAdminNdaById(decodeURIComponent(id)),
    listAdminNda(),
  ]);
  if (!item) notFound();

  return (
    <NdaEditorClient
      mode="edit"
      initialItem={item}
      existingTechStacks={allNda.map((x) => x.techStack)}
    />
  );
}
