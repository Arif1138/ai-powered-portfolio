import {
  PROJECT_SLUG_TO_LAB_DEMO,
  TECHNICAL_DNA_CLUSTERS,
} from "../../config/technical-dna-graph";
import { getAllApprovedProjects } from "../github/catalog";
import { getVerifiedGitHubSnapshot } from "../github/snapshot";
import type { GitHubSnapshotBundle } from "../github/types";
import type { AtlasCategoryId, AtlasProjectRecord } from "./atlas-shared";

export * from "./atlas-shared";

const CONCEPT_MATCH_RULES: readonly { id: string; pattern: RegExp }[] = [
  { id: "binary-search-tree", pattern: /\bbinary[-_\s]*search[-_\s]*tree\b|\bbst\b/i },
  { id: "circular-queue", pattern: /\bcircular[-_\s]*queue\b|\bfifo\b.*\bqueue\b/i },
  { id: "queue", pattern: /\bqueues?\b/i },
  { id: "stack", pattern: /\bstacks?\b|\blifo\b/i },
  { id: "linked-list", pattern: /\blinked[-_\s]*lists?\b/i },
  { id: "recursion", pattern: /\brecurs(?:ion|ive)\b|\bhanoi\b/i },
  { id: "backtracking", pattern: /\bbacktracking\b|\bn[-_\s]*queens\b/i },
  { id: "time-complexity", pattern: /\basymptotic\b|\btime[-_\s]*complexity\b|\bbig[-_\s]*o\b/i },
  { id: "oop", pattern: /\boop\b|\binheritance\b|\bencapsulation\b|\bobject[-_\s]*oriented\b/i },
  { id: "polymorphism", pattern: /\bpolymorphism\b|\binterfaces?\b/i },
  { id: "cellular-automata", pattern: /\bcellular[-_\s]*automat|\bconway\b|\bgame[-_\s]*of[-_\s]*life\b/i },
  { id: "differential-equations", pattern: /\blotka[-_\s]*volterra\b|\brunge[-_\s]*kutta\b|\brk4\b|\beuler\b|\bdifferential[-_\s]*equation|\bnumerical[-_\s]*method/i },
  { id: "machine-learning", pattern: /\bscikit[-_\s]*learn\b|\brandom[-_\s]*forest\b|\blogistic[-_\s]*regression\b|\bregression\b|\bclassification\b|\bmachine[-_\s]*learning\b/i },
  { id: "rag-ai", pattern: /\brag\b|\bpgvector\b|\bgemini\b|\bopenai\b|\bembeddings?\b/i },
  { id: "backend", pattern: /\bsqlite\b|\bsql\b|\bsupabase\b|\bpostgresql\b|\bnext\.?js\b|\brest\s+api\b/i },
  { id: "simulation", pattern: /\bsimulation\b|\bjavafx\b|\bwindows[-_\s]*console\b|\bgame[-_\s]*loop\b/i },
];

function normalizeVerifiedToolLabel(raw: string, languageSet: Set<string>): string | null {
  const clean = raw.trim();
  if (!clean) return null;
  if (languageSet.has(clean.toLowerCase())) return null;
  return clean;
}

function deriveVerifiedConcepts(
  slug: string,
  combinedEvidenceText: string
): string[] {
  const concepts = new Set<string>();

  for (const cluster of TECHNICAL_DNA_CLUSTERS) {
    if (!cluster.projectSlugs.includes(slug)) continue;
    if (cluster.id === "data-structures") concepts.add("data-structures");
    if (cluster.id === "algorithms") concepts.add("algorithms");
    if (cluster.id === "oop") concepts.add("oop");
    if (cluster.id === "machine-learning") concepts.add("machine-learning");
    if (cluster.id === "artificial-intelligence") concepts.add("rag-ai");
    if (cluster.id === "mathematical-modeling") concepts.add("differential-equations");
    if (cluster.id === "backend-development") concepts.add("backend");
  }

  for (const rule of CONCEPT_MATCH_RULES) {
    if (rule.pattern.test(combinedEvidenceText)) {
      concepts.add(rule.id);
    }
  }

  if (
    concepts.has("binary-search-tree") ||
    concepts.has("circular-queue") ||
    concepts.has("queue") ||
    concepts.has("stack") ||
    concepts.has("linked-list")
  ) {
    concepts.add("data-structures");
  }
  if (
    concepts.has("recursion") ||
    concepts.has("backtracking") ||
    concepts.has("time-complexity")
  ) {
    concepts.add("algorithms");
  }

  return [...concepts];
}

