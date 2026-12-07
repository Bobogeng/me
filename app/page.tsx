import { AboutSection } from "@/components/sections/about-section";
import { CareersSection } from "@/components/sections/careers-section";
import { FooterSection } from "@/components/sections/footer-section";
import { HeroSection } from "@/components/sections/hero-section";
import { ProjectsSection } from "@/components/sections/projects-section";
import { getPortfolioContent } from "@/lib/content/repository";
import { buildHomeJsonLd, serializeJsonLd } from "@/lib/seo";

export const revalidate = 3600;

export default async function Home(): Promise<React.JSX.Element> {
  const { profile, projects, confidentialProjects, careers } = await getPortfolioContent();
  const jsonLd = buildHomeJsonLd(profile, projects);

  return (
    <main id="main-content" className="bg-background text-foreground flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <HeroSection profile={profile} />
      <AboutSection profile={profile} />
      <ProjectsSection projects={projects} confidentialProjects={confidentialProjects} />
      <CareersSection careers={careers} />
      <FooterSection profile={profile} />
    </main>
  );
}
