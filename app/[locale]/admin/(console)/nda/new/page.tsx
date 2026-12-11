import type { Metadata } from "next";
import { NdaEditorClient } from "@/components/admin/nda-editor-client";
import { listAdminNda, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Add NDA Dossier" };

export default async function AdminNewNdaPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const ndaList = await listAdminNda();
  return <NdaEditorClient mode="create" existingTechStacks={ndaList.map((x) => x.techStack)} />;
}
