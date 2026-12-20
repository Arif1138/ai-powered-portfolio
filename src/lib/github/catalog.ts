import {
  PROJECT_DISCOVERY_CONFIG,
  PROJECTS_ALLOWLIST,
  type ProjectConfig,
} from "../../config/projects-allowlist";
import { isManuallyExcluded } from "./exclusions";
import { getVerifiedGitHubSnapshot } from "./snapshot";
import type { GitHubSnapshotBundle } from "./types";

/**
 * Combines manually curated PROJECTS_ALLOWLIST entries (preserving all
 * Featured Projects and curated case studies) with eligible repositories
 * automatically discovered by GitHub Actions sync in github-snapshot.json.
 */
export function getAllApprovedProjects(
  bundleOverride?: GitHubSnapshotBundle
): ProjectConfig[] {
  const bundle = bundleOverride ?? getVerifiedGitHubSnapshot();
  const discovered = bundle.discovery?.discoveredProjects ?? [];

  const curatedSlugs = new Set<string>();
  const curatedFullNames = new Set<string>();

  for (const proj of PROJECTS_ALLOWLIST) {
    curatedSlugs.add(proj.slug);
    curatedFullNames.add(`${proj.owner}/${proj.repo}`.toLowerCase());
  }

  const eligibleDiscovered = discovered.filter((proj) => {
    const fullName = `${proj.owner}/${proj.repo}`;
    if (
      isManuallyExcluded(
        proj.repo,
        fullName,
        PROJECT_DISCOVERY_CONFIG.manualExcludeRepos
      )
    ) {
      return false;
    }
    if (curatedSlugs.has(proj.slug) || curatedFullNames.has(fullName.toLowerCase())) {
      return false;
    }
    return true;
  });

  return [...PROJECTS_ALLOWLIST, ...eligibleDiscovered];
}

export function getFeaturedProjects(
  bundleOverride?: GitHubSnapshotBundle
): ProjectConfig[] {
  return getAllApprovedProjects(bundleOverride).filter(
    (project) => project.tier === "featured"
  );
}

export function getAdditionalProjects(
  bundleOverride?: GitHubSnapshotBundle
): ProjectConfig[] {
  const additional = getAllApprovedProjects(bundleOverride).filter(
    (project) => project.tier === "additional"
  );

  // Keep curated additional entries first, followed by newly discovered entries sorted newest-first
  const curatedAdditional = additional.filter((p) => !p.autoDiscovered);
  const autoDiscovered = additional
    .filter((p) => p.autoDiscovered)
    .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));

  return [...curatedAdditional, ...autoDiscovered];
}

export function getApprovedProjectBySlug(
  slug: string,
  bundleOverride?: GitHubSnapshotBundle
): ProjectConfig | undefined {
  return getAllApprovedProjects(bundleOverride).find(
    (project) => project.slug === slug
  );
}
