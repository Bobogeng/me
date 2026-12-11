import type { Metadata } from "next";
import { NdaListClient } from "@/components/admin/nda-list-client";
import { listAdminNda, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "NDA Dossiers" };

export default async function AdminNdaPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const ndaList = await listAdminNda();
  return <NdaListClient ndaList={ndaList} />;
}
