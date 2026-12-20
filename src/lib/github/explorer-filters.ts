import {
  ATLAS_CATEGORY_LABELS,
  ATLAS_CONCEPT_MAP,
  atlasRecordToSearchFields,
  type AtlasCategoryId,
  type AtlasProjectRecord,
} from "../projects/atlas-shared";
import {
  searchProjects,
  type MatchReason,
  type SearchableProjectFields,
} from "../projects/search";
import type { ExplorerRepositoryItem } from "./activity";

export type ExplorerOwnershipFilter = "all" | "owned" | "team";
export type ExplorerViewMode = "grid" | "list" | "atlas";
export type ExplorerSortMode =
  | "relevance"
  | "updated"
  | "pushed"
  | "updated-at"
  | "created-desc"
  | "created-asc"
  | "alpha"
  | "stars"
  | "forks";

export interface ExplorerFilterState {
  query: string;
  languages: string[];
  ownership: ExplorerOwnershipFilter;
  demoOnly: boolean;
  sort: ExplorerSortMode;
}

export interface AtlasFilterState extends ExplorerFilterState {
  tools: string[];
  categories: AtlasCategoryId[];
  concepts: string[];
  featuredOnly: boolean;
  years: number[];
  view: ExplorerViewMode;
  compare: string[];
}

export interface FilteredAtlasEntry {
  project: AtlasProjectRecord;
  score: number;
  matchReasons: MatchReason[];
  usedFuzzyMatch: boolean;
}

export const MAX_COMPARE_PROJECTS = 3;

export const DEFAULT_EXPLORER_FILTERS: ExplorerFilterState = {
  query: "",
  languages: [],
  ownership: "all",
  demoOnly: false,
  sort: "updated",
};

export const DEFAULT_ATLAS_FILTERS: AtlasFilterState = {
  ...DEFAULT_EXPLORER_FILTERS,
  tools: [],
  categories: [],
  concepts: [],
  featuredOnly: false,
  years: [],
  view: "grid",
  compare: [],
};

const VALID_OWNERSHIP = new Set<ExplorerOwnershipFilter>(["all", "owned", "team"]);
const VALID_VIEW = new Set<ExplorerViewMode>(["grid", "list", "atlas"]);
const VALID_SORT = new Set<ExplorerSortMode>([
  "relevance",
  "updated",
  "pushed",
  "updated-at",
  "created-desc",
  "created-asc",
  "alpha",
  "stars",
  "forks",
]);
const VALID_CATEGORIES = new Set<AtlasCategoryId>(
  Object.keys(ATLAS_CATEGORY_LABELS) as AtlasCategoryId[]
);

function parseStringList(raw: string | null, maxItems: number, maxLen = 60): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const clean = part.trim().slice(0, maxLen);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function parseExplorerFiltersFromSearchParams(
  params: URLSearchParams | Pick<URLSearchParams, "get">
): ExplorerFilterState {
  const query = (params.get("q") ?? "").trim().slice(0, 100);
  const languages = parseStringList(params.get("lang"), 8, 40);

  // Backward compatible with legacy ?ownership=solo|team on /projects
  const rawOwn = (params.get("own") ?? params.get("ownership") ?? "")
    .trim()
    .toLowerCase();
  const mappedOwn: ExplorerOwnershipFilter =
    rawOwn === "solo"
      ? "owned"
      : VALID_OWNERSHIP.has(rawOwn as ExplorerOwnershipFilter)
        ? (rawOwn as ExplorerOwnershipFilter)
        : "all";

  const demoOnly = params.get("demo") === "1";
  const rawSort = (params.get("sort") ?? "").trim() as ExplorerSortMode;
  const sort = VALID_SORT.has(rawSort) ? rawSort : "updated";

  return { query, languages, ownership: mappedOwn, demoOnly, sort };
}

export function serializeExplorerFiltersToSearchParams(
  filters: ExplorerFilterState
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set("q", filters.query.trim());
  if (filters.languages.length > 0) params.set("lang", filters.languages.join(","));
  if (filters.ownership !== "all") params.set("own", filters.ownership);
  if (filters.demoOnly) params.set("demo", "1");
  if (filters.sort !== "updated") params.set("sort", filters.sort);
  return params;
}

