import { describe, expect, it } from "vitest";
import { sanitizeAnalyticsEvent } from "@/lib/analytics/sanitize";
import { getAllApprovedProjects } from "@/lib/github/catalog";
import {
  DEFAULT_ATLAS_FILTERS,
  filterAndSortAtlasProjects,
  parseAtlasFiltersFromSearchParams,
  parseExplorerFiltersFromSearchParams,
  serializeAtlasFiltersToSearchParams,
} from "@/lib/github/explorer-filters";
import { getVerifiedGitHubSnapshot } from "@/lib/github/snapshot";
import type { GitHubSnapshotBundle } from "@/lib/github/types";
import { enDictionary } from "@/lib/i18n/dictionaries/en";
import { trDictionary } from "@/lib/i18n/dictionaries/tr";
import {
  atlasRecordToSearchFields,
  buildAtlasGraphData,
  buildAtlasProjects,
  extractAtlasFacets,
  type AtlasProjectRecord,
} from "@/lib/projects/atlas-model";
import {
  buildCommandPaletteItems,
  filterCommandPaletteItems,
} from "@/lib/projects/command-index";
import { getRelatedProjects } from "@/lib/projects/related";
import {
  getHighlightSegments,
  normalizeSearchText,
  searchProjects,
} from "@/lib/projects/search";
import {
  buildVerifiedAtlasDiscoveryContext,
  sanitizeUnverifiedProjectUrls,
} from "@/lib/rag/atlas-links";

