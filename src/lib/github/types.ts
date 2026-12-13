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

export interface GitHubSnapshotBundle {
  syncedAt: string;
  source: "github-api" | "fallback";
  repos: Record<string, GitHubRepoSnapshot>;
  discovery?: GitHubDiscoverySummary;
}