export function parseAtlasFiltersFromSearchParams(
  params: URLSearchParams | Pick<URLSearchParams, "get">,
  validSlugs?: ReadonlySet<string>
): AtlasFilterState {
  const base = parseExplorerFiltersFromSearchParams(params);
  const tools = parseStringList(params.get("tech"), 8, 50);
  const categories = parseStringList(params.get("cat"), 6, 40).filter((c): c is AtlasCategoryId =>
    VALID_CATEGORIES.has(c as AtlasCategoryId)
  );
  const concepts = parseStringList(params.get("concept"), 8, 50).filter((c) =>
    Boolean(ATLAS_CONCEPT_MAP[c]) || /^[a-z0-9-]+$/i.test(c)
  );
  const featuredOnly = params.get("featured") === "1";
  const years = parseStringList(params.get("year"), 8, 4)
    .map((y) => (/^\d{4}$/.test(y) ? Number(y) : Number.NaN))
    .filter((y) => Number.isInteger(y) && y > 1970 && y < 2100);
  const rawView = (params.get("view") ?? "").trim().toLowerCase() as ExplorerViewMode;
  const view: ExplorerViewMode = VALID_VIEW.has(rawView) ? rawView : "grid";

  const rawCompare = parseStringList(params.get("compare"), MAX_COMPARE_PROJECTS * 2, 80);
  const compare: string[] = [];
  const seenCompare = new Set<string>();
  for (const slug of rawCompare) {
    const clean = slug.toLowerCase();
    if (!/^[a-z0-9-]+$/.test(clean)) continue;
    if (seenCompare.has(clean)) continue;
    if (validSlugs && !validSlugs.has(clean)) continue;
    seenCompare.add(clean);
    compare.push(clean);
    if (compare.length >= MAX_COMPARE_PROJECTS) break;
  }

  return {
    ...base,
    tools,
    categories,
    concepts,
    featuredOnly,
    years,
    view,
    compare,
  };
}

export function serializeAtlasFiltersToSearchParams(
  filters: AtlasFilterState
): URLSearchParams {
  const params = serializeExplorerFiltersToSearchParams(filters);
  if (filters.tools.length > 0) params.set("tech", filters.tools.join(","));
  if (filters.categories.length > 0) params.set("cat", filters.categories.join(","));
  if (filters.concepts.length > 0) params.set("concept", filters.concepts.join(","));
  if (filters.featuredOnly) params.set("featured", "1");
  if (filters.years.length > 0) params.set("year", filters.years.join(","));
  if (filters.view !== "grid") params.set("view", filters.view);
  if (filters.compare.length > 0) {
    params.set("compare", [...new Set(filters.compare)].slice(0, MAX_COMPARE_PROJECTS).join(","));
  }
  return params;
}

function explorerItemToSearchFields(item: ExplorerRepositoryItem): SearchableProjectFields {
  return {
    slug: item.slug,
    titleEn: item.title.en,
    titleTr: item.title.tr,
    repo: item.repo,
    fullName: item.fullName,
    summaryEn: item.summary.en,
    summaryTr: item.summary.tr,
    languages: item.languages,
    tools: item.tools ?? [],
    algorithms: item.algorithmsAndStructures ?? [],
    concepts: item.concepts ?? [],
    conceptLabelsEn: (item.concepts ?? []).map((c) => ATLAS_CONCEPT_MAP[c]?.label.en ?? c),
    conceptLabelsTr: (item.concepts ?? []).map((c) => ATLAS_CONCEPT_MAP[c]?.label.tr ?? c),
    categories: item.categories ?? [],
    categoryLabelsEn: (item.categories ?? []).map(
      (c) => ATLAS_CATEGORY_LABELS[c]?.en ?? c
    ),
    categoryLabelsTr: (item.categories ?? []).map(
      (c) => ATLAS_CATEGORY_LABELS[c]?.tr ?? c
    ),
    topics: item.topics,
    ownership: item.ownership,
    hasDemo: Boolean(item.demoId),
  };
}

function compareBySortMode(
  a: {
    title: { en: string; tr: string };
    pushedAt: string;
    updatedAt: string;
    createdAt: string | null;
    stargazersCount: number;
    forksCount: number;
  },
  b: {
    title: { en: string; tr: string };
    pushedAt: string;
    updatedAt: string;
    createdAt: string | null;
    stargazersCount: number;
    forksCount: number;
  },
  scoreA: number,
  scoreB: number,
  sort: ExplorerSortMode,
  hasQuery: boolean,
  locale: "en" | "tr"
): number {
  const effectiveSort =
    sort === "relevance" && !hasQuery
      ? "updated"
      : sort;

  switch (effectiveSort) {
    case "relevance":
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.pushedAt.localeCompare(a.pushedAt);
    case "updated-at":
      return b.updatedAt.localeCompare(a.updatedAt);
    case "created-desc": {
      const ac = a.createdAt ?? "";
      const bc = b.createdAt ?? "";
      if (!ac && !bc) return b.pushedAt.localeCompare(a.pushedAt);
      if (!ac) return 1;
      if (!bc) return -1;
      return bc.localeCompare(ac);
    }
    case "created-asc": {
      const ac = a.createdAt ?? "";
      const bc = b.createdAt ?? "";
      if (!ac && !bc) return a.pushedAt.localeCompare(b.pushedAt);
      if (!ac) return 1;
      if (!bc) return -1;
      return ac.localeCompare(bc);
    }
    case "alpha":
      return a.title[locale].localeCompare(
        b.title[locale],
        locale === "tr" ? "tr-TR" : "en-US"
      );
    case "stars":
      if (b.stargazersCount !== a.stargazersCount) {
        return b.stargazersCount - a.stargazersCount;
      }
      return b.pushedAt.localeCompare(a.pushedAt);
    case "forks":
      if (b.forksCount !== a.forksCount) {
        return b.forksCount - a.forksCount;
      }
      return b.pushedAt.localeCompare(a.pushedAt);
    case "pushed":
    case "updated":
    default:
      if (hasQuery && sort === "updated" && scoreB !== scoreA) {
        return scoreB - scoreA;
      }
      return b.pushedAt.localeCompare(a.pushedAt);
  }
}

