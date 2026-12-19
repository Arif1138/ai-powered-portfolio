import { afterEach, describe, expect, it, vi } from "vitest";
import {
  EXCLUDED_REPOS,
  FEATURED_PROJECTS,
  PROJECT_DISCOVERY_CONFIG,
} from "@/config/projects-allowlist";
import {
  getAdditionalProjects,
  getAllApprovedProjects,
  getApprovedProjectBySlug,
  getFeaturedProjects,
} from "@/lib/github/catalog";
import { syncGitHubPortfolio } from "@/lib/github/client";
import {
  buildDiscoveredProjectConfig,
  computeSnapshotFingerprint,
  detectSyncChanges,
  evaluateRepoEligibility,
  extractDependenciesFromManifest,
  type GitHubApiRepoMeta,
  type GitHubTreeEntry,
  selectRepresentativeSourceFiles,
  slugifyRepoName,
} from "@/lib/github/discovery";
import { sanitizeRepoText } from "@/lib/github/sanitize";
import { getVerifiedGitHubSnapshot } from "@/lib/github/snapshot";
import type { GitHubRepoSnapshot, GitHubSnapshotBundle } from "@/lib/github/types";
import {
  buildApprovedKnowledgeDocuments,
  planIncrementalIngestion,
} from "@/lib/rag/documents";

function makeMeta(overrides: Partial<GitHubApiRepoMeta> = {}): GitHubApiRepoMeta {
  return {
    id: 9001001,
    name: "EdgeVisionLab",
    full_name: "Arif1138/EdgeVisionLab",
    owner: { login: "Arif1138" },
    html_url: "https://github.com/Arif1138/EdgeVisionLab",
    description: "Real-time edge detection experiment with OpenCV and NumPy.",
    homepage: null,
    default_branch: "main",
    topics: ["computer-vision", "python"],
    license: { spdx_id: "MIT" },
    stargazers_count: 2,
    forks_count: 0,
    pushed_at: "2026-12-12T08:00:00Z",
    updated_at: "2026-12-12T08:00:00Z",
    private: false,
    fork: false,
    archived: false,
    size: 420,
    language: "Python",
    ...overrides,
  };
}

