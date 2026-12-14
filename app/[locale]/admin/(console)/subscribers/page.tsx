import type { Metadata } from "next";
import { SubscribersListClient } from "@/components/admin/subscribers-list-client";
import { listAdminSubscribers, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notes Subscribers" };

export default async function AdminSubscribersPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const subscribers = await listAdminSubscribers(500);
  return <SubscribersListClient initialSubscribers={subscribers} />;
}
