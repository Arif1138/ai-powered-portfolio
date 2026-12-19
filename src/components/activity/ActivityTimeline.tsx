"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { ActivityAttribution, ActivityTimelineEntry } from "@/lib/github/activity";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface ActivityTimelineProps {
  locale: Locale;
  dict: Dictionary["activityPage"]["timeline"];
  entries: ActivityTimelineEntry[];
}

function formatUtcTimestamp(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(d);
}

const ATTRIBUTION_STYLES: Record<ActivityAttribution, string> = {
  "personal-public-event": "border-periwinkle/60 text-periwinkle",
  "owned-repo-update": "border-[var(--hairline-dark)] text-silver",
  "team-repo-activity": "border-amber-400/50 text-amber-200",
};

export function ActivityTimeline({ locale, dict, entries }: ActivityTimelineProps) {
  const [attributionFilter, setAttributionFilter] = useState<"all" | ActivityAttribution>("all");
  const [repoFilter, setRepoFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState(false);

  const uniqueRepos = useMemo(
    () => [...new Set(entries.map((e) => e.repoFullName))].sort(),
    [entries]
  );

  const filtered = useMemo(
    () =>
      entries.filter((entry) => {
        if (attributionFilter !== "all" && entry.attribution !== attributionFilter) {
          return false;
        }
        if (repoFilter !== "all" && entry.repoFullName !== repoFilter) {
          return false;
        }
        return true;
      }),
    [entries, attributionFilter, repoFilter]
  );

  const visibleEntries = expanded ? filtered : filtered.slice(0, 10);

  return (
    <section
      aria-labelledby="timeline-heading"
      className="border border-[var(--hairline-dark)] bg-graphite/35 p-5 sm:p-8"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--hairline-dark)] pb-5 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <h2 id="timeline-heading" className="font-display text-2xl font-bold text-paper sm:text-3xl">
            {dict.heading}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-silver">{dict.lead}</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label htmlFor="activity-repo-filter" className="sr-only">
            {dict.repoFilterLabel}
          </label>
          <select
            id="activity-repo-filter"
            value={repoFilter}
            onChange={(e) => setRepoFilter(e.target.value)}
            className="min-h-[38px] border border-[var(--hairline-dark)] bg-obsidian px-3 py-1.5 text-xs text-paper focus:border-periwinkle focus:outline-none"
          >
            <option value="all">{dict.allReposOption}</option>
            {uniqueRepos.map((repo) => (
              <option key={repo} value={repo}>
                {repo}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={dict.heading}>
        {(
          [
            { key: "all", label: dict.allFilter },
            { key: "personal-public-event", label: dict.personalEventsFilter },
            { key: "owned-repo-update", label: dict.ownedUpdatesFilter },
            { key: "team-repo-activity", label: dict.teamActivityFilter },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={attributionFilter === tab.key}
            onClick={() => setAttributionFilter(tab.key)}
            className={`border px-3 py-1.5 text-xs transition-colors ${
              attributionFilter === tab.key
                ? "border-paper bg-paper font-semibold text-ink"
                : "border-[var(--hairline-dark)] bg-obsidian/50 text-silver hover:border-periwinkle hover:text-paper"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visibleEntries.length === 0 ? (
        <p className="mt-6 border border-dashed border-[var(--hairline-dark)] p-6 text-sm text-silver">
          {dict.emptyState}
        </p>
      ) : (
        <ol className="mt-6 divide-y divide-[var(--hairline-dark)] border-y border-[var(--hairline-dark)]">
          {visibleEntries.map((entry) => (
            <li
              key={entry.id}
              className="grid gap-3 py-4 sm:grid-cols-12 sm:items-center"
            >
              <div className="font-mono text-xs text-silver tabular-nums sm:col-span-2">
                {formatUtcTimestamp(entry.date, locale)}
              </div>
              <div className="space-y-1 sm:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`border px-2 py-0.5 text-[11px] font-medium ${ATTRIBUTION_STYLES[entry.attribution]}`}
                  >
                    {dict.attributionLabels[entry.attribution]}
                  </span>
                  <span className="font-mono text-xs text-paper">
                    {entry.repoFullName}
                  </span>
                </div>
                <p className="text-xs text-silver">
                  {entry.type}
                  {entry.ref ? ` (${entry.ref})` : ""}
                  {entry.action ? ` — ${entry.action}` : ""}
                  {entry.commitCount !== null && entry.commitCount > 0
                    ? ` · ${entry.commitCount} ${dict.commitsWord}`
                    : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-3 sm:justify-end">
                {entry.portfolioUrl ? (
                  <Link
                    href={localePath(locale, entry.portfolioUrl)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-paper hover:text-periwinkle hover:underline"
                  >
                    <span>{dict.openProject}</span>
                  </Link>
                ) : null}
                <a
                  href={entry.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-silver hover:text-periwinkle hover:underline"
                >
                  <span>{dict.openGithub}</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-xs leading-relaxed text-silver/85">
          {dict.pushTimestampNote}
        </p>
        {filtered.length > 10 ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="shrink-0 border border-[var(--hairline-dark)] px-3.5 py-1.5 text-xs font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
          >
            {expanded ? dict.showLess : `${dict.showMore} (${filtered.length})`}
          </button>
        ) : null}
      </div>
    </section>
  );
}
