import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AskArifChat } from "@/components/assistant/AskArifChat";
import { HomeMotionStage } from "@/components/home/HomeMotionStage";
import { getAiConfigurationStatus } from "@/lib/ai/providers";
import { TechnicalDnaExplorer } from "@/components/home/TechnicalDnaExplorer";
import { PhaseConstructSvg } from "@/components/visuals/PhaseConstructSvg";
import { ProjectAbstractDiagram } from "@/components/visuals/ProjectAbstractDiagram";
import { PUBLIC_PROFILE, TECHNICAL_DNA } from "@/config/profile";
import { FEATURED_PROJECTS, PROJECTS_ALLOWLIST } from "@/config/projects-allowlist";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { buildPersonJsonLd } from "@/lib/seo/structured-data";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  const aiConfigured = getAiConfigurationStatus().configured;

  const featuredMeta = FEATURED_PROJECTS.map((project) => ({
    slug: project.slug,
    title: project.title[typedLocale],
  }));

  return (
    <HomeMotionStage locale={typedLocale} projectSlugs={featuredMeta}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildPersonJsonLd(typedLocale)),
        }}
      />
      <div className="w-full">
        {/* Chapter 1 — Cinematic Introduction (Obsidian #08090C) */}
        <section
          id="chapter-intro"
          aria-labelledby="hero-headline"
          className="phase-grid-dark relative border-b border-[var(--hairline-dark)] bg-obsidian lg:min-h-[145vh]"
        >
          <div className="mx-auto grid w-full max-w-[1440px] items-center gap-12 px-5 py-16 sm:px-8 lg:sticky lg:top-16 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-12 lg:px-12 lg:py-16">
            <div data-hero-copy="true" className="space-y-8 lg:col-span-7">
              <div className="inline-flex items-center gap-2.5 border border-periwinkle/45 bg-graphite/80 px-3.5 py-1.5 text-xs font-medium text-periwinkle">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-periwinkle"
                />
                <span>{dict.home.hero.availabilityBadge}</span>
              </div>

              <div className="space-y-4">
                <p className="text-base font-medium text-silver sm:text-lg">
                  {dict.home.hero.roleLine}
                </p>
                <h1
                  id="hero-headline"
                  className="font-display text-5xl font-bold tracking-tight text-paper sm:text-7xl xl:text-[5.5rem] xl:leading-[0.98]"
                >
                  {dict.home.hero.headline}
                </h1>
              </div>

              <p className="max-w-2xl text-lg leading-relaxed text-silver sm:text-xl">
                {dict.home.hero.supportingStatement}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href={localePath(typedLocale, "/projects")}
                  className="inline-flex items-center gap-2 bg-paper px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-periwinkle"
                >
                  <span>{dict.home.hero.ctaProjects}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href={localePath(typedLocale, "/resume")}
                  className="inline-flex items-center gap-2 border border-[var(--hairline-dark)] bg-graphite px-6 py-3.5 text-sm font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                >
                  <span>{dict.home.hero.ctaResume}</span>
                </Link>
                <Link
                  href={localePath(typedLocale, "/assistant")}
                  className="inline-flex items-center gap-2 border border-periwinkle/50 px-6 py-3.5 text-sm font-medium text-periwinkle transition-colors hover:bg-periwinkle hover:text-obsidian"
                >
                  <span>{dict.home.hero.ctaAssistant}</span>
                </Link>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center lg:col-span-5">
              <div className="w-full max-w-[460px] border border-[var(--hairline-dark)] bg-graphite/35 p-4 sm:p-6">
                <PhaseConstructSvg
                  className="h-auto w-full"
                  label={dict.home.hero.phaseLabel}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 2 — The Engineer (Light Editorial Paper #F0F0E8) */}
        <section
          id="chapter-engineer"
          aria-labelledby="engineer-heading"
          className="phase-grid-light border-b border-[var(--hairline-light)] bg-paper text-ink"
        >
          <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:px-12 lg:py-28">
            <div className="space-y-8 lg:col-span-5">
              <div className="space-y-4">
                <h2
                  id="engineer-heading"
                  className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl"
                >
                  {dict.home.engineer.title}
                </h2>
                <p className="text-lg font-medium leading-relaxed text-slate-light">
                  {dict.home.engineer.lead}
                </p>
              </div>

              {/* Abstract geometric monogram (no fabricated portrait) */}
              <div className="inline-flex items-center gap-6 border border-[var(--hairline-light)] bg-paper p-5">
                <div
                  data-engineer-monogram="true"
                  aria-hidden="true"
                  className="flex h-20 w-20 items-center justify-center border border-ink bg-ink font-display text-2xl font-bold text-paper"
                >
                  {PUBLIC_PROFILE.monogram}
                </div>
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-ink">
                    {PUBLIC_PROFILE.fullName}
                  </p>
                  <p className="text-slate-light">
                    {PUBLIC_PROFILE.university[typedLocale]} —{" "}
                    {PUBLIC_PROFILE.department[typedLocale]}
                  </p>
                  <p className="font-mono text-xs text-slate-light tabular-nums">
                    {typedLocale === "tr"
                      ? PUBLIC_PROFILE.educationPeriodTr
                      : PUBLIC_PROFILE.educationPeriod}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-ink">
                  {dict.home.engineer.interestsTitle}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {PUBLIC_PROFILE.careerInterests.map((interest) => (
                    <span
                      key={interest}
                      className="border border-[var(--hairline-light)] px-3 py-1.5 text-xs font-medium text-ink"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-12 lg:col-span-7">
              <div className="space-y-5 text-base leading-relaxed text-ink/90 sm:text-lg">
                {dict.home.engineer.narrative.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>

              <div className="space-y-6 border-t border-[var(--hairline-light)] pt-8">
                <h3 className="font-display text-2xl font-semibold text-ink">
                  {dict.home.engineer.timelineTitle}
                </h3>
                <div className="relative pl-6">
                  <div
                    data-timeline-spine="true"
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 top-0 w-px bg-ink/30"
                  />
                  <ol className="space-y-6">
                    {dict.home.engineer.timelineItems.map((item) => (
                      <li
                        key={item.heading}
                        data-timeline-item="true"
                        className="relative space-y-1"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full bg-ink"
                        />
                        <p className="font-mono text-xs font-medium text-slate-light tabular-nums">
                          {item.period}
                        </p>
                        <h4 className="font-display text-lg font-semibold text-ink">
                          {item.heading}
                        </h4>
                        <p className="max-w-2xl text-sm leading-relaxed text-slate-light">
                          {item.detail}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>

                <Link
                  href={localePath(typedLocale, "/about")}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-ink underline-offset-4 hover:underline"
                >
                  <span>{dict.home.engineer.linkToAbout}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 3 — Technical DNA (Obsidian #08090C) */}
        <section
          id="chapter-dna"
          aria-labelledby="dna-heading"
          className="border-b border-[var(--hairline-dark)] bg-obsidian py-20 lg:py-28"
        >
          <div className="mx-auto max-w-[1440px] space-y-12 px-5 sm:px-8 lg:px-12">
            <div className="max-w-3xl space-y-4">
              <h2
                id="dna-heading"
                className="font-display text-4xl font-bold tracking-tight text-paper sm:text-5xl"
              >
                {dict.home.dna.title}
              </h2>
              <p className="text-base leading-relaxed text-silver sm:text-lg">
                {dict.home.dna.lead}
              </p>
            </div>

            <TechnicalDnaExplorer
              locale={typedLocale}
              dict={dict}
              nodes={TECHNICAL_DNA}
              projects={PROJECTS_ALLOWLIST}
            />
          </div>
        </section>

        {/* Chapter 4 — Selected Featured Projects (Desktop Pinned Horizontal Gallery) */}
        <section
          id="chapter-projects"
          aria-labelledby="projects-heading"
          className="border-b border-[var(--hairline-dark)] bg-obsidian"
        >
          <div
            id="projects-pin-stage"
            className="mx-auto flex max-w-[1440px] flex-col justify-center gap-5 overflow-hidden px-5 py-14 sm:px-8 lg:h-[calc(100vh-4rem)] lg:px-12 lg:py-6"
          >
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div className="max-w-3xl space-y-2">
                <h2
                  id="projects-heading"
                  className="font-display text-3xl font-bold tracking-tight text-paper sm:text-4xl lg:text-5xl"
                >
                  {dict.home.projects.title}
                </h2>
                <p className="text-sm leading-relaxed text-silver sm:text-base">
                  {dict.home.projects.lead}
                </p>
              </div>
              <Link
                href={localePath(typedLocale, "/projects")}
                className="inline-flex shrink-0 items-center gap-2 border border-[var(--hairline-dark)] px-5 py-3 text-sm font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
              >
                <span>{dict.home.projects.viewAllProjects}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {/* Accessible Jump Bar + Progress Line */}
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {FEATURED_PROJECTS.map((project, idx) => (
                  <button
                    key={`jump-${project.slug}`}
                    type="button"
                    data-project-jump-idx={idx}
                    data-project-jump-slug={project.slug}
                    className="inline-flex items-center gap-2 border border-[var(--hairline-dark)] bg-graphite/60 px-3 py-1.5 text-xs text-silver transition-colors hover:border-periwinkle hover:text-paper"
                  >
                    <span className="font-mono text-periwinkle tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="max-w-[200px] truncate">
                      {project.title[typedLocale]}
                    </span>
                  </button>
                ))}
              </div>
              <div
                aria-hidden="true"
                className="hidden h-px w-full bg-[var(--hairline-dark)] lg:block"
              >
                <div
                  data-projects-progress="true"
                  className="h-full w-full origin-left scale-x-0 bg-periwinkle"
                />
              </div>
            </div>

            <div
              data-projects-track="true"
              className="grid gap-8 lg:grid-cols-2"
            >
              {FEATURED_PROJECTS.map((project, idx) => (
                <article
                  key={project.slug}
                  id={`project-card-${project.slug}`}
                  className="flex flex-col justify-between border border-[var(--hairline-dark)] bg-graphite/50 p-6 sm:p-8"
                >
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-periwinkle tabular-nums">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="border border-periwinkle/50 px-2.5 py-1 text-periwinkle">
                          {project.ownership === "team"
                            ? dict.home.projects.teamBadge
                            : dict.home.projects.soloBadge}
                        </span>
                      </div>
                      <span className="font-mono text-silver tabular-nums">
                        {project.lastUpdated}
                      </span>
                    </div>

                    <div
                      data-project-media="true"
                      className="aspect-[16/8] w-full overflow-hidden border border-[var(--hairline-dark)] bg-obsidian"
                    >
                      {project.evidenceMedia.kind === "image" &&
                      project.evidenceMedia.src ? (
                        <div className="flex h-full items-center justify-center p-4">
                          <Image
                            src={project.evidenceMedia.src}
                            alt={project.evidenceMedia.alt[typedLocale]}
                            width={160}
                            height={160}
                            className="max-h-full w-auto object-contain"
                          />
                        </div>
                      ) : (
                        <ProjectAbstractDiagram
                          slug={project.slug}
                          alt={project.evidenceMedia.alt[typedLocale]}
                        />
                      )}
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display text-2xl font-semibold text-paper">
                        {project.title[typedLocale]}
                      </h3>
                      <p className="text-sm text-periwinkle">
                        {project.subtitle[typedLocale]}
                      </p>
                      <p className="text-sm leading-relaxed text-silver">
                        {project.summary[typedLocale]}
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
                      {project.algorithmsAndStructures.slice(0, 2).map((algo) => (
                        <span
                          key={algo}
                          className="border border-[var(--hairline-dark)]/60 px-2.5 py-1 text-xs text-silver"
                        >
                          {algo}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline-dark)] pt-5">
                    <Link
                      href={localePath(typedLocale, `/projects/${project.slug}`)}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-paper transition-colors hover:text-periwinkle"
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
          </div>
        </section>

        {/* Chapter 5 — Ask Arif AI (Graphite #151820) */}
        <section
          id="chapter-assistant"
          aria-labelledby="assistant-heading"
          className="border-b border-[var(--hairline-dark)] bg-graphite py-20 lg:py-28"
        >
          <div className="mx-auto grid max-w-[1440px] gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
            <div className="space-y-6 lg:col-span-5">
              <h2
                id="assistant-heading"
                className="font-display text-4xl font-bold tracking-tight text-paper sm:text-5xl"
              >
                {dict.home.assistantSection.headline}
              </h2>
              <p className="text-base leading-relaxed text-silver sm:text-lg">
                {dict.home.assistantSection.lead}
              </p>
              <Link
                href={localePath(typedLocale, "/assistant")}
                className="inline-flex items-center gap-2 border border-periwinkle/60 px-5 py-3 text-sm font-medium text-periwinkle transition-colors hover:bg-periwinkle hover:text-obsidian"
              >
                <span>{dict.home.assistantSection.openFullAssistant}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <AskArifChat
                locale={typedLocale}
                dict={dict}
                aiConfigured={aiConfigured}
                compact
              />
            </div>
          </div>
        </section>

        {/* Chapter 6 — Recruiter Fast-Track (Light Editorial Paper #F0F0E8) */}
        <section
          id="chapter-recruiter"
          aria-labelledby="recruiter-heading"
          className="border-b border-[var(--hairline-light)] bg-paper py-16 text-ink lg:py-24"
        >
          <div className="mx-auto max-w-[1440px] space-y-10 px-5 sm:px-8 lg:px-12">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl space-y-3">
                <h2
                  id="recruiter-heading"
                  className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
                >
                  {dict.home.recruiterBand.title}
                </h2>
                <p className="text-base leading-relaxed text-slate-light">
                  {dict.home.recruiterBand.lead}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={localePath(typedLocale, "/recruiter")}
                  className="inline-flex items-center gap-2 bg-ink px-5 py-3 text-sm font-semibold text-paper transition-opacity hover:opacity-90"
                >
                  <span>{dict.home.recruiterBand.openRecruiterView}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href={localePath(typedLocale, "/resume")}
                  className="inline-flex items-center gap-2 border border-[var(--hairline-light)] px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-ink"
                >
                  <span>{dict.home.recruiterBand.openResume}</span>
                </Link>
                <a
                  href={PUBLIC_PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[var(--hairline-light)] px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-ink"
                >
                  <span>{dict.home.recruiterBand.openGithub}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <dl className="grid gap-6 border-t border-[var(--hairline-light)] pt-8 sm:grid-cols-2 lg:grid-cols-4">
              {dict.home.recruiterBand.summaryItems.map((item) => (
                <div key={item.label} className="space-y-1">
                  <dt className="text-xs font-medium text-slate-light">
                    {item.label}
                  </dt>
                  <dd className="font-display text-lg font-semibold text-ink">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Chapter 7 — Contact (Obsidian #08090C) */}
        <section
          id="chapter-contact"
          aria-labelledby="contact-heading"
          className="bg-obsidian py-20 lg:py-28"
        >
          <div className="mx-auto grid max-w-[1440px] gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-end lg:px-12">
            <div className="space-y-5 lg:col-span-7">
              <p className="text-sm font-medium text-periwinkle">
                {dict.home.contact.availability}
              </p>
              <h2
                id="contact-heading"
                className="font-display text-4xl font-bold tracking-tight text-paper sm:text-6xl"
              >
                {dict.home.contact.headline}
              </h2>
              <p className="max-w-xl text-base leading-relaxed text-silver sm:text-lg">
                {dict.home.contact.lead}
              </p>
            </div>

            <div className="flex flex-col gap-4 lg:col-span-5 lg:items-end">
              <div className="flex flex-wrap gap-3">
                <a
                  href={PUBLIC_PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[var(--hairline-dark)] bg-graphite px-5 py-3 text-sm font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                >
                  <span>{dict.home.contact.githubLabel}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={PUBLIC_PROFILE.linkedin.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-[var(--hairline-dark)] bg-graphite px-5 py-3 text-sm font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                >
                  <span>{dict.home.contact.linkedinLabel}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
              <Link
                href={localePath(typedLocale, "/contact")}
                className="inline-flex items-center gap-2 bg-paper px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-periwinkle"
              >
                <span>{dict.home.contact.openContactPage}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </HomeMotionStage>
  );
}
