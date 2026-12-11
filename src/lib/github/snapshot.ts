import snapshotData from "@/data/snapshots/github-snapshot.json";
import type { GitHubRepoSnapshot, GitHubSnapshotBundle } from "./types";

const bundle = snapshotData as unknown as GitHubSnapshotBundle;

export function getVerifiedGitHubSnapshot(): GitHubSnapshotBundle {
  if (!bundle || typeof bundle !== "object" || !bundle.repos) {
    return {
      syncedAt: new Date(0).toISOString(),
      source: "fallback",
      repos: {},
    };
  }
  return bundle;
}

export function getProjectSnapshot(slug: string): GitHubRepoSnapshot | null {
  const verified = getVerifiedGitHubSnapshot();
  return verified.repos[slug] ?? null;
}

export function computeLanguageBreakdown(
  languages: Record<string, number>
): { name: string; bytes: number; percentage: number }[] {
  const entries = Object.entries(languages).filter(([, bytes]) => bytes > 0);
  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (total <= 0) return [];
  return entries
    .sort((a, b) => b[1] - a[1])
    .map(([name, bytes]) => ({
      name,
      bytes,
      percentage: Math.round((bytes / total) * 1000) / 10,
    }));
}
