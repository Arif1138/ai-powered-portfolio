import type { ProjectEvidenceMedia } from "../../config/projects-allowlist";
import { LAB_DEMOS } from "../lab/registry";
import type { SearchableProjectFields } from "./search";

export type AtlasCategoryId =
  | "data-structures-algorithms"
  | "oop-systems"
  | "ai-ml-data"
  | "math-modeling"
  | "fullstack-backend";

export const ATLAS_CATEGORY_LABELS: Record<
  AtlasCategoryId,
  { en: string; tr: string }
> = {
  "data-structures-algorithms": {
    en: "Data Structures & Algorithms",
    tr: "Veri Yapıları ve Algoritmalar",
  },
  "oop-systems": {
    en: "OOP & Systems Simulation",
    tr: "OOP ve Sistem Simülasyonu",
  },
  "ai-ml-data": {
    en: "AI, ML & Data Science",
    tr: "Yapay Zekâ, ML ve Veri Bilimi",
  },
  "math-modeling": {
    en: "Mathematical Modeling",
    tr: "Matematiksel Modelleme",
  },
  "fullstack-backend": {
    en: "Full-Stack & Backend",
    tr: "Full-Stack ve Backend",
  },
};

export interface AtlasConceptDefinition {
  id: string;
  label: { en: string; tr: string };
}

export const ATLAS_CONCEPT_MAP: Record<string, AtlasConceptDefinition> = {
  "data-structures": {
    id: "data-structures",
    label: { en: "Data Structures", tr: "Veri Yapıları" },
  },
  algorithms: {
    id: "algorithms",
    label: { en: "Algorithms", tr: "Algoritmalar" },
  },
  "binary-search-tree": {
    id: "binary-search-tree",
    label: { en: "Binary Search Tree", tr: "İkili Arama Ağacı" },
  },
  "circular-queue": {
    id: "circular-queue",
    label: { en: "Circular Queue", tr: "Dairesel Kuyruk" },
  },
  queue: {
    id: "queue",
    label: { en: "Queues (FIFO)", tr: "Kuyruklar (FIFO)" },
  },
  stack: {
    id: "stack",
    label: { en: "Stacks (LIFO)", tr: "Yığınlar (LIFO)" },
  },
  "linked-list": {
    id: "linked-list",
    label: { en: "Linked Lists", tr: "Bağlı Listeler" },
  },
  recursion: {
    id: "recursion",
    label: { en: "Recursion", tr: "Özyineleme" },
  },
  backtracking: {
    id: "backtracking",
    label: { en: "Backtracking", tr: "Geri İzleme" },
  },
  "time-complexity": {
    id: "time-complexity",
    label: { en: "Asymptotic Analysis", tr: "Asimptotik Analiz" },
  },
  oop: {
    id: "oop",
    label: { en: "Object-Oriented Programming", tr: "Nesne Tabanlı Programlama" },
  },
  polymorphism: {
    id: "polymorphism",
    label: { en: "Polymorphism & Interfaces", tr: "Çok Biçimlilik ve Arayüzler" },
  },
  "cellular-automata": {
    id: "cellular-automata",
    label: { en: "Cellular Automata", tr: "Hücresel Otomat" },
  },
  "differential-equations": {
    id: "differential-equations",
    label: { en: "Differential Equations & RK4", tr: "Diferansiyel Denklemler ve RK4" },
  },
  "machine-learning": {
    id: "machine-learning",
    label: { en: "Machine Learning", tr: "Makine Öğrenmesi" },
  },
  "rag-ai": {
    id: "rag-ai",
    label: { en: "RAG & AI Engineering", tr: "RAG ve YZ Mühendisliği" },
  },
  backend: {
    id: "backend",
    label: { en: "Backend & SQL", tr: "Backend ve SQL" },
  },
  simulation: {
    id: "simulation",
    label: { en: "Interactive Simulation", tr: "Etkileşimli Simülasyon" },
  },
};

export interface AtlasProjectRecord {
  slug: string;
  title: { en: string; tr: string };
  subtitle: { en: string; tr: string };
  summary: { en: string; tr: string };
  problemStatement: { en: string; tr: string };
  architectureSummary: { en: string; tr: string };
  owner: string;
  repo: string;
  fullName: string;
  ownership: "owned" | "team";
  teamSize: number;
  tier: "featured" | "additional";
  languages: string[];
  primaryLanguage: string;
  languageBytes: Record<string, number>;
  totalBytes: number;
  tools: string[];
  algorithmsAndStructures: string[];
  topics: string[];
  concepts: string[];
  categories: AtlasCategoryId[];
  stargazersCount: number;
  forksCount: number;
  createdAt: string | null;
  createdYear: number | null;
  pushedAt: string;
  updatedAt: string;
  htmlUrl: string;
  demoId: string | null;
  discoveredAutomatically: boolean;
  evidenceMedia: ProjectEvidenceMedia;
  sourceReferences: { label: string; url: string }[];
}

