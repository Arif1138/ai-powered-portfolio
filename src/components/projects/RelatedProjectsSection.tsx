import Link from "next/link";
import { ArrowUpRight, GitCompareArrows } from "lucide-react";
import type { RelatedProjectRecommendation } from "@/lib/projects/related";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface RelatedProjectsSectionProps {
  locale: Locale;
  dict: Dictionary;
  currentSlug: string;
  recommendations: readonly RelatedProjectRecommendation[];
}

export function RelatedProjectsSection({
  locale,
  dict,
  currentSlug,
  recommendations,
}: RelatedProjectsSectionProps) {
  if (recommendations.length === 0) return null;

  return (
    <section
      aria-labelledby="related-projects-heading"
      data-testid="related-projects-section"
      className="space-y-6 border-t border-[var(--hairline-dark)] pt-10"
    >
      <div className="space-y-1.5">
        <h2
          id="related-projects-heading"
          className="font-display text-2xl font-semibold text-paper sm:text-3xl"
        >
          {dict.caseStudy.relatedHeading}
        </h2>
        <p className="max-w-2xl text-sm text-silver">
          {dict.caseStudy.relatedLead}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {recommendations.map((rec) => {
          const proj = rec.project;
          const compareHref = `${localePath(locale, "/projects")}?compare=${encodeURIComponent(
            `${currentSlug},${proj.slug}`
          )}`;
          return (
            <article
              key={proj.slug}
              className="flex flex-col justify-between gap-4 border border-[var(--hairline-dark)] bg-graphite/45 p-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`border px-2 py-0.5 ${
                      proj.ownership === "team"
                        ? "border-amber-300/60 text-amber-200"
                        : "border-periwinkle/50 text-periwinkle"
                    }`}
                  >
                    {proj.ownership === "team"
                      ? dict.projectsPage.filterTeam
                      : dict.projectsPage.filterSolo}
                  </span>
                  <span className="font-mono text-silver">
                    {proj.primaryLanguage}
                  </span>
                </div>

                <h3 className="font-display text-xl font-semibold text-paper">
                  {proj.title[locale]}
                </h3>
                <p className="text-sm leading-relaxed text-silver">
                  {proj.subtitle[locale]}
                </p>

                <div className="border-t border-[var(--hairline-dark)]/70 pt-3">
                  <p className="text-[11px] font-medium text-periwinkle">
                    {dict.caseStudy.relatedWhyLabel}:
                  </p>
                  <ul className="mt-1 space-y-1 text-xs text-silver">
                    {rec.reasons[locale].map((reason) => (
                      <li key={reason}>• {reason}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline-dark)] pt-3 text-xs">
                <Link
                  href={localePath(locale, `/projects/${proj.slug}`)}
                  className="inline-flex min-h-[28px] items-center gap-1 font-medium text-paper hover:text-periwinkle hover:underline"
                >
                  <span>{dict.home.projects.viewCaseStudy}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href={compareHref}
                  className="inline-flex min-h-[28px] items-center gap-1 text-periwinkle hover:underline"
                >
                  <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{dict.caseStudy.compareInAtlas}</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
