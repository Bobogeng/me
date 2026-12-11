import type { Metadata } from "next";
import { ProjectEditorClient } from "@/components/admin/project-editor-client";
import { listAdminProjects, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "New Project" };

export default async function AdminNewProjectPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const projects = await listAdminProjects();
  return (
    <ProjectEditorClient mode="create" existingTechStacks={projects.map((p) => p.techStack)} />
  );
}