export interface AtlasFacets {
  languages: string[];
  tools: string[];
  categories: AtlasCategoryId[];
  concepts: string[];
  years: number[];
}

const DEMO_BY_ID = new Map<string, (typeof LAB_DEMOS)[number]>(
  LAB_DEMOS.map((d) => [d.id, d])
);

export function atlasRecordToSearchFields(
  record: AtlasProjectRecord
): SearchableProjectFields {
  const demo = record.demoId ? DEMO_BY_ID.get(record.demoId) : undefined;
  return {
    slug: record.slug,
    titleEn: record.title.en,
    titleTr: record.title.tr,
    repo: record.repo,
    fullName: record.fullName,
    summaryEn: record.summary.en,
    summaryTr: record.summary.tr,
    architectureEn: record.architectureSummary.en,
    architectureTr: record.architectureSummary.tr,
    languages: record.languages,
    tools: record.tools,
    algorithms: record.algorithmsAndStructures,
    concepts: record.concepts,
    conceptLabelsEn: record.concepts.map((c) => ATLAS_CONCEPT_MAP[c]?.label.en ?? c),
    conceptLabelsTr: record.concepts.map((c) => ATLAS_CONCEPT_MAP[c]?.label.tr ?? c),
    categories: record.categories,
    categoryLabelsEn: record.categories.map(
      (c) => ATLAS_CATEGORY_LABELS[c]?.en ?? c
    ),
    categoryLabelsTr: record.categories.map(
      (c) => ATLAS_CATEGORY_LABELS[c]?.tr ?? c
    ),
    topics: record.topics,
    ownership: record.ownership,
    hasDemo: Boolean(record.demoId),
    demoLabelEn: demo?.title.en ?? null,
    demoLabelTr: demo?.title.tr ?? null,
  };
}

export function extractAtlasFacets(
  records: readonly AtlasProjectRecord[]
): AtlasFacets {
  const langCounts = new Map<string, number>();
  const toolCounts = new Map<string, { label: string; count: number }>();
  const catCounts = new Map<AtlasCategoryId, number>();
  const conceptCounts = new Map<string, number>();
  const years = new Set<number>();

  for (const rec of records) {
    for (const lang of rec.languages) {
      langCounts.set(lang, (langCounts.get(lang) ?? 0) + 1);
    }
    for (const tool of rec.tools) {
      const key = tool.toLowerCase();
      const prev = toolCounts.get(key);
      if (prev) prev.count += 1;
      else toolCounts.set(key, { label: tool, count: 1 });
    }
    for (const cat of rec.categories) {
      catCounts.set(cat, (catCounts.get(cat) ?? 0) + 1);
    }
    for (const concept of rec.concepts) {
      conceptCounts.set(concept, (conceptCounts.get(concept) ?? 0) + 1);
    }
    if (rec.createdYear) years.add(rec.createdYear);
  }

  return {
    languages: [...langCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name]) => name),
    tools: [...toolCounts.values()]
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .map((entry) => entry.label),
    categories: (Object.keys(ATLAS_CATEGORY_LABELS) as AtlasCategoryId[]).filter(
      (id) => (catCounts.get(id) ?? 0) > 0
    ),
    concepts: [...conceptCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([id]) => id),
    years: [...years].sort((a, b) => b - a),
  };
}

export type AtlasNodeKind = "project" | "language" | "concept";

export interface AtlasGraphNode {
  id: string;
  kind: AtlasNodeKind;
  label: { en: string; tr: string };
  shortLabel: string;
  x: number;
  y: number;
  column: 0 | 1 | 2;
  projectSlug?: string;
  languageName?: string;
  conceptId?: string;
  ownership?: "owned" | "team";
  tier?: "featured" | "additional";
  hasDemo?: boolean;
  connectedCount: number;
}

export interface AtlasGraphEdge {
  id: string;
  from: string;
  to: string;
  kind: "language" | "concept";
}

export interface AtlasGraphData {
  nodes: AtlasGraphNode[];
  edges: AtlasGraphEdge[];
  width: number;
  height: number;
  totalProjects: number;
  windowStart: number;
  windowEnd: number;
  pageCount: number;
  currentPage: number;
  isWindowed: boolean;
}

