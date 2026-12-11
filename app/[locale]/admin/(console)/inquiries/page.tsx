import type { Metadata } from "next";
import { InquiriesListClient } from "@/components/admin/inquiries-list-client";
import { listAdminInquiries, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Inquiries" };

export default async function AdminInquiriesPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const inquiries = await listAdminInquiries();
  return <InquiriesListClient initialInquiries={inquiries} />;
}
