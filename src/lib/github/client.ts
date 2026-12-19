import {
  type ExternalRepoOverride,
  PROJECT_DISCOVERY_CONFIG,
  PROJECTS_ALLOWLIST,
  type ProjectConfig,
} from "../../config/projects-allowlist";
import {
  buildDiscoveredProjectConfig,
  buildExcludedRecord,
  computeSnapshotFingerprint,
  detectSyncChanges,
  evaluateRepoEligibility,
  extractDependenciesFromManifest,
  type GitHubApiRepoMeta,
  type GitHubTreeEntry,
  isManuallyExcluded,
  selectRepresentativeSourceFiles,
  slugifyRepoName,
} from "./discovery";
import {
  extractNotebookCodePreview,
  sanitizeCodeExcerpt,
  sanitizeRepoText,
} from "./sanitize";
import type {
  CodeExcerpt,
  ContributionDay,
  ContributionLevel,
  ContributionWeek,
  ExcludedRepoRecord,
  GitHubAccountProfileSnapshot,
  GitHubActivitySnapshot,
  GitHubContributionCalendarSnapshot,
  GitHubContributorSnapshot,
  GitHubPublicEventSnapshot,
  GitHubPublicEventsSnapshot,
  GitHubRepoSnapshot,
  GitHubSnapshotBundle,
  SyncChangeSummary,
} from "./types";

const REPRESENTATIVE_FILES: Record<string, { path: string; language: string }[]> = {
  "ghost-hunter": [
    { path: "src/BaseToken.java", language: "Java" },
    { path: "src/GameLoop.java", language: "Java" },
  ],
  "weather-conditions-ww2": [
    { path: "WeatherConditionsInWorldWarTwo.ipynb", language: "Python" },
  ],
  "snake-game-c": [{ path: "c_snake_game.c", language: "C" }],
  "lotka-volterra-ode": [
    { path: "RK4.py", language: "Python" },
    { path: "main.py", language: "Python" },
  ],
  "ai-powered-portfolio": [
    { path: "src/lib/rag/retrieval.ts", language: "TypeScript" },
    { path: "src/lib/github/discovery.ts", language: "TypeScript" },
  ],
  "binary-search-tree-c": [{ path: "BinarySearchTree.c", language: "C" }],
  "titanic-survival-model": [{ path: "project1.py", language: "Python" }],
  "warrior-battle-arena-java": [{ path: "GelismisArena.java", language: "Java" }],
};

/**
 * Verified language byte counts & descriptions observed from GitHub REST API
 * for graceful fallback when unauthenticated GitHub REST rate limits occur.
 */
const VERIFIED_BASELINE_META: Record<
  string,
  {
    description: string | null;
    languages: Record<string, number>;
    contributors?: GitHubContributorSnapshot[];
  }
> = {
  "ghost-hunter": {
    description: null,
    languages: { Java: 59407 },
    contributors: [
      {
        login: "yakup-efe-akca",
        contributions: 6,
        htmlUrl: "https://github.com/yakup-efe-akca",
      },
      {
        login: "yavuzselimdurdubas",
        contributions: 2,
        htmlUrl: "https://github.com/yavuzselimdurdubas",
      },
      {
        login: "Arif1138",
        contributions: 1,
        htmlUrl: "https://github.com/Arif1138",
      },
    ],
  },
  "weather-conditions-ww2": {
    description:
      "An end-to-end machine learning pipeline predicting maximum daily temperatures using historical weather and station location data, featuring a Random Forest Regressor model optimized with scikit-learn.",
    languages: { "Jupyter Notebook": 224658 },
  },
  "snake-game-c": {
    description: null,
    languages: { C: 4443 },
  },
  "lotka-volterra-ode": {
    description:
      "Numerical simulation and visualization of the Lotka-Volterra (predator-prey) model using Euler and 4th-Order Runge-Kutta (RK4) methods with phase portrait analysis in Python.",
    languages: { Python: 1718 },
  },
  "ai-powered-portfolio": {
    description:
      "BEYOND THE CODE — Interactive AI-powered engineering portfolio featuring GSAP PHASE PORTRAIT motion and grounded Ask Arif AI RAG.",
    languages: { TypeScript: 142000, CSS: 4800, SQL: 4200 },
  },
  "binary-search-tree-c": {
    description:
      "Binary Search Tree (BST) in C — recursive insertion, min/max node search, robust 0/1/2-child deletion, and inorder traversal.",
    languages: { C: 2679 },
  },
  "titanic-survival-model": {
    description:
      "A Python machine learning pipeline predicting Titanic passenger survival using Logistic Regression, complete with data preprocessing, model evaluation, and confusion matrix visualization.",
    languages: { Python: 1405 },
  },
  "warrior-battle-arena-java": {
    description:
      "A text-based battle simulation game developed in Java demonstrating core OOP concepts.",
    languages: { Java: 2542 },
  },
};

