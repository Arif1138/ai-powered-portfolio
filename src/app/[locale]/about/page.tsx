import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PUBLIC_PROFILE } from "@/config/profile";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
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
    routePath: "/about",
    title: dict.meta.pageTitles.about,
    description: dict.meta.pageDescriptions.about,
    type: "profile",
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);

  return (
    <div className="bg-paper text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildProfileStructuredDataGraph(typedLocale, "/about")
          ),
        }}
      />
      <div className="mx-auto max-w-[1440px] space-y-16 px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <header className="max-w-3xl space-y-5 border-b border-[var(--hairline-light)] pb-10">
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-6xl">
            {dict.about.title}
          </h1>
          <p className="text-lg leading-relaxed text-slate-light sm:text-xl">
            {dict.about.intro}
          </p>
        </header>

        <section className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-6">
            <div className="space-y-3 border border-[var(--hairline-light)] p-6">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {dict.about.educationHeading}
              </h2>
              <p className="text-base font-semibold text-ink">
                {PUBLIC_PROFILE.university[typedLocale]}
              </p>
              <p className="text-sm text-slate-light">
                {PUBLIC_PROFILE.department[typedLocale]} —{" "}
                {PUBLIC_PROFILE.academicYear[typedLocale]}
              </p>
              <p className="font-mono text-xs text-slate-light tabular-nums">
                {typedLocale === "tr"
                  ? PUBLIC_PROFILE.educationPeriodTr
                  : PUBLIC_PROFILE.educationPeriod}{" "}
                · {dict.about.gpaLabel}: {PUBLIC_PROFILE.gpa[typedLocale]}
              </p>
            </div>

            <div className="space-y-3 border border-[var(--hairline-light)] p-6">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {dict.about.trainingHeading}
              </h2>
              {PUBLIC_PROFILE.additionalTraining.map((training) => (
                <div key={training.title.en} className="space-y-1">
                  <p className="text-base font-semibold text-ink">
                    {training.title[typedLocale]}
                  </p>
                  <p className="font-mono text-xs text-slate-light">
                    {training.status[typedLocale]}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {dict.about.focusHeading}
              </h2>
              <div className="flex flex-wrap gap-2">
                {PUBLIC_PROFILE.careerInterests.map((item) => (
                  <span
                    key={item}
                    className="border border-[var(--hairline-light)] px-3.5 py-2 text-sm font-medium text-ink"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-8 lg:col-span-6">
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {dict.about.languagesHeading}
              </h2>
              <div className="flex flex-wrap gap-2">
                {PUBLIC_PROFILE.knownLanguages.map((lang) => (
                  <span
                    key={lang}
                    className="bg-ink px-3.5 py-1.5 font-mono text-sm text-paper"
                  >
                    {lang}
                  </span>
                ))}
                {PUBLIC_PROFILE.technicalFoundations.map((item) => (
                  <span
                    key={item}
                    className="border border-[var(--hairline-light)] px-3.5 py-1.5 text-sm font-medium text-ink"
                  >
                    {item}
                  </span>
                ))}
              </div>
              <p className="text-sm text-slate-light">
                {dict.about.englishLabel}:{" "}
                <strong className="text-ink">
                  {PUBLIC_PROFILE.nativeLanguage[typedLocale]} ·{" "}
                  {typedLocale === "tr" ? "İngilizce" : "English"}:{" "}
                  {PUBLIC_PROFILE.englishProficiency.note[typedLocale]}
                </strong>
              </p>
            </div>

            <div className="space-y-4 border-t border-[var(--hairline-light)] pt-6">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {dict.about.approachHeading}
              </h2>
              <ul className="space-y-3 text-base leading-relaxed text-ink/90">
                {dict.about.approachPoints.map((point) => (
                  <li key={point} className="flex gap-3">
                    <span aria-hidden="true" className="font-mono text-sm">
                      —
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                href={localePath(typedLocale, "/projects")}
                className="inline-flex items-center gap-2 bg-ink px-5 py-3 text-sm font-semibold text-paper"
              >
                <span>{dict.home.hero.ctaProjects}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={localePath(typedLocale, "/recruiter")}
                className="inline-flex items-center gap-2 border border-[var(--hairline-light)] px-5 py-3 text-sm font-medium text-ink"
              >
                <span>{dict.home.recruiterBand.openRecruiterView}</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
