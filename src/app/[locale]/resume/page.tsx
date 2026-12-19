import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Download, ExternalLink, FileText } from "lucide-react";
import { getResumePdfUrl, PUBLIC_PROFILE } from "@/config/profile";
import { FEATURED_PROJECTS } from "@/config/projects-allowlist";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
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
    routePath: "/resume",
    title: dict.meta.pageTitles.resume,
    description: dict.meta.pageDescriptions.resume,
    type: "profile",
  });
}

export default async function ResumePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  const pdfUrl = getResumePdfUrl(typedLocale);
  const alternateLocale: Locale = typedLocale === "tr" ? "en" : "tr";
  const alternatePdfUrl = getResumePdfUrl(alternateLocale);
  const downloadFilename =
    typedLocale === "tr"
      ? "arif-erdem-tasgin-cv-tr.pdf"
      : "arif-erdem-tasgin-cv-en.pdf";

  return (
    <div className="bg-paper text-ink">
      <div className="mx-auto max-w-[1040px] space-y-12 px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <header className="space-y-4 border-b border-[var(--hairline-light)] pb-8">
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            {dict.resumePage.title}
          </h1>
          <p className="text-base text-slate-light sm:text-lg">
            {dict.resumePage.subtitle}
          </p>
        </header>

        {/* Official Bilingual PDF Resume Viewing & Download */}
        <section
          aria-labelledby="pdf-resume-heading"
          className="space-y-5 border border-[var(--hairline-light)] bg-white/60 p-5 sm:p-7"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <FileText className="h-5 w-5 text-ink" aria-hidden="true" />
              <h2
                id="pdf-resume-heading"
                className="font-display text-xl font-semibold text-ink"
              >
                {dict.resumePage.pdfStatusTitle}
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={pdfUrl}
                download={downloadFilename}
                data-testid="resume-download-cv"
                className="inline-flex min-h-[44px] items-center gap-2 bg-ink px-5 py-2.5 text-sm font-semibold text-paper transition-opacity hover:opacity-90"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{dict.resumePage.pdfDownloadLabel}</span>
              </a>
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="resume-view-pdf"
                className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>{dict.resumePage.pdfOpenNewTabLabel}</span>
              </a>
              <a
                href={alternatePdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--hairline-light)] px-4 py-2.5 text-xs font-medium text-slate-light transition-colors hover:border-ink hover:text-ink"
              >
                <span>{dict.resumePage.pdfAlternateLocaleLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="overflow-hidden border border-[var(--hairline-light)] bg-white">
            <iframe
              src={`${pdfUrl}#view=FitH`}
              title={dict.resumePage.pdfViewerTitle}
              data-testid="resume-pdf-frame"
              className="h-[520px] w-full sm:h-[780px]"
            />
          </div>

          <p className="text-xs leading-relaxed text-slate-light">
            {dict.resumePage.pdfMobileHint}
          </p>
        </section>

        {/* Structured Verified Sections */}
        <div className="grid gap-10 border-b border-[var(--hairline-light)] pb-10 sm:grid-cols-2">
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
            <p className="font-mono text-sm font-semibold text-ink tabular-nums">
              {dict.resumePage.gpaLabel}: {PUBLIC_PROFILE.gpa[typedLocale]}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-ink">
              {dict.resumePage.trainingHeading}
            </h2>
            {PUBLIC_PROFILE.additionalTraining.map((training) => (
              <div key={training.title.en} className="space-y-1">
                <p className="text-base font-semibold text-ink">
                  {training.title[typedLocale]}
                </p>
                <p className="font-mono text-xs font-medium text-slate-light">
                  {training.status[typedLocale]}
                </p>
              </div>
            ))}
          </section>
        </div>

        <div className="grid gap-10 border-b border-[var(--hairline-light)] pb-10 sm:grid-cols-2">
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
              <strong>{dict.resumePage.languagesLabel}:</strong>{" "}
              {PUBLIC_PROFILE.nativeLanguage[typedLocale]} ·{" "}
              {typedLocale === "tr" ? "İngilizce" : "English"}:{" "}
              {PUBLIC_PROFILE.englishProficiency.note[typedLocale]}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-ink">
              {dict.resumePage.contactHeading}
            </h2>
            {PUBLIC_PROFILE.publicEmail ? (
              <p className="text-sm text-ink">
                <a
                  href={`mailto:${PUBLIC_PROFILE.publicEmail}`}
                  className="font-mono underline-offset-4 hover:underline"
                >
                  {PUBLIC_PROFILE.publicEmail}
                </a>
              </p>
            ) : null}
            <p className="text-sm text-ink">
              <a
                href={PUBLIC_PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-4 hover:underline"
              >
                github.com/{PUBLIC_PROFILE.githubUsername}
              </a>
            </p>
            <p className="text-sm text-ink">
              <a
                href={PUBLIC_PROFILE.linkedin.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-4 hover:underline"
              >
                linkedin.com/in/ariferdemtasgin
              </a>
            </p>
          </section>
        </div>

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