function deriveVerifiedCategories(
  languages: readonly string[],
  concepts: readonly string[],
  slug: string
): AtlasCategoryId[] {
  const categories = new Set<AtlasCategoryId>();
  const conceptSet = new Set(concepts);
  const langSet = new Set(languages.map((l) => l.toLowerCase()));

  if (conceptSet.has("data-structures") || conceptSet.has("algorithms")) {
    categories.add("data-structures-algorithms");
  }
  if (
    conceptSet.has("oop") ||
    conceptSet.has("polymorphism") ||
    conceptSet.has("simulation") ||
    slug === "ghost-hunter"
  ) {
    categories.add("oop-systems");
  }
  if (
    conceptSet.has("machine-learning") ||
    conceptSet.has("rag-ai") ||
    langSet.has("jupyter notebook")
  ) {
    categories.add("ai-ml-data");
  }
  if (
    conceptSet.has("differential-equations") ||
    conceptSet.has("cellular-automata")
  ) {
    categories.add("math-modeling");
  }
  if (
    conceptSet.has("backend") ||
    langSet.has("typescript") ||
    langSet.has("plpgsql")
  ) {
    categories.add("fullstack-backend");
  }

  if (categories.size === 0) {
    if (langSet.has("java")) categories.add("oop-systems");
    else if (langSet.has("c") || langSet.has("c++")) {
      categories.add("data-structures-algorithms");
    } else if (langSet.has("python")) categories.add("ai-ml-data");
    else if (langSet.has("typescript") || langSet.has("javascript")) {
      categories.add("fullstack-backend");
    }
  }

  return [...categories];
}

export function parseUtcYearOrNull(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00.000Z` : iso;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getUTCFullYear();
  return year > 1970 && year < 2100 ? year : null;
}

/**
 * Builds the single unified verified Atlas dataset from the curated allowlist,
 * auto-discovered snapshot entries, Technical DNA graph clusters, and Lab registry.
 */
export function buildAtlasProjects(
  bundleOverride?: GitHubSnapshotBundle
): AtlasProjectRecord[] {
  const bundle = bundleOverride ?? getVerifiedGitHubSnapshot();
  const projects = getAllApprovedProjects(bundle);

  return projects.map((project) => {
    const snap = bundle.repos[project.slug];
    const validEntries = Object.entries(snap?.languages ?? {}).filter(
      ([, bytes]) => typeof bytes === "number" && Number.isFinite(bytes) && bytes > 0
    );

    const sortedLangs =
      validEntries.length > 0
        ? [...validEntries].sort((a, b) => b[1] - a[1]).map(([name]) => name)
        : [...project.verifiedLanguages];
    const totalBytes = validEntries.reduce((sum, [, bytes]) => sum + bytes, 0);

    const languageSetLower = new Set(sortedLangs.map((l) => l.toLowerCase()));
    const topics = [
      ...new Set(
        (snap?.topics ?? []).filter(
          (t): t is string => typeof t === "string" && t.trim().length > 0
        )
      ),
    ];

    const dedupTools = new Map<string, string>();
    for (const rawTool of project.verifiedTools) {
      const normalized = normalizeVerifiedToolLabel(rawTool, languageSetLower);
      if (normalized && !dedupTools.has(normalized.toLowerCase())) {
        dedupTools.set(normalized.toLowerCase(), normalized);
      }
    }
    const tools = [...dedupTools.values()];

    const evidenceText = [
      project.title.en,
      project.repo,
      ...project.verifiedTools,
      ...project.algorithmsAndStructures,
      ...topics,
    ].join(" ");

    const concepts = deriveVerifiedConcepts(project.slug, evidenceText);
    const categories = deriveVerifiedCategories(sortedLangs, concepts, project.slug);
    const createdAt = snap?.createdAt ?? null;
    const createdYear = parseUtcYearOrNull(createdAt);

    return {
      slug: project.slug,
      title: project.title,
      subtitle: project.subtitle,
      summary: project.summary,
      problemStatement: project.problemStatement,
      architectureSummary: project.architectureSummary,
      owner: snap?.owner ?? project.owner,
      repo: snap?.repo ?? project.repo,
      fullName: snap?.fullName ?? `${project.owner}/${project.repo}`,
      ownership: project.ownership === "team" ? "team" : "owned",
      teamSize: project.teamSize,
      tier: project.tier,
      languages: sortedLangs,
      primaryLanguage: sortedLangs[0] ?? "Unknown",
      languageBytes: Object.fromEntries(validEntries),
      totalBytes,
      tools,
      algorithmsAndStructures: project.algorithmsAndStructures,
      topics,
      concepts,
      categories,
      stargazersCount: snap?.stargazersCount ?? 0,
      forksCount: snap?.forksCount ?? 0,
      createdAt,
      createdYear,
      pushedAt: snap?.pushedAt ?? `${project.lastUpdated}T00:00:00Z`,
      updatedAt: snap?.updatedAt ?? `${project.lastUpdated}T00:00:00Z`,
      htmlUrl: snap?.htmlUrl ?? project.repoUrl,
      demoId: PROJECT_SLUG_TO_LAB_DEMO[project.slug] ?? null,
      discoveredAutomatically: Boolean(
        project.autoDiscovered || snap?.discoveredAutomatically
      ),
      evidenceMedia: project.evidenceMedia,
      sourceReferences: project.sourceReferences,
    };
  });
}
