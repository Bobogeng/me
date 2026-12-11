import type { Metadata } from "next";
import { CareersListClient } from "@/components/admin/careers-list-client";
import { listAdminCareers, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Careers" };

export default async function AdminCareersPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const careers = await listAdminCareers();
  return <CareersListClient careers={careers} />;
}
