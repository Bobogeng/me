import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetailView } from "@/components/sections/project-detail-view";
import {
  getAllProjectSlugs,
  getProjectBySlug,
  getProjectNeighbours,
  getSiteProfile,
} from "@/lib/content/repository";
import { buildProjectJsonLd, serializeJsonLd, SITE_NAME } from "@/lib/seo";

export const revalidate = 3600;

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const slugs = await getAllProjectSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    return {
      title: "Project Not Found",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: project.title,
    description: project.summary,
    keywords: [
      ...project.techStack,
      project.category,
      SITE_NAME,
      "Irsal Fathi Farhat",
      "Case Study",
    ],
    alternates: {
      canonical: `/projects/${project.slug}`,
    },
    openGraph: {
      title: `${project.title} — ${SITE_NAME}`,
      description: project.summary,
      url: `/projects/${project.slug}`,
      siteName: SITE_NAME,
      type: "article",
      publishedTime: `${project.year}-01-01T00:00:00.000Z`,
      modifiedTime: project.updatedAt,
      authors: ["Irsal Fathi Farhat, S. Kom."],
      tags: [...project.techStack, project.category],
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.title} — ${SITE_NAME}`,
      description: project.summary,
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: ProjectPageProps): Promise<React.JSX.Element> {
  const { slug } = await params;
  const [project, neighbours, profile] = await Promise.all([
    getProjectBySlug(slug),
    getProjectNeighbours(slug),
    getSiteProfile(),
  ]);

  if (!project || !neighbours) {
    notFound();
  }

  const jsonLd = buildProjectJsonLd(project, profile);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ProjectDetailView
        project={project}
        previous={neighbours.previous}
        next={neighbours.next}
        index={neighbours.index}
        total={neighbours.total}
        profile={profile}
      />
    </>
  );
}
