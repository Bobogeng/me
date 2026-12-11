import type { Metadata } from "next";
import { ProjectsListClient } from "@/components/admin/projects-list-client";
import { listAdminProjects, requireAdminSession } from "@/lib/admin/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Projects" };

export default async function AdminProjectsPage(): Promise<React.JSX.Element> {
  await requireAdminSession();
  const projects = await listAdminProjects();
  return <ProjectsListClient projects={projects} />;
}