function buildHeaders(overrideToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "beyond-the-code-portfolio-sync",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token =
    overrideToken?.trim() ||
    process.env.GITHUB_ACTIVITY_TOKEN?.trim() ||
    process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

const VALID_CONTRIBUTION_LEVELS = new Set<ContributionLevel>([
  "NONE",
  "FIRST_QUARTILE",
  "SECOND_QUARTILE",
  "THIRD_QUARTILE",
  "FOURTH_QUARTILE",
]);

function isIsoDateOnly(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isIsoTimestamp(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function isSafeHttpUrl(value: unknown): value is string {
  return typeof value === "string" && /^https:\/\/github\.com\//i.test(value);
}

export async function fetchPublicUserProfile(
  owner: string,
  previous?: GitHubAccountProfileSnapshot
): Promise<GitHubAccountProfileSnapshot> {
  const url = `https://api.github.com/users/${encodeURIComponent(owner)}`;
  const res = await fetchJson<{
    login?: unknown;
    html_url?: unknown;
    public_repos?: unknown;
    created_at?: unknown;
  }>(url);

  if (
    res.data &&
    typeof res.data.login === "string" &&
    typeof res.data.public_repos === "number" &&
    Number.isInteger(res.data.public_repos) &&
    res.data.public_repos >= 0
  ) {
    return {
      login: res.data.login,
      htmlUrl: isSafeHttpUrl(res.data.html_url)
        ? res.data.html_url
        : `https://github.com/${encodeURIComponent(owner)}`,
      publicRepos: res.data.public_repos,
      accountCreatedAt: isIsoTimestamp(res.data.created_at) ? res.data.created_at : null,
      status: "available",
      isStale: false,
      fetchedAt: new Date().toISOString(),
    };
  }

  if (previous && previous.status === "available") {
    return { ...previous, isStale: true };
  }

  return {
    login: owner,
    htmlUrl: `https://github.com/${encodeURIComponent(owner)}`,
    publicRepos: null,
    accountCreatedAt: null,
    status: "unavailable",
    isStale: false,
    fetchedAt: null,
  };
}

interface RawGitHubPublicEvent {
  id?: unknown;
  type?: unknown;
  public?: unknown;
  created_at?: unknown;
  actor?: { login?: unknown };
  repo?: { name?: unknown };
  payload?: {
    ref?: unknown;
    ref_type?: unknown;
    action?: unknown;
    size?: unknown;
    commits?: unknown;
  };
}

/**
 * Fetches verified public GitHub events for `owner` using REST pagination.
 * Strictly drops any event where `public !== true` or payload shape is invalid.
 */
export async function fetchPublicUserEvents(
  owner: string,
  previous?: GitHubPublicEventsSnapshot,
  maxPages = 3
): Promise<GitHubPublicEventsSnapshot> {
  const perPage = 100;
  const collected: GitHubPublicEventSnapshot[] = [];
  let sawRateLimit = false;
  let sawError = false;

  for (let page = 1; page <= maxPages; page++) {
    const url = `https://api.github.com/users/${encodeURIComponent(owner)}/events/public?per_page=${perPage}&page=${page}`;
    const res = await fetchJson<RawGitHubPublicEvent[]>(url);
    if (!res.data || !Array.isArray(res.data)) {
      sawRateLimit = res.rateLimited;
      sawError = true;
      break;
    }

    for (const ev of res.data) {
      if (!ev || ev.public !== true) continue;
      if (typeof ev.id !== "string" || typeof ev.type !== "string") continue;
      if (!isIsoTimestamp(ev.created_at)) continue;
      const repoName = ev.repo?.name;
      if (typeof repoName !== "string" || !repoName.includes("/")) continue;
      const actorLogin =
        typeof ev.actor?.login === "string" && ev.actor.login.trim()
          ? ev.actor.login.trim()
          : owner;

      const commitCount =
        typeof ev.payload?.size === "number" && Number.isInteger(ev.payload.size) && ev.payload.size >= 0
          ? ev.payload.size
          : Array.isArray(ev.payload?.commits)
            ? ev.payload.commits.length
            : null;

      collected.push({
        id: ev.id,
        type: ev.type,
        actorLogin,
        repoFullName: repoName,
        repoUrl: `https://github.com/${repoName}`,
        createdAt: ev.created_at,
        ref: typeof ev.payload?.ref === "string" ? ev.payload.ref.slice(0, 120) : null,
        refType: typeof ev.payload?.ref_type === "string" ? ev.payload.ref_type.slice(0, 40) : null,
        commitCount,
        action: typeof ev.payload?.action === "string" ? ev.payload.action.slice(0, 40) : null,
        isPublicVerified: true,
      });
    }

    if (res.data.length < perPage) {
      break;
    }
  }

  if (sawError && collected.length === 0) {
    if (previous && previous.status === "available") {
      return { ...previous, isStale: true };
    }
    return {
      status: "unavailable",
      unavailableReason: sawRateLimit ? "rate-limited" : "api-error",
      isStale: false,
      syncedAt: null,
      items: [],
    };
  }

  const deduped = new Map<string, GitHubPublicEventSnapshot>();
  for (const item of collected) {
    deduped.set(item.id, item);
  }
  const items = [...deduped.values()]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);

  return {
    status: "available",
    unavailableReason: null,
    isStale: sawError,
    syncedAt: new Date().toISOString(),
    items,
  };
}

const CONTRIBUTION_GRAPHQL_QUERY = `
  query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        totalCommitContributions
        totalRepositoryContributions
        totalPullRequestContributions
        totalIssueContributions
        restrictedContributionsCount
        commitContributionsByRepository(maxRepositories: 100) {
          repository {
            isPrivate
          }
        }
        contributionCalendar {
          totalContributions
          weeks {
            firstDay
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

interface RawContributionGraphQLResponse {
  data?: {
    user?: {
      contributionsCollection?: {
        totalCommitContributions?: unknown;
        totalRepositoryContributions?: unknown;
        totalPullRequestContributions?: unknown;
        totalIssueContributions?: unknown;
        restrictedContributionsCount?: unknown;
        commitContributionsByRepository?: Array<{
          repository?: { isPrivate?: unknown } | null;
        }>;
        contributionCalendar?: {
          totalContributions?: unknown;
          weeks?: Array<{
            firstDay?: unknown;
            contributionDays?: Array<{
              date?: unknown;
              contributionCount?: unknown;
              contributionLevel?: unknown;
            }>;
          }>;
        };
      };
    };
  };
  errors?: Array<{ message?: string }>;
}

function emptyUnavailableCalendar(
  reason: NonNullable<GitHubContributionCalendarSnapshot["unavailableReason"]>
): GitHubContributionCalendarSnapshot {
  return {
    status: "unavailable",
    unavailableReason: reason,
    isStale: false,
    syncedAt: null,
    from: null,
    to: null,
    totalContributions: null,
    totalCommitContributions: null,
    totalRepositoryContributions: null,
    totalPullRequestContributions: null,
    totalIssueContributions: null,
    restrictedContributionsCount: null,
    weeks: [],
  };
}

/**
 * Fetches verified public GitHub contribution calendar via GraphQL.
 * Privacy guard: refuses to publish totals if restricted/private contributions > 0.
 * Never fabricates activity; preserves prior verified calendar marked stale on outage.
 */
export async function fetchPublicContributionCalendar(
  owner: string,
  previous?: GitHubContributionCalendarSnapshot
): Promise<GitHubContributionCalendarSnapshot> {
  const token =
    process.env.GITHUB_ACTIVITY_TOKEN?.trim() ||
    process.env.GITHUB_TOKEN?.trim();

  if (!token) {
    if (previous && previous.status === "available") {
      return {
        ...previous,
        isStale: true,
        unavailableReason: "missing-token",
      };
    }
    return emptyUnavailableCalendar("missing-token");
  }

  try {
    const response = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        ...buildHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: CONTRIBUTION_GRAPHQL_QUERY,
        variables: { login: owner },
      }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });

    if (response.status === 401 || response.status === 403 || response.status === 429) {
      const reason = response.status === 401 ? "missing-token" : "rate-limited";
      if (previous && previous.status === "available") {
        return { ...previous, isStale: true, unavailableReason: reason };
      }
      return emptyUnavailableCalendar(reason);
    }

    if (!response.ok) {
      if (previous && previous.status === "available") {
        return { ...previous, isStale: true, unavailableReason: "api-error" };
      }
      return emptyUnavailableCalendar("api-error");
    }

    const json = (await response.json()) as RawContributionGraphQLResponse;
    const collection = json.data?.user?.contributionsCollection;
    const calendar = collection?.contributionCalendar;
    if (!collection || !calendar || !Array.isArray(calendar.weeks)) {
      if (previous && previous.status === "available") {
        return { ...previous, isStale: true, unavailableReason: "api-error" };
      }
      return emptyUnavailableCalendar("api-error");
    }

    const restrictedCount =
      typeof collection.restrictedContributionsCount === "number" &&
      Number.isInteger(collection.restrictedContributionsCount)
        ? collection.restrictedContributionsCount
        : null;

    // Hard privacy rule: never publish private/restricted contribution counts
    // Also inspect commitContributionsByRepository so private repos are never leaked
    // even when restrictedContributionsCount is 0 under an authenticated token.
    const hasPrivateRepoContribution = Array.isArray(
      collection.commitContributionsByRepository
    )
      ? collection.commitContributionsByRepository.some(
          (entry) => entry?.repository?.isPrivate === true
        )
      : false;

    if ((restrictedCount !== null && restrictedCount > 0) || hasPrivateRepoContribution) {
      return emptyUnavailableCalendar("restricted-contributions-detected");
    }

    const weeks: ContributionWeek[] = [];
    let firstDate: string | null = null;
    let lastDate: string | null = null;
    let summedCount = 0;

    for (const rawWeek of calendar.weeks) {
      if (!rawWeek || !isIsoDateOnly(rawWeek.firstDay) || !Array.isArray(rawWeek.contributionDays)) {
        continue;
      }
      const days: ContributionDay[] = [];
      for (const rawDay of rawWeek.contributionDays) {
        if (
          !rawDay ||
          !isIsoDateOnly(rawDay.date) ||
          typeof rawDay.contributionCount !== "number" ||
          !Number.isInteger(rawDay.contributionCount) ||
          rawDay.contributionCount < 0
        ) {
          continue;
        }
        const level = VALID_CONTRIBUTION_LEVELS.has(rawDay.contributionLevel as ContributionLevel)
          ? (rawDay.contributionLevel as ContributionLevel)
          : "NONE";
        days.push({
          date: rawDay.date,
          count: rawDay.contributionCount,
          level,
        });
        summedCount += rawDay.contributionCount;
        if (!firstDate || rawDay.date < firstDate) firstDate = rawDay.date;
        if (!lastDate || rawDay.date > lastDate) lastDate = rawDay.date;
      }
      if (days.length > 0) {
        weeks.push({ firstDay: rawWeek.firstDay, days });
      }
    }

    if (weeks.length === 0) {
      if (previous && previous.status === "available") {
        return { ...previous, isStale: true, unavailableReason: "api-error" };
      }
      return emptyUnavailableCalendar("api-error");
    }

    const toNonNegInt = (v: unknown): number | null =>
      typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null;

    return {
      status: "available",
      unavailableReason: null,
      isStale: false,
      syncedAt: new Date().toISOString(),
      from: firstDate,
      to: lastDate,
      totalContributions: toNonNegInt(calendar.totalContributions) ?? summedCount,
      totalCommitContributions: toNonNegInt(collection.totalCommitContributions),
      totalRepositoryContributions: toNonNegInt(collection.totalRepositoryContributions),
      totalPullRequestContributions: toNonNegInt(collection.totalPullRequestContributions),
      totalIssueContributions: toNonNegInt(collection.totalIssueContributions),
      restrictedContributionsCount: 0,
      weeks,
    };
  } catch (error) {
    console.warn(
      "[github-sync] GraphQL contribution calendar failed:",
      error instanceof Error ? error.message : "unknown error"
    );
    if (previous && previous.status === "available") {
      return { ...previous, isStale: true, unavailableReason: "api-error" };
    }
    return emptyUnavailableCalendar("api-error");
  }
}

async function fetchJson<T>(url: string): Promise<{ data: T | null; rateLimited: boolean }> {
  try {
    const response = await fetch(url, {
      headers: buildHeaders(),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    const remaining = response.headers.get("x-ratelimit-remaining");
    if (remaining !== null && Number(remaining) <= 2) {
      console.warn(`[github-sync] Low GitHub API rate limit remaining: ${remaining}`);
    }
    if (response.status === 403 || response.status === 429) {
      return { data: null, rateLimited: true };
    }
    if (!response.ok) {
      console.warn(`[github-sync] HTTP ${response.status} for ${url}`);
      return { data: null, rateLimited: false };
    }
    return { data: (await response.json()) as T, rateLimited: false };
  } catch (error) {
    console.warn(
      `[github-sync] Request failed for ${url}:`,
      error instanceof Error ? error.message : "unknown error"
    );
    return { data: null, rateLimited: false };
  }
}

async function fetchRawFile(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "beyond-the-code-portfolio-sync" },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  }
}

/**
 * Retrieves all public non-private repositories owned by `owner` using GitHub REST pagination.
 */
export async function fetchPublicUserRepos(
  owner: string
): Promise<{ repos: GitHubApiRepoMeta[]; ok: boolean }> {
  const allRepos: GitHubApiRepoMeta[] = [];
  const perPage = 100;

  for (let page = 1; page <= 10; page++) {
    const url = `https://api.github.com/users/${encodeURIComponent(owner)}/repos?type=owner&sort=updated&per_page=${perPage}&page=${page}`;
    const res = await fetchJson<GitHubApiRepoMeta[]>(url);
    if (!res.data || !Array.isArray(res.data)) {
      return { repos: allRepos, ok: false };
    }
    // Never retain private repository entries even if an authenticated token somehow returned them.
    const publicOnly = res.data.filter((repo) => repo.private !== true);
    allRepos.push(...publicOnly);

    if (res.data.length < perPage) {
      return { repos: allRepos, ok: true };
    }
  }

  return { repos: allRepos, ok: true };
}

