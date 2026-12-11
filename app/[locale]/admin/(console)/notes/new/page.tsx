import type { Metadata } from "next";
import { NoteEditorClient } from "@/components/admin/note-editor-client";
import { listAdminNotes, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "New Engineering Note" };

export default async function AdminNewNotePage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const notes = await listAdminNotes();
  return <NoteEditorClient mode="create" existingTags={notes.map((n) => n.tags)} />;
}
