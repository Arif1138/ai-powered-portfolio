import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectsDirectory } from "@/components/projects/ProjectsDirectory";
import { getAdditionalProjects, getFeaturedProjects } from "@/lib/github/catalog";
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
  const featuredProjects = getFeaturedProjects();
  const additionalProjects = getAdditionalProjects();

  return (
    <div className="bg-obsidian text-paper">
      <div className="mx-auto max-w-[1440px] space-y-12 px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <header className="max-w-3xl space-y-4">
          <h1 className="font-display text-4xl font-bold tracking-tight text-paper sm:text-6xl">
            {dict.projectsPage.title}
          </h1>
          <p className="text-base leading-relaxed text-silver sm:text-lg">
            {dict.projectsPage.intro}
          </p>
        </header>

        <Suspense fallback={null}>
          <ProjectsDirectory
            locale={typedLocale}
            dict={dict}
            featured={featuredProjects}
            additional={additionalProjects}
          />
        </Suspense>
      </div>
    </div>
  );
}
