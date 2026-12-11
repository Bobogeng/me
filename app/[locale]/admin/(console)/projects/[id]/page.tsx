import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectEditorClient } from "@/components/admin/project-editor-client";
import { getAdminProjectById, listAdminProjects, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit Project" };

export default async function AdminEditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.JSX.Element> {
  await requireAdminSession();
  const { id } = await params;
  const [project, allProjects] = await Promise.all([
    getAdminProjectById(decodeURIComponent(id)),
    listAdminProjects(),
  ]);
  if (!project) notFound();

  return (
    <ProjectEditorClient
      mode="edit"
      initialProject={project}
      existingTechStacks={allProjects.map((p) => p.techStack)}
    />
  );
}
