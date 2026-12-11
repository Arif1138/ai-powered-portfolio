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

export interface GitHubRepoSnapshot {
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
  pushedAt: string;
  updatedAt: string;
  commitSha: string | null;
  languages: Record<string, number>;
  readmeExcerpt: string;
  contributors: GitHubContributorSnapshot[];
  codeExcerpts: CodeExcerpt[];
}

export interface GitHubSnapshotBundle {
  syncedAt: string;
  source: "github-api" | "fallback";
  repos: Record<string, GitHubRepoSnapshot>;
}
