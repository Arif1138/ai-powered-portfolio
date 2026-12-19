import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildEngineeringActivityModel,
  formatUtcDayLabel,
  parseUtcDate,
} from "@/lib/github/activity";
import {
  fetchPublicContributionCalendar,
  fetchPublicUserEvents,
  fetchPublicUserProfile,
  fetchPublicUserRepos,
} from "@/lib/github/client";
import {
  filterAndSortRepositories,
  parseExplorerFiltersFromSearchParams,
  serializeExplorerFiltersToSearchParams,
} from "@/lib/github/explorer-filters";
import type { GitHubSnapshotBundle } from "@/lib/github/types";
import { enDictionary } from "@/lib/i18n/dictionaries/en";
import { trDictionary } from "@/lib/i18n/dictionaries/tr";
import {
  buildApprovedKnowledgeDocuments,
  planIncrementalIngestion,
} from "@/lib/rag/documents";
import { getAllApprovedProjects } from "@/lib/github/catalog";
import { resolveConversationContext } from "@/lib/rag/conversation-context";
import { retrieveGroundedContext } from "@/lib/rag/retrieval";

describe("PHASE PORTRAIT 3.1 — Engineering Activity Pipeline, Dashboard Logic & RAG", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.GITHUB_ACTIVITY_TOKEN;
    delete process.env.GITHUB_TOKEN;
  });

  it("paginates public repos and filters out private repos", async () => {
    const page1 = Array.from({ length: 100 }, (_, i) => ({
      id: 1000 + i,
      name: `repo-${i}`,
      full_name: `Arif1138/repo-${i}`,
      owner: { login: "Arif1138" },
      html_url: `https://github.com/Arif1138/repo-${i}`,
      description: null,
      homepage: null,
      default_branch: "main",
      license: null,
      stargazers_count: 0,
      forks_count: 0,
      created_at: "2025-01-01T00:00:00Z",
      pushed_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
      private: i === 5, // must be stripped!
      fork: false,
    }));
    const page2 = [
      {
        id: 2000,
        name: "repo-final",
        full_name: "Arif1138/repo-final",
        owner: { login: "Arif1138" },
        html_url: "https://github.com/Arif1138/repo-final",
        description: null,
        homepage: null,
        default_branch: "main",
        license: null,
        stargazers_count: 2,
        forks_count: 1,
        created_at: "2026-02-01T00:00:00Z",
        pushed_at: "2026-03-01T00:00:00Z",
        updated_at: "2026-03-01T00:00:00Z",
        private: false,
        fork: false,
      },
    ];

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(page1), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(page2), { status: 200 })
      );

    const res = await fetchPublicUserRepos("Arif1138");
    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.repos).toHaveLength(100); // 99 public from page1 + 1 from page2
    expect(res.repos.some((r) => r.name === "repo-5")).toBe(false);
  });

  it("paginates public events, rejects private/malformed entries, and preserves stale snapshot on rate limit", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: "1",
              type: "PushEvent",
              public: true,
              created_at: "2026-12-10T10:00:00Z",
              actor: { login: "Arif1138" },
              repo: { name: "Arif1138/SnakeGameOnC" },
              payload: { size: 2, ref: "refs/heads/main" },
            },
            {
              id: "2",
              type: "PushEvent",
              public: false, // private event must be rejected!
              created_at: "2026-12-11T10:00:00Z",
              repo: { name: "Arif1138/secret" },
            },
            {
              id: "3",
              type: "InvalidEvent",
              public: true,
              created_at: "not-a-date",
              repo: { name: "Arif1138/broken" },
            },
          ]),
          { status: 200 }
        )
      );

    const events = await fetchPublicUserEvents("Arif1138");
    expect(events.status).toBe("available");
    expect(events.items).toHaveLength(1);
    expect(events.items[0]?.repoFullName).toBe("Arif1138/SnakeGameOnC");
    expect(events.items[0]?.isPublicVerified).toBe(true);

    // Rate-limit preserves previous snapshot marked stale
    vi.restoreAllMocks();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("rate limited", { status: 429 })
    );
    const staleEvents = await fetchPublicUserEvents("Arif1138", events);
    expect(staleEvents.status).toBe("available");
    expect(staleEvents.isStale).toBe(true);
    expect(staleEvents.items).toHaveLength(1);
  });

  it("handles GraphQL contribution calendar missing token, restricted privacy guard, and stale fallback", async () => {
    // Missing token -> unavailable (distinct from zero)
    const noToken = await fetchPublicContributionCalendar("Arif1138");
    expect(noToken.status).toBe("unavailable");
    expect(noToken.unavailableReason).toBe("missing-token");
    expect(noToken.totalContributions).toBeNull();

    // Privacy guard: restrictedContributionsCount > 0 MUST refuse to publish totals
    process.env.GITHUB_TOKEN = "mock-ephemeral-token";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            user: {
              contributionsCollection: {
                totalCommitContributions: 20,
                totalRepositoryContributions: 1,
                totalPullRequestContributions: 0,
                totalIssueContributions: 0,
                restrictedContributionsCount: 5,
                contributionCalendar: {
                  totalContributions: 26,
                  weeks: [
                    {
                      firstDay: "2026-12-13",
                      contributionDays: [
                        {
                          date: "2026-12-14",
                          contributionCount: 5,
                          contributionLevel: "SECOND_QUARTILE",
                        },
                      ],
                    },
                  ],
                },
              },
            },
          },
        }),
        { status: 200 }
      )
    );
    const restricted = await fetchPublicContributionCalendar("Arif1138");
    expect(restricted.status).toBe("unavailable");
    expect(restricted.unavailableReason).toBe("restricted-contributions-detected");
    expect(restricted.totalContributions).toBeNull();

    // Even when restrictedContributionsCount === 0, private repos inside commitContributionsByRepository MUST be blocked
    vi.restoreAllMocks();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            user: {
              contributionsCollection: {
                totalCommitContributions: 5,
                totalRepositoryContributions: 1,
                totalPullRequestContributions: 0,
                totalIssueContributions: 0,
                restrictedContributionsCount: 0,
                commitContributionsByRepository: [
                  { repository: { isPrivate: true } },
                ],
                contributionCalendar: {
                  totalContributions: 6,
                  weeks: [
                    {
                      firstDay: "2026-12-13",
                      contributionDays: [
                        {
                          date: "2026-12-14",
                          contributionCount: 6,
                          contributionLevel: "SECOND_QUARTILE",
                        },
                      ],
                    },
                  ],
                },
              },
            },
          },
        }),
        { status: 200 }
      )
    );
    const privateRepoLeak = await fetchPublicContributionCalendar("Arif1138");
    expect(privateRepoLeak.status).toBe("unavailable");
    expect(privateRepoLeak.unavailableReason).toBe("restricted-contributions-detected");
    expect(privateRepoLeak.totalContributions).toBeNull();

    // Valid response -> available
    vi.restoreAllMocks();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            user: {
              contributionsCollection: {
                totalCommitContributions: 3,
                totalRepositoryContributions: 1,
                totalPullRequestContributions: 0,
                totalIssueContributions: 0,
                restrictedContributionsCount: 0,
                contributionCalendar: {
                  totalContributions: 4,
                  weeks: [
                    {
                      firstDay: "2026-12-13",
                      contributionDays: [
                        {
                          date: "2026-12-14",
                          contributionCount: 4,
                          contributionLevel: "FIRST_QUARTILE",
                        },
                      ],
                    },
                  ],
                },
              },
            },
          },
        }),
        { status: 200 }
      )
    );
    const valid = await fetchPublicContributionCalendar("Arif1138");
    expect(valid.status).toBe("available");
    expect(valid.totalContributions).toBe(4);
    expect(valid.restrictedContributionsCount).toBe(0);

    // API outage preserves previous calendar marked stale
    vi.restoreAllMocks();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("server error", { status: 500 })
    );
    const staleCal = await fetchPublicContributionCalendar("Arif1138", valid);
    expect(staleCal.status).toBe("available");
    expect(staleCal.isStale).toBe(true);
    expect(staleCal.totalContributions).toBe(4);
  });

  it("handles public profile failure gracefully without conflating unavailable with zero", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("unavailable", { status: 503 })
    );
    const profile = await fetchPublicUserProfile("Arif1138");
    expect(profile.status).toBe("unavailable");
    expect(profile.publicRepos).toBeNull();
  });

  it("computes UTC dates accurately and separates owned vs team attribution + auto-discovered repos", () => {
    // UTC midnight date stays Dec 14 regardless of local timezone offset
    const parsed = parseUtcDate("2026-12-14");
    expect(parsed.toISOString()).toBe("2026-12-14T00:00:00.000Z");
    expect(formatUtcDayLabel("2026-12-14", "en")).toContain("2026");

    const mockBundle: GitHubSnapshotBundle = {
      syncedAt: "2026-12-19T12:00:00Z",
      source: "github-api",
      repos: {
        "ghost-hunter": {
          slug: "ghost-hunter",
          owner: "yakup-efe-akca",
          repo: "ghost-hunter-game",
          fullName: "yakup-efe-akca/ghost-hunter-game",
          htmlUrl: "https://github.com/yakup-efe-akca/ghost-hunter-game",
          defaultBranch: "main",
          description: null,
          homepage: null,
          topics: ["javafx"],
          license: null,
          stargazersCount: 1,
          forksCount: 0,
          createdAt: "2026-09-01T00:00:00Z",
          pushedAt: "2026-11-01T19:35:20Z",
          updatedAt: "2026-11-01T19:35:23Z",
          commitSha: "abc",
          languages: { Java: 60000, CSS: 0 }, // 0-byte language must be ignored
          readmeExcerpt: "",
          contributors: [],
          codeExcerpts: [],
        },
        "new-auto-tool": {
          slug: "new-auto-tool",
          owner: "Arif1138",
          repo: "new-auto-tool",
          fullName: "Arif1138/new-auto-tool",
          htmlUrl: "https://github.com/Arif1138/new-auto-tool",
          defaultBranch: "main",
          description: "Auto discovered Rust CLI",
          homepage: null,
          topics: ["rust", "cli"],
          license: "MIT",
          stargazersCount: 5,
          forksCount: 2,
          createdAt: "2026-12-18T10:00:00Z",
          pushedAt: "2026-12-19T09:00:00Z",
          updatedAt: "2026-12-19T09:00:00Z",
          commitSha: "def",
          languages: { Rust: 25000 },
          discoveredAutomatically: true,
          readmeExcerpt: "",
          contributors: [],
          codeExcerpts: [],
        },
      },
      discovery: {
        owner: "Arif1138",
        status: "ok",
        discoveredProjects: [
          {
            slug: "new-auto-tool",
            tier: "additional",
            ownership: "solo",
            teamSize: 1,
            owner: "Arif1138",
            repo: "new-auto-tool",
            repoUrl: "https://github.com/Arif1138/new-auto-tool",
            defaultBranch: "main",
            title: { en: "New Auto Tool", tr: "Yeni Otomatik Araç" },
            subtitle: { en: "CLI Tool", tr: "CLI Aracı" },
            summary: { en: "Auto discovered Rust CLI", tr: "Otomatik keşfedilen Rust CLI" },
            problemStatement: { en: "CLI", tr: "CLI" },
            architectureSummary: { en: "Rust", tr: "Rust" },
            verifiedLanguages: ["Rust"],
            verifiedTools: [],
            algorithmsAndStructures: [],
            individualContributions: { en: [], tr: [] },
            learningOutcomes: { en: [], tr: [] },
            evidenceMedia: {
              kind: "abstract-diagram",
              alt: { en: "Diagram", tr: "Diyagram" },
              caption: { en: "Caption", tr: "Açıklama" },
            },
            sourceReferences: [],
            status: { en: "Public", tr: "Açık" },
            lastUpdated: "2026-12-19",
            autoDiscovered: true,
          },
        ],
        excludedRepos: [],
        changes: { added: ["Arif1138/new-auto-tool"], updated: [], renamed: [], deleted: [] },
      },
      activity: {
        profile: {
          login: "Arif1138",
          htmlUrl: "https://github.com/Arif1138",
          publicRepos: 21,
          accountCreatedAt: "2023-06-03T04:42:37Z",
          status: "available",
          fetchedAt: "2026-12-19T12:00:00Z",
        },
        contributionCalendar: {
          status: "unavailable",
          unavailableReason: "missing-token",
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
        },
        recentPublicEvents: {
          status: "available",
          syncedAt: "2026-12-19T12:00:00Z",
          items: [
            {
              id: "ev-team",
              type: "PushEvent",
              actorLogin: "Arif1138",
              repoFullName: "yakup-efe-akca/ghost-hunter-game",
              repoUrl: "https://github.com/yakup-efe-akca/ghost-hunter-game",
              createdAt: "2026-11-01T19:35:20Z",
              isPublicVerified: true,
            },
          ],
        },
      },
    };

    const model = buildEngineeringActivityModel(mockBundle);
    expect(model.overview.publicGitHubRepoCount).toBe(21);
    expect(model.overview.portfolioProjectCount).toBeGreaterThan(0);
    expect(model.overview.teamProjectCount).toBe(1);
    expect(model.overview.publicContributions.status).toBe("unavailable");
    expect(model.overview.publicContributions.total).toBeNull();
    expect(model.languageDistribution.some((l) => l.language === "Rust")).toBe(true);
    const ghostItem = model.explorerItems.find((i) => i.slug === "ghost-hunter");
    expect(ghostItem?.languageBytes).not.toHaveProperty("CSS");
    expect(ghostItem?.languages).not.toContain("CSS");

    // Team repo event MUST be attributed as team-repo-activity, never personal
    const teamEvent = model.timeline.find((e) => e.id === "ev-ev-team");
    expect(teamEvent?.attribution).toBe("team-repo-activity");

    // Newly auto-discovered repo appears automatically in Explorer and Evolution
    expect(model.explorerItems.some((i) => i.slug === "new-auto-tool")).toBe(true);
    expect(model.evolution.some((e) => e.slug === "new-auto-tool")).toBe(true);
  });

  it("filters, sorts, and serializes RepositoryExplorer URL query state accurately", () => {
    const model = buildEngineeringActivityModel();
    const params = parseExplorerFiltersFromSearchParams(
      new URLSearchParams("q=snake&lang=C&own=owned&demo=1&sort=created-desc")
    );
    expect(params).toEqual({
      query: "snake",
      languages: ["C"],
      ownership: "owned",
      demoOnly: true,
      sort: "created-desc",
    });

    const filtered = filterAndSortRepositories(model.explorerItems, params);
    expect(filtered.some((i) => i.slug === "snake-game-c")).toBe(true);
    expect(filtered.every((i) => i.ownership === "owned" && Boolean(i.demoId))).toBe(true);

    const teamOnly = filterAndSortRepositories(model.explorerItems, {
      query: "",
      languages: [],
      ownership: "team",
      demoOnly: false,
      sort: "stars",
    });
    expect(teamOnly).toHaveLength(1);
    expect(teamOnly[0]?.slug).toBe("ghost-hunter");

    const serialized = serializeExplorerFiltersToSearchParams(params);
    expect(serialized.get("demo")).toBe("1");
    expect(serialized.get("lang")).toBe("C");
  });

  it("keeps EN and TR activityPage dictionary keys aligned and exposes activity:github-summary in RAG", async () => {
    expect(Object.keys(enDictionary.activityPage).sort()).toEqual(
      Object.keys(trDictionary.activityPage).sort()
    );
    expect(Object.keys(enDictionary.activityPage.explorer).sort()).toEqual(
      Object.keys(trDictionary.activityPage.explorer).sort()
    );

    const docs = buildApprovedKnowledgeDocuments();
    const activityDoc = docs.find((d) => d.sourceKey === "activity:github-summary");
    expect(activityDoc).toBeDefined();
    expect(activityDoc?.sourceType).toBe("readme");
    expect(activityDoc?.content).toContain("/activity");
    expect(activityDoc?.content).toContain("/tr/activity");
    expect(activityDoc?.content).toContain("restricted/private contributions = 0");
    expect(activityDoc?.content).toContain("NOT personal proficiency scores");

    // Incremental ingestion skips unchanged docs
    const existing = new Map(docs.map((d) => [d.sourceKey, d.contentHash]));
    const plan = planIncrementalIngestion(existing, docs);
    expect(plan.docsToUpsert).toHaveLength(0);
    expect(plan.staleKeys).toHaveLength(0);

    // Changing ONLY syncedAt timestamp must NOT change activity:github-summary contentHash
    const { getVerifiedGitHubSnapshot } = await import("@/lib/github/snapshot");
    const baseBundle = getVerifiedGitHubSnapshot();
    const driftedDocs = buildApprovedKnowledgeDocuments({
      ...baseBundle,
      syncedAt: "2099-01-01T00:00:00.000Z",
    });
    const driftedActivityDoc = driftedDocs.find((d) => d.sourceKey === "activity:github-summary");
    expect(driftedActivityDoc?.contentHash).toBe(activityDoc?.contentHash);

    // Local lexical RAG surfaces activity:github-summary for all 5 requested EN & TR queries
    const prevUrl = process.env.SUPABASE_URL;
    delete process.env.SUPABASE_URL;
    try {
      const queries = [
        "Arif'in portföyünde kaç proje var?",
        "Bunlardan kaçı kişisel, kaçı ekip projesi?",
        "GitHub depolarında hangi programlama dilleri kullanılıyor?",
        "En son güncellenen projeleri hangileri?",
        "GitHub katkı istatistiklerini nerede görebilirim?",
        "How many projects are in Arif's portfolio?",
        "How many of them are personal and how many are team projects?",
        "Which programming languages are used in his GitHub repositories?",
        "Which projects were most recently updated?",
        "Where can I see his GitHub contribution statistics?",
      ];
      for (const q of queries) {
        const res = await retrieveGroundedContext(q, 6);
        expect(
          res.chunks.some((c) => c.sourceKey === "activity:github-summary"),
          `Expected activity:github-summary for query: ${q}`
        ).toBe(true);
      }
    } finally {
      if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
    }
  });

  it("skips project-pronoun disambiguation for account-wide GitHub contribution queries after a multi-project turn", () => {
    const projects = getAllApprovedProjects();

    const trCtx = resolveConversationContext({
      locale: "tr",
      projects,
      messages: [
        { role: "user", content: "En son güncellenen projeleri hangileri?" },
        {
          role: "assistant",
          content:
            "En son güncellenen projeler: GhostHunter, SnakeGameOnC, Binary-Search-Tree-C ve Lotka-Volterra.",
        },
        {
          role: "user",
          content: "GitHub katkı istatistiklerini nerede görebilirim?",
        },
      ],
    });
    expect(trCtx.ambiguous).toBe(false);
    expect(trCtx.clarificationMessage).toBeNull();

    const enCtx = resolveConversationContext({
      locale: "en",
      projects,
      messages: [
        { role: "user", content: "Which projects were most recently updated?" },
        {
          role: "assistant",
          content:
            "Most recently updated projects: GhostHunter, SnakeGameOnC, Binary-Search-Tree-C, and Lotka-Volterra.",
        },
        {
          role: "user",
          content: "Where can I see his GitHub contribution statistics?",
        },
      ],
    });
    expect(enCtx.ambiguous).toBe(false);
    expect(enCtx.clarificationMessage).toBeNull();
  });
});
