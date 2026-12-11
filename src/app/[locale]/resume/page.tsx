import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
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
  return { title: dict.meta.pageTitles.resume };
}

export default async function ResumePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);

  return (
    <div className="bg-paper text-ink">
      <div className="mx-auto max-w-[960px] space-y-12 px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <header className="space-y-4 border-b border-[var(--hairline-light)] pb-8">
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            {dict.resumePage.title}
          </h1>
          <p className="text-base text-slate-light sm:text-lg">
            {dict.resumePage.subtitle}
          </p>
        </header>

        <section className="border border-[var(--hairline-light)] p-6">
          <h2 className="font-display text-lg font-semibold text-ink">
            {dict.resumePage.pdfStatusTitle}
          </h2>
          {PUBLIC_PROFILE.resumePdfUrl ? (
            <div className="mt-3">
              <a
                href={PUBLIC_PROFILE.resumePdfUrl}
                download
                className="inline-flex items-center gap-2 bg-ink px-5 py-3 text-sm font-semibold text-paper"
              >
                <span>{dict.resumePage.pdfDownloadLabel}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-slate-light">
              {dict.resumePage.pdfStatusPending}
            </p>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold text-ink">
            {dict.resumePage.educationHeading}
          </h2>
          <p className="text-base font-semibold text-ink">
            {PUBLIC_PROFILE.university[typedLocale]} —{" "}
            {PUBLIC_PROFILE.department[typedLocale]}
          </p>
          <p className="text-sm text-slate-light">
            {PUBLIC_PROFILE.academicYear[typedLocale]} (
            {typedLocale === "tr"
              ? PUBLIC_PROFILE.educationPeriodTr
              : PUBLIC_PROFILE.educationPeriod}
            )
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-bold text-ink">
            {dict.resumePage.skillsHeading}
          </h2>
          <p className="text-sm text-ink">
            <strong>{dict.recruiterPage.languagesLabel}:</strong>{" "}
            {PUBLIC_PROFILE.knownLanguages.join(", ")}
          </p>
          <p className="text-sm text-ink">
            <strong>{dict.recruiterPage.foundationsLabel}:</strong>{" "}
            {PUBLIC_PROFILE.technicalFoundations.join(", ")}
          </p>
          <p className="text-sm text-ink">
            <strong>{dict.recruiterPage.englishLabel}:</strong>{" "}
            {PUBLIC_PROFILE.englishProficiency.note[typedLocale]}
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-ink">
            {dict.resumePage.selectedEvidenceHeading}
          </h2>
          <ul className="space-y-4">
            {FEATURED_PROJECTS.map((project) => (
              <li
                key={project.slug}
                className="border-l-2 border-ink/30 pl-4"
              >
                <Link
                  href={localePath(typedLocale, `/projects/${project.slug}`)}
                  className="font-display text-lg font-semibold text-ink hover:underline"
                >
                  {project.title[typedLocale]}
                </Link>
                <p className="text-sm text-slate-light">
                  {project.summary[typedLocale]}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <div>
          <Link
            href={localePath(typedLocale, "/recruiter")}
            className="inline-flex items-center gap-2 bg-ink px-5 py-3 text-sm font-semibold text-paper"
          >
            <span>{dict.resumePage.openRecruiterView}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
