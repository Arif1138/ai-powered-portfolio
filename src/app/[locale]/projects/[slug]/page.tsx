import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { EmbeddedProjectLab } from "@/components/projects/EmbeddedProjectLab";
import { ProjectContextualAssistant } from "@/components/projects/ProjectContextualAssistant";
import { RelatedProjectsSection } from "@/components/projects/RelatedProjectsSection";
import { ProjectAbstractDiagram } from "@/components/visuals/ProjectAbstractDiagram";
import { ProjectVisualShowcase } from "@/components/projects/ProjectVisualShowcase";
import { getAiConfigurationStatus } from "@/lib/ai/providers";
import {
  getAllApprovedProjects,
  getApprovedProjectBySlug,
} from "@/lib/github/catalog";
import {
  computeLanguageBreakdown,
  getProjectSnapshot,
  getVerifiedGitHubSnapshot,
} from "@/lib/github/snapshot";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { getLabDemoByProjectSlug } from "@/lib/lab/registry";
import { buildAtlasProjects } from "@/lib/projects/atlas-model";
import { getRelatedProjects } from "@/lib/projects/related";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildProjectJsonLd } from "@/lib/seo/structured-data";

export function generateStaticParams() {
  const locales = ["en", "tr"];
  const approvedProjects = getAllApprovedProjects();
  return locales.flatMap((locale) =>
    approvedProjects.map((project) => ({
      locale,
      slug: project.slug,
    }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const project = getApprovedProjectBySlug(slug);
  if (!project) {
    return {
      title: "Project Not Found — BEYOND THE CODE",
      robots: { index: false, follow: false },
    };
  }
  const title = `${project.title[typedLocale]} — BEYOND THE CODE`;
  const description = project.summary[typedLocale];
  return buildPageMetadata({
    locale: typedLocale,
    routePath: `/projects/${project.slug}`,
    title,
    description,
    type: "article",
  });
}

export default async function ProjectCaseStudyPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  const project = getApprovedProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const snapshotBundle = getVerifiedGitHubSnapshot();
  const snapshot = getProjectSnapshot(project.slug);
  const languageBreakdown = snapshot
    ? computeLanguageBreakdown(snapshot.languages)
    : [];
  const syncedDate = snapshotBundle.syncedAt.slice(0, 10);
  const labDemo = getLabDemoByProjectSlug(project.slug);
  const aiConfigured = getAiConfigurationStatus().configured;
  const relatedProjects = getRelatedProjects(
    project.slug,
    buildAtlasProjects(snapshotBundle),
    3
  );

  return (
    <article className="bg-obsidian text-paper">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildProjectJsonLd(project, typedLocale)),
        }}
      />
      <div className="mx-auto max-w-[1440px] space-y-14 px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
        <div className="space-y-6 border-b border-[var(--hairline-dark)] pb-10">
          <Link
            href={localePath(typedLocale, "/projects")}
            className="inline-flex items-center gap-2 text-sm text-silver transition-colors hover:text-periwinkle"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{dict.caseStudy.backToProjects}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="border border-periwinkle/55 px-3 py-1 text-periwinkle">
              {project.ownership === "team"
                ? `${dict.caseStudy.ownershipTeam} (${project.teamSize})`
                : dict.caseStudy.ownershipSolo}
            </span>
            <span className="border border-[var(--hairline-dark)] px-3 py-1 text-silver">
              {project.status[typedLocale]}
            </span>
            <span className="border border-[var(--hairline-dark)] px-3 py-1 font-mono text-silver tabular-nums">
              {dict.caseStudy.snapshotSyncedLabel}: {syncedDate}
            </span>
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight text-paper sm:text-5xl lg:text-6xl">
            {project.title[typedLocale]}
          </h1>
          <p className="max-w-3xl text-lg text-periwinkle sm:text-xl">
            {project.subtitle[typedLocale]}
          </p>

          <dl className="grid gap-6 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs text-silver">
                {dict.caseStudy.languagesLabel}
              </dt>
              <dd className="mt-1 font-mono text-sm text-paper">
                {project.verifiedLanguages.join(", ")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-silver">
                {dict.caseStudy.toolsLabel}
              </dt>
              <dd className="mt-1 text-sm text-paper">
                {project.verifiedTools.length > 0
                  ? project.verifiedTools.join(", ")
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-silver">
                {dict.caseStudy.updatedLabel}
              </dt>
              <dd className="mt-1 font-mono text-sm text-paper tabular-nums">
                {snapshot?.pushedAt ? snapshot.pushedAt.slice(0, 10) : project.lastUpdated}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-silver">GitHub</dt>
              <dd className="mt-1">
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-periwinkle hover:underline"
                >
                  <span>{dict.caseStudy.repositoryLink}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </dd>
            </div>
          </dl>
        </div>

        {/* Verified Interactive Lab Adaptation (for the 6 eligible repositories) OR Case Study Visual */}
        {labDemo ? (
          <EmbeddedProjectLab
            slug={project.slug}
            locale={typedLocale}
            dict={dict}
          />
        ) : (
          <figure className="space-y-3 border border-[var(--hairline-dark)] bg-graphite/40 p-4 sm:p-6">
            <div className="w-full overflow-hidden border border-[var(--hairline-dark)] bg-obsidian">
              {project.tier === "featured" ? (
                <ProjectVisualShowcase
                  slug={project.slug}
                  locale={typedLocale}
                  dict={dict}
                  mode="full"
                  fallbackAlt={project.evidenceMedia.alt[typedLocale]}
                />
              ) : project.evidenceMedia.kind === "image" &&
                project.evidenceMedia.src ? (
                <div className="flex aspect-[16/7] items-center justify-center p-6">
                  <Image
                    src={project.evidenceMedia.src}
                    alt={project.evidenceMedia.alt[typedLocale]}
                    width={360}
                    height={240}
                    className="max-h-full w-auto object-contain"
                  />
                </div>
              ) : (
                <div className="aspect-[16/7]">
                  <ProjectAbstractDiagram
                    slug={project.slug}
                    alt={project.evidenceMedia.alt[typedLocale]}
                  />
                </div>
              )}
            </div>
            <figcaption className="text-xs text-silver">
              {project.evidenceMedia.caption[typedLocale]}
            </figcaption>
          </figure>
        )}

        {/* Narrative & Architecture Grid */}
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-7">
            <section className="space-y-3">
              <h2 className="font-display text-2xl font-semibold text-paper">
                {dict.caseStudy.overviewHeading}
              </h2>
              <p className="text-base leading-relaxed text-silver">
                {project.summary[typedLocale]}
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-display text-2xl font-semibold text-paper">
                {dict.caseStudy.problemHeading}
              </h2>
              <p className="text-base leading-relaxed text-silver">
                {project.problemStatement[typedLocale]}
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-display text-2xl font-semibold text-paper">
                {dict.caseStudy.architectureHeading}
              </h2>
              <p className="text-base leading-relaxed text-silver">
                {project.architectureSummary[typedLocale]}
              </p>
            </section>

            <section className="space-y-4 border-t border-[var(--hairline-dark)] pt-8">
              <h2 className="font-display text-2xl font-semibold text-paper">
                {dict.caseStudy.myContributionsHeading}
              </h2>
              <ul className="space-y-3 text-sm leading-relaxed text-paper/90 sm:text-base">
                {project.individualContributions[typedLocale].map((item) => (
                  <li key={item} className="flex gap-3">
                    <span aria-hidden="true" className="font-mono text-periwinkle">
                      +
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {project.teamContributions && project.teamContributions.length > 0 ? (
              <section className="space-y-5 border-t border-[var(--hairline-dark)] pt-8">
                <h2 className="font-display text-2xl font-semibold text-paper">
                  {dict.caseStudy.teamContributionsHeading}
                </h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  {project.teamContributions.map((member) => (
                    <div
                      key={member.name}
                      className="space-y-3 border border-[var(--hairline-dark)] bg-graphite/60 p-5"
                    >
                      <div>
                        <h3 className="font-display text-lg font-semibold text-paper">
                          {member.name}
                        </h3>
                        <p className="text-xs text-periwinkle">
                          {member.role[typedLocale]}
                        </p>
                      </div>
                      <ul className="space-y-2 text-xs leading-relaxed text-silver sm:text-sm">
                        {member.highlights[typedLocale].map((h) => (
                          <li key={h}>• {h}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Verified Read-Only Source Code Excerpts */}
            {snapshot && snapshot.codeExcerpts.length > 0 ? (
              <section className="space-y-6 border-t border-[var(--hairline-dark)] pt-8">
                <h2 className="font-display text-2xl font-semibold text-paper">
                  {dict.caseStudy.codeEvidenceHeading}
                </h2>
                <div className="space-y-6">
                  {snapshot.codeExcerpts.map((snippet) => (
                    <div
                      key={snippet.path}
                      className="border border-[var(--hairline-dark)] bg-graphite/70"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline-dark)] px-4 py-3 text-xs">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-medium text-paper">
                            {snippet.path}
                          </span>
                          <span className="font-mono text-silver tabular-nums">
                            {snippet.linesCount} {dict.caseStudy.linesLabel}
                          </span>
                        </div>
                        <a
                          href={snippet.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-periwinkle hover:underline"
                        >
                          <span>{dict.caseStudy.openFileOnGithub}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-paper/90">
                        <code>{snippet.excerpt}</code>
                      </pre>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          <aside className="space-y-8 lg:col-span-5">
            {languageBreakdown.length > 0 ? (
              <section className="space-y-4 border border-[var(--hairline-dark)] bg-graphite/55 p-6">
                <h2 className="font-display text-xl font-semibold text-paper">
                  {dict.caseStudy.languageBytesHeading}
                </h2>
                <ul className="space-y-3">
                  {languageBreakdown.map((lang) => (
                    <li key={lang.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-paper">{lang.name}</span>
                        <span className="text-silver tabular-nums">
                          {lang.bytes.toLocaleString("en-US")} B ({lang.percentage}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-obsidian">
                        <div
                          className="h-full bg-periwinkle"
                          style={{ width: `${Math.max(4, lang.percentage)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {snapshot && snapshot.contributors.length > 0 ? (
              <section className="space-y-4 border border-[var(--hairline-dark)] bg-graphite/55 p-6">
                <h2 className="font-display text-xl font-semibold text-paper">
                  {dict.caseStudy.contributorsActivityHeading}
                </h2>
                <ul className="space-y-2.5 text-sm">
                  {snapshot.contributors.map((contributor) => (
                    <li
                      key={contributor.login}
                      className="flex items-center justify-between border-b border-[var(--hairline-dark)]/60 pb-2 last:border-b-0 last:pb-0"
                    >
                      <a
                        href={contributor.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs text-periwinkle hover:underline sm:text-sm"
                      >
                        @{contributor.login}
                      </a>
                      <span className="font-mono text-xs text-silver tabular-nums">
                        {contributor.contributions}{" "}
                        {typedLocale === "en" && contributor.contributions === 1
                          ? "commit"
                          : dict.caseStudy.commitsCountLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {project.algorithmsAndStructures.length > 0 ? (
              <section className="space-y-4 border border-[var(--hairline-dark)] bg-graphite/55 p-6">
                <h2 className="font-display text-xl font-semibold text-paper">
                  {dict.caseStudy.algorithmsHeading}
                </h2>
                <ul className="space-y-2">
                  {project.algorithmsAndStructures.map((algo) => (
                    <li
                      key={algo}
                      className="border-b border-[var(--hairline-dark)]/60 pb-2 font-mono text-xs text-paper last:border-b-0 last:pb-0 sm:text-sm"
                    >
                      {algo}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="space-y-4 border border-[var(--hairline-dark)] bg-graphite/55 p-6">
              <h2 className="font-display text-xl font-semibold text-paper">
                {dict.caseStudy.outcomesHeading}
              </h2>
              <ul className="space-y-2.5 text-sm leading-relaxed text-silver">
                {project.learningOutcomes[typedLocale].map((outcome) => (
                  <li key={outcome}>• {outcome}</li>
                ))}
              </ul>
            </section>

            <section className="space-y-4 border border-[var(--hairline-dark)] bg-graphite/55 p-6">
              <h2 className="font-display text-xl font-semibold text-paper">
                {dict.caseStudy.sourcesHeading}
              </h2>
              <ul className="space-y-2.5">
                {project.sourceReferences.map((ref) => (
                  <li key={ref.url}>
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-periwinkle hover:underline sm:text-sm"
                    >
                      <span>{ref.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>

        {/* Deterministic Verified Related Projects */}
        <RelatedProjectsSection
          locale={typedLocale}
          dict={dict}
          currentSlug={project.slug}
          recommendations={relatedProjects}
        />

        {/* Contextual Ask Arif AI grounded to this project */}
        <ProjectContextualAssistant
          locale={typedLocale}
          dict={dict}
          aiConfigured={aiConfigured}
          projectSlug={project.slug}
          projectTitle={project.title[typedLocale]}
          hasLabDemo={Boolean(labDemo)}
        />
      </div>
    </article>
  );
}