async function fetchRepoTree(
  owner: string,
  repo: string,
  branch: string
): Promise<{ tree: GitHubTreeEntry[]; ok: boolean }> {
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`;
  const res = await fetchJson<{ tree?: GitHubTreeEntry[]; truncated?: boolean }>(url);
  if (!res.data || !Array.isArray(res.data.tree)) {
    return { tree: [], ok: false };
  }
  return { tree: res.data.tree, ok: true };
}

async function fetchCodeExcerpts(
  owner: string,
  repo: string,
  branch: string,
  htmlUrl: string,
  filesToInspect: readonly { path: string; language: string }[]
): Promise<CodeExcerpt[]> {
  const codeExcerpts: CodeExcerpt[] = [];
  for (const fileSpec of filesToInspect) {
    const encodedPath = encodeURIComponent(fileSpec.path).replace(/%2F/g, "/");
    const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${encodedPath}`;
    const rawContent = await fetchRawFile(rawUrl);
    if (!rawContent) continue;

    const prepared = fileSpec.path.endsWith(".ipynb")
      ? extractNotebookCodePreview(rawContent)
      : rawContent;
    const { excerpt, linesCount } = sanitizeCodeExcerpt(prepared);
    if (!excerpt) continue;

    codeExcerpts.push({
      path: fileSpec.path,
      url: `${htmlUrl}/blob/${branch}/${fileSpec.path}`,
      language: fileSpec.language,
      linesCount,
      excerpt,
    });
  }
  return codeExcerpts;
}

