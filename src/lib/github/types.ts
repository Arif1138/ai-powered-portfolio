import type { ProjectConfig } from "../../config/projects-allowlist";

export interface CodeExcerpt {
  path: string;
  url: string;
  language: string;
  linesCount: number;
  excerpt: string;
}

export interface GitHubContributorSnapshot {
  login: string;
  contributions: number;
  htmlUrl: string;
}

export type ExclusionReason =
  | "private"
  | "fork"
  | "empty"
  | "compiled-only"
  | "no-source-files"
  | "manual-exclude";

export interface ExcludedRepoRecord {
  fullName: string;
  repoId?: number | null;
  reason: ExclusionReason;
}

export interface SyncChangeSummary {
  added: string[];
  updated: string[];
  renamed: {
    from: string;
    to: string;
    repoId: number;
  }[];
  deleted: string[];
}

export interface GitHubRepoSnapshot {
  repoId?: number | null;
  slug: string;
  owner: string;
  repo: string;
  fullName: string;
  htmlUrl: string;
  defaultBranch: string;
  description: string | null;
  homepage: string | null;
  topics: string[];
  license: string | null;
  stargazersCount: number;
  forksCount: number;
  isPrivate?: boolean;
  isFork?: boolean;
  isArchived?: boolean;
  createdAt?: string | null;
  pushedAt: string;
  updatedAt: string;
  commitSha: string | null;
  languages: Record<string, number>;
  dependencies?: string[];
  inspectedFiles?: string[];
  discoveredAutomatically?: boolean;
  readmeExcerpt: string;
  contributors: GitHubContributorSnapshot[];
  codeExcerpts: CodeExcerpt[];
}

export interface GitHubDiscoverySummary {
  owner: string;
  status: "ok" | "fallback";
  discoveredProjects: ProjectConfig[];
  excludedRepos: ExcludedRepoRecord[];
  changes: SyncChangeSummary;
}

export type ContributionLevel =
  | "NONE"
  | "FIRST_QUARTILE"
  | "SECOND_QUARTILE"
  | "THIRD_QUARTILE"
  | "FOURTH_QUARTILE";

export interface ContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface ContributionWeek {
  firstDay: string;
  days: ContributionDay[];
}

export type ContributionUnavailableReason =
  | "missing-token"
  | "api-error"
  | "rate-limited"
  | "restricted-contributions-detected";

export interface GitHubAccountProfileSnapshot {
  login: string;
  htmlUrl: string;
  publicRepos: number | null;
  accountCreatedAt: string | null;
  status: "available" | "unavailable";
  isStale?: boolean;
  fetchedAt: string | null;
}

export interface GitHubContributionCalendarSnapshot {
  status: "available" | "unavailable";
  unavailableReason?: ContributionUnavailableReason | null;
  isStale?: boolean;
  syncedAt: string | null;
  from: string | null;
  to: string | null;
  totalContributions: number | null;
  totalCommitContributions: number | null;
  totalRepositoryContributions: number | null;
  totalPullRequestContributions: number | null;
  totalIssueContributions: number | null;
  restrictedContributionsCount: number | null;
  weeks: ContributionWeek[];
}

export interface GitHubPublicEventSnapshot {
  id: string;
  type: string;
  actorLogin: string;
  repoFullName: string;
  repoUrl: string;
  createdAt: string;
  ref?: string | null;
  refType?: string | null;
  commitCount?: number | null;
  action?: string | null;
  isPublicVerified: true;
}

export interface GitHubPublicEventsSnapshot {
  status: "available" | "unavailable";
  unavailableReason?: "api-error" | "rate-limited" | null;
  isStale?: boolean;
  syncedAt: string | null;
  items: GitHubPublicEventSnapshot[];
}

export interface GitHubActivitySnapshot {
  profile: GitHubAccountProfileSnapshot;
  contributionCalendar: GitHubContributionCalendarSnapshot;
  recentPublicEvents: GitHubPublicEventsSnapshot;
}

export interface GitHubSnapshotBundle {
  syncedAt: string;
  source: "github-api" | "fallback";
  isStale?: boolean;
  lastAttemptFailed?: boolean;
  repos: Record<string, GitHubRepoSnapshot>;
  discovery?: GitHubDiscoverySummary;
  activity?: GitHubActivitySnapshot;
}