/**
 * Shared filter + search + sort entry point used by Activity Dashboard's
 * RepositoryExplorer (powered by the exact same local search engine as Atlas
 * and Command Palette).
 */
export function filterAndSortRepositories(
  items: readonly ExplorerRepositoryItem[],
  filters: ExplorerFilterState,
  locale: "en" | "tr" = "en"
): ExplorerRepositoryItem[] {
  return filterAndSortRepositoriesWithMeta(items, filters, locale).map(
    (entry) => entry.item
  );
}

export function filterAndSortRepositoriesWithMeta(
  items: readonly ExplorerRepositoryItem[],
  filters: ExplorerFilterState,
  locale: "en" | "tr" = "en"
): { item: ExplorerRepositoryItem; score: number; matchReasons: MatchReason[] }[] {
  const langSet = new Set(filters.languages.map((l) => l.toLowerCase()));
  const preFiltered = items.filter((item) => {
    if (filters.ownership !== "all" && item.ownership !== filters.ownership) {
      return false;
    }
    if (filters.demoOnly && !item.demoId) {
      return false;
    }
    if (
      langSet.size > 0 &&
      !item.languages.some((l) => langSet.has(l.toLowerCase()))
    ) {
      return false;
    }
    return true;
  });

  const hasQuery = filters.query.trim().length > 0;
  const searched = searchProjects(
    preFiltered,
    filters.query,
    explorerItemToSearchFields
  );

  const sorted = [...searched].sort((a, b) =>
    compareBySortMode(
      a.item,
      b.item,
      a.score,
      b.score,
      filters.sort,
      hasQuery,
      locale
    )
  );

  return sorted.map((s) => ({
    item: s.item,
    score: s.score,
    matchReasons: s.matchReasons,
  }));
}

/**
 * Full Engineering Atlas filter + intelligent search + sort pipeline.
 */
export function filterAndSortAtlasProjects(
  records: readonly AtlasProjectRecord[],
  filters: AtlasFilterState,
  locale: "en" | "tr" = "en"
): FilteredAtlasEntry[] {
  const langSet = new Set(filters.languages.map((l) => l.toLowerCase()));
  const toolSet = new Set(filters.tools.map((t) => t.toLowerCase()));
  const catSet = new Set(filters.categories);
  const conceptSet = new Set(filters.concepts);
  const yearSet = new Set(filters.years);

  const preFiltered = records.filter((rec) => {
    if (filters.ownership !== "all" && rec.ownership !== filters.ownership) {
      return false;
    }
    if (filters.demoOnly && !rec.demoId) {
      return false;
    }
    if (filters.featuredOnly && rec.tier !== "featured") {
      return false;
    }
    if (
      langSet.size > 0 &&
      !rec.languages.some((l) => langSet.has(l.toLowerCase()))
    ) {
      return false;
    }
    if (
      toolSet.size > 0 &&
      !rec.tools.some((t) => toolSet.has(t.toLowerCase())) &&
      !rec.topics.some((t) => toolSet.has(t.toLowerCase()))
    ) {
      return false;
    }
    if (
      catSet.size > 0 &&
      !rec.categories.some((c) => catSet.has(c))
    ) {
      return false;
    }
    if (
      conceptSet.size > 0 &&
      !rec.concepts.some((c) => conceptSet.has(c))
    ) {
      return false;
    }
    if (
      yearSet.size > 0 &&
      (!rec.createdYear || !yearSet.has(rec.createdYear))
    ) {
      return false;
    }
    return true;
  });

  const hasQuery = filters.query.trim().length > 0;
  const searched = searchProjects(
    preFiltered,
    filters.query,
    atlasRecordToSearchFields
  );

  const sorted = [...searched].sort((a, b) =>
    compareBySortMode(
      a.item,
      b.item,
      a.score,
      b.score,
      hasQuery && filters.sort === "updated" ? "relevance" : filters.sort,
      hasQuery,
      locale
    )
  );

  return sorted.map((s) => ({
    project: s.item,
    score: s.score,
    matchReasons: s.matchReasons,
    usedFuzzyMatch: s.usedFuzzyMatch,
  }));
}