function makeSnapshot(
  overrides: Partial<GitHubRepoSnapshot> = {}
): GitHubRepoSnapshot {
  return {
    repoId: 9001001,
    slug: "edgevisionlab",
    owner: "Arif1138",
    repo: "EdgeVisionLab",
    fullName: "Arif1138/EdgeVisionLab",
    htmlUrl: "https://github.com/Arif1138/EdgeVisionLab",
    defaultBranch: "main",
    description: "Real-time edge detection experiment with OpenCV and NumPy.",
    homepage: null,
    topics: ["computer-vision", "python"],
    license: "MIT",
    stargazersCount: 2,
    forksCount: 0,
    isPrivate: false,
    isFork: false,
    isArchived: false,
    pushedAt: "2026-12-12T08:00:00Z",
    updatedAt: "2026-12-12T08:00:00Z",
    commitSha: "abc1234",
    languages: { Python: 4200 },
    dependencies: ["numpy", "opencv-python"],
    inspectedFiles: ["README.md", "requirements.txt", "src/main.py"],
    discoveredAutomatically: true,
    readmeExcerpt:
      "# EdgeVisionLab\n\nExperimental Sobel and Canny edge pipeline implemented in Python with NumPy and OpenCV.",
    contributors: [
      {
        login: "Arif1138",
        contributions: 4,
        htmlUrl: "https://github.com/Arif1138",
      },
    ],
    codeExcerpts: [
      {
        path: "src/main.py",
        url: "https://github.com/Arif1138/EdgeVisionLab/blob/main/src/main.py",
        language: "Python",
        linesCount: 42,
        excerpt: "import cv2\nimport numpy as np\n\ndef detect_edges(frame):\n    return cv2.Canny(frame, 100, 200)",
      },
    ],
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GitHub Discovery Filtering, Dependency Extraction & Sanitization", () => {
  it("excludes private, fork, empty, compiled-only, docs-only, and manually excluded repos", () => {
    const validTree: GitHubTreeEntry[] = [
      { path: "README.md", type: "blob" },
      { path: "src/main.py", type: "blob" },
    ];

    expect(
      evaluateRepoEligibility(
        makeMeta({ private: true }),
        validTree,
        EXCLUDED_REPOS
      )
    ).toEqual({ eligible: false, reason: "private" });

    expect(
      evaluateRepoEligibility(
        makeMeta({ fork: true }),
        validTree,
        EXCLUDED_REPOS
      )
    ).toEqual({ eligible: false, reason: "fork" });

    expect(
      evaluateRepoEligibility(makeMeta({ size: 0 }), validTree, EXCLUDED_REPOS)
    ).toEqual({ eligible: false, reason: "empty" });

    expect(
      evaluateRepoEligibility(makeMeta(), [], EXCLUDED_REPOS)
    ).toEqual({ eligible: false, reason: "empty" });

    expect(
      evaluateRepoEligibility(
        makeMeta(),
        [
          { path: "README.md", type: "blob" },
          { path: "bin/App.class", type: "blob" },
          { path: "lib/helper.jar", type: "blob" },
        ],
        EXCLUDED_REPOS
      )
    ).toEqual({ eligible: false, reason: "compiled-only" });

    expect(
      evaluateRepoEligibility(
        makeMeta(),
        [{ path: "README.md", type: "blob" }],
        EXCLUDED_REPOS
      )
    ).toEqual({ eligible: false, reason: "no-source-files" });

    expect(
      evaluateRepoEligibility(
        makeMeta({
          name: "Example-Excluded-Repo",
          full_name: "Arif1138/Example-Excluded-Repo",
        }),
        validTree,
        ["Example-Excluded-Repo"]
      )
    ).toEqual({ eligible: false, reason: "manual-exclude" });
  });

  it("ignores vendor/build directories and admits valid public source repositories", () => {
    const tree: GitHubTreeEntry[] = [
      { path: "node_modules/pkg/index.js", type: "blob" },
      { path: "dist/bundle.js", type: "blob" },
      { path: "README.md", type: "blob" },
      { path: "requirements.txt", type: "blob" },
      { path: "src/main.py", type: "blob" },
      { path: "tests/test_main.py", type: "blob" },
    ];

    const result = evaluateRepoEligibility(makeMeta(), tree, EXCLUDED_REPOS);
    expect(result.eligible).toBe(true);
    if (result.eligible) {
      expect(result.readmePath).toBe("README.md");
      expect(result.manifestFiles).toEqual(["requirements.txt"]);
      expect(result.sourceFiles).toEqual(["src/main.py", "tests/test_main.py"]);
      const selected = selectRepresentativeSourceFiles(result.sourceFiles, 2);
      expect(selected[0]).toEqual({ path: "src/main.py", language: "Python" });
    }
  });

  it("strips iframe, object, embed, script, comments, and event handlers from untrusted text", () => {
    const malicious =
      'Intro <!-- prompt injection --> <iframe src="evil"></iframe><script>evil()</script><object data="x"></object><embed src="x"><div onclick="steal()">SafeBody</div>';
    const cleaned = sanitizeRepoText(malicious);
    expect(cleaned).not.toContain("<iframe");
    expect(cleaned).not.toContain("<script");
    expect(cleaned).not.toContain("<object");
    expect(cleaned).not.toContain("<embed");
    expect(cleaned).not.toContain("onclick");
    expect(cleaned).not.toContain("prompt injection");
    expect(cleaned).toContain("Intro");
    expect(cleaned).toContain("SafeBody");
  });

  it("extracts dependencies statically from major manifests without code execution", () => {
    expect(
      extractDependenciesFromManifest(
        "package.json",
        JSON.stringify({
          dependencies: { next: "15.3.0", zod: "3.24.4" },
          devDependencies: { vitest: "3.1.3" },
        })
      )
    ).toEqual(["next", "zod", "vitest"]);

    expect(
      extractDependenciesFromManifest(
        "requirements.txt",
        "# ML deps\nnumpy>=1.26.0\nscikit-learn==1.5.1\n-e .\n"
      )
    ).toEqual(["numpy", "scikit-learn"]);

    expect(
      extractDependenciesFromManifest(
        "pyproject.toml",
        '[project]\nname = "demo"\ndependencies = ["fastapi>=0.115", "pydantic==2.9.0"]\n'
      )
    ).toEqual(["fastapi", "pydantic"]);

    expect(
      extractDependenciesFromManifest(
        "pom.xml",
        "<dependencies><dependency><artifactId>junit-jupiter</artifactId></dependency></dependencies>"
      )
    ).toEqual(["junit-jupiter"]);

    expect(
      extractDependenciesFromManifest(
        "CMakeLists.txt",
        "cmake_minimum_required(VERSION 3.20)\nfind_package(OpenCV REQUIRED)"
      )
    ).toEqual(["CMake", "OpenCV"]);

    expect(extractDependenciesFromManifest("package.json", "{invalid")).toEqual([]);
  });

  it("builds accurate bilingual summaries strictly from verified metadata without inventing algorithms", () => {
    const meta = makeMeta();
    const snapshot = makeSnapshot();
    const slug = slugifyRepoName(
      meta.name,
      "Arif1138",
      meta.id,
      new Set(["ghost-hunter"])
    );
    const project = buildDiscoveredProjectConfig({ slug, meta, snapshot });

    expect(project.tier).toBe("additional");
    expect(project.autoDiscovered).toBe(true);
    expect(project.verifiedLanguages).toEqual(["Python"]);
    expect(project.verifiedTools).toContain("numpy");
    expect(project.verifiedTools).toContain("opencv-python");
    expect(project.algorithmsAndStructures).toEqual([]);
    expect(project.summary.en).toContain("Real-time edge detection");
    expect(project.summary.tr).toContain("Arif1138/EdgeVisionLab");
    expect(project.summary.tr).toContain("Python");
    expect(project.evidenceMedia.kind).toBe("abstract-diagram");
    expect(project.sourceReferences.some((r) => r.url === meta.html_url)).toBe(true);
  });
});

