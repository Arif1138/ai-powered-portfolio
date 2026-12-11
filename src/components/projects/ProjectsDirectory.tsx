"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import type { ProjectConfig } from "@/config/projects-allowlist";
import { ProjectAbstractDiagram } from "@/components/visuals/ProjectAbstractDiagram";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface ProjectsDirectoryProps {
  locale: Locale;
  dict: Dictionary;
  featured: ProjectConfig[];
  additional: ProjectConfig[];
}

type OwnershipFilter = "all" | "team" | "solo";

export function ProjectsDirectory({
  locale,
  dict,
  featured,
  additional,
}: ProjectsDirectoryProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawFilter = searchParams.get("ownership");
  const filter: OwnershipFilter =
    rawFilter === "team" || rawFilter === "solo" ? rawFilter : "all";

  const setFilter = (next: OwnershipFilter) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") {
      params.delete("ownership");
    } else {
      params.set("ownership", next);
    }
    const qs = params.toString();
    const base = localePath(locale, "/projects");
    router.replace(qs ? `${base}?${qs}` : base, { scroll: false });
  };

  const applyFilter = (list: ProjectConfig[]) =>
    filter === "all" ? list : list.filter((p) => p.ownership === filter);

  const visibleFeatured = applyFilter(featured);
  const visibleAdditional = applyFilter(additional);

  return (
    <div className="space-y-16">
      <div
        role="group"
        aria-label="Filter projects by ownership"
        className="flex flex-wrap items-center gap-2 border-b border-[var(--hairline-dark)] pb-6"
      >
        {(
          [
            { key: "all", label: dict.projectsPage.filterAll },
            { key: "team", label: dict.projectsPage.filterTeam },
            { key: "solo", label: dict.projectsPage.filterSolo },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            aria-pressed={filter === tab.key}
            className={`border px-4 py-2 text-sm transition-colors ${
              filter === tab.key
                ? "border-periwinkle bg-periwinkle text-obsidian font-semibold"
                : "border-[var(--hairline-dark)] text-silver hover:border-paper/40 hover:text-paper"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Featured Projects */}
      <section aria-labelledby="featured-projects-heading" className="space-y-8">
        <div className="space-y-2">
          <h2
            id="featured-projects-heading"
            className="font-display text-3xl font-semibold text-paper sm:text-4xl"
          >
            {dict.projectsPage.featuredHeading}
          </h2>
          <p className="max-w-2xl text-base text-silver">
            {dict.projectsPage.featuredDescription}
          </p>
        </div>

        {visibleFeatured.length === 0 ? (
          <p className="text-sm text-silver">{dict.projectsPage.emptyFilter}</p>
        ) : (
          <div className="grid gap-8 lg:grid-cols-2">
            {visibleFeatured.map((project) => (
              <article
                key={project.slug}
                className="flex flex-col justify-between border border-[var(--hairline-dark)] bg-graphite/55 p-6 sm:p-8"
              >
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="border border-periwinkle/50 px-2.5 py-1 text-periwinkle">
                      {project.ownership === "team"
                        ? dict.home.projects.teamBadge
                        : dict.home.projects.soloBadge}
                    </span>
                    <span className="font-mono text-silver tabular-nums">
                      {project.lastUpdated}
                    </span>
                  </div>

                  <div className="aspect-[16/8] w-full overflow-hidden border border-[var(--hairline-dark)] bg-obsidian">
                    {project.evidenceMedia.kind === "image" &&
                    project.evidenceMedia.src ? (
                      <div className="flex h-full items-center justify-center p-4">
                        <Image
                          src={project.evidenceMedia.src}
                          alt={project.evidenceMedia.alt[locale]}
                          width={160}
                          height={160}
                          className="max-h-full w-auto object-contain"
                        />
                      </div>
                    ) : (
                      <ProjectAbstractDiagram
                        slug={project.slug}
                        alt={project.evidenceMedia.alt[locale]}
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display text-2xl font-semibold text-paper">
                      {project.title[locale]}
                    </h3>
                    <p className="text-sm text-periwinkle">
                      {project.subtitle[locale]}
                    </p>
                    <p className="text-sm leading-relaxed text-silver">
                      {project.summary[locale]}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {project.verifiedLanguages.map((lang) => (
                      <span
                        key={lang}
                        className="border border-[var(--hairline-dark)] px-2.5 py-1 font-mono text-xs text-paper"
                      >
                        {lang}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline-dark)] pt-5">
                  <Link
                    href={localePath(locale, `/projects/${project.slug}`)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-paper transition-colors hover:text-periwinkle"
                  >
                    <span>{dict.home.projects.viewCaseStudy}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs text-silver hover:text-paper"
                  >
                    {project.owner}/{project.repo}
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Additional Verified Projects */}
      <section aria-labelledby="additional-projects-heading" className="space-y-8">
        <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-12">
          <h2
            id="additional-projects-heading"
            className="font-display text-2xl font-semibold text-paper sm:text-3xl"
          >
            {dict.projectsPage.additionalHeading}
          </h2>
          <p className="max-w-2xl text-base text-silver">
            {dict.projectsPage.additionalDescription}
          </p>
        </div>

        {visibleAdditional.length === 0 ? (
          <p className="text-sm text-silver">{dict.projectsPage.emptyFilter}</p>
        ) : (
          <div className="divide-y divide-[var(--hairline-dark)] border-y border-[var(--hairline-dark)]">
            {visibleAdditional.map((project) => (
              <article
                key={project.slug}
                className="grid gap-4 py-6 lg:grid-cols-12 lg:items-center"
              >
                <div className="space-y-1 lg:col-span-5">
                  <h3 className="font-display text-xl font-semibold text-paper">
                    {project.title[locale]}
                  </h3>
                  <p className="text-sm text-silver">
                    {project.subtitle[locale]}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 lg:col-span-4">
                  {project.verifiedLanguages.map((lang) => (
                    <span
                      key={lang}
                      className="border border-[var(--hairline-dark)] px-2.5 py-1 font-mono text-xs text-paper"
                    >
                      {lang}
                    </span>
                  ))}
                  <span className="font-mono text-xs text-silver tabular-nums self-center">
                    {project.lastUpdated}
                  </span>
                </div>
                <div className="flex items-center gap-5 lg:col-span-3 lg:justify-end">
                  <Link
                    href={localePath(locale, `/projects/${project.slug}`)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-periwinkle hover:underline"
                  >
                    <span>{dict.home.projects.viewCaseStudy}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="text-xs leading-relaxed text-silver/85">
          {dict.projectsPage.excludedNote}
        </p>
      </section>
    </div>
  );
}