export async function fetchRepoSnapshot(
  project: ProjectConfig,
  existing?: GitHubRepoSnapshot,
  preloadedMeta?: GitHubApiRepoMeta
): Promise<{ snapshot: GitHubRepoSnapshot | null; usedRestApi: boolean }> {
  const targetOwner = preloadedMeta?.owner?.login ?? project.owner;
  const targetRepo = preloadedMeta?.name ?? project.repo;
  const base = `https://api.github.com/repos/${targetOwner}/${targetRepo}`;

  const [repoRes, langRes, commitsRes, readmeRes, contribRes] =
    await Promise.all([
      preloadedMeta
        ? Promise.resolve({ data: preloadedMeta, rateLimited: false })
        : fetchJson<GitHubApiRepoMeta>(base),
      fetchJson<Record<string, number>>(`${base}/languages`),
      fetchJson<{ sha: string }[]>(`${base}/commits?per_page=1`),
      fetchJson<{ content?: string; encoding?: string }>(`${base}/readme`),
      project.ownership === "team"
        ? fetchJson<
            { login: string; contributions: number; html_url: string }[]
          >(`${base}/contributors?per_page=10`)
        : Promise.resolve({ data: null, rateLimited: false }),
    ]);

  const repoMeta = repoRes.data;
  const branch = repoMeta?.default_branch || existing?.defaultBranch || project.defaultBranch;
  const htmlUrl = repoMeta?.html_url || existing?.htmlUrl || project.repoUrl;

  let readmeExcerpt = existing?.readmeExcerpt ?? "";
  if (readmeRes.data?.content && readmeRes.data.encoding === "base64") {
    const decoded = Buffer.from(readmeRes.data.content, "base64").toString("utf8");
    readmeExcerpt = sanitizeRepoText(decoded, 4500);
  } else if (!readmeExcerpt) {
    const rawReadme = await fetchRawFile(
      `https://raw.githubusercontent.com/${targetOwner}/${targetRepo}/${branch}/README.md`
    );
    if (rawReadme) {
      readmeExcerpt = sanitizeRepoText(rawReadme, 4500);
    }
  }

  const filesToInspect = REPRESENTATIVE_FILES[project.slug] ?? [];
  const codeExcerpts = await fetchCodeExcerpts(
    targetOwner,
    targetRepo,
    branch,
    htmlUrl,
    filesToInspect
  );

  const baseline = VERIFIED_BASELINE_META[project.slug];
  const contributors: GitHubContributorSnapshot[] = Array.isArray(contribRes.data)
    ? contribRes.data.map((c) => ({
        login: c.login,
        contributions: c.contributions,
        htmlUrl: c.html_url,
      }))
    : existing?.contributors?.length
      ? existing.contributors
      : baseline?.contributors ?? [];

  if (!repoMeta && codeExcerpts.length === 0 && !readmeExcerpt && !existing) {
    return { snapshot: null, usedRestApi: false };
  }

  const snapshot: GitHubRepoSnapshot = {
    repoId: repoMeta?.id ?? existing?.repoId ?? null,
    slug: project.slug,
    owner: targetOwner,
    repo: targetRepo,
    fullName: repoMeta?.full_name ?? existing?.fullName ?? `${targetOwner}/${targetRepo}`,
    htmlUrl,
    defaultBranch: branch,
    description: repoMeta?.description
      ? sanitizeRepoText(repoMeta.description, 600)
      : existing?.description ?? baseline?.description ?? null,
    homepage: repoMeta?.homepage ?? existing?.homepage ?? null,
    topics: Array.isArray(repoMeta?.topics)
      ? repoMeta.topics
      : existing?.topics ?? [],
    license: repoMeta?.license?.spdx_id ?? existing?.license ?? null,
    stargazersCount: repoMeta?.stargazers_count ?? existing?.stargazersCount ?? 0,
    forksCount: repoMeta?.forks_count ?? existing?.forksCount ?? 0,
    isPrivate: repoMeta?.private ?? existing?.isPrivate ?? false,
    isFork: repoMeta?.fork ?? existing?.isFork ?? false,
    isArchived: repoMeta?.archived ?? existing?.isArchived ?? false,
    createdAt: repoMeta?.created_at ?? existing?.createdAt ?? null,
    pushedAt: repoMeta?.pushed_at ?? existing?.pushedAt ?? `${project.lastUpdated}T00:00:00Z`,
    updatedAt: repoMeta?.updated_at ?? existing?.updatedAt ?? `${project.lastUpdated}T00:00:00Z`,
    commitSha: commitsRes.data?.[0]?.sha ?? existing?.commitSha ?? null,
    languages:
      langRes.data && Object.keys(langRes.data).length > 0
        ? langRes.data
        : existing?.languages && Object.keys(existing.languages).length > 0
          ? existing.languages
          : baseline?.languages ?? {},
    dependencies: existing?.dependencies ?? [],
    inspectedFiles:
      codeExcerpts.length > 0
        ? codeExcerpts.map((c) => c.path)
        : existing?.inspectedFiles ?? [],
    discoveredAutomatically: false,
    readmeExcerpt,
    contributors,
    codeExcerpts:
      codeExcerpts.length > 0 ? codeExcerpts : existing?.codeExcerpts ?? [],
  };

  return { snapshot, usedRestApi: Boolean(repoMeta) };
}

