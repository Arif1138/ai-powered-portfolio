import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PrintButton } from "@/components/recruiter/PrintButton";
import { PUBLIC_PROFILE } from "@/config/profile";
import { FEATURED_PROJECTS } from "@/config/projects-allowlist";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.meta.pageTitles.recruiter };
}

export default async function RecruiterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);

  return (
    <div className="bg-paper text-ink">
      <div className="mx-auto max-w-[1120px] space-y-12 px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
        <header className="flex flex-col justify-between gap-6 border-b border-[var(--hairline-light)] pb-8 sm:flex-row sm:items-end">
          <div className="space-y-3">
            <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
              {PUBLIC_PROFILE.fullName} — {dict.recruiterPage.title}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-light">
              {dict.recruiterPage.subtitle}
            </p>
          </div>
          <PrintButton label={dict.recruiterPage.printButton} />
        </header>

        {/* Key Facts Matrix */}
        <dl className="grid gap-6 border-b border-[var(--hairline-light)] pb-10 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-slate-light">
              {dict.recruiterPage.educationLabel}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ink">
              {PUBLIC_PROFILE.university[typedLocale]} —{" "}
              {PUBLIC_PROFILE.department[typedLocale]} (
              {PUBLIC_PROFILE.academicYear[typedLocale]})
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-light">
              {dict.recruiterPage.englishLabel}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ink">
              {PUBLIC_PROFILE.englishProficiency.note[typedLocale]}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-light">
              {dict.recruiterPage.availabilityLabel}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ink">
              {dict.recruiterPage.availabilityValue}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-light">
              {dict.recruiterPage.languagesLabel}
            </dt>
            <dd className="mt-1 font-mono text-sm font-medium text-ink">
              {PUBLIC_PROFILE.knownLanguages.join(", ")}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-light">
              {dict.recruiterPage.foundationsLabel}
            </dt>
            <dd className="mt-1 text-sm font-medium text-ink">
              {PUBLIC_PROFILE.technicalFoundations.join(", ")}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-light">
              {dict.recruiterPage.interestsLabel}
            </dt>
            <dd className="mt-1 text-sm font-medium text-ink">
              {PUBLIC_PROFILE.careerInterests.join(", ")}
            </dd>
          </div>
        </dl>

        {/* Featured Evidence */}
        <section className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-ink">
            {dict.recruiterPage.featuredProjectsHeading}
          </h2>
          <div className="divide-y divide-[var(--hairline-light)] border-y border-[var(--hairline-light)]">
            {FEATURED_PROJECTS.map((project) => (
              <article
                key={project.slug}
                className="grid gap-4 py-6 lg:grid-cols-12 lg:items-start"
              >
                <div className="space-y-1 lg:col-span-4">
                  <h3 className="font-display text-xl font-semibold text-ink">
                    {project.title[typedLocale]}
                  </h3>
                  <p className="font-mono text-xs text-slate-light">
                    {project.verifiedLanguages.join(", ")} (
                    {project.ownership === "team"
                      ? dict.home.projects.teamBadge
                      : dict.home.projects.soloBadge}
                    )
                  </p>
                </div>
                <div className="space-y-2 lg:col-span-6">
                  <p className="text-sm leading-relaxed text-ink/90">
                    {project.summary[typedLocale]}
                  </p>
                  <p className="text-xs text-slate-light">
                    {project.individualContributions[typedLocale][0]}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 lg:col-span-2 lg:justify-end">
                  <Link
                    href={localePath(typedLocale, `/projects/${project.slug}`)}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-ink underline-offset-4 hover:underline"
                  >
                    <span>{dict.home.projects.viewCaseStudy}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Direct Links & Documents */}
        <section className="space-y-4 border border-[var(--hairline-light)] p-6">
          <h2 className="font-display text-xl font-semibold text-ink">
            {dict.recruiterPage.linksHeading}
          </h2>
          <div className="flex flex-wrap gap-3">
            <a
              href={PUBLIC_PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-ink px-4 py-2.5 text-sm font-semibold text-paper"
            >
              <span>GitHub ({PUBLIC_PROFILE.githubUsername})</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={PUBLIC_PROFILE.linkedin.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink"
            >
              <span>LinkedIn</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              href={localePath(typedLocale, "/assistant")}
              className="inline-flex items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink"
            >
              <span>{dict.nav.assistant}</span>
            </Link>
          </div>
          <div className="space-y-1 pt-2 text-xs text-slate-light">
            <p>{dict.recruiterPage.resumePending}</p>
            <p>{dict.recruiterPage.emailPending}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
