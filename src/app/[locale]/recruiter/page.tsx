import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Download, FlaskConical, Mail } from "lucide-react";
import { PrintButton } from "@/components/recruiter/PrintButton";
import { getResumePdfUrl, PUBLIC_PROFILE } from "@/config/profile";
import { FEATURED_PROJECTS } from "@/config/projects-allowlist";
import { PROJECT_SLUG_TO_LAB_DEMO } from "@/config/technical-dna-graph";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import {
  buildEngineeringActivityModel,
  formatUtcDayLabel,
} from "@/lib/github/activity";
import { LAB_DEMOS } from "@/lib/lab/registry";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildProfileStructuredDataGraph } from "@/lib/seo/structured-data";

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
    routePath: "/recruiter",
    title: dict.meta.pageTitles.recruiter,
    description: dict.meta.pageDescriptions.recruiter,
    type: "profile",
  });
}

export default async function RecruiterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  const pdfUrl = getResumePdfUrl(typedLocale);
  const altLocale: Locale = typedLocale === "tr" ? "en" : "tr";
  const altPdfUrl = getResumePdfUrl(altLocale);
  const downloadFilename =
    typedLocale === "tr"
      ? "arif-erdem-tasgin-cv-tr.pdf"
      : "arif-erdem-tasgin-cv-en.pdf";
  const altDownloadFilename =
    altLocale === "tr"
      ? "arif-erdem-tasgin-cv-tr.pdf"
      : "arif-erdem-tasgin-cv-en.pdf";
  const activity = buildEngineeringActivityModel();
  const latestPushDate = activity.explorerItems
    .map((i) => i.pushedAt)
    .sort((a, b) => b.localeCompare(a))[0];

  return (
    <div className="bg-paper text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildProfileStructuredDataGraph(typedLocale, "/recruiter")
          ),
        }}
      />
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
          <div className="flex flex-wrap gap-2.5">
            <a
              href={pdfUrl}
              download={downloadFilename}
              data-testid="recruiter-download-cv"
              className="inline-flex min-h-[42px] items-center gap-2 bg-ink px-4 py-2 text-sm font-semibold text-paper transition-opacity hover:opacity-90"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{dict.recruiterPage.downloadCvButton}</span>
            </a>
            <PrintButton label={dict.recruiterPage.printButton} />
          </div>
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
              {dict.recruiterPage.gpaLabel}
            </dt>
            <dd className="mt-1 font-mono text-base font-semibold text-ink tabular-nums">
              {PUBLIC_PROFILE.gpa[typedLocale]}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-light">
              {dict.recruiterPage.englishLabel}
            </dt>
            <dd className="mt-1 text-base font-semibold text-ink">
              {PUBLIC_PROFILE.nativeLanguage[typedLocale]} ·{" "}
              {typedLocale === "tr" ? "İngilizce" : "English"}:{" "}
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
          <div className="sm:col-span-2 lg:col-span-2">
            <dt className="text-xs font-medium text-slate-light">
              {dict.recruiterPage.trainingLabel}
            </dt>
            <dd className="mt-1 text-sm font-medium text-ink">
              {PUBLIC_PROFILE.additionalTraining[0].title[typedLocale]} (
              {PUBLIC_PROFILE.additionalTraining[0].status[typedLocale]})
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
                <div className="flex flex-wrap gap-3 lg:col-span-2 lg:flex-col lg:items-end lg:gap-1.5">
                  <Link
                    href={localePath(typedLocale, `/projects/${project.slug}`)}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-ink underline-offset-4 hover:underline"
                  >
                    <span>{dict.home.projects.viewCaseStudy}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-light hover:text-ink hover:underline"
                  >
                    <span>{dict.recruiterPage.openGithubButton}</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                  {PROJECT_SLUG_TO_LAB_DEMO[project.slug] ? (
                    <Link
                      href={`${localePath(typedLocale, "/lab")}?demo=${PROJECT_SLUG_TO_LAB_DEMO[project.slug]}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink"
                    >
                      <FlaskConical className="h-3 w-3" aria-hidden="true" />
                      <span>{dict.labPage.openInLabLabel}</span>
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Interactive Engineering Demos Fast Index (Zero Heavy JS) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-ink">
                {dict.recruiterPage.labDemosHeading}
              </h2>
              <p className="max-w-2xl text-sm text-slate-light">
                {dict.recruiterPage.labDemosLead}
              </p>
            </div>
            <Link
              href={localePath(typedLocale, "/lab")}
              className="inline-flex min-h-[38px] items-center gap-1.5 border border-ink px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.recruiterPage.openLabButton}</span>
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {LAB_DEMOS.map((demo) => (
              <Link
                key={demo.id}
                href={`${localePath(typedLocale, "/lab")}?demo=${demo.id}`}
                className="flex flex-col justify-between gap-2 border border-[var(--hairline-light)] p-4 transition-colors hover:border-ink"
              >
                <div className="space-y-1">
                  <span className="font-mono text-[11px] text-slate-light">
                    {demo.language} · {demo.sourceFile}
                  </span>
                  <h3 className="font-display text-base font-semibold text-ink">
                    {demo.title[typedLocale]}
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-slate-light">
                  {demo.tagline[typedLocale]}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* Verified Engineering Activity Summary (no vanity emphasis) */}
        <section className="space-y-4 border-y border-[var(--hairline-light)] py-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-ink">
                {dict.recruiterPage.activitySummary.heading}
              </h2>
              <p className="max-w-2xl text-sm text-slate-light">
                {dict.recruiterPage.activitySummary.lead}
              </p>
            </div>
            <Link
              href={localePath(typedLocale, "/activity")}
              className="inline-flex min-h-[38px] items-center gap-1.5 border border-ink px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
            >
              <span>{dict.recruiterPage.activitySummary.openDashboard}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <dl className="grid gap-5 pt-2 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs font-medium text-slate-light">
                {dict.recruiterPage.activitySummary.portfolioLabel}
              </dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-ink tabular-nums">
                {activity.overview.portfolioProjectCount} ({activity.overview.ownedProjectCount}{" "}
                {typedLocale === "tr" ? "kişisel" : "owned"},{" "}
                {activity.overview.teamProjectCount}{" "}
                {typedLocale === "tr" ? "ekip" : "team"})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-light">
                {dict.recruiterPage.activitySummary.publicReposLabel}
              </dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-ink tabular-nums">
                {activity.overview.publicGitHubRepoStatus === "available" &&
                activity.overview.publicGitHubRepoCount !== null
                  ? activity.overview.publicGitHubRepoCount
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-light">
                {dict.recruiterPage.activitySummary.languagesLabel}
              </dt>
              <dd className="mt-1 text-sm font-medium text-ink">
                {activity.allLanguages.slice(0, 5).join(", ")}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-light">
                {dict.recruiterPage.activitySummary.recentActivityLabel}
              </dt>
              <dd className="mt-1 font-mono text-sm font-medium text-ink tabular-nums">
                {latestPushDate ? formatUtcDayLabel(latestPushDate, typedLocale) : "—"}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-slate-light">
            {dict.recruiterPage.activitySummary.scopeNote}
          </p>
        </section>

        {/* Direct Links & Documents */}
        <section className="space-y-4 border border-[var(--hairline-light)] p-6">
          <h2 className="font-display text-xl font-semibold text-ink">
            {dict.recruiterPage.linksHeading}
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link
              href={localePath(typedLocale, "/resume")}
              data-testid="recruiter-view-resume"
              className="inline-flex min-h-[42px] items-center gap-2 bg-ink px-4 py-2.5 text-sm font-semibold text-paper transition-opacity hover:opacity-90"
            >
              <span>{dict.recruiterPage.viewResumeButton}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={pdfUrl}
              download={downloadFilename}
              className="inline-flex min-h-[42px] items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{dict.recruiterPage.downloadCvButton}</span>
            </a>
            {PUBLIC_PROFILE.publicEmail ? (
              <a
                href={`mailto:${PUBLIC_PROFILE.publicEmail}`}
                className="inline-flex min-h-[42px] items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>{PUBLIC_PROFILE.publicEmail}</span>
              </a>
            ) : null}
            <a
              href={PUBLIC_PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <span>GitHub ({PUBLIC_PROFILE.githubUsername})</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={PUBLIC_PROFILE.linkedin.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <span>LinkedIn</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={altPdfUrl}
              download={altDownloadFilename}
              className="inline-flex min-h-[42px] items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{dict.recruiterPage.downloadAltCvButton}</span>
            </a>
            <Link
              href={localePath(typedLocale, "/contact")}
              className="inline-flex min-h-[42px] items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <span>{dict.recruiterPage.contactFormButton}</span>
            </Link>
            <Link
              href={localePath(typedLocale, "/lab")}
              className="inline-flex min-h-[42px] items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              <span>{dict.recruiterPage.openLabButton}</span>
            </Link>
            <Link
              href={localePath(typedLocale, "/assistant")}
              className="inline-flex min-h-[42px] items-center gap-2 border border-[var(--hairline-light)] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              <span>{dict.nav.assistant}</span>
            </Link>
          </div>
          <p className="pt-1 text-xs text-slate-light">
            {dict.recruiterPage.resumePending}
          </p>
        </section>
      </div>
    </div>
  );
}