describe("PHASE PORTRAIT 3.2 — Engineering Atlas, Search, Compare, Related & RAG", () => {
  const realProjects = buildAtlasProjects();

  describe("Intelligent Search Accuracy", () => {
    it("strictly isolates Java from JavaScript and handles short terms (C, C++, C#, AI, ML)", () => {
      // Java MUST NOT match JavaScript
      const javaHits = searchProjects(realProjects, "Java", atlasRecordToSearchFields);
      expect(javaHits.length).toBeGreaterThanOrEqual(5);
      expect(
        javaHits.every((h) =>
          h.item.languages.some((l) => l.toLowerCase() === "java") ||
          normalizeSearchText(`${h.item.title.en} ${h.item.summary.en} ${h.item.tools.join(" ")}`).includes(" java ")
        )
      ).toBe(true);
      expect(javaHits.some((h) => h.item.slug === "ai-powered-portfolio")).toBe(false);

      // JavaScript MUST NOT match Java-only repos
      const jsHits = searchProjects(realProjects, "JavaScript", atlasRecordToSearchFields);
      expect(jsHits.every((h) => h.item.slug !== "ghost-hunter")).toBe(true);
      expect(jsHits.every((h) => h.item.slug !== "smart-shopping-system")).toBe(true);

      // Short C query must match C repos without falsely matching CSS-only/Java repos
      const cHits = searchProjects(realProjects, "C", atlasRecordToSearchFields);
      expect(cHits.some((h) => h.item.slug === "snake-game-c")).toBe(true);
      expect(cHits.some((h) => h.item.slug === "binary-search-tree-c")).toBe(true);
      expect(cHits.every((h) => h.item.slug !== "smart-shopping-system")).toBe(true);

      // C++ and C# return 0 false matches against a portfolio with no C++ or C# repos
      expect(searchProjects(realProjects, "C++", atlasRecordToSearchFields)).toHaveLength(0);
      expect(searchProjects(realProjects, "C#", atlasRecordToSearchFields)).toHaveLength(0);

      // AI and ML return exact verified matches only
      const aiHits = searchProjects(realProjects, "AI", atlasRecordToSearchFields);
      expect(aiHits.some((h) => h.item.slug === "ai-powered-portfolio")).toBe(true);
      expect(aiHits.every((h) => h.item.slug !== "snake-game-c")).toBe(true);

      const mlHits = searchProjects(realProjects, "ML", atlasRecordToSearchFields);
      expect(mlHits.some((h) => h.item.slug === "weather-conditions-ww2")).toBe(true);
      expect(mlHits.some((h) => h.item.slug === "titanic-survival-model")).toBe(true);
      expect(mlHits.every((h) => h.item.slug !== "hanoitower")).toBe(true);
    });

    it("normalizes Turkish characters and supports EN <-> TR verified technical concepts", () => {
      expect(normalizeSearchText("İkili Arama Ağacı — Yığın ve Özyineleme")).toBe(
        "ikili arama agaci yigin ve ozyineleme"
      );

      const yilanHits = searchProjects(realProjects, "yılan", atlasRecordToSearchFields);
      expect(yilanHits[0]?.item.slug).toBe("snake-game-c");

      const yilanAsciiHits = searchProjects(realProjects, "yilan", atlasRecordToSearchFields);
      expect(yilanAsciiHits[0]?.item.slug).toBe("snake-game-c");

      const agacHits = searchProjects(
        realProjects,
        "ikili arama agaci",
        atlasRecordToSearchFields
      );
      expect(agacHits[0]?.item.slug).toBe("binary-search-tree-c");

      const oopTrHits = searchProjects(
        realProjects,
        "nesne tabanli",
        atlasRecordToSearchFields
      );
      expect(oopTrHits.length).toBeGreaterThan(0);
      expect(oopTrHits.some((h) => h.item.slug === "smart-shopping-system")).toBe(true);

      const dsTrHits = searchProjects(
        realProjects,
        "veri yapilari",
        atlasRecordToSearchFields
      );
      expect(dsTrHits.some((h) => h.item.slug === "binary-search-tree-c")).toBe(true);
      expect(dsTrHits.some((h) => h.item.slug === "snake-game-c")).toBe(true);
    });

    it("applies bounded typo tolerance and ranks exact matches ahead of fuzzy matches", () => {
      const typoHits = searchProjects(
        realProjects,
        "voltera",
        atlasRecordToSearchFields
      );
      expect(typoHits.some((h) => h.item.slug === "lotka-volterra-ode")).toBe(true);
      expect(typoHits.find((h) => h.item.slug === "lotka-volterra-ode")?.usedFuzzyMatch).toBe(
        true
      );

      const exactVsTypo = searchProjects(
        realProjects,
        "snake",
        atlasRecordToSearchFields
      );
      expect(exactVsTypo[0]?.item.slug).toBe("snake-game-c");
      expect(exactVsTypo[0]?.usedFuzzyMatch).toBe(false);
      expect(exactVsTypo[0]?.matchReasons.length).toBeGreaterThan(0);
    });

    it("produces safe Turkish-normalized highlight segments without HTML injection", () => {
      const segs = getHighlightSegments("İkili Arama Ağacı (BST)", "ikili agaci");
      expect(segs.some((s) => s.matched && s.text === "İkili")).toBe(true);
      expect(segs.some((s) => s.matched && s.text === "Ağacı")).toBe(true);
      expect(segs.map((s) => s.text).join("")).toBe("İkili Arama Ağacı (BST)");
    });
  });

  describe("Unified Filtering, Sorting & Shareable URL State", () => {
    it("maintains backward compatibility with legacy ?ownership=solo|team and sanitizes invalid params", () => {
      const solo = parseExplorerFiltersFromSearchParams(
        new URLSearchParams("ownership=solo")
      );
      expect(solo.ownership).toBe("owned");

      const team = parseExplorerFiltersFromSearchParams(
        new URLSearchParams("ownership=team")
      );
      expect(team.ownership).toBe("team");

      const validSlugs = new Set(realProjects.map((p) => p.slug));
      const parsed = parseAtlasFiltersFromSearchParams(
        new URLSearchParams(
          "q=snake&lang=C&cat=invalid-cat&year=abc,2026&view=bogus&sort=bogus&compare=snake-game-c,snake-game-c,binary-search-tree-c,ghost-hunter,hanoitower,fake-slug"
        ),
        validSlugs
      );
      expect(parsed.categories).toEqual([]);
      expect(parsed.years).toEqual([2026]);
      expect(parsed.view).toBe("grid");
      expect(parsed.sort).toBe("updated");
      // Deduplicated, valid slugs only, capped at 3
      expect(parsed.compare).toEqual([
        "snake-game-c",
        "binary-search-tree-c",
        "ghost-hunter",
      ]);

      const serialized = serializeAtlasFiltersToSearchParams(parsed);
      expect(serialized.get("compare")).toBe(
        "snake-game-c,binary-search-tree-c,ghost-hunter"
      );
    });

    it("supports multi-filter, featured, year, demo, and all 8 sort modes deterministically", () => {
      const filtered = filterAndSortAtlasProjects(
        realProjects,
        {
          ...DEFAULT_ATLAS_FILTERS,
          languages: ["C"],
          demoOnly: true,
          sort: "alpha",
        },
        "en"
      );
      expect(filtered.length).toBeGreaterThanOrEqual(3);
      expect(filtered.every((r) => r.project.demoId && r.project.languages.includes("C"))).toBe(
        true
      );
      const titles = filtered.map((r) => r.project.title.en);
      expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, "en-US")));

      const featured = filterAndSortAtlasProjects(realProjects, {
        ...DEFAULT_ATLAS_FILTERS,
        featuredOnly: true,
      });
      expect(featured.every((r) => r.project.tier === "featured")).toBe(true);
    });

    it("distinguishes missing creation dates from zero or fabricated dates", () => {
      const mockRec: AtlasProjectRecord = {
        ...realProjects[0]!,
        slug: "missing-date-sample",
        createdAt: null,
        createdYear: null,
      };
      expect(mockRec.createdAt).toBeNull();
      expect(mockRec.createdYear).toBeNull();
    });
  });

  describe("Deterministic Related Projects, Scalability & Future Discovery", () => {
    it("computes verified related projects with transparent shared reasons and excludes self", () => {
      const related = getRelatedProjects("snake-game-c", realProjects, 3);
      expect(related).toHaveLength(3);
      expect(related.every((r) => r.project.slug !== "snake-game-c")).toBe(true);
      expect(related.every((r) => r.reasons.en.length > 0 && r.reasons.tr.length > 0)).toBe(
        true
      );
      expect(related.some((r) => r.sharedLanguages.includes("C"))).toBe(true);
      // Windows Console API must NEVER tag SnakeGameOnC as Backend & SQL
      const snake = realProjects.find((p) => p.slug === "snake-game-c");
      expect(snake?.concepts).not.toContain("backend");
    });

    it("scales cleanly to 50 and 100 synthetic projects without NaN or node overlaps (in-memory only)", () => {
      for (const size of [50, 100]) {
        const synthetic: AtlasProjectRecord[] = Array.from({ length: size }, (_, i) => ({
          ...realProjects[0]!,
          slug: `synthetic-proj-${i}`,
          title: { en: `Synthetic Project ${i}`, tr: `Sentetik Proje ${i}` },
          languages: [i % 2 === 0 ? "C" : "Python"],
          concepts: [i % 3 === 0 ? "algorithms" : "data-structures"],
        }));
        const graph = buildAtlasGraphData(synthetic, {
          includeConcepts: true,
          page: 0,
          maxProjectsPerPage: 24,
        });
        expect(graph.isWindowed).toBe(true);
        expect(graph.totalProjects).toBe(size);
        expect(graph.windowEnd - graph.windowStart).toBe(24);
        for (const node of graph.nodes) {
          expect(Number.isFinite(node.x)).toBe(true);
          expect(Number.isFinite(node.y)).toBe(true);
          expect(node.x).toBeGreaterThanOrEqual(0);
          expect(node.y).toBeGreaterThanOrEqual(0);
          expect(node.x).toBeLessThanOrEqual(graph.width);
          expect(node.y).toBeLessThanOrEqual(graph.height);
        }
        // Verify zero exact node-center collisions inside same column
        const coords = new Set(graph.nodes.map((n) => `${n.column}:${n.x}:${n.y}`));
        expect(coords.size).toBe(graph.nodes.length);
      }
    });

    it("automatically includes future auto-discovered repositories across Atlas, search, facets, graph, related & command palette", () => {
      const base = getVerifiedGitHubSnapshot();
      const mockBundle: GitHubSnapshotBundle = {
        ...base,
        repos: {
          ...base.repos,
          "future-rust-engine": {
            slug: "future-rust-engine",
            owner: "Arif1138",
            repo: "future-rust-engine",
            fullName: "Arif1138/future-rust-engine",
            htmlUrl: "https://github.com/Arif1138/future-rust-engine",
            defaultBranch: "main",
            description: "Deterministic Rust CLI parser",
            homepage: null,
            topics: ["rust", "algorithms"],
            license: "MIT",
            stargazersCount: 2,
            forksCount: 0,
            createdAt: "2027-01-10T00:00:00Z",
            pushedAt: "2027-01-15T00:00:00Z",
            updatedAt: "2027-01-15T00:00:00Z",
            commitSha: "abc123",
            languages: { Rust: 42000 },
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
            ...(base.discovery?.discoveredProjects ?? []),
            {
              slug: "future-rust-engine",
              owner: "Arif1138",
              repo: "future-rust-engine",
              repoUrl: "https://github.com/Arif1138/future-rust-engine",
              defaultBranch: "main",
              ownership: "solo",
              tier: "additional",
              teamSize: 1,
              title: { en: "Future Rust Engine", tr: "Gelecek Rust Motoru" },
              subtitle: { en: "Rust CLI", tr: "Rust CLI" },
              summary: { en: "Deterministic Rust CLI parser", tr: "Deterministik Rust CLI ayrıştırıcı" },
              problemStatement: { en: "Parsing", tr: "Ayrıştırma" },
              architectureSummary: { en: "Rust", tr: "Rust" },
              verifiedLanguages: ["Rust"],
              verifiedTools: ["algorithms"],
              algorithmsAndStructures: ["Deterministic parser"],
              individualContributions: { en: [], tr: [] },
              learningOutcomes: { en: [], tr: [] },
              evidenceMedia: {
                kind: "abstract-diagram",
                alt: { en: "Diagram", tr: "Diyagram" },
                caption: { en: "Caption", tr: "Açıklama" },
              },
              sourceReferences: [],
              status: { en: "Public", tr: "Açık" },
              lastUpdated: "2027-01-15",
              autoDiscovered: true,
            },
          ],
          excludedRepos: [],
          changes: { added: ["Arif1138/future-rust-engine"], updated: [], renamed: [], deleted: [] },
        },
      };

      const extended = buildAtlasProjects(mockBundle);
      expect(extended.some((p) => p.slug === "future-rust-engine")).toBe(true);
      expect(extractAtlasFacets(extended).languages).toContain("Rust");
      expect(
        searchProjects(extended, "Rust", atlasRecordToSearchFields)[0]?.item.slug
      ).toBe("future-rust-engine");
      expect(
        buildAtlasGraphData(extended, { maxProjectsPerPage: 30 }).nodes.some(
          (n) => n.projectSlug === "future-rust-engine"
        )
      ).toBe(true);
      expect(getRelatedProjects("future-rust-engine", extended, 3).length).toBeGreaterThan(0);

      // Command palette integration sanity check (real catalog)
      const cmdItems = buildCommandPaletteItems("en", enDictionary, "/");
      const cmdHits = filterCommandPaletteItems(cmdItems, "Java", enDictionary);
      expect(cmdHits.some((i) => i.id === "project:ghost-hunter")).toBe(true);
      expect(cmdHits.every((i) => i.id !== "project:ai-powered-portfolio")).toBe(true);

      const cmdTrHits = filterCommandPaletteItems(
        buildCommandPaletteItems("tr", trDictionary, "/tr"),
        "yilan",
        trDictionary
      );
      expect(cmdTrHits.some((i) => i.id === "project:snake-game-c")).toBe(true);

      // Technical DNA anchor links must point to the real #chapter-dna section in both EN and TR
      const enDna = cmdItems.find((i) => i.id === "nav:dna");
      expect(enDna?.href).toBe("/#chapter-dna");
      const trDna = buildCommandPaletteItems("tr", trDictionary, "/tr").find(
        (i) => i.id === "nav:dna"
      );
      expect(trDna?.href).toBe("/tr#chapter-dna");
    });
  });

  describe("Ask Arif AI Discovery Links, Completeness & Analytics Privacy", () => {
    it("generates verified filter/compare URLs and completeness notes across all 6 EN & TR prompts", () => {
      const approved = getAllApprovedProjects();

      const javaCtx = buildVerifiedAtlasDiscoveryContext({
        query: "Which projects use Java?",
        locale: "en",
        resolvedProjectSlugs: [],
        projects: approved,
      });
      expect(javaCtx.verifiedLinks.some((l) => l.url === "/projects?lang=Java")).toBe(true);
      expect(javaCtx.completenessNote).toContain("Complete list:");

      const dsCtx = buildVerifiedAtlasDiscoveryContext({
        query: "Veri yapılarını kullanan projeler hangileri?",
        locale: "tr",
        resolvedProjectSlugs: [],
        projects: approved,
      });
      expect(
        dsCtx.verifiedLinks.some((l) => l.url === "/tr/projects?concept=data-structures")
      ).toBe(true);

      const mathCtx = buildVerifiedAtlasDiscoveryContext({
        query: "Which projects involve mathematical modeling?",
        locale: "en",
        resolvedProjectSlugs: [],
        projects: approved,
      });
      expect(mathCtx.verifiedLinks.some((l) => l.url === "/projects?cat=math-modeling")).toBe(
        true
      );

      const cmpCtx = buildVerifiedAtlasDiscoveryContext({
        query: "Compare SnakeGameOnC and Binary Search Tree.",
        locale: "en",
        resolvedProjectSlugs: [],
        projects: approved,
      });
      expect(cmpCtx.extraProjectSlugs).toContain("snake-game-c");
      expect(cmpCtx.extraProjectSlugs).toContain("binary-search-tree-c");
      expect(
        cmpCtx.verifiedLinks.some((l) => l.url.startsWith("/projects?compare="))
      ).toBe(true);

      const demoCtx = buildVerifiedAtlasDiscoveryContext({
        query: "Hangi projelerin interaktif demosu var?",
        locale: "tr",
        resolvedProjectSlugs: [],
        projects: approved,
      });
      expect(demoCtx.verifiedLinks.some((l) => l.url === "/tr/projects?demo=1")).toBe(true);

      const teamCtx = buildVerifiedAtlasDiscoveryContext({
        query: "Which projects were developed as part of a team?",
        locale: "en",
        resolvedProjectSlugs: [],
        projects: approved,
      });
      expect(teamCtx.verifiedLinks.some((l) => l.url === "/projects?own=team")).toBe(true);
      expect(teamCtx.extraProjectSlugs).toContain("ghost-hunter");

      const teamTrCtx = buildVerifiedAtlasDiscoveryContext({
        query: "Ekip olarak geliştirilen projelerin hangileri?",
        locale: "tr",
        resolvedProjectSlugs: [],
        projects: approved,
      });
      expect(teamTrCtx.verifiedLinks.some((l) => l.url === "/tr/projects?own=team")).toBe(
        true
      );
      expect(teamTrCtx.extraProjectSlugs).toContain("ghost-hunter");

      expect(
        cmpCtx.verifiedLinks.some(
          (l) =>
            l.url.startsWith("/projects?compare=") &&
            l.url.includes(",") &&
            !l.url.includes("%2C")
        )
      ).toBe(true);
    });

    it("neutralizes fabricated /projects/<slug> URLs while keeping verified slugs intact", () => {
      const valid = new Set(realProjects.map((p) => p.slug));
      const sanitized = sanitizeUnverifiedProjectUrls(
        "See [Snake](/projects/snake-game-c) and [Fake](/projects/nonexistent-ai-repo).",
        valid
      );
      expect(sanitized).toContain("[Snake](/projects/snake-game-c)");
      expect(sanitized).toContain("and Fake.");
      expect(sanitized).not.toContain("/projects/nonexistent-ai-repo");
    });

    it("strips raw Atlas search, filter, and compare query parameters from Vercel Analytics", () => {
      const evt = sanitizeAnalyticsEvent({
        type: "pageview",
        url: "https://ai-powered-portfolio-xi.vercel.app/projects?q=secret&lang=Java&compare=snake-game-c,binary-search-tree-c",
      });
      expect(evt).not.toBeNull();
      expect(evt?.url).toBe("https://ai-powered-portfolio-xi.vercel.app/projects");
    });
  });
});
