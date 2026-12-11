import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InquiryDetailClient } from "@/components/admin/inquiry-detail-client";
import { getAdminInquiryById, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Inquiry Detail" };

export default async function AdminInquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  await requireAdminSession();
  const { id } = await params;
  const inquiry = await getAdminInquiryById(id);
  if (!inquiry) notFound();
  return <InquiryDetailClient initialInquiry={inquiry} />;
}
