import type { Locale } from "../i18n/config";
import { PROJECT_SLUG_TO_LAB_DEMO } from "../../config/technical-dna-graph";
import { LAB_DEMOS } from "../lab/registry";
import {
  buildAtlasProjects,
  type AtlasCategoryId,
} from "../projects/atlas-model";
import { getAllApprovedProjects } from "./catalog";
import { getVerifiedGitHubSnapshot } from "./snapshot";
import type {
  ContributionUnavailableReason,
  ContributionWeek,
  GitHubSnapshotBundle,
} from "./types";

export interface LanguageDistributionItem {
  language: string;
  bytes: number;
  byteShare: number;
  projectCount: number;
  projectShare: number;
  color: string;
}

export type ActivityAttribution =
  | "personal-public-event"
  | "owned-repo-update"
  | "team-repo-activity";

export interface ActivityTimelineEntry {
  id: string;
  date: string;
  type: string;
  attribution: ActivityAttribution;
  repoFullName: string;
  projectSlug: string | null;
  projectTitle: { en: string; tr: string } | null;
  githubUrl: string;
  portfolioUrl: string | null;
  commitCount: number | null;
  ref: string | null;
  action: string | null;
  isRepoPushTimestamp: boolean;
}

export interface ProjectEvolutionEntry {
  slug: string;
  title: { en: string; tr: string };
  fullName: string;
  ownership: "owned" | "team";
  tier: "featured" | "additional";
  createdAt: string;
  createdYear: number;
  creationDateVerified: boolean;
  updatedAt: string;
  pushedAt: string;
  languages: string[];
  primaryLanguage: string;
  githubUrl: string;
  demoId: string | null;
}

export interface ExplorerRepositoryItem {
  slug: string;
  title: { en: string; tr: string };
  summary: { en: string; tr: string };
  owner: string;
  repo: string;
  fullName: string;
  ownership: "owned" | "team";
  tier: "featured" | "additional";
  languages: string[];
  primaryLanguage: string;
  languageBytes: Record<string, number>;
  totalBytes: number;
  topics: string[];
  tools?: string[];
  algorithmsAndStructures?: string[];
  concepts?: string[];
  categories?: AtlasCategoryId[];
  createdYear?: number | null;
  stargazersCount: number;
  forksCount: number;
  createdAt: string | null;
  pushedAt: string;
  updatedAt: string;
  htmlUrl: string;
  demoId: string | null;
  discoveredAutomatically: boolean;
}

export interface EngineeringActivityModel {
  overview: {
    portfolioProjectCount: number;
    ownedProjectCount: number;
    teamProjectCount: number;
    publicGitHubRepoCount: number | null;
    publicGitHubRepoStatus: "available" | "unavailable";
    accountCreatedAt: string | null;
    excludedPublicRepoCount: number;
    languageCount: number;
    interactiveDemoCount: number;
    publicContributions: {
      status: "available" | "unavailable";
      unavailableReason: ContributionUnavailableReason | null;
      isStale: boolean;
      syncedAt: string | null;
      from: string | null;
      to: string | null;
      total: number | null;
      commits: number | null;
      repositories: number | null;
      pullRequests: number | null;
      issues: number | null;
      activeDays: number;
      peakDay: { date: string; count: number } | null;
    };
  };
  contributionWeeks: ContributionWeek[];
  languageDistribution: LanguageDistributionItem[];
  totalLanguageBytes: number;
  timeline: ActivityTimelineEntry[];
  evolution: ProjectEvolutionEntry[];
  evolutionYears: number[];
  allLanguages: string[];
  explorerItems: ExplorerRepositoryItem[];
  syncStatus: {
    syncedAt: string;
    source: "github-api" | "fallback";
    discoveryStatus: "ok" | "fallback";
    isStale: boolean;
    lastAttemptFailed: boolean;
    discoveredCount: number;
    curatedCount: number;
    excludedCount: number;
    calendarSyncedAt: string | null;
    calendarIsStale: boolean;
    calendarStatus: "available" | "unavailable";
    eventsSyncedAt: string | null;
    eventsIsStale: boolean;
    eventsStatus: "available" | "unavailable";
    publicReposFetchedAt: string | null;
  };
}

