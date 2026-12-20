/**
 * Pure client-safe check determining whether a repository is excluded by
 * the owner's manual override list (`owner/repo` or bare `repo`).
 */
export function isManuallyExcluded(
  repoName: string,
  fullName: string,
  manualExcludeRepos: readonly string[]
): boolean {
  const nameLower = repoName.trim().toLowerCase();
  const fullLower = fullName.trim().toLowerCase();
  return manualExcludeRepos.some((entry) => {
    const target = entry.trim().toLowerCase();
    return target.length > 0 && (target === nameLower || target === fullLower);
  });
}
