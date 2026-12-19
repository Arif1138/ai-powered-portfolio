import { Suspense } from "react";
import type { Metadata } from "next";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { ActivityTimeline } from "@/components/activity/ActivityTimeline";
import { ContributionHeatmap } from "@/components/activity/ContributionHeatmap";
import { LanguageSpectrumChart } from "@/components/activity/LanguageSpectrumChart";
import { ProjectEvolutionTimeline } from "@/components/activity/ProjectEvolutionTimeline";
import { RepositoryExplorer } from "@/components/projects/RepositoryExplorer";
import {
  buildEngineeringActivityModel,
  formatUtcTimestamp,
} from "@/lib/github/activity";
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
    routePath: "/activity",
    title: dict.meta.pageTitles.activity,
    description: dict.meta.pageDescriptions.activity,
    type: "website",
  });
}

export default async function ActivityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  const model = buildEngineeringActivityModel();
  const { overview, syncStatus } = model;

  return (
    <div className="bg-obsidian text-paper">
      <div className="mx-auto max-w-[1440px] space-y-12 px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
        {/* Header */}
        <header className="space-y-5 border-b border-[var(--hairline-dark)] pb-10">
          <h1 className="font-display text-4xl font-bold tracking-tight text-paper sm:text-5xl lg:text-6xl">
            {dict.activityPage.title}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-silver sm:text-lg">
            {dict.activityPage.subtitle}
          </p>
          <div className="flex items-start gap-3 border-l-2 border-periwinkle/65 bg-graphite/45 px-4 py-3 text-xs leading-relaxed text-silver sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-periwinkle" aria-hidden="true" />
            <p>
              <strong className="text-paper">{dict.activityPage.scopeNoticeTitle}:</strong>{" "}
              {dict.activityPage.scopeNoticeBody}
            </p>
          </div>
        </header>

        {/* A. Engineering Overview */}
        <section aria-labelledby="overview-heading" className="space-y-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <h2 id="overview-heading" className="font-display text-2xl font-bold text-paper sm:text-3xl">
              {dict.activityPage.overview.heading}
            </h2>
            <p className="max-w-xl text-xs text-silver">
              {dict.activityPage.overview.metricNote}
            </p>
          </div>

          <dl className="grid gap-px border border-[var(--hairline-dark)] bg-[var(--hairline-dark)] sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-obsidian p-6">
              <dt className="text-xs font-medium text-silver">
                {dict.activityPage.overview.portfolioProjects.label}
              </dt>
              <dd className="mt-2 font-display text-4xl font-bold text-paper tabular-nums">
                {overview.portfolioProjectCount}
              </dd>
              <dd className="mt-1.5 text-xs text-silver/85">
                {dict.activityPage.overview.portfolioProjects.scope}
              </dd>
            </div>

            <div className="bg-obsidian p-6">
              <dt className="text-xs font-medium text-silver">
                {dict.activityPage.overview.publicGitHubRepos.label}
              </dt>
              <dd className="mt-2 font-display text-4xl font-bold text-paper tabular-nums">
                {overview.publicGitHubRepoStatus === "available" &&
                overview.publicGitHubRepoCount !== null
                  ? overview.publicGitHubRepoCount
                  : dict.activityPage.overview.publicGitHubRepos.unavailable}
              </dd>
              <dd className="mt-1.5 text-xs text-silver/85">
                {dict.activityPage.overview.publicGitHubRepos.scope}
              </dd>
            </div>

            <div className="bg-obsidian p-6">
              <dt className="text-xs font-medium text-silver">
                {dict.activityPage.overview.ownedProjects.label} /{" "}
                {dict.activityPage.overview.teamProjects.label}
              </dt>
              <dd className="mt-2 font-display text-4xl font-bold text-paper tabular-nums">
                {overview.ownedProjectCount}
                <span className="mx-2 font-mono text-xl font-normal text-silver">/</span>
                <span className="text-amber-200">{overview.teamProjectCount}</span>
              </dd>
              <dd className="mt-1.5 text-xs text-silver/85">
                {dict.activityPage.overview.ownedProjects.scope} ·{" "}
                {dict.activityPage.overview.teamProjects.scope}
              </dd>
            </div>

            <div className="bg-obsidian p-6">
              <dt className="text-xs font-medium text-silver">
                {dict.activityPage.overview.publicContributions.label}
              </dt>
              <dd className="mt-2 font-display text-4xl font-bold text-periwinkle tabular-nums">
                {overview.publicContributions.status === "available" &&
                overview.publicContributions.total !== null
                  ? overview.publicContributions.total
                  : dict.activityPage.overview.publicContributions.unavailable}
              </dd>
              <dd className="mt-1.5 text-xs text-silver/85">
                {overview.publicContributions.status === "available" &&
                overview.publicContributions.commits !== null &&
                overview.publicContributions.repositories !== null
                  ? `${overview.publicContributions.commits} ${dict.activityPage.overview.publicContributions.commitsLabel}, ${overview.publicContributions.repositories} ${dict.activityPage.overview.publicContributions.reposLabel}`
                  : dict.activityPage.overview.publicContributions.scope}
              </dd>
            </div>

            <div className="bg-graphite/45 p-5 sm:col-span-1 lg:col-span-2">
              <dt className="text-xs font-medium text-silver">
                {dict.activityPage.overview.languages.label}
              </dt>
              <dd className="mt-1.5 flex items-baseline gap-3">
                <span className="font-mono text-2xl font-semibold text-paper tabular-nums">
                  {overview.languageCount}
                </span>
                <span className="text-xs text-silver">
                  {model.allLanguages.slice(0, 6).join(", ")}
                </span>
              </dd>
            </div>

            <div className="bg-graphite/45 p-5 sm:col-span-1 lg:col-span-2">
              <dt className="text-xs font-medium text-silver">
                {dict.activityPage.overview.interactiveDemos.label}
              </dt>
              <dd className="mt-1.5 flex items-baseline gap-3">
                <span className="font-mono text-2xl font-semibold text-paper tabular-nums">
                  {overview.interactiveDemoCount}
                </span>
                <span className="text-xs text-silver">
                  {dict.activityPage.overview.interactiveDemos.scope}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        {/* B. Contribution Heatmap */}
        <ContributionHeatmap
          locale={typedLocale}
          dict={dict.activityPage.heatmap}
          status={overview.publicContributions.status}
          unavailableReason={overview.publicContributions.unavailableReason}
          isStale={overview.publicContributions.isStale}
          from={overview.publicContributions.from}
          to={overview.publicContributions.to}
          total={overview.publicContributions.total}
          activeDays={overview.publicContributions.activeDays}
          peakDay={overview.publicContributions.peakDay}
          weeks={model.contributionWeeks}
        />

        {/* C. Programming Language Distribution */}
        <LanguageSpectrumChart
          locale={typedLocale}
          dict={dict.activityPage.languages}
          items={model.languageDistribution}
          totalBytes={model.totalLanguageBytes}
        />

        {/* D. Engineering Activity Timeline */}
        <ActivityTimeline
          locale={typedLocale}
          dict={dict.activityPage.timeline}
          entries={model.timeline}
        />

        {/* E. Project Evolution */}
        <ProjectEvolutionTimeline
          locale={typedLocale}
          dict={dict.activityPage.evolution}
          entries={model.evolution}
          years={model.evolutionYears}
          languages={model.allLanguages}
        />

        {/* F. Modular Repository Explorer */}
        <Suspense
          fallback={
            <section className="border border-[var(--hairline-dark)] bg-graphite/35 p-8 text-sm text-silver">
              {dict.activityPage.explorer.heading}
            </section>
          }
        >
          <RepositoryExplorer
            locale={typedLocale}
            dict={dict.activityPage.explorer}
            items={model.explorerItems}
            availableLanguages={model.allLanguages}
            syncUrl={true}
          />
        </Suspense>

        {/* G. Synchronization Status */}
        <section
          aria-labelledby="sync-heading"
          className="border border-[var(--hairline-dark)] bg-graphite/30 p-5 sm:p-8"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--hairline-dark)] pb-5 sm:flex-row sm:items-center">
            <h2 id="sync-heading" className="font-display text-2xl font-bold text-paper">
              {dict.activityPage.sync.heading}
            </h2>
            <span
              className={`inline-flex w-fit items-center gap-2 border px-3 py-1 text-xs font-medium ${
                syncStatus.isStale
                  ? "border-amber-400/60 bg-amber-950/25 text-amber-100"
                  : "border-periwinkle/50 bg-obsidian text-periwinkle"
              }`}
            >
              {syncStatus.isStale ? (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {syncStatus.isStale
                  ? dict.activityPage.sync.staleValue
                  : dict.activityPage.sync.freshValue}
              </span>
            </span>
          </div>

          {syncStatus.isStale ? (
            <p className="mt-4 border-l-2 border-amber-400/70 bg-amber-950/20 px-4 py-2.5 text-xs text-amber-100">
              {dict.activityPage.sync.staleWarning}
            </p>
          ) : null}

          <dl className="mt-6 grid gap-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-silver">{dict.activityPage.sync.lastSyncLabel}</dt>
              <dd className="mt-1 font-mono text-sm text-paper tabular-nums">
                {formatUtcTimestamp(syncStatus.syncedAt, typedLocale)}
              </dd>
            </div>
            <div>
              <dt className="text-silver">{dict.activityPage.sync.sourceLabel}</dt>
              <dd className="mt-1 text-sm font-medium text-paper">
                {syncStatus.source === "github-api"
                  ? dict.activityPage.sync.sourceApiValue
                  : dict.activityPage.sync.sourceFallbackValue}
              </dd>
            </div>
            <div>
              <dt className="text-silver">{dict.activityPage.sync.calendarSyncLabel}</dt>
              <dd className="mt-1 font-mono text-sm text-paper tabular-nums">
                {formatUtcTimestamp(syncStatus.calendarSyncedAt, typedLocale)}
              </dd>
            </div>
            <div>
              <dt className="text-silver">{dict.activityPage.sync.eventsSyncLabel}</dt>
              <dd className="mt-1 font-mono text-sm text-paper tabular-nums">
                {formatUtcTimestamp(syncStatus.eventsSyncedAt, typedLocale)}
              </dd>
            </div>
            <div>
              <dt className="text-silver">{dict.activityPage.sync.curatedLabel}</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-paper tabular-nums">
                {syncStatus.curatedCount}
              </dd>
            </div>
            <div>
              <dt className="text-silver">{dict.activityPage.sync.discoveredLabel}</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-paper tabular-nums">
                {syncStatus.discoveredCount}
              </dd>
            </div>
            <div>
              <dt className="text-silver">{dict.activityPage.sync.excludedLabel}</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-paper tabular-nums">
                {syncStatus.excludedCount}
              </dd>
            </div>
            <div>
              <dt className="text-silver">
                {dict.activityPage.sync.accountCreatedLabel}
              </dt>
              <dd className="mt-1 font-mono text-sm text-paper tabular-nums">
                {overview.accountCreatedAt
                  ? overview.accountCreatedAt.slice(0, 10)
                  : "—"}
              </dd>
            </div>
          </dl>

          <div className="mt-6 border-t border-[var(--hairline-dark)] pt-4 text-xs leading-relaxed text-silver/85">
            <strong className="text-paper">
              {dict.activityPage.sync.attributionTitle}:
            </strong>{" "}
            {dict.activityPage.sync.attributionBody}
          </div>
        </section>
      </div>
    </div>
  );
}
