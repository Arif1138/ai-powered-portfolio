import { PROJECTS_ALLOWLIST, type ProjectConfig } from "../../config/projects-allowlist";
import {
  extractNotebookCodePreview,
  sanitizeCodeExcerpt,
  sanitizeRepoText,
} from "./sanitize";
import type {
  CodeExcerpt,
  GitHubContributorSnapshot,
  GitHubRepoSnapshot,
  GitHubSnapshotBundle,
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

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "beyond-the-code-portfolio-sync",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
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

export async function fetchRepoSnapshot(
  project: ProjectConfig,
  existing?: GitHubRepoSnapshot
): Promise<{ snapshot: GitHubRepoSnapshot | null; usedRestApi: boolean }> {
  const base = `https://api.github.com/repos/${project.owner}/${project.repo}`;

  const [repoRes, langRes, commitsRes, readmeRes, contribRes] =
    await Promise.all([
      fetchJson<{
        full_name: string;
        html_url: string;
        default_branch: string;
        description: string | null;
        homepage: string | null;
        topics?: string[];
        license?: { spdx_id?: string | null } | null;
        stargazers_count: number;
        forks_count: number;
        pushed_at: string;
        updated_at: string;
      }>(base),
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
      `https://raw.githubusercontent.com/${project.owner}/${project.repo}/${branch}/README.md`
    );
    if (rawReadme) {
      readmeExcerpt = sanitizeRepoText(rawReadme, 4500);
    }
  }

  const filesToInspect = REPRESENTATIVE_FILES[project.slug] ?? [];
  const codeExcerpts: CodeExcerpt[] = [];

  for (const fileSpec of filesToInspect) {
    const rawUrl = `https://raw.githubusercontent.com/${project.owner}/${project.repo}/${branch}/${encodeURIComponent(fileSpec.path).replace(/%2F/g, "/")}`;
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
    slug: project.slug,
    owner: project.owner,
    repo: project.repo,
    fullName: repoMeta?.full_name ?? existing?.fullName ?? `${project.owner}/${project.repo}`,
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
    pushedAt: repoMeta?.pushed_at ?? existing?.pushedAt ?? `${project.lastUpdated}T00:00:00Z`,
    updatedAt: repoMeta?.updated_at ?? existing?.updatedAt ?? `${project.lastUpdated}T00:00:00Z`,
    commitSha: commitsRes.data?.[0]?.sha ?? existing?.commitSha ?? null,
    languages:
      langRes.data && Object.keys(langRes.data).length > 0
        ? langRes.data
        : existing?.languages && Object.keys(existing.languages).length > 0
          ? existing.languages
          : baseline?.languages ?? {},
    readmeExcerpt,
    contributors,
    codeExcerpts:
      codeExcerpts.length > 0 ? codeExcerpts : existing?.codeExcerpts ?? [],
  };

  return { snapshot, usedRestApi: Boolean(repoMeta) };
}

export async function syncAllAllowlistedRepos(
  existing?: GitHubSnapshotBundle | null
): Promise<GitHubSnapshotBundle> {
  const repos: Record<string, GitHubRepoSnapshot> = {
    ...(existing?.repos ?? {}),
  };

  let restApiCount = 0;
  for (const project of PROJECTS_ALLOWLIST) {
    const { snapshot, usedRestApi } = await fetchRepoSnapshot(
      project,
      existing?.repos?.[project.slug]
    );
    if (snapshot) {
      repos[project.slug] = snapshot;
    }
    if (usedRestApi) {
      restApiCount += 1;
    }
  }

  return {
    syncedAt: new Date().toISOString(),
    source: restApiCount === PROJECTS_ALLOWLIST.length ? "github-api" : "fallback",
    repos,
  };
}
