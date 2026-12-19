import type { ExplorerRepositoryItem } from "./activity";

export type ExplorerOwnershipFilter = "all" | "owned" | "team";
export type ExplorerSortMode =
  | "updated"
  | "created-desc"
  | "created-asc"
  | "stars"
  | "forks";

export interface ExplorerFilterState {
  query: string;
  languages: string[];
  ownership: ExplorerOwnershipFilter;
  demoOnly: boolean;
  sort: ExplorerSortMode;
}

export const DEFAULT_EXPLORER_FILTERS: ExplorerFilterState = {
  query: "",
  languages: [],
  ownership: "all",
  demoOnly: false,
  sort: "updated",
};

const VALID_OWNERSHIP = new Set<ExplorerOwnershipFilter>(["all", "owned", "team"]);
const VALID_SORT = new Set<ExplorerSortMode>([
  "updated",
  "created-desc",
  "created-asc",
  "stars",
  "forks",
]);

export function parseExplorerFiltersFromSearchParams(
  params: URLSearchParams | Pick<URLSearchParams, "get">
): ExplorerFilterState {
  const query = (params.get("q") ?? "").trim().slice(0, 100);
  const rawLangs = (params.get("lang") ?? "").trim();
  const languages = rawLangs
    ? [...new Set(rawLangs.split(",").map((l) => l.trim()).filter(Boolean))].slice(0, 8)
    : [];
  const rawOwn = params.get("own") as ExplorerOwnershipFilter | null;
  const ownership = rawOwn && VALID_OWNERSHIP.has(rawOwn) ? rawOwn : "all";
  const demoOnly = params.get("demo") === "1";
  const rawSort = params.get("sort") as ExplorerSortMode | null;
  const sort = rawSort && VALID_SORT.has(rawSort) ? rawSort : "updated";

  return { query, languages, ownership, demoOnly, sort };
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

export function filterAndSortRepositories(
  items: readonly ExplorerRepositoryItem[],
  filters: ExplorerFilterState
): ExplorerRepositoryItem[] {
  const q = filters.query.trim().toLocaleLowerCase("en-US");
  const qTr = filters.query.trim().toLocaleLowerCase("tr-TR");
  const langSet = new Set(filters.languages.map((l) => l.toLowerCase()));

  const filtered = items.filter((item) => {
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
    if (q) {
      const haystack = [
        item.title.en,
        item.title.tr,
        item.summary.en,
        item.summary.tr,
        item.fullName,
        item.repo,
        ...item.languages,
        ...item.topics,
      ]
        .join(" ")
        .toLocaleLowerCase("en-US");
      const haystackTr = [
        item.title.tr,
        item.summary.tr,
        item.repo,
        ...item.languages,
      ]
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      if (!haystack.includes(q) && !haystackTr.includes(qTr)) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (filters.sort) {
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
      case "updated":
      default:
        return b.pushedAt.localeCompare(a.pushedAt);
    }
  });

  return sorted;
}
