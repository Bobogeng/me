import { getAllProjectSlugs } from "@/lib/content/repository";

export { alt, contentType, default, size } from "./opengraph-image";

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const slugs = await getAllProjectSlugs();
  return slugs.map((slug) => ({ slug }));
}