async function syncDiscoveredCandidate(params: {
  meta: GitHubApiRepoMeta;
  override?: ExternalRepoOverride;
  existing?: GitHubSnapshotBundle | null;
  reservedSlugs: Set<string>;
  manualExcludeRepos: readonly string[];
}): Promise<
  | { kind: "excluded"; record: ExcludedRepoRecord }
  | { kind: "skipped-rate-limit" }
  | { kind: "eligible"; project: ProjectConfig; snapshot: GitHubRepoSnapshot }
> {
  const { meta, override, existing, reservedSlugs, manualExcludeRepos } = params;

  // Hard guard: never expose private repositories in public snapshots or excluded lists
  if (meta.private === true) {
    return {
      kind: "excluded",
      record: { fullName: "[private-omitted]", repoId: null, reason: "private" },
    };
  }

  if (isManuallyExcluded(meta.name, meta.full_name, manualExcludeRepos)) {
    return {
      kind: "excluded",
      record: buildExcludedRecord(meta, "manual-exclude"),
    };
  }
  if (meta.fork === true) {
    return {
      kind: "excluded",
      record: buildExcludedRecord(meta, "fork"),
    };
  }
  if (meta.size === 0) {
    return {
      kind: "excluded",
      record: buildExcludedRecord(meta, "empty"),
    };
  }

  const branch = meta.default_branch || "main";
  const owner = meta.owner?.login ?? meta.full_name.split("/")[0] ?? "Arif1138";
  const treeRes = await fetchRepoTree(owner, meta.name, branch);
  if (!treeRes.ok) {
    return { kind: "skipped-rate-limit" };
  }

  const eligibility = evaluateRepoEligibility(meta, treeRes.tree, manualExcludeRepos);
  if (!eligibility.eligible) {
    return {
      kind: "excluded",
      record: buildExcludedRecord(meta, eligibility.reason),
    };
  }

  const base = `https://api.github.com/repos/${owner}/${meta.name}`;

  // Look up existing discovered snapshot by numeric repoId first (for rename continuity), then slug/fullName
  const prevEntries = Object.values(existing?.repos ?? {});
  const prevSnap =
    (typeof meta.id === "number"
      ? prevEntries.find((s) => s.repoId === meta.id)
      : undefined) ??
    prevEntries.find(
      (s) => s.fullName.toLowerCase() === meta.full_name.toLowerCase()
    );

  const slug =
    override?.slug ??
    slugifyRepoName(meta.name, owner, meta.id ?? null, reservedSlugs);
  reservedSlugs.add(slug);

  // Check if commit/push is unchanged so we avoid refetching unchanged manifests/excerpts when possible
  const [langRes, commitsRes, contribRes] = await Promise.all([
    fetchJson<Record<string, number>>(`${base}/languages`),
    fetchJson<{ sha: string }[]>(`${base}/commits?per_page=1`),
    fetchJson<{ login: string; contributions: number; html_url: string }[]>(
      `${base}/contributors?per_page=10`
    ),
  ]);

  const latestSha = commitsRes.data?.[0]?.sha ?? null;
  const unchangedCommit =
    Boolean(prevSnap) &&
    Boolean(latestSha && prevSnap?.commitSha === latestSha) &&
    prevSnap?.fullName.toLowerCase() === meta.full_name.toLowerCase();

  let readmeExcerpt = unchangedCommit ? prevSnap?.readmeExcerpt ?? "" : "";
  if (!readmeExcerpt) {
    if (eligibility.readmePath) {
      const encodedReadme = encodeURIComponent(eligibility.readmePath).replace(/%2F/g, "/");
      const rawReadme = await fetchRawFile(
        `https://raw.githubusercontent.com/${owner}/${meta.name}/${branch}/${encodedReadme}`
      );
      if (rawReadme) {
        readmeExcerpt = sanitizeRepoText(rawReadme, 4500);
      }
    } else {
      const readmeRes = await fetchJson<{ content?: string; encoding?: string }>(
        `${base}/readme`
      );
      if (readmeRes.data?.content && readmeRes.data.encoding === "base64") {
        readmeExcerpt = sanitizeRepoText(
          Buffer.from(readmeRes.data.content, "base64").toString("utf8"),
          4500
        );
      }
    }
  }

  let dependencies = unchangedCommit ? prevSnap?.dependencies ?? [] : [];
  if (!unchangedCommit || dependencies.length === 0) {
    const depSet = new Set<string>();
    for (const manifestPath of eligibility.manifestFiles.slice(0, 2)) {
      const encoded = encodeURIComponent(manifestPath).replace(/%2F/g, "/");
      const rawManifest = await fetchRawFile(
        `https://raw.githubusercontent.com/${owner}/${meta.name}/${branch}/${encoded}`
      );
      if (!rawManifest) continue;
      for (const dep of extractDependenciesFromManifest(manifestPath, rawManifest)) {
        depSet.add(dep);
      }
    }
    dependencies = [...depSet].slice(0, 12);
  }

  const representativeSpecs = selectRepresentativeSourceFiles(eligibility.sourceFiles, 3);
  const codeExcerpts =
    unchangedCommit && prevSnap && prevSnap.codeExcerpts.length > 0
      ? prevSnap.codeExcerpts
      : await fetchCodeExcerpts(
          owner,
          meta.name,
          branch,
          meta.html_url,
          representativeSpecs
        );

  const contributors: GitHubContributorSnapshot[] = Array.isArray(contribRes.data)
    ? contribRes.data.map((c) => ({
        login: c.login,
        contributions: c.contributions,
        htmlUrl: c.html_url,
      }))
    : prevSnap?.contributors ?? [];

  const inspectedFiles = [
    ...(eligibility.readmePath ? [eligibility.readmePath] : []),
    ...eligibility.manifestFiles.slice(0, 2),
    ...codeExcerpts.map((c) => c.path),
  ];

  const snapshot: GitHubRepoSnapshot = {
    repoId: meta.id ?? prevSnap?.repoId ?? null,
    slug,
    owner,
    repo: meta.name,
    fullName: meta.full_name,
    htmlUrl: meta.html_url,
    defaultBranch: branch,
    description: meta.description
      ? sanitizeRepoText(meta.description, 600)
      : prevSnap?.description ?? null,
    homepage: meta.homepage ?? null,
    topics: Array.isArray(meta.topics) ? meta.topics : [],
    license: meta.license?.spdx_id ?? null,
    stargazersCount: meta.stargazers_count ?? 0,
    forksCount: meta.forks_count ?? 0,
    isPrivate: false,
    isFork: false,
    isArchived: Boolean(meta.archived),
    createdAt: meta.created_at ?? prevSnap?.createdAt ?? null,
    pushedAt: meta.pushed_at ?? prevSnap?.pushedAt ?? new Date().toISOString(),
    updatedAt: meta.updated_at ?? prevSnap?.updatedAt ?? new Date().toISOString(),
    commitSha: latestSha ?? prevSnap?.commitSha ?? null,
    languages:
      langRes.data && Object.keys(langRes.data).length > 0
        ? langRes.data
        : prevSnap?.languages && Object.keys(prevSnap.languages).length > 0
          ? prevSnap.languages
          : meta.language
            ? { [meta.language]: Math.max(1, (meta.size ?? 1) * 100) }
            : {},
    dependencies,
    inspectedFiles: [...new Set(inspectedFiles)],
    discoveredAutomatically: true,
    readmeExcerpt,
    contributors,
    codeExcerpts,
  };

  const project = buildDiscoveredProjectConfig({
    slug,
    meta,
    snapshot,
    override,
  });

  return { kind: "eligible", project, snapshot };
}