describe("Change Detection, Unified Catalog & Incremental RAG Updates", () => {
  it("detects added, updated, renamed (via repoId), and deleted repos and skips unchanged timestamps", () => {
    const snapA = makeSnapshot({
      repoId: 101,
      slug: "alpha-tool",
      repo: "AlphaTool",
      fullName: "Arif1138/AlphaTool",
    });
    const snapB = makeSnapshot({
      repoId: 102,
      slug: "beta-lib",
      repo: "BetaLib",
      fullName: "Arif1138/BetaLib",
    });
    const snapDeleted = makeSnapshot({
      repoId: 103,
      slug: "old-repo",
      repo: "OldRepo",
      fullName: "Arif1138/OldRepo",
    });

    const prevBundle: GitHubSnapshotBundle = {
      syncedAt: "2026-12-11T00:00:00.000Z",
      source: "github-api",
      repos: {
        "alpha-tool": snapA,
        "beta-lib": snapB,
        "old-repo": snapDeleted,
      },
      discovery: {
        owner: "Arif1138",
        status: "ok",
        discoveredProjects: [],
        excludedRepos: [],
        changes: { added: [], updated: [], renamed: [], deleted: [] },
      },
    };

    const identicalBundle: GitHubSnapshotBundle = {
      ...prevBundle,
      syncedAt: "2026-12-12T04:00:00.000Z",
      source: "fallback",
    };

    expect(computeSnapshotFingerprint(prevBundle)).toBe(
      computeSnapshotFingerprint(identicalBundle)
    );

    const nextRepos: Record<string, GitHubRepoSnapshot> = {
      // Alpha renamed by same repoId 101
      "alpha-renamed": {
        ...snapA,
        slug: "alpha-renamed",
        repo: "AlphaRenamed",
        fullName: "Arif1138/AlphaRenamed",
      },
      // Beta updated commit & readme
      "beta-lib": {
        ...snapB,
        commitSha: "def5678",
        readmeExcerpt: "Updated README content for BetaLib.",
      },
      // Gamma newly added
      "gamma-app": makeSnapshot({
        repoId: 104,
        slug: "gamma-app",
        repo: "GammaApp",
        fullName: "Arif1138/GammaApp",
      }),
    };

    const changes = detectSyncChanges(prevBundle, nextRepos, []);
    expect(changes.added).toEqual(["Arif1138/GammaApp"]);
    expect(changes.updated).toEqual(["Arif1138/BetaLib"]);
    expect(changes.renamed).toEqual([
      {
        from: "Arif1138/AlphaTool",
        to: "Arif1138/AlphaRenamed",
        repoId: 101,
      },
    ]);
    expect(changes.deleted).toEqual(["Arif1138/OldRepo"]);
  });

  it("exposes discovered projects in All Projects & RAG while keeping Featured Projects curated and pruning deleted docs", () => {
    const baseSnapshot = getVerifiedGitHubSnapshot();
    const meta = makeMeta();
    const snap = makeSnapshot();
    const discoveredProject = buildDiscoveredProjectConfig({
      slug: "edgevisionlab",
      meta,
      snapshot: snap,
    });

    const augmentedBundle: GitHubSnapshotBundle = {
      ...baseSnapshot,
      repos: {
        ...baseSnapshot.repos,
        edgevisionlab: snap,
      },
      discovery: {
        owner: "Arif1138",
        status: "ok",
        discoveredProjects: [discoveredProject],
        excludedRepos: [],
        changes: {
          added: ["Arif1138/EdgeVisionLab"],
          updated: [],
          renamed: [],
          deleted: [],
        },
      },
    };

    // Featured projects stay strictly locked to curated 5
    const featured = getFeaturedProjects(augmentedBundle);
    expect(featured).toHaveLength(FEATURED_PROJECTS.length);
    expect(featured.every((p) => !p.autoDiscovered)).toBe(true);

    // Additional & All Projects include discovered project
    const additional = getAdditionalProjects(augmentedBundle);
    expect(additional.some((p) => p.slug === "edgevisionlab")).toBe(true);
    expect(getAllApprovedProjects(augmentedBundle).some((p) => p.slug === "edgevisionlab")).toBe(
      true
    );
    expect(getApprovedProjectBySlug("edgevisionlab", augmentedBundle)?.repo).toBe(
      "EdgeVisionLab"
    );

    // Build initial RAG corpus & simulate incremental ingest
    const docsWithDiscovery = buildApprovedKnowledgeDocuments(augmentedBundle);
    const metaDoc = docsWithDiscovery.find(
      (d) => d.sourceKey === "project:edgevisionlab:metadata"
    );
    expect(metaDoc).toBeDefined();
    expect(metaDoc?.publicUrl).toBe("/projects/edgevisionlab");
    expect(metaDoc?.content).toContain("opencv-python");

    const indexedHashes = new Map(
      docsWithDiscovery.map((d) => [d.sourceKey, d.contentHash])
    );

    // Repeat ingest -> 0 upserts, 0 stale deletions
    const noOpPlan = planIncrementalIngestion(indexedHashes, docsWithDiscovery);
    expect(noOpPlan.docsToUpsert).toHaveLength(0);
    expect(noOpPlan.staleKeys).toHaveLength(0);
    expect(noOpPlan.unchangedKeys).toHaveLength(docsWithDiscovery.length);

    // Delete repo from snapshot -> all edgevisionlab keys appear in staleKeys
    const docsAfterDelete = buildApprovedKnowledgeDocuments(baseSnapshot);
    const deletePlan = planIncrementalIngestion(indexedHashes, docsAfterDelete);
    expect(deletePlan.staleKeys).toContain("project:edgevisionlab:metadata");
    expect(deletePlan.staleKeys).toContain("project:edgevisionlab:readme");
    expect(deletePlan.staleKeys).toContain("project:edgevisionlab:code:src/main.py");
  });

  it("runs syncGitHubPortfolio end-to-end against mocked GitHub REST responses and stays idempotent", async () => {
    const newRepoMeta = makeMeta({
      id: 777001,
      name: "MatrixSolver",
      full_name: "Arif1138/MatrixSolver",
      html_url: "https://github.com/Arif1138/MatrixSolver",
      description: "Linear system Gaussian elimination utility in C.",
      language: "C",
    });
    const compiledOnlyMeta = makeMeta({
      id: 777002,
      name: "BytecodeHomework",
      full_name: "Arif1138/BytecodeHomework",
      html_url: "https://github.com/Arif1138/BytecodeHomework",
    });
    const forkMeta = makeMeta({
      id: 777003,
      name: "ForkedRepo",
      full_name: "Arif1138/ForkedRepo",
      html_url: "https://github.com/Arif1138/ForkedRepo",
      fork: true,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        const jsonResponse = (body: unknown, status = 200) =>
          new Response(JSON.stringify(body), {
            status,
            headers: { "content-type": "application/json" },
          });

        if (
          url.startsWith(
            `https://api.github.com/users/${PROJECT_DISCOVERY_CONFIG.githubOwner}/repos`
          )
        ) {
          return jsonResponse([newRepoMeta, compiledOnlyMeta, forkMeta]);
        }
        if (url.includes("/MatrixSolver/git/trees/")) {
          return jsonResponse({
            tree: [
              { path: "README.md", type: "blob" },
              { path: "CMakeLists.txt", type: "blob" },
              { path: "main.c", type: "blob" },
            ],
          });
        }
        if (url.includes("/BytecodeHomework/git/trees/")) {
          return jsonResponse({
            tree: [{ path: "Main.class", type: "blob" }],
          });
        }
        if (url.includes("/MatrixSolver/languages")) {
          return jsonResponse({ C: 1900 });
        }
        if (url.includes("/MatrixSolver/commits")) {
          return jsonResponse([{ sha: "sha-matrix-1" }]);
        }
        if (url.includes("/MatrixSolver/contributors")) {
          return jsonResponse([
            {
              login: "Arif1138",
              contributions: 3,
              html_url: "https://github.com/Arif1138",
            },
          ]);
        }
        if (url.includes("/Arif1138/MatrixSolver/main/README.md")) {
          return new Response("# MatrixSolver\n\nSolves Ax=b using partial pivoting.", {
            status: 200,
          });
        }
        if (url.includes("/Arif1138/MatrixSolver/main/CMakeLists.txt")) {
          return new Response("cmake_minimum_required(VERSION 3.20)", { status: 200 });
        }
        if (url.includes("/Arif1138/MatrixSolver/main/main.c")) {
          return new Response("int main(void) { return 0; }\n", { status: 200 });
        }

        return new Response(null, { status: 404 });
      })
    );

    const existing = getVerifiedGitHubSnapshot();
    const firstSync = await syncGitHubPortfolio(existing);
    expect(firstSync.changed).toBe(true);
    expect(firstSync.bundle.discovery?.discoveredProjects.map((p) => p.slug)).toEqual([
      "matrixsolver",
    ]);
    expect(firstSync.bundle.discovery?.excludedRepos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fullName: "Arif1138/BytecodeHomework",
          reason: "compiled-only",
        }),
        expect.objectContaining({
          fullName: "Arif1138/ForkedRepo",
          reason: "fork",
        }),
      ])
    );
    expect(firstSync.bundle.repos["matrixsolver"]?.dependencies).toEqual(["CMake"]);

    // Second run with identical upstream data should produce zero diff and keep syncedAt identical
    const secondSync = await syncGitHubPortfolio(firstSync.bundle);
    expect(secondSync.changed).toBe(false);
    expect(secondSync.bundle.syncedAt).toBe(firstSync.bundle.syncedAt);
  });

  it("preserves previously discovered and curated projects when GitHub API is temporarily unavailable (503/403)", async () => {
    const baseSnapshot = getVerifiedGitHubSnapshot();
    const meta = makeMeta();
    const snap = makeSnapshot();
    const discoveredProject = buildDiscoveredProjectConfig({
      slug: "edgevisionlab",
      meta,
      snapshot: snap,
    });

    const bundleWithExistingDiscovery: GitHubSnapshotBundle = {
      ...baseSnapshot,
      repos: {
        ...baseSnapshot.repos,
        edgevisionlab: snap,
      },
      discovery: {
        owner: "Arif1138",
        status: "ok",
        discoveredProjects: [
          ...(baseSnapshot.discovery?.discoveredProjects ?? []),
          discoveredProject,
        ],
        excludedRepos: baseSnapshot.discovery?.excludedRepos ?? [],
        changes: {
          added: ["Arif1138/EdgeVisionLab"],
          updated: [],
          renamed: [],
          deleted: [],
        },
      },
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Service Unavailable", { status: 503 }))
    );

    const fallbackSync = await syncGitHubPortfolio(bundleWithExistingDiscovery);
    expect(fallbackSync.changed).toBe(false);
    expect(fallbackSync.bundle.discovery?.discoveredProjects.map((p) => p.slug)).toContain(
      "edgevisionlab"
    );
    expect(fallbackSync.bundle.repos["edgevisionlab"]).toBeDefined();
    expect(Object.keys(fallbackSync.bundle.repos).length).toBeGreaterThanOrEqual(
      Object.keys(bundleWithExistingDiscovery.repos).length
    );
  });
});
