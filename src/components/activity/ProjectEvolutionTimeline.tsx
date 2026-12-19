"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, FlaskConical } from "lucide-react";
import type { ProjectEvolutionEntry } from "@/lib/github/activity";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface ProjectEvolutionTimelineProps {
  locale: Locale;
  dict: Dictionary["activityPage"]["evolution"];
  entries: ProjectEvolutionEntry[];
  years: number[];
  languages: string[];
}

function formatUtcDate(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function ProjectEvolutionTimeline({
  locale,
  dict,
  entries,
  years,
  languages,
}: ProjectEvolutionTimelineProps) {
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("all");

  const filtered = useMemo(
    () =>
      entries.filter((entry) => {
        if (selectedYear !== "all" && String(entry.createdYear) !== selectedYear) {
          return false;
        }
        if (
          selectedLanguage !== "all" &&
          !entry.languages.some((l) => l.toLowerCase() === selectedLanguage.toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [entries, selectedYear, selectedLanguage]
  );

  return (
    <section
      aria-labelledby="evolution-heading"
      className="border border-[var(--hairline-dark)] bg-graphite/35 p-5 sm:p-8"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--hairline-dark)] pb-5 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <h2 id="evolution-heading" className="font-display text-2xl font-bold text-paper sm:text-3xl">
            {dict.heading}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-silver">{dict.lead}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <label htmlFor="evolution-year-filter" className="sr-only">
            {dict.allYears}
          </label>
          <select
            id="evolution-year-filter"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="min-h-[38px] border border-[var(--hairline-dark)] bg-obsidian px-3 py-1.5 text-xs text-paper focus:border-periwinkle focus:outline-none"
          >
            <option value="all">{dict.allYears}</option>
            {years.map((year) => (
              <option key={year} value={String(year)}>
                {year}
              </option>
            ))}
          </select>

          <label htmlFor="evolution-lang-filter" className="sr-only">
            {dict.allLanguages}
          </label>
          <select
            id="evolution-lang-filter"
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="min-h-[38px] border border-[var(--hairline-dark)] bg-obsidian px-3 py-1.5 text-xs text-paper focus:border-periwinkle focus:outline-none"
          >
            <option value="all">{dict.allLanguages}</option>
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-6 border border-dashed border-[var(--hairline-dark)] p-6 text-sm text-silver">
          {dict.emptyState}
        </p>
      ) : (
        <div className="relative mt-6 space-y-4 border-l border-periwinkle/35 pl-5 sm:pl-7">
          {filtered.map((item) => (
            <article
              key={item.slug}
              className="relative grid gap-3 border border-[var(--hairline-dark)] bg-obsidian/55 p-4 transition-colors hover:border-periwinkle/60 sm:grid-cols-12 sm:items-center"
            >
              <span
                aria-hidden="true"
                className="absolute -left-[25px] top-6 h-2.5 w-2.5 rounded-full border border-periwinkle bg-obsidian sm:-left-[33px]"
              />
              <div className="space-y-1 sm:col-span-5">
                <h3 className="font-display text-base font-semibold text-paper">
                  <Link
                    href={localePath(locale, `/projects/${item.slug}`)}
                    className="hover:text-periwinkle hover:underline"
                  >
                    {item.title[locale]}
                  </Link>
                </h3>
                <p className="font-mono text-[11px] text-silver">
                  {item.fullName}
                </p>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs sm:col-span-4">
                <div>
                  <span className="text-silver">{dict.createdLabel}: </span>
                  <span className="font-mono text-paper tabular-nums">
                    {formatUtcDate(item.createdAt, locale)}
                  </span>
                  {!item.creationDateVerified ? (
                    <span className="block text-[11px] text-amber-200">
                      {dict.unverifiedCreationNote}
                    </span>
                  ) : null}
                </div>
                <div>
                  <span className="text-silver">{dict.updatedLabel}: </span>
                  <span className="font-mono text-silver tabular-nums">
                    {formatUtcDate(item.pushedAt, locale)}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-3 sm:justify-end">
                <span className="border border-[var(--hairline-dark)] px-2 py-0.5 text-[11px] text-silver">
                  {item.primaryLanguage}
                </span>
                {item.demoId ? (
                  <Link
                    href={`${localePath(locale, "/lab")}?demo=${item.demoId}`}
                    className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center text-xs text-periwinkle hover:underline"
                    aria-label={`${dict.openLabDemo}: ${item.title[locale]}`}
                  >
                    <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
                <a
                  href={item.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center text-xs text-silver hover:text-paper hover:underline"
                  aria-label={`GitHub: ${item.fullName}`}
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="mt-5 border-t border-[var(--hairline-dark)] pt-4 text-xs leading-relaxed text-silver/85">
        {dict.disclaimer}
      </p>
    </section>
  );
}
