import type { Metadata } from "next";
import { MediaLibraryClient } from "@/components/admin/media-library-client";
import { requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Media Library" };

export default async function AdminMediaPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  return <MediaLibraryClient />;
}
