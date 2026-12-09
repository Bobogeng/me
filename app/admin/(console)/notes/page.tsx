import type { Metadata } from "next";
import { NotesListClient } from "@/components/admin/notes-list-client";
import { listAdminNotes, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Engineering Notes" };

export default async function AdminNotesPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const notes = await listAdminNotes();
  return <NotesListClient initialNotes={notes} />;
}
