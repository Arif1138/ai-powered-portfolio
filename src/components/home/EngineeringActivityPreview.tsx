import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { buildEngineeringActivityModel } from "@/lib/github/activity";
import type { ContributionLevel } from "@/lib/github/types";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface EngineeringActivityPreviewProps {
  locale: Locale;
  dict: Dictionary["home"]["activityPreview"];
}

const MINI_LEVEL_FILL: Record<ContributionLevel, string> = {
  NONE: "#151820",
  FIRST_QUARTILE: "rgba(146, 153, 255, 0.30)",
  SECOND_QUARTILE: "rgba(146, 153, 255, 0.52)",
  THIRD_QUARTILE: "rgba(146, 153, 255, 0.76)",
  FOURTH_QUARTILE: "#9299FF",
};

/**
 * Lightweight 100% Server Component homepage preview of verified engineering activity.
 * Zero client JavaScript, zero live GitHub API calls per visitor.
 */
export function EngineeringActivityPreview({
  locale,
  dict,
}: EngineeringActivityPreviewProps) {
  const model = buildEngineeringActivityModel();
  const { overview, contributionWeeks, languageDistribution } = model;
  const recentWeeks = contributionWeeks.slice(-16);
  const hasCalendar =
    overview.publicContributions.status === "available" &&
    recentWeeks.length > 0;

  return (
    <section
      id="chapter-activity-preview"
      aria-labelledby="activity-preview-heading"
      className="cv-auto relative border-b border-[var(--hairline-dark)] bg-obsidian py-16 lg:py-24"
    >
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-center lg:px-12">
        <div className="space-y-5 lg:col-span-6">
          <h2
            id="activity-preview-heading"
            className="font-display text-3xl font-bold tracking-tight text-paper sm:text-4xl"
          >
            {dict.title}
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-silver">
            {dict.lead}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link
              href={localePath(locale, "/activity")}
              className="inline-flex min-h-[44px] items-center gap-2 bg-periwinkle px-5 py-3 text-sm font-semibold text-obsidian transition-opacity hover:opacity-90"
            >
              <span>{dict.openDashboard}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <span className="max-w-xs text-xs leading-relaxed text-silver/85">
              {dict.publicScopeNote}
            </span>
          </div>
        </div>

        <div className="space-y-6 border border-[var(--hairline-dark)] bg-graphite/40 p-6 lg:col-span-6">
          <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-silver">{dict.portfolioProjectsLabel}</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-paper tabular-nums">
                {overview.portfolioProjectCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-silver">{dict.ownershipSplitLabel}</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-paper tabular-nums">
                {overview.ownedProjectCount}/{overview.teamProjectCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-silver">{dict.languagesLabel}</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-paper tabular-nums">
                {overview.languageCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-silver">
                {hasCalendar
                  ? dict.contributionsLabel
                  : dict.demosFallbackLabel}
              </dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-periwinkle tabular-nums">
                {hasCalendar
                  ? overview.publicContributions.total
                  : overview.interactiveDemoCount}
              </dd>
            </div>
          </dl>

          {hasCalendar ? (
            <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-4">
              <div className="flex items-center justify-between text-[11px] text-silver">
                <span>{dict.miniHeatmapLabel}</span>
                <span className="font-mono tabular-nums">
                  {recentWeeks[0]?.firstDay} –{" "}
                  {recentWeeks[recentWeeks.length - 1]?.days.at(-1)?.date}
                </span>
              </div>
              <svg
                viewBox={`0 0 ${recentWeeks.length * 14} ${7 * 14}`}
                role="img"
                aria-label={dict.miniHeatmapLabel}
                className="h-auto w-full max-w-[440px]"
              >
                {recentWeeks.map((week, wIdx) => (
                  <g key={week.firstDay}>
                    {week.days.map((day, dIdx) => (
                      <rect
                        key={day.date}
                        x={wIdx * 14}
                        y={dIdx * 14}
                        width={11}
                        height={11}
                        rx={1.5}
                        fill={MINI_LEVEL_FILL[day.level]}
                        stroke="rgba(240,240,232,0.08)"
                        strokeWidth={0.5}
                      />
                    ))}
                  </g>
                ))}
              </svg>
            </div>
          ) : (
            <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-4">
              <div className="flex h-3 w-full overflow-hidden border border-[var(--hairline-dark)] bg-obsidian">
                {languageDistribution.slice(0, 6).map((item) => (
                  <span
                    key={item.language}
                    style={{
                      width: `${item.byteShare}%`,
                      backgroundColor: item.color,
                    }}
                    className="h-full"
                  />
                ))}
              </div>
              <p className="text-[11px] text-silver">
                {languageDistribution
                  .slice(0, 5)
                  .map((l) => l.language)
                  .join(", ")}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