export interface GitHubPortfolioSyncResult {
  bundle: GitHubSnapshotBundle;
  changed: boolean;
  changes: SyncChangeSummary;
}

/**
 * Synchronizes curated allowlisted repositories AND automatically discovers
 * eligible public repositories under `Arif1138` plus manual external collaborative
 * overrides. Preserves `syncedAt` when content is unchanged to prevent empty commits.
 */
export async function syncGitHubPortfolio(
  existing?: GitHubSnapshotBundle | null
): Promise<GitHubPortfolioSyncResult> {
  const { githubOwner, manualExcludeRepos, manualIncludeRepos } =
    PROJECT_DISCOVERY_CONFIG;

  const userReposRes = await fetchPublicUserRepos(githubOwner);
  const discoveredByFullName = new Map<string, GitHubApiRepoMeta>();
  const discoveredById = new Map<number, GitHubApiRepoMeta>();

  for (const repoMeta of userReposRes.repos) {
    discoveredByFullName.set(repoMeta.full_name.toLowerCase(), repoMeta);
    if (typeof repoMeta.id === "number") {
      discoveredById.set(repoMeta.id, repoMeta);
    }
  }

  const nextRepos: Record<string, GitHubRepoSnapshot> = {};
  const curatedFullNames = new Set<string>();
  const curatedRepoIds = new Set<number>();
  const reservedSlugs = new Set<string>();
  let restApiCount = 0;

  // 1. Sync curated allowlist projects (preserving Featured & curated Additional metadata)
  for (const project of PROJECTS_ALLOWLIST) {
    reservedSlugs.add(project.slug);
    const prevSnap = existing?.repos?.[project.slug];
    const preloadedById =
      typeof prevSnap?.repoId === "number"
        ? discoveredById.get(prevSnap.repoId)
        : undefined;
    const preloadedByName = discoveredByFullName.get(
      `${project.owner}/${project.repo}`.toLowerCase()
    );
    const preloaded = preloadedById ?? preloadedByName;

    const { snapshot, usedRestApi } = await fetchRepoSnapshot(
      project,
      prevSnap,
      preloaded
    );

    if (snapshot) {
      nextRepos[project.slug] = snapshot;
      curatedFullNames.add(snapshot.fullName.toLowerCase());
      if (typeof snapshot.repoId === "number") {
        curatedRepoIds.add(snapshot.repoId);
      }
    }
    curatedFullNames.add(`${project.owner}/${project.repo}`.toLowerCase());

    if (usedRestApi) {
      restApiCount += 1;
    }
  }

  // 2. Discover new/updated public repositories under Arif1138 + manual external overrides
  const discoveredProjects: ProjectConfig[] = [];
  const excludedRepos: ExcludedRepoRecord[] = [];
  let hadDiscoveryTreeError = false;

  if (userReposRes.ok) {
    const candidatePairs: {
      meta: GitHubApiRepoMeta;
      override?: ExternalRepoOverride;
    }[] = [];

    for (const meta of userReposRes.repos) {
      const fullLower = meta.full_name.toLowerCase();
      if (
        curatedFullNames.has(fullLower) ||
        (typeof meta.id === "number" && curatedRepoIds.has(meta.id))
      ) {
        continue;
      }
      candidatePairs.push({ meta });
    }

    for (const extOverride of manualIncludeRepos) {
      const fullLower = `${extOverride.owner}/${extOverride.repo}`.toLowerCase();
      if (curatedFullNames.has(fullLower)) continue;
      const extRes = await fetchJson<GitHubApiRepoMeta>(
        `https://api.github.com/repos/${encodeURIComponent(extOverride.owner)}/${encodeURIComponent(extOverride.repo)}`
      );
      if (extRes.data) {
        candidatePairs.push({ meta: extRes.data, override: extOverride });
      }
    }

    for (const { meta, override } of candidatePairs) {
      const outcome = await syncDiscoveredCandidate({
        meta,
        override,
        existing,
        reservedSlugs,
        manualExcludeRepos,
      });

      if (outcome.kind === "excluded") {
        if (outcome.record.reason !== "private") {
          excludedRepos.push(outcome.record);
        }
        continue;
      }

      if (outcome.kind === "skipped-rate-limit") {
        hadDiscoveryTreeError = true;
        // Preserve any prior snapshot for this repo if GitHub tree API temporarily failed
        const prevMatch = Object.values(existing?.repos ?? {}).find(
          (s) =>
            (typeof meta.id === "number" && s.repoId === meta.id) ||
            s.fullName.toLowerCase() === meta.full_name.toLowerCase()
        );
        const prevProject = existing?.discovery?.discoveredProjects.find(
          (p) => `${p.owner}/${p.repo}`.toLowerCase() === meta.full_name.toLowerCase()
        );
        if (prevMatch && prevProject) {
          nextRepos[prevMatch.slug] = prevMatch;
          discoveredProjects.push(prevProject);
          reservedSlugs.add(prevMatch.slug);
        }
        continue;
      }

      nextRepos[outcome.project.slug] = outcome.snapshot;
      discoveredProjects.push(outcome.project);
    }
  } else {
    // Discovery API unavailable: retain existing discovered projects rather than dropping live data
    hadDiscoveryTreeError = true;
    for (const prevProject of existing?.discovery?.discoveredProjects ?? []) {
      discoveredProjects.push(prevProject);
      const prevSnap = existing?.repos?.[prevProject.slug];
      if (prevSnap) {
        nextRepos[prevProject.slug] = prevSnap;
      }
    }
    for (const prevExcluded of existing?.discovery?.excludedRepos ?? []) {
      excludedRepos.push(prevExcluded);
    }
  }

  discoveredProjects.sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));
  excludedRepos.sort((a, b) => a.fullName.localeCompare(b.fullName));

  // 3. Collect public account profile, contribution calendar (GraphQL), and recent public events
  const [profile, contributionCalendar, recentPublicEvents] = await Promise.all([
    fetchPublicUserProfile(githubOwner, existing?.activity?.profile),
    fetchPublicContributionCalendar(
      githubOwner,
      existing?.activity?.contributionCalendar
    ),
    fetchPublicUserEvents(githubOwner, existing?.activity?.recentPublicEvents, 3),
  ]);

  const hasAnyFreshActivity =
    (profile.status === "available" && !profile.isStale) ||
    (contributionCalendar.status === "available" && !contributionCalendar.isStale) ||
    (recentPublicEvents.status === "available" && !recentPublicEvents.isStale);

  const activity: GitHubActivitySnapshot | undefined =
    hasAnyFreshActivity || existing?.activity
      ? { profile, contributionCalendar, recentPublicEvents }
      : undefined;

  const syncHealthy =
    restApiCount === PROJECTS_ALLOWLIST.length &&
    userReposRes.ok &&
    !hadDiscoveryTreeError;

  const changes = detectSyncChanges(existing, nextRepos, discoveredProjects);
  const candidateBundle: GitHubSnapshotBundle = {
    syncedAt: new Date().toISOString(),
    source: syncHealthy ? "github-api" : "fallback",
    isStale:
      !syncHealthy ||
      profile.isStale === true ||
      contributionCalendar.isStale === true ||
      recentPublicEvents.isStale === true,
    lastAttemptFailed: !syncHealthy,
    repos: nextRepos,
    discovery: {
      owner: githubOwner,
      status: userReposRes.ok && !hadDiscoveryTreeError ? "ok" : "fallback",
      discoveredProjects,
      excludedRepos,
      changes,
    },
    ...(activity ? { activity } : {}),
  };

  const prevFingerprint = computeSnapshotFingerprint(existing);
  const nextFingerprint = computeSnapshotFingerprint(candidateBundle);
  const changed = !existing || prevFingerprint !== nextFingerprint;

  if (!changed && existing) {
    return {
      bundle: existing,
      changed: false,
      changes: { added: [], updated: [], renamed: [], deleted: [] },
    };
  }

  return {
    bundle: candidateBundle,
    changed: true,
    changes,
  };
}

export async function syncAllAllowlistedRepos(
  existing?: GitHubSnapshotBundle | null
): Promise<GitHubSnapshotBundle> {
  const result = await syncGitHubPortfolio(existing);
  return result.bundle;
}
