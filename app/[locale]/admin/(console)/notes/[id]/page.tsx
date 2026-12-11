import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NoteEditorClient } from "@/components/admin/note-editor-client";
import { getAdminNoteById, listAdminNotes, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit Engineering Note" };

export default async function AdminEditNotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  await requireAdminSession();
  const { id } = await params;
  const [note, allNotes] = await Promise.all([
    getAdminNoteById(decodeURIComponent(id)),
    listAdminNotes(),
  ]);
  if (!note) notFound();

  return (
    <NoteEditorClient mode="edit" initialNote={note} existingTags={allNotes.map((n) => n.tags)} />
  );
}
