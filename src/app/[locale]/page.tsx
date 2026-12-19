import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { AskArifExperience } from "@/components/assistant/AskArifExperience";
import { HomeMotionStage } from "@/components/home/HomeMotionStage";
import { TechnicalDnaExplorer } from "@/components/home/TechnicalDnaExplorer";
import { ProjectVisualShowcase } from "@/components/projects/ProjectVisualShowcase";
import { getResumePdfUrl, PUBLIC_PROFILE, TECHNICAL_DNA } from "@/config/profile";
import { FEATURED_PROJECTS, PROJECTS_ALLOWLIST } from "@/config/projects-allowlist";
import { getAiConfigurationStatus } from "@/lib/ai/providers";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildHomeStructuredDataGraph } from "@/lib/seo/structured-data";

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
    routePath: "",
    title: dict.meta.siteTitle,
    description: dict.meta.siteDescription,
    type: "profile",
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  const aiConfigured = getAiConfigurationStatus().configured;
  const pdfUrl = getResumePdfUrl(typedLocale);
  const downloadFilename =
    typedLocale === "tr"
      ? "arif-erdem-tasgin-cv-tr.pdf"
      : "arif-erdem-tasgin-cv-en.pdf";

  const featuredMeta = FEATURED_PROJECTS.map((project) => ({
    slug: project.slug,
    title: project.title[typedLocale],
  }));

  return (
    <HomeMotionStage locale={typedLocale} projectSlugs={featuredMeta}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildHomeStructuredDataGraph(typedLocale)),
        }}
      />
      <div className="w-full">
        {/* Chapter 1 — Cinematic Introduction (Obsidian #08090C) */}
        <section
          id="chapter-intro"
          aria-labelledby="hero-headline"
          className="phase-grid-dark relative border-b border-[var(--hairline-dark)] bg-obsidian lg:min-h-[135vh]"
        >
          <div className="relative z-10 mx-auto grid w-full max-w-[1440px] items-center gap-10 px-5 py-16 sm:px-8 lg:sticky lg:top-16 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-12 lg:px-12 lg:py-16">
            <div data-hero-copy="true" className="min-w-0 space-y-7 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2.5 border border-periwinkle/50 bg-graphite/85 px-3.5 py-1.5 text-xs font-medium text-periwinkle">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-periwinkle"
                  />
                  <span>{dict.home.hero.availabilityBadge}</span>
                </span>
                <span className="text-sm font-medium text-silver">
                  {dict.home.hero.roleLine}
                </span>
              </div>

              <h1
                id="hero-headline"
                className="font-display text-5xl font-bold tracking-[-0.035em] text-paper sm:text-7xl lg:text-[5.5rem] xl:text-[6.75rem] xl:leading-[0.92]"
              >
                <span data-hero-line="top" className="block">
                  BEYOND
                </span>{" "}
                <span data-hero-line="bottom" className="block text-paper">
                  THE CODE.
                </span>
              </h1>

              <p className="max-w-2xl text-lg leading-relaxed text-silver sm:text-xl">
                {dict.home.hero.supportingStatement}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2 sm:gap-4">
                <Link
                  href={localePath(typedLocale, "/projects")}
                  className="inline-flex items-center gap-2 bg-paper px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-periwinkle"
                >
                  <span>{dict.home.hero.ctaProjects}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href={localePath(typedLocale, "/resume")}
                  className="inline-flex items-center gap-2 border border-[var(--hairline-dark)] bg-graphite/90 px-5 py-3.5 text-sm font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                >
                  <span>{dict.home.hero.ctaResume}</span>
                </Link>
                <Link
                  href={localePath(typedLocale, "/assistant")}
                  className="inline-flex items-center gap-2 border border-periwinkle/55 bg-obsidian/80 px-5 py-3.5 text-sm font-medium text-periwinkle transition-colors hover:bg-periwinkle hover:text-obsidian"
                >
                  <span>{dict.home.hero.ctaAssistant}</span>
                </Link>
                <Link
                  href={localePath(typedLocale, "/recruiter")}
                  className="inline-flex items-center gap-2 px-3 py-3.5 text-sm font-medium text-silver underline decoration-[var(--hairline-dark)] underline-offset-4 transition-colors hover:text-paper hover:decoration-periwinkle"
                >
                  <span>{dict.home.hero.ctaRecruiter}</span>
                </Link>
              </div>
            </div>

            {/* Unboxed Vector Phase Anchor integrating cleanly with the full-viewport canvas */}
            <div className="flex flex-col items-start justify-center gap-4 lg:col-span-4 lg:items-end">
              <svg
                viewBox="0 0 320 320"
                role="img"
                aria-label={dict.home.hero.phaseLabel}
                className="h-auto w-full max-w-[300px] sm:max-w-[340px]"
                fill="none"
              >
                <line x1="20" y1="160" x2="300" y2="160" stroke="rgba(240,240,232,0.14)" />
                <line x1="160" y1="20" x2="160" y2="300" stroke="rgba(240,240,232,0.14)" />
                <path
                  data-hero-phase-path="outer"
                  d="M 52 172 C 44 92, 118 42, 198 54 C 270 64, 286 144, 258 208 C 228 274, 134 286, 82 240 C 60 220, 56 196, 52 172 Z"
                  stroke="rgba(240,240,232,0.7)"
                  strokeWidth="1.35"
                />
                <path
                  data-hero-phase-path="inner"
                  d="M 96 164 C 92 114, 136 82, 186 90 C 232 98, 242 144, 222 186 C 202 228, 140 236, 110 206 C 98 194, 96 178, 96 164 Z"
                  stroke="#9299FF"
                  strokeWidth="1.65"
                />
                <circle cx="160" cy="160" r="5" fill="#9299FF" />
                <circle cx="160" cy="160" r="14" stroke="#9299FF" strokeOpacity="0.45" />
                <circle cx="198" cy="54" r="4" fill="#F0F0E8" />
                <circle cx="258" cy="208" r="4" fill="#F0F0E8" />
                <circle cx="96" cy="164" r="4" fill="#9299FF" />
              </svg>
              <p className="font-mono text-xs text-silver">
                {dict.home.hero.phaseCaption}
              </p>
            </div>
          </div>
        </section>

        {/* Chapter 2 — The Engineer (Light Editorial Paper #F0F0E8) */}
        <section
          id="chapter-engineer"
          aria-labelledby="engineer-heading"
          className="phase-grid-light relative border-b border-[var(--hairline-light)] bg-paper text-ink"
        >
          <div className="relative z-10 mx-auto max-w-[1440px] space-y-14 px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
            <div className="grid items-end gap-8 border-b border-[var(--hairline-light)] pb-12 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-8">
                <h2
                  id="engineer-heading"
                  className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl lg:leading-[1.06]"
                >
                  {dict.home.engineer.statement}
                </h2>
                <p className="max-w-2xl text-base leading-relaxed text-slate-light sm:text-lg">
                  {dict.home.engineer.lead}
                </p>
              </div>

              <div className="flex items-center gap-5 border border-[var(--hairline-light)] bg-paper/90 p-4 lg:col-span-4">
                <div
                  data-engineer-monogram="true"
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center bg-ink font-display text-xl font-bold text-paper"
                >
                  {PUBLIC_PROFILE.monogram}
                </div>
                <div className="min-w-0 space-y-1 text-sm">
                  <p className="font-semibold text-ink">{PUBLIC_PROFILE.fullName}</p>
                  <p className="text-slate-light">
                    {PUBLIC_PROFILE.university[typedLocale]} ·{" "}
                    {PUBLIC_PROFILE.department[typedLocale]}
                  </p>
                  <p className="font-mono text-xs text-slate-light tabular-nums">
                    {typedLocale === "tr"
                      ? PUBLIC_PROFILE.educationPeriodTr
                      : PUBLIC_PROFILE.educationPeriod}
                  </p>
                </div>
              </div>
            </div>

            {/* Mathematical Progression Rail */}
            <div className="space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <h3 className="font-display text-2xl font-semibold text-ink">
                  {dict.home.engineer.timelineTitle}
                </h3>
                <Link
                  href={localePath(typedLocale, "/about")}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline underline-offset-4 hover:opacity-75"
                >
                  <span>{dict.home.engineer.linkToAbout}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              {/* Curved mathematical trajectory line drawn on scroll (Desktop) */}
              <svg
                viewBox="0 0 1200 54"
                aria-hidden="true"
                className="hidden h-12 w-full lg:block"
                fill="none"
              >
                <path
                  data-engineer-curve="true"
                  d="M 16 28 C 180 6, 260 48, 420 28 C 580 8, 660 48, 820 26 C 960 6, 1060 44, 1184 26"
                  stroke="#111318"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
                {[16, 250, 480, 720, 955, 1184].map((cx) => (
                  <circle key={cx} cx={cx} cy="27" r="4" fill="#111318" />
                ))}
              </svg>

              <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {dict.home.engineer.progressionStages.map((stage) => (
                  <li
                    key={stage.step}
                    data-timeline-item="true"
                    className="flex flex-col justify-between gap-3 border border-[var(--hairline-light)] bg-paper/95 p-5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-ink tabular-nums">
                          {stage.step}
                        </span>
                        <span className="text-slate-light">{stage.domain}</span>
                      </div>
                      <h4 className="font-display text-lg font-semibold text-ink">
                        {stage.title}
                      </h4>
                    </div>
                    <p className="border-t border-[var(--hairline-light)] pt-2.5 font-mono text-xs text-slate-light">
                      {stage.evidence}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Chapter 3 — Technical DNA (Obsidian #08090C) */}
        <section
          id="chapter-dna"
          aria-labelledby="dna-heading"
          className="relative border-b border-[var(--hairline-dark)] bg-obsidian py-20 lg:py-28"
        >
          <div className="relative z-10 mx-auto max-w-[1440px] space-y-10 px-5 sm:px-8 lg:px-12">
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

        {/* Chapter 4 — Selected Featured Projects (Signature Interactive Showcase) */}
        <section
          id="chapter-projects"
          aria-labelledby="projects-heading"
          className="relative border-b border-[var(--hairline-dark)] bg-obsidian"
        >
          <div
            id="projects-pin-stage"
            className="relative z-10 mx-auto flex max-w-[1440px] flex-col justify-center gap-4 overflow-hidden px-5 py-14 sm:px-8 lg:h-[calc(100vh-4rem)] lg:justify-start lg:px-12 lg:pt-7 lg:pb-16 xl:pr-16"
          >
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div className="max-w-3xl space-y-1.5">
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
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-project-step="prev"
                  aria-label={dict.home.projects.prevSlide}
                  className="hidden h-10 w-10 items-center justify-center border border-[var(--hairline-dark)] bg-graphite/70 text-paper transition-colors hover:border-periwinkle hover:text-periwinkle lg:inline-flex"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-project-step="next"
                  aria-label={dict.home.projects.nextSlide}
                  className="hidden h-10 w-10 items-center justify-center border border-[var(--hairline-dark)] bg-graphite/70 text-paper transition-colors hover:border-periwinkle hover:text-periwinkle lg:inline-flex"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <Link
                  href={localePath(typedLocale, "/projects")}
                  className="inline-flex shrink-0 items-center gap-2 border border-[var(--hairline-dark)] px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                >
                  <span>{dict.home.projects.viewAllProjects}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Accessible Jump Bar + Progress Line */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-2">
                {FEATURED_PROJECTS.map((project, idx) => (
                  <button
                    key={`jump-${project.slug}`}
                    type="button"
                    data-project-jump-idx={idx}
                    data-project-jump-slug={project.slug}
                    className="inline-flex items-center gap-2 border border-[var(--hairline-dark)] bg-graphite/65 px-3 py-1.5 text-xs text-silver transition-colors hover:border-periwinkle hover:text-paper"
                  >
                    <span className="font-mono text-periwinkle tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="max-w-[180px] truncate">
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
                  className="flex flex-col justify-between border border-[var(--hairline-dark)] bg-graphite/70 p-5 sm:p-6"
                >
                  <div className="grid items-center gap-6 lg:grid-cols-12">
                    <div
                      data-project-media="true"
                      className="min-w-0 overflow-hidden border border-[var(--hairline-dark)] bg-obsidian lg:col-span-7"
                    >
                      <ProjectVisualShowcase
                        slug={project.slug}
                        locale={typedLocale}
                        dict={dict}
                        mode="compact"
                        fallbackAlt={project.evidenceMedia.alt[typedLocale]}
                      />
                    </div>

                    <div className="flex min-w-0 flex-col justify-between gap-4 lg:col-span-5">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-periwinkle tabular-nums">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="border border-periwinkle/50 px-2.5 py-0.5 text-periwinkle">
                              {project.ownership === "team"
                                ? dict.home.projects.teamBadge
                                : dict.home.projects.soloBadge}
                            </span>
                          </div>
                          <span className="font-mono text-silver tabular-nums">
                            {project.lastUpdated}
                          </span>
                        </div>

                        <h3 className="font-display text-2xl font-semibold text-paper">
                          {project.title[typedLocale]}
                        </h3>
                        <p className="text-sm text-periwinkle">
                          {project.subtitle[typedLocale]}
                        </p>
                        <p className="text-sm leading-relaxed text-silver">
                          {project.summary[typedLocale]}
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {project.verifiedLanguages.map((lang) => (
                            <span
                              key={lang}
                              className="border border-[var(--hairline-dark)] bg-obsidian px-2 py-0.5 font-mono text-xs text-paper"
                            >
                              {lang}
                            </span>
                          ))}
                          {project.algorithmsAndStructures.slice(0, 2).map((algo) => (
                            <span
                              key={algo}
                              className="border border-[var(--hairline-dark)]/60 px-2 py-0.5 text-xs text-silver"
                            >
                              {algo}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline-dark)] pt-3">
                        <Link
                          href={localePath(typedLocale, `/projects/${project.slug}`)}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-paper transition-colors hover:text-periwinkle"
                        >
                          <span>{dict.home.projects.viewCaseStudy}</span>
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate font-mono text-xs text-silver hover:text-paper"
                        >
                          {project.owner}/{project.repo}
                        </a>
                      </div>
                    </div>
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
          className="relative border-b border-[var(--hairline-dark)] bg-graphite py-20 lg:py-28"
        >
          <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            <AskArifExperience
              locale={typedLocale}
              dict={dict}
              aiConfigured={aiConfigured}
              variant="homepage"
            />
          </div>
        </section>

        {/* Chapter 6 — Recruiter Fast-Track (Light Editorial Paper #F0F0E8) */}
        <section
          id="chapter-recruiter"
          aria-labelledby="recruiter-heading"
          className="relative border-b border-[var(--hairline-light)] bg-paper py-16 text-ink lg:py-24"
        >
          <div className="relative z-10 mx-auto max-w-[1440px] space-y-10 px-5 sm:px-8 lg:px-12">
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
                  href={pdfUrl}
                  download={downloadFilename}
                  className="inline-flex items-center gap-2 border border-[var(--hairline-light)] px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-ink"
                >
                  <span>{dict.home.recruiterBand.downloadCv}</span>
                </a>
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

        {/* Chapter 7 — Closing Equilibrium & Contact (Obsidian #08090C) */}
        <section
          id="chapter-contact"
          aria-labelledby="contact-heading"
          className="relative bg-obsidian py-20 lg:py-28"
        >
          <div className="relative z-10 mx-auto grid max-w-[1440px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:px-12 xl:pr-36">
            <div className="space-y-6 lg:col-span-7">
              <p className="inline-flex items-center gap-2 border border-periwinkle/45 bg-graphite/80 px-3.5 py-1.5 text-xs font-medium text-periwinkle">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-periwinkle" />
                <span>{dict.home.contact.availability}</span>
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

              <div className="flex flex-wrap gap-3 pt-2">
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
                {PUBLIC_PROFILE.publicEmail ? (
                  <a
                    href={`mailto:${PUBLIC_PROFILE.publicEmail}`}
                    className="inline-flex items-center gap-2 border border-[var(--hairline-dark)] bg-graphite px-5 py-3 text-sm font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                  >
                    <span>{PUBLIC_PROFILE.publicEmail}</span>
                  </a>
                ) : null}
                <a
                  href={pdfUrl}
                  download={downloadFilename}
                  className="inline-flex items-center gap-2 border border-[var(--hairline-dark)] bg-graphite px-5 py-3 text-sm font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                >
                  <span>{dict.home.contact.downloadCvLabel}</span>
                </a>
                <Link
                  href={localePath(typedLocale, "/contact")}
                  className="inline-flex items-center gap-2 bg-paper px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-periwinkle"
                >
                  <span>{dict.home.contact.openContactPage}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 lg:col-span-5 lg:items-end">
              <svg
                viewBox="0 0 320 260"
                role="img"
                aria-label={dict.home.contact.equilibriumCaption}
                className="h-auto w-full max-w-[320px]"
                fill="none"
              >
                <line x1="20" y1="130" x2="300" y2="130" stroke="rgba(240,240,232,0.12)" />
                <line x1="160" y1="16" x2="160" y2="244" stroke="rgba(240,240,232,0.12)" />
                <path
                  data-contact-equilibrium-path="outer"
                  d="M 48 130 C 48 56, 120 26, 186 40 C 254 54, 276 116, 250 172 C 224 226, 146 236, 98 198 C 72 178, 66 154, 72 130"
                  stroke="rgba(240,240,232,0.55)"
                  strokeWidth="1.25"
                />
                <path
                  data-contact-equilibrium-path="spiral"
                  d="M 72 130 C 78 90, 126 66, 174 76 C 216 86, 228 128, 206 164 C 184 196, 134 196, 114 166 C 102 148, 116 116, 146 114 C 166 112, 174 128, 160 130"
                  stroke="#9299FF"
                  strokeWidth="1.75"
                />
                <circle cx="160" cy="130" r="5" fill="#9299FF" />
                <circle cx="160" cy="130" r="14" stroke="#9299FF" strokeOpacity="0.45" />
              </svg>
              <p className="max-w-xs font-mono text-xs text-silver lg:text-right">
                {dict.home.contact.equilibriumCaption}
              </p>
            </div>
          </div>
        </section>
      </div>
    </HomeMotionStage>
  );
}