function truncateLabel(value: string, maxLen: number): string {
  const clean = value.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

/**
 * Computes a collision-free, 3-column bipartite engineering knowledge map:
 *   Column 0: Verified Languages (anchor nodes)
 *   Column 1: Verified Projects (framed editorial nodes, ownership/demo markers)
 *   Column 2: Verified Concepts / Algorithms / Data Structures (diamond nodes)
 *
 * Automatically windows large catalogs (50–100+ projects) into readable slices
 * of `maxProjectsPerPage` (default 24) so nodes and labels NEVER overlap.
 */
export function buildAtlasGraphData(
  records: readonly AtlasProjectRecord[],
  options?: {
    includeConcepts?: boolean;
    page?: number;
    maxProjectsPerPage?: number;
  }
): AtlasGraphData {
  const includeConcepts = options?.includeConcepts ?? true;
  const maxPerPage = Math.max(8, options?.maxProjectsPerPage ?? 24);
  const totalProjects = records.length;
  const pageCount = Math.max(1, Math.ceil(totalProjects / maxPerPage));
  const currentPage = Math.min(Math.max(0, options?.page ?? 0), pageCount - 1);
  const windowStart = currentPage * maxPerPage;
  const windowEnd = Math.min(totalProjects, windowStart + maxPerPage);
  const slice = records.slice(windowStart, windowEnd);

  const langCounts = new Map<string, number>();
  const conceptCounts = new Map<string, number>();

  for (const proj of slice) {
    for (const lang of proj.languages) {
      langCounts.set(lang, (langCounts.get(lang) ?? 0) + 1);
    }
    if (includeConcepts) {
      for (const c of proj.concepts) {
        conceptCounts.set(c, (conceptCounts.get(c) ?? 0) + 1);
      }
    }
  }

  const languages = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 14);

  const concepts = includeConcepts
    ? [...conceptCounts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 16)
    : [];

  const useDualProjectLanes = slice.length > 12;
  const leftProjCount = useDualProjectLanes ? Math.ceil(slice.length / 2) : slice.length;
  const rightProjCount = useDualProjectLanes ? slice.length - leftProjCount : 0;

  const rowGapProject = 48;
  const rowGapSide = 54;
  const topPad = 56;
  const bottomPad = 48;

  const maxRows = Math.max(
    leftProjCount,
    rightProjCount,
    languages.length,
    concepts.length,
    3
  );
  const innerHeight = Math.max(
    420,
    (maxRows - 1) * Math.max(rowGapProject, rowGapSide)
  );
  const height = innerHeight + topPad + bottomPad;
  const width = useDualProjectLanes ? 1180 : 1040;

  const distributeY = (index: number, count: number): number => {
    if (count <= 1) return topPad + innerHeight / 2;
    const span = Math.min(innerHeight, Math.max(220, (count - 1) * 56));
    const startY = topPad + (innerHeight - span) / 2;
    return Math.round(startY + (index * span) / (count - 1));
  };

  const langX = 115;
  const conceptX = width - 135;
  const nodes: AtlasGraphNode[] = [];
  const edges: AtlasGraphEdge[] = [];
  const langNodeIds = new Map<string, string>();
  const conceptNodeIds = new Map<string, string>();

  languages.forEach(([lang, count], idx) => {
    const id = `lang:${lang.toLowerCase()}`;
    langNodeIds.set(lang, id);
    nodes.push({
      id,
      kind: "language",
      label: { en: lang, tr: lang },
      shortLabel: truncateLabel(lang, 15),
      x: langX,
      y: distributeY(idx, languages.length),
      column: 0,
      languageName: lang,
      connectedCount: count,
    });
  });

  concepts.forEach(([conceptId, count], idx) => {
    const def = ATLAS_CONCEPT_MAP[conceptId];
    const id = `concept:${conceptId}`;
    conceptNodeIds.set(conceptId, id);
    nodes.push({
      id,
      kind: "concept",
      label: def?.label ?? { en: conceptId, tr: conceptId },
      shortLabel: truncateLabel(def?.label.en ?? conceptId, 18),
      x: conceptX,
      y: distributeY(idx, concepts.length),
      column: 2,
      conceptId,
      connectedCount: count,
    });
  });

  slice.forEach((proj, idx) => {
    const id = `project:${proj.slug}`;
    let px: number;
    let py: number;
    if (useDualProjectLanes) {
      if (idx < leftProjCount) {
        px = 450;
        py = distributeY(idx, leftProjCount);
      } else {
        px = 730;
        py = distributeY(idx - leftProjCount, rightProjCount);
      }
    } else {
      px = 520;
      py = distributeY(idx, slice.length);
    }

    let edgeCount = 0;
    for (const lang of proj.languages) {
      const targetId = langNodeIds.get(lang);
      if (targetId) {
        edges.push({
          id: `${targetId}->${id}`,
          from: targetId,
          to: id,
          kind: "language",
        });
        edgeCount += 1;
      }
    }
    if (includeConcepts) {
      for (const conceptId of proj.concepts) {
        const targetId = conceptNodeIds.get(conceptId);
        if (targetId) {
          edges.push({
            id: `${id}->${targetId}`,
            from: id,
            to: targetId,
            kind: "concept",
          });
          edgeCount += 1;
        }
      }
    }

    nodes.push({
      id,
      kind: "project",
      label: proj.title,
      shortLabel: truncateLabel(proj.title.en, useDualProjectLanes ? 21 : 25),
      x: px,
      y: py,
      column: 1,
      projectSlug: proj.slug,
      ownership: proj.ownership,
      tier: proj.tier,
      hasDemo: Boolean(proj.demoId),
      connectedCount: edgeCount,
    });
  });

  return {
    nodes,
    edges,
    width,
    height,
    totalProjects,
    windowStart,
    windowEnd,
    pageCount,
    currentPage,
    isWindowed: pageCount > 1,
  };
}
