import type { Metadata } from "next";
import { EngineeringAtlasClient } from "@/components/projects/EngineeringAtlasClient";
import {
  buildAtlasProjects,
  extractAtlasFacets,
} from "@/lib/projects/atlas-model";
import { getDictionary, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  return buildPageMetadata({
    locale: typedLocale,
    routePath: "/projects",
    title: dict.meta.pageTitles.projects,
    description: dict.meta.pageDescriptions.projects,
  });
}

export default async function ProjectsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  const atlasProjects = buildAtlasProjects();
  const facets = extractAtlasFacets(atlasProjects);

  return (
    <div className="bg-obsidian text-paper">
      <div className="mx-auto max-w-[1440px] space-y-10 px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
        <header className="max-w-3xl space-y-4">
          <h1 className="font-display text-4xl font-bold tracking-tight text-paper sm:text-5xl lg:text-6xl">
            {dict.projectsPage.title}
          </h1>
          <p className="text-base leading-relaxed text-silver sm:text-lg">
            {dict.projectsPage.intro}
          </p>
        </header>

        <EngineeringAtlasClient
          locale={typedLocale}
          dict={dict}
          projects={atlasProjects}
          facets={facets}
        />
      </div>
    </div>
  );
}
