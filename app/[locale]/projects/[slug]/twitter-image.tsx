import { routing } from "@/i18n/routing";
import { getAllProjectSlugs } from "@/lib/content/repository";

export { alt, contentType, default, size } from "./opengraph-image";

export async function generateStaticParams(): Promise<Array<{ locale: string; slug: string }>> {
  const slugs = await getAllProjectSlugs();
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}