const LANGUAGE_COLORS: Record<string, string> = {
  C: "#9299FF",
  Java: "#E09A6A",
  Python: "#73B8A6",
  TypeScript: "#6FA8DC",
  JavaScript: "#DFC96B",
  "Jupyter Notebook": "#D4886A",
  CSS: "#B59BFF",
  HTML: "#E07D6C",
  SQL: "#7DA2C8",
};

const FALLBACK_COLORS = [
  "#8A93A6",
  "#6E8B9E",
  "#9BA3B4",
  "#7D8E88",
  "#A291B5",
];

function getLanguageColor(language: string, index: number): string {
  return (
    LANGUAGE_COLORS[language] ??
    FALLBACK_COLORS[index % FALLBACK_COLORS.length]!
  );
}

/**
 * Pure UTC parser for YYYY-MM-DD strings (prevents local timezone date drift).
 */
export function parseUtcDate(value: string): Date {
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00.000Z`
    : value;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? new Date(0) : parsed;
}

export function formatUtcDayLabel(value: string, locale: Locale): string {
  const date = parseUtcDate(value);
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatUtcMonthLabel(value: string, locale: Locale): string {
  const date = parseUtcDate(value);
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

export function formatUtcTimestamp(value: string | null, locale: Locale): string {
  if (!value) return "—";
  const date = parseUtcDate(value);
  if (date.getTime() === 0) return "—";
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

export function buildEngineeringActivityModel(
  bundleOverride?: GitHubSnapshotBundle
): EngineeringActivityModel {
  const bundle = bundleOverride ?? getVerifiedGitHubSnapshot();
  const projects = getAllApprovedProjects(bundle);
  const atlasBySlug = new Map(
    buildAtlasProjects(bundle).map((record) => [record.slug, record])
  );

  const ownedProjects = projects.filter((p) => p.ownership !== "team");
  const teamProjects = projects.filter((p) => p.ownership === "team");

  const projectByFullName = new Map(
    projects.map((p) => [`${p.owner}/${p.repo}`.toLowerCase(), p])
  );

  // Language byte aggregation vs project-count aggregation (strictly verified >0 bytes)
  const byteTotals = new Map<string, number>();
  const projectCounts = new Map<string, number>();

  const explorerItems: ExplorerRepositoryItem[] = projects.map((project) => {
    const snap = bundle.repos[project.slug];
    const rawLanguages = snap?.languages ?? {};
    const validEntries = Object.entries(rawLanguages).filter(
      ([, bytes]) => typeof bytes === "number" && Number.isFinite(bytes) && bytes > 0
    );

    const projectLangSet = new Set<string>();
    let totalBytes = 0;

    for (const [lang, bytes] of validEntries) {
      byteTotals.set(lang, (byteTotals.get(lang) ?? 0) + bytes);
      totalBytes += bytes;
      projectLangSet.add(lang);
    }

    // Fallback to verifiedLanguages when snapshot has no byte entries for project-count metric
    if (projectLangSet.size === 0) {
      for (const lang of project.verifiedLanguages) {
        if (lang.trim()) projectLangSet.add(lang.trim());
      }
    }

    for (const lang of projectLangSet) {
      projectCounts.set(lang, (projectCounts.get(lang) ?? 0) + 1);
    }

    const sortedLangs =
      validEntries.length > 0
        ? [...validEntries].sort((a, b) => b[1] - a[1]).map(([name]) => name)
        : [...project.verifiedLanguages];

    const topics = [
      ...new Set([...(snap?.topics ?? [])].filter((t) => typeof t === "string" && t.trim())),
    ];
    const atlasRecord = atlasBySlug.get(project.slug);

    return {
      slug: project.slug,
      title: project.title,
      summary: project.summary,
      owner: snap?.owner ?? project.owner,
      repo: snap?.repo ?? project.repo,
      fullName: snap?.fullName ?? `${project.owner}/${project.repo}`,
      ownership: project.ownership === "team" ? "team" : "owned",
      tier: project.tier,
      languages: sortedLangs,
      primaryLanguage: sortedLangs[0] ?? "Unknown",
      languageBytes: Object.fromEntries(validEntries),
      totalBytes,
      topics,
      tools: atlasRecord?.tools ?? [],
      algorithmsAndStructures: atlasRecord?.algorithmsAndStructures ?? [],
      concepts: atlasRecord?.concepts ?? [],
      categories: atlasRecord?.categories ?? [],
      createdYear: atlasRecord?.createdYear ?? null,
      stargazersCount: snap?.stargazersCount ?? 0,
      forksCount: snap?.forksCount ?? 0,
      createdAt: snap?.createdAt ?? null,
      pushedAt: snap?.pushedAt ?? `${project.lastUpdated}T00:00:00Z`,
      updatedAt: snap?.updatedAt ?? `${project.lastUpdated}T00:00:00Z`,
      htmlUrl: snap?.htmlUrl ?? project.repoUrl,
      demoId: PROJECT_SLUG_TO_LAB_DEMO[project.slug] ?? null,
      discoveredAutomatically: Boolean(project.autoDiscovered || snap?.discoveredAutomatically),
    };
  });

  const allLanguageKeys = [...new Set([...byteTotals.keys(), ...projectCounts.keys()])];
  const totalLanguageBytes = [...byteTotals.values()].reduce((s, v) => s + v, 0);
  const totalProjectsForShare = Math.max(1, projects.length);

  const languageDistribution: LanguageDistributionItem[] = allLanguageKeys
    .map((language, idx) => {
      const bytes = byteTotals.get(language) ?? 0;
      const count = projectCounts.get(language) ?? 0;
      return {
        language,
        bytes,
        byteShare:
          totalLanguageBytes > 0
            ? Math.round((bytes / totalLanguageBytes) * 1000) / 10
            : 0,
        projectCount: count,
        projectShare: Math.round((count / totalProjectsForShare) * 1000) / 10,
        color: getLanguageColor(language, idx),
      };
    })
    .filter((item) => item.bytes > 0 || item.projectCount > 0)
    .sort((a, b) => {
      if (b.bytes !== a.bytes) return b.bytes - a.bytes;
      return b.projectCount - a.projectCount;
    });

  // Re-assign deterministic colors after sort
  languageDistribution.forEach((item, idx) => {
    item.color = getLanguageColor(item.language, idx);
  });

  // Activity timeline: strictly separate personal public events, owned repo updates, and team repo activity
  const timeline: ActivityTimelineEntry[] = [];
  const publicEvents = bundle.activity?.recentPublicEvents;

  if (publicEvents?.status === "available") {
    for (const ev of publicEvents.items) {
      if (!ev.isPublicVerified) continue;
      const matched = projectByFullName.get(ev.repoFullName.toLowerCase());
      const isTeam = matched?.ownership === "team";
      timeline.push({
        id: `ev-${ev.id}`,
        date: ev.createdAt,
        type: ev.type,
        attribution: isTeam ? "team-repo-activity" : "personal-public-event",
        repoFullName: ev.repoFullName,
        projectSlug: matched?.slug ?? null,
        projectTitle: matched?.title ?? null,
        githubUrl: ev.repoUrl,
        portfolioUrl: matched ? `/projects/${matched.slug}` : null,
        commitCount: ev.commitCount ?? null,
        ref: ev.ref ?? null,
        action: ev.action ?? null,
        isRepoPushTimestamp: false,
      });
    }
  }

  // Add repository push milestones (explicitly labeled as repo push timestamps, never personal commit timestamps)
  for (const item of explorerItems) {
    timeline.push({
      id: `push-${item.slug}`,
      date: item.pushedAt,
      type: item.ownership === "team" ? "TeamRepoPush" : "RepoPush",
      attribution:
        item.ownership === "team" ? "team-repo-activity" : "owned-repo-update",
      repoFullName: item.fullName,
      projectSlug: item.slug,
      projectTitle: item.title,
      githubUrl: item.htmlUrl,
      portfolioUrl: `/projects/${item.slug}`,
      commitCount: null,
      ref: null,
      action: null,
      isRepoPushTimestamp: true,
    });
  }

  timeline.sort((a, b) => b.date.localeCompare(a.date));

  // Project evolution milestones (createdAt never conflated with completion date)
  const evolution: ProjectEvolutionEntry[] = explorerItems
    .map((item) => {
      const creationDateVerified = Boolean(item.createdAt);
      const effectiveCreated = item.createdAt ?? item.pushedAt;
      const createdYear = parseUtcDate(effectiveCreated).getUTCFullYear();
      return {
        slug: item.slug,
        title: item.title,
        fullName: item.fullName,
        ownership: item.ownership,
        tier: item.tier,
        createdAt: effectiveCreated,
        createdYear,
        creationDateVerified,
        updatedAt: item.updatedAt,
        pushedAt: item.pushedAt,
        languages: item.languages,
        primaryLanguage: item.primaryLanguage,
        githubUrl: item.htmlUrl,
        demoId: item.demoId,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const evolutionYears = [
    ...new Set(evolution.map((e) => e.createdYear).filter((y) => y > 1970)),
  ].sort((a, b) => b - a);

  // Contribution calendar summary (strictly omitting any restricted contributions)
  const calendar = bundle.activity?.contributionCalendar;
  const calendarAvailable =
    calendar?.status === "available" &&
    (calendar.restrictedContributionsCount ?? 0) === 0 &&
    calendar.weeks.length > 0;

  let activeDays = 0;
  let peakDay: { date: string; count: number } | null = null;
  if (calendarAvailable && calendar) {
    for (const week of calendar.weeks) {
      for (const day of week.days) {
        if (day.count > 0) {
          activeDays += 1;
          if (!peakDay || day.count > peakDay.count) {
            peakDay = { date: day.date, count: day.count };
          }
        }
      }
    }
  }

  const profile = bundle.activity?.profile;
  const excludedPublicRepoCount = (bundle.discovery?.excludedRepos ?? []).filter(
    (r) => r.reason !== "private"
  ).length;

  return {
    overview: {
      portfolioProjectCount: projects.length,
      ownedProjectCount: ownedProjects.length,
      teamProjectCount: teamProjects.length,
      publicGitHubRepoCount:
        profile?.status === "available" ? profile.publicRepos : null,
      publicGitHubRepoStatus:
        profile?.status === "available" ? "available" : "unavailable",
      accountCreatedAt:
        profile?.status === "available" ? profile.accountCreatedAt : null,
      excludedPublicRepoCount,
      languageCount: languageDistribution.length,
      interactiveDemoCount: LAB_DEMOS.length,
      publicContributions: {
        status: calendarAvailable ? "available" : "unavailable",
        unavailableReason: calendarAvailable
          ? null
          : calendar?.unavailableReason ?? "missing-token",
        isStale: Boolean(calendar?.isStale),
        syncedAt: calendar?.syncedAt ?? null,
        from: calendar?.from ?? null,
        to: calendar?.to ?? null,
        total: calendarAvailable ? calendar?.totalContributions ?? null : null,
        commits: calendarAvailable
          ? calendar?.totalCommitContributions ?? null
          : null,
        repositories: calendarAvailable
          ? calendar?.totalRepositoryContributions ?? null
          : null,
        pullRequests: calendarAvailable
          ? calendar?.totalPullRequestContributions ?? null
          : null,
        issues: calendarAvailable
          ? calendar?.totalIssueContributions ?? null
          : null,
        activeDays,
        peakDay,
      },
    },
    contributionWeeks: calendarAvailable ? calendar!.weeks : [],
    languageDistribution,
    totalLanguageBytes,
    timeline,
    evolution,
    evolutionYears,
    allLanguages: languageDistribution.map((l) => l.language),
    explorerItems,
    syncStatus: {
      syncedAt: bundle.syncedAt,
      source: bundle.source,
      discoveryStatus: bundle.discovery?.status ?? "fallback",
      isStale: Boolean(
        bundle.isStale ||
          bundle.source === "fallback" ||
          calendar?.isStale ||
          publicEvents?.isStale
      ),
      lastAttemptFailed: Boolean(bundle.lastAttemptFailed),
      discoveredCount: bundle.discovery?.discoveredProjects.length ?? 0,
      curatedCount:
        projects.length - (bundle.discovery?.discoveredProjects.length ?? 0),
      excludedCount: excludedPublicRepoCount,
      calendarSyncedAt: calendar?.syncedAt ?? null,
      calendarIsStale: Boolean(calendar?.isStale),
      calendarStatus: calendarAvailable ? "available" : "unavailable",
      eventsSyncedAt: publicEvents?.syncedAt ?? null,
      eventsIsStale: Boolean(publicEvents?.isStale),
      eventsStatus:
        publicEvents?.status === "available" ? "available" : "unavailable",
      publicReposFetchedAt: profile?.fetchedAt ?? null,
    },
  };
}
