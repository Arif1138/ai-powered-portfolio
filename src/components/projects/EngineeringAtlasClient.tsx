"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;
import {
  ArrowUpRight,
  Eye,
  FlaskConical,
  GitCompareArrows,
  GitBranch,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  ATLAS_CATEGORY_LABELS,
  ATLAS_CONCEPT_MAP,
  type AtlasCategoryId,
  type AtlasFacets,
  type AtlasProjectRecord,
} from "@/lib/projects/atlas-shared";
import {
  DEFAULT_ATLAS_FILTERS,
  MAX_COMPARE_PROJECTS,
  filterAndSortAtlasProjects,
  parseAtlasFiltersFromSearchParams,
  serializeAtlasFiltersToSearchParams,
  type AtlasFilterState,
  type ExplorerOwnershipFilter,
  type ExplorerSortMode,
  type ExplorerViewMode,
} from "@/lib/github/explorer-filters";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { announceModalOpen, subscribeModalOpen } from "@/lib/ui/modal-bus";
import { HighlightText } from "./HighlightText";

const ProjectAtlasGraph = dynamic(() => import("./ProjectAtlasGraph"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[380px] items-center justify-center border border-[var(--hairline-dark)] bg-obsidian p-8 text-sm text-silver">
      …
    </div>
  ),
});

const ProjectQuickViewDialog = dynamic(() => import("./ProjectQuickViewDialog"), {
  ssr: false,
});

const ProjectComparisonModal = dynamic(() => import("./ProjectComparisonModal"), {
  ssr: false,
});

interface EngineeringAtlasClientProps {
  locale: Locale;
  dict: Dictionary;
  projects: AtlasProjectRecord[];
  facets: AtlasFacets;
}

function formatUtcDateShort(iso: string | null, locale: Locale, fallback: string): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function toggleValue<T>(list: readonly T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

export function EngineeringAtlasClient({
  locale,
  dict,
  projects,
  facets,
}: EngineeringAtlasClientProps) {
  const aDict = dict.projectsPage.atlas;
  const validSlugs = useMemo(
    () => new Set(projects.map((p) => p.slug)),
    [projects]
  );

  // Start with SSR-deterministic defaults (zero Suspense fallback / zero CLS),
  // then hydrate query params from window.location.search immediately on mount.
  const [filters, setFilters] = useState<AtlasFilterState>(DEFAULT_ATLAS_FILTERS);
  const [quickViewSlug, setQuickViewSlug] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState<boolean>(false);
  const [compareNotice, setCompareNotice] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [desktopMoreFiltersOpen, setDesktopMoreFiltersOpen] = useState(false);

  const urlHydratedRef = useRef(false);
  const isPopStateRef = useRef(false);
  const lastQuerySyncModeRef = useRef<"push" | "replace">("replace");
  const mobileDrawerCloseRef = useRef<HTMLButtonElement>(null);

  const deferredQuery = useDeferredValue(filters.query);
  const effectiveFilters = useMemo<AtlasFilterState>(
    () => ({ ...filters, query: deferredQuery }),
    [filters, deferredQuery]
  );

  // Hydrate initial URL query params synchronously before paint on client mount
  // so filtered URLs never flash unfiltered results while preserving SSR HTML & CLS.
  useIsomorphicLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const rawSearch = window.location.search;
    if (rawSearch) {
      const parsed = parseAtlasFiltersFromSearchParams(
        new URLSearchParams(rawSearch),
        validSlugs
      );
      // Skip the very next URL sync run so defaults never overwrite incoming query params
      isPopStateRef.current = true;
      urlHydratedRef.current = true;
      setFilters(parsed);
      if (parsed.compare.length >= 2) {
        setCompareOpen(true);
      }
      if (
        parsed.tools.length > 0 ||
        parsed.categories.length > 0 ||
        parsed.concepts.length > 0 ||
        parsed.years.length > 0 ||
        parsed.featuredOnly
      ) {
        setDesktopMoreFiltersOpen(true);
      }
      return;
    }
    urlHydratedRef.current = true;
  }, [validSlugs]);

  // Sync URL state cleanly: replaceState for keystrokes, pushState for discrete filter/view changes
  useEffect(() => {
    if (typeof window === "undefined" || !urlHydratedRef.current) return;
    if (isPopStateRef.current) {
      isPopStateRef.current = false;
      return;
    }
    const nextParams = serializeAtlasFiltersToSearchParams(filters);
    const qs = nextParams.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl === currentUrl) return;
    if (lastQuerySyncModeRef.current === "push") {
      window.history.pushState(null, "", nextUrl);
    } else {
      window.history.replaceState(null, "", nextUrl);
    }
    lastQuerySyncModeRef.current = "replace";
  }, [filters]);

  // Browser Back / Forward support
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = () => {
      isPopStateRef.current = true;
      const parsed = parseAtlasFiltersFromSearchParams(
        new URLSearchParams(window.location.search),
        validSlugs
      );
      setFilters(parsed);
      setCompareOpen(parsed.compare.length >= 2);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [validSlugs]);

  // Coordinate mobile filter drawer with global modal bus
  useEffect(() => {
    return subscribeModalOpen("mobile-filter-drawer", () =>
      setMobileFiltersOpen(false)
    );
  }, []);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    announceModalOpen("mobile-filter-drawer");
    mobileDrawerCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileFiltersOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileFiltersOpen]);

  const updateDiscrete = (updater: (prev: AtlasFilterState) => AtlasFilterState) => {
    lastQuerySyncModeRef.current = "push";
    setFilters(updater);
  };

  const results = useMemo(
    () => filterAndSortAtlasProjects(projects, effectiveFilters, locale),
    [projects, effectiveFilters, locale]
  );

  const visibleProjects = useMemo(
    () => results.map((entry) => entry.project),
    [results]
  );

  const projectBySlug = useMemo(
    () => new Map(projects.map((p) => [p.slug, p])),
    [projects]
  );

  const quickViewProject = quickViewSlug
    ? projectBySlug.get(quickViewSlug) ?? null
    : null;

  const comparedProjects = useMemo(
    () =>
      filters.compare
        .map((slug) => projectBySlug.get(slug))
        .filter((p): p is AtlasProjectRecord => Boolean(p)),
    [filters.compare, projectBySlug]
  );

  const handleToggleCompare = (slug: string) => {
    setCompareNotice(null);
    updateDiscrete((prev) => {
      if (prev.compare.includes(slug)) {
        return { ...prev, compare: prev.compare.filter((s) => s !== slug) };
      }
      if (prev.compare.length >= MAX_COMPARE_PROJECTS) {
        setCompareNotice(aDict.compareLimitNotice);
        return prev;
      }
      return { ...prev, compare: [...prev.compare, slug] };
    });
  };

  const activeChips: { id: string; label: string; onRemove: () => void }[] = [];
  if (filters.query.trim()) {
    activeChips.push({
      id: "query",
      label: `"${filters.query.trim()}"`,
      onRemove: () => updateDiscrete((prev) => ({ ...prev, query: "" })),
    });
  }
  for (const lang of filters.languages) {
    activeChips.push({
      id: `lang:${lang}`,
      label: `${aDict.languagesLabel}: ${lang}`,
      onRemove: () =>
        updateDiscrete((prev) => ({
          ...prev,
          languages: prev.languages.filter((l) => l !== lang),
        })),
    });
  }
  for (const tool of filters.tools) {
    activeChips.push({
      id: `tool:${tool}`,
      label: `${tool}`,
      onRemove: () =>
        updateDiscrete((prev) => ({
          ...prev,
          tools: prev.tools.filter((t) => t !== tool),
        })),
    });
  }
  for (const cat of filters.categories) {
    activeChips.push({
      id: `cat:${cat}`,
      label: ATLAS_CATEGORY_LABELS[cat]?.[locale] ?? cat,
      onRemove: () =>
        updateDiscrete((prev) => ({
          ...prev,
          categories: prev.categories.filter((c) => c !== cat),
        })),
    });
  }
  for (const concept of filters.concepts) {
    activeChips.push({
      id: `concept:${concept}`,
      label: ATLAS_CONCEPT_MAP[concept]?.label[locale] ?? concept,
      onRemove: () =>
        updateDiscrete((prev) => ({
          ...prev,
          concepts: prev.concepts.filter((c) => c !== concept),
        })),
    });
  }
  if (filters.ownership !== "all") {
    activeChips.push({
      id: "ownership",
      label:
        filters.ownership === "team"
          ? dict.projectsPage.filterTeam
          : dict.projectsPage.filterSolo,
      onRemove: () => updateDiscrete((prev) => ({ ...prev, ownership: "all" })),
    });
  }
  if (filters.demoOnly) {
    activeChips.push({
      id: "demo",
      label: aDict.demoOnlyLabel,
      onRemove: () => updateDiscrete((prev) => ({ ...prev, demoOnly: false })),
    });
  }
  if (filters.featuredOnly) {
    activeChips.push({
      id: "featured",
      label: aDict.featuredOnlyLabel,
      onRemove: () => updateDiscrete((prev) => ({ ...prev, featuredOnly: false })),
    });
  }
  for (const year of filters.years) {
    activeChips.push({
      id: `year:${year}`,
      label: `${year}`,
      onRemove: () =>
        updateDiscrete((prev) => ({
          ...prev,
          years: prev.years.filter((y) => y !== year),
        })),
    });
  }

  const clearAllFilters = () => {
    setCompareNotice(null);
    updateDiscrete((prev) => ({
      ...DEFAULT_ATLAS_FILTERS,
      view: prev.view,
      compare: prev.compare,
    }));
  };

  const resultsText = aDict.resultsCount
    .replace("{count}", String(results.length))
    .replace("{total}", String(projects.length));

  const renderFacetGroups = () => (
    <div className="space-y-5">
      {/* Languages */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-medium text-silver">
          {aDict.languagesLabel}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {facets.languages.map((lang) => {
            const active = filters.languages.includes(lang);
            return (
              <button
                key={lang}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  updateDiscrete((prev) => ({
                    ...prev,
                    languages: toggleValue(prev.languages, lang),
                  }))
                }
                className={`min-h-[32px] border px-2.5 py-1 font-mono text-xs transition-colors ${
                  active
                    ? "border-periwinkle bg-periwinkle font-semibold text-obsidian"
                    : "border-[var(--hairline-dark)] bg-obsidian text-silver hover:border-periwinkle/70 hover:text-paper"
                }`}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Categories */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-medium text-silver">
          {aDict.categoriesLabel}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {facets.categories.map((cat: AtlasCategoryId) => {
            const active = filters.categories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  updateDiscrete((prev) => ({
                    ...prev,
                    categories: toggleValue(prev.categories, cat),
                  }))
                }
                className={`min-h-[32px] border px-2.5 py-1 text-xs transition-colors ${
                  active
                    ? "border-periwinkle bg-periwinkle font-semibold text-obsidian"
                    : "border-[var(--hairline-dark)] bg-obsidian text-silver hover:border-periwinkle/70 hover:text-paper"
                }`}
              >
                {ATLAS_CATEGORY_LABELS[cat][locale]}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Concepts */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-medium text-silver">
          {aDict.conceptsLabel}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {facets.concepts.slice(0, 14).map((conceptId) => {
            const active = filters.concepts.includes(conceptId);
            return (
              <button
                key={conceptId}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  updateDiscrete((prev) => ({
                    ...prev,
                    concepts: toggleValue(prev.concepts, conceptId),
                  }))
                }
                className={`min-h-[32px] border px-2.5 py-1 text-xs transition-colors ${
                  active
                    ? "border-periwinkle bg-periwinkle font-semibold text-obsidian"
                    : "border-[var(--hairline-dark)] bg-obsidian text-silver hover:border-periwinkle/70 hover:text-paper"
                }`}
              >
                {ATLAS_CONCEPT_MAP[conceptId]?.label[locale] ?? conceptId}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Technologies & Tools */}
      {facets.tools.length > 0 ? (
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-silver">
            {aDict.technologiesLabel}
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {facets.tools.slice(0, 16).map((tool) => {
              const active = filters.tools.includes(tool);
              return (
                <button
                  key={tool}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    updateDiscrete((prev) => ({
                      ...prev,
                      tools: toggleValue(prev.tools, tool),
                    }))
                  }
                  className={`min-h-[30px] border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                    active
                      ? "border-periwinkle bg-periwinkle font-semibold text-obsidian"
                      : "border-[var(--hairline-dark)] bg-obsidian text-silver hover:border-periwinkle/70 hover:text-paper"
                  }`}
                >
                  {tool}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {/* Toggles & Year */}
      <div className="flex flex-wrap items-center gap-4 pt-1">
        <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-paper">
          <input
            type="checkbox"
            checked={filters.demoOnly}
            onChange={(e) =>
              updateDiscrete((prev) => ({ ...prev, demoOnly: e.target.checked }))
            }
            className="h-4 w-4 accent-[#9299FF]"
          />
          <span>{aDict.demoOnlyLabel}</span>
        </label>
        <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-paper">
          <input
            type="checkbox"
            checked={filters.featuredOnly}
            onChange={(e) =>
              updateDiscrete((prev) => ({
                ...prev,
                featuredOnly: e.target.checked,
              }))
            }
            className="h-4 w-4 accent-[#9299FF]"
          />
          <span>{aDict.featuredOnlyLabel}</span>
        </label>
        <div className="flex items-center gap-2">
          <span className="text-xs text-silver">{aDict.yearLabel}:</span>
          {facets.years.map((year) => {
            const active = filters.years.includes(year);
            return (
              <button
                key={year}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  updateDiscrete((prev) => ({
                    ...prev,
                    years: toggleValue(prev.years, year),
                  }))
                }
                className={`min-h-[32px] border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${
                  active
                    ? "border-periwinkle bg-periwinkle font-semibold text-obsidian"
                    : "border-[var(--hairline-dark)] bg-obsidian text-silver hover:text-paper"
                }`}
              >
                {year}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const sortKeys: ExplorerSortMode[] = [
    "relevance",
    "pushed",
    "updated-at",
    "created-desc",
    "created-asc",
    "alpha",
    "stars",
    "forks",
  ];

  const normalizedSortValue: ExplorerSortMode =
    filters.sort === "updated"
      ? filters.query.trim()
        ? "relevance"
        : "pushed"
      : filters.sort;

  return (
    <div
      className={`space-y-8 ${
        filters.compare.length > 0 ? "pb-28 sm:pb-24" : ""
      }`}
    >
      {/* Top Toolbar */}
      <div className="space-y-4 border-y border-[var(--hairline-dark)] bg-graphite/35 p-4 sm:p-6">
        <div className="grid gap-3 lg:grid-cols-12">
          {/* Search Input */}
          <div className="relative lg:col-span-5">
            <label htmlFor="atlas-search-input" className="sr-only">
              {aDict.searchLabel}
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver"
              aria-hidden="true"
            />
            <input
              id="atlas-search-input"
              data-testid="atlas-search-input"
              type="search"
              value={filters.query}
              onChange={(e) => {
                lastQuerySyncModeRef.current = "replace";
                setFilters((prev) => ({ ...prev, query: e.target.value }));
              }}
              placeholder={aDict.searchPlaceholder}
              className="min-h-[44px] w-full border border-[var(--hairline-dark)] bg-obsidian py-2 pl-10 pr-10 text-sm text-paper placeholder:text-silver/65 focus:border-periwinkle focus:outline-none"
            />
            {filters.query ? (
              <button
                type="button"
                aria-label={aDict.clearSearch}
                onClick={() => updateDiscrete((prev) => ({ ...prev, query: "" }))}
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center text-silver hover:text-paper"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Ownership Segmented Control */}
          <div
            role="group"
            aria-label={aDict.ownershipLabel}
            className="flex border border-[var(--hairline-dark)] bg-obsidian p-0.5 text-xs lg:col-span-3"
          >
            {(
              [
                { key: "all", label: dict.projectsPage.filterAll },
                { key: "owned", label: dict.projectsPage.filterSolo },
                { key: "team", label: dict.projectsPage.filterTeam },
              ] as { key: ExplorerOwnershipFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                aria-pressed={filters.ownership === opt.key}
                onClick={() =>
                  updateDiscrete((prev) => ({ ...prev, ownership: opt.key }))
                }
                className={`min-h-[38px] flex-1 px-2.5 py-2 transition-colors ${
                  filters.ownership === opt.key
                    ? "bg-paper font-semibold text-ink"
                    : "text-silver hover:text-paper"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Sort Select */}
          <div className="lg:col-span-2">
            <label htmlFor="atlas-sort-select" className="sr-only">
              {aDict.sortLabel}
            </label>
            <select
              id="atlas-sort-select"
              data-testid="atlas-sort-select"
              value={normalizedSortValue}
              onChange={(e) =>
                updateDiscrete((prev) => ({
                  ...prev,
                  sort: e.target.value as ExplorerSortMode,
                }))
              }
              className="min-h-[44px] w-full border border-[var(--hairline-dark)] bg-obsidian px-3 text-xs text-paper focus:border-periwinkle focus:outline-none"
            >
              {sortKeys.map((key) => (
                <option key={key} value={key}>
                  {aDict.sortOptions[key]}
                </option>
              ))}
            </select>
          </div>

          {/* View Switcher */}
          <div
            role="group"
            aria-label={aDict.viewLabel}
            className="flex border border-[var(--hairline-dark)] bg-obsidian p-0.5 text-xs lg:col-span-2"
          >
            {(
              [
                { key: "grid", label: aDict.viewGrid, Icon: LayoutGrid },
                { key: "list", label: aDict.viewList, Icon: List },
                { key: "atlas", label: aDict.viewAtlas, Icon: GitBranch },
              ] as {
                key: ExplorerViewMode;
                label: string;
                Icon: typeof LayoutGrid;
              }[]
            ).map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                data-testid={`atlas-view-${key}`}
                aria-label={label}
                aria-pressed={filters.view === key}
                onClick={() => updateDiscrete((prev) => ({ ...prev, view: key }))}
                className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 px-2 py-2 transition-colors ${
                  filters.view === key
                    ? "bg-periwinkle font-semibold text-obsidian"
                    : "text-silver hover:text-paper"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline lg:hidden xl:inline">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Filter toggle bar + count */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              data-testid="atlas-mobile-filters-btn"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-2 border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-1.5 text-xs font-medium text-paper hover:border-periwinkle lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-periwinkle" aria-hidden="true" />
              <span>{aDict.openFiltersMobile}</span>
              {activeChips.length > 0 ? (
                <span className="bg-periwinkle px-1.5 py-0.5 font-mono text-[10px] font-bold text-obsidian">
                  {activeChips.length}
                </span>
              ) : null}
            </button>

            {/* Desktop Expandable Filters Trigger */}
            <button
              type="button"
              aria-expanded={desktopMoreFiltersOpen}
              onClick={() => setDesktopMoreFiltersOpen((prev) => !prev)}
              className="hidden min-h-[36px] items-center gap-2 border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-1.5 text-xs font-medium text-paper transition-colors hover:border-periwinkle lg:inline-flex"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-periwinkle" aria-hidden="true" />
              <span>{aDict.filtersHeading}</span>
            </button>

            {/* Quick desktop language pills when collapsed */}
            {!desktopMoreFiltersOpen ? (
              <div className="hidden flex-wrap items-center gap-1.5 lg:flex">
                {facets.languages.slice(0, 6).map((lang) => {
                  const active = filters.languages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updateDiscrete((prev) => ({
                          ...prev,
                          languages: toggleValue(prev.languages, lang),
                        }))
                      }
                      className={`min-h-[32px] border px-2.5 py-1 font-mono text-xs transition-colors ${
                        active
                          ? "border-periwinkle bg-periwinkle font-semibold text-obsidian"
                          : "border-[var(--hairline-dark)] bg-obsidian text-silver hover:border-periwinkle/60 hover:text-paper"
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={filters.demoOnly}
                  onClick={() =>
                    updateDiscrete((prev) => ({
                      ...prev,
                      demoOnly: !prev.demoOnly,
                    }))
                  }
                  className={`inline-flex min-h-[32px] items-center gap-1 border px-2.5 py-1 text-xs transition-colors ${
                    filters.demoOnly
                      ? "border-periwinkle bg-periwinkle/20 text-periwinkle"
                      : "border-[var(--hairline-dark)] bg-obsidian text-silver hover:border-periwinkle/60 hover:text-paper"
                  }`}
                >
                  <FlaskConical className="h-3 w-3" aria-hidden="true" />
                  <span>{aDict.demoOnlyLabel}</span>
                </button>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <span
              aria-live="polite"
              data-testid="atlas-results-count"
              className="font-mono text-xs font-medium text-periwinkle tabular-nums"
            >
              {resultsText}
            </span>
          </div>
        </div>

        {/* Desktop Expanded Facets */}
        {desktopMoreFiltersOpen ? (
          <div className="hidden border-t border-[var(--hairline-dark)] pt-5 lg:block">
            {renderFacetGroups()}
          </div>
        ) : null}

        {/* Active Filter Chips */}
        {activeChips.length > 0 ? (
          <div
            aria-label={aDict.activeFiltersLabel}
            className="flex flex-wrap items-center gap-2 border-t border-[var(--hairline-dark)]/70 pt-3"
          >
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.onRemove}
                className="inline-flex min-h-[30px] items-center gap-1.5 border border-periwinkle/50 bg-periwinkle/10 px-2.5 py-1 text-xs text-paper transition-colors hover:border-periwinkle"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 text-periwinkle" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              data-testid="atlas-clear-all"
              onClick={clearAllFilters}
              className="inline-flex min-h-[30px] items-center gap-1 px-2 text-xs text-silver underline-offset-4 hover:text-paper hover:underline"
            >
              {aDict.clearAllFilters}
            </button>
          </div>
        ) : null}

        <p className="text-[11px] text-silver/80">{aDict.relevanceNote}</p>
        {compareNotice ? (
          <p role="status" className="text-xs text-amber-200">
            {compareNotice}
          </p>
        ) : null}
      </div>

      {/* Main Content Area */}
      {results.length === 0 ? (
        <div
          data-testid="atlas-empty-state"
          className="space-y-3 border border-[var(--hairline-dark)] bg-graphite/35 p-10 text-center"
        >
          <h2 className="font-display text-xl font-semibold text-paper">
            {aDict.emptySearchTitle}
          </h2>
          <p className="mx-auto max-w-md text-sm text-silver">
            {aDict.emptySearchBody}
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 border border-periwinkle px-4 py-2 text-xs font-medium text-periwinkle hover:bg-periwinkle hover:text-obsidian"
          >
            {aDict.clearAllFilters}
          </button>
        </div>
      ) : filters.view === "atlas" ? (
        <ProjectAtlasGraph
          locale={locale}
          dict={dict}
          projects={visibleProjects}
          onQuickView={(slug) => setQuickViewSlug(slug)}
          onFilterLanguage={(lang) =>
            updateDiscrete((prev) => ({
              ...prev,
              languages: prev.languages.includes(lang)
                ? prev.languages
                : [...prev.languages, lang],
            }))
          }
          onFilterConcept={(conceptId) =>
            updateDiscrete((prev) => ({
              ...prev,
              concepts: prev.concepts.includes(conceptId)
                ? prev.concepts
                : [...prev.concepts, conceptId],
            }))
          }
        />
      ) : filters.view === "list" ? (
        <div
          data-testid="atlas-list-view"
          className="overflow-x-auto border border-[var(--hairline-dark)] bg-graphite/25"
        >
          <table className="w-full min-w-[660px] border-collapse text-left text-sm">
            <thead className="border-b border-[var(--hairline-dark)] bg-graphite/60 text-xs text-silver">
              <tr>
                <th className="px-4 py-3 font-medium">{aDict.listColumns.project}</th>
                <th className="px-4 py-3 font-medium">{aDict.listColumns.stack}</th>
                <th className="px-4 py-3 font-medium">{aDict.listColumns.ownership}</th>
                <th className="px-4 py-3 font-medium">{aDict.listColumns.dates}</th>
                <th className="px-4 py-3 text-right font-medium">
                  {aDict.listColumns.actions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-dark)]/75">
              {results.map(({ project, matchReasons, usedFuzzyMatch }) => {
                const isCompared = filters.compare.includes(project.slug);
                return (
                  <tr
                    key={project.slug}
                    className="transition-colors hover:bg-graphite/40"
                  >
                    <td className="px-4 py-4 align-top">
                      <div className="space-y-1">
                        <Link
                          href={localePath(locale, `/projects/${project.slug}`)}
                          className="font-display text-base font-semibold text-paper hover:text-periwinkle hover:underline"
                        >
                          <HighlightText
                            text={project.title[locale]}
                            query={filters.query}
                          />
                        </Link>
                        <p className="max-w-md text-xs text-silver">
                          <HighlightText
                            text={project.subtitle[locale]}
                            query={filters.query}
                          />
                        </p>
                        {matchReasons.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-periwinkle">
                            {matchReasons.slice(0, 2).map((r) => (
                              <span key={`${r.field}:${r.value}`}>
                                {aDict.matchFields[r.field]}: {r.value}
                              </span>
                            ))}
                            {usedFuzzyMatch ? (
                              <span className="text-silver/75">
                                ({aDict.fuzzyMatchNote})
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-4 align-top">
                      <div className="flex flex-wrap gap-1">
                        {project.languages.map((lang) => (
                          <span
                            key={lang}
                            className="border border-[var(--hairline-dark)] px-2 py-0.5 font-mono text-[11px] text-paper"
                          >
                            {lang}
                          </span>
                        ))}
                      </div>
                      {project.demoId ? (
                        <Link
                          href={localePath(locale, `/lab?demo=${project.demoId}`)}
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-periwinkle hover:underline"
                        >
                          <FlaskConical className="h-3 w-3" aria-hidden="true" />
                          <span>{aDict.demoBadge}</span>
                        </Link>
                      ) : null}
                    </td>
                    <td className="px-4 py-4 align-top text-xs">
                      <span
                        className={
                          project.ownership === "team"
                            ? "text-amber-200"
                            : "text-silver"
                        }
                      >
                        {project.ownership === "team"
                          ? `${dict.projectsPage.filterTeam} (${project.teamSize})`
                          : dict.projectsPage.filterSolo}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 align-top font-mono text-[11px] text-silver tabular-nums">
                      <div>
                        {formatUtcDateShort(
                          project.createdAt,
                          locale,
                          aDict.compareNotVerified
                        )}
                      </div>
                      <div className="text-silver/75">
                        {formatUtcDateShort(
                          project.pushedAt,
                          locale,
                          aDict.compareNotVerified
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right align-top">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setQuickViewSlug(project.slug)}
                          className="inline-flex min-h-[30px] items-center gap-1 border border-[var(--hairline-dark)] px-2.5 py-1 text-xs text-paper hover:border-periwinkle hover:text-periwinkle"
                        >
                          <Eye className="h-3 w-3" aria-hidden="true" />
                          <span>{aDict.quickViewLabel}</span>
                        </button>
                        <button
                          type="button"
                          aria-pressed={isCompared}
                          onClick={() => handleToggleCompare(project.slug)}
                          className={`inline-flex min-h-[30px] items-center gap-1 border px-2.5 py-1 text-xs transition-colors ${
                            isCompared
                              ? "border-periwinkle bg-periwinkle font-semibold text-obsidian"
                              : "border-[var(--hairline-dark)] text-silver hover:border-periwinkle hover:text-paper"
                          }`}
                        >
                          <GitCompareArrows className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {isCompared ? aDict.removeFromCompare : aDict.addToCompare}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          data-testid="atlas-grid-view"
          className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
        >
          {results.map(({ project, matchReasons, usedFuzzyMatch }) => {
            const isCompared = filters.compare.includes(project.slug);
            return (
              <article
                key={project.slug}
                className="flex flex-col justify-between border border-[var(--hairline-dark)] bg-graphite/45 p-5 transition-colors hover:border-periwinkle/55 sm:p-6"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`border px-2 py-0.5 ${
                          project.ownership === "team"
                            ? "border-amber-300/60 text-amber-200"
                            : "border-periwinkle/50 text-periwinkle"
                        }`}
                      >
                        {project.ownership === "team"
                          ? `${dict.projectsPage.filterTeam} (${project.teamSize})`
                          : dict.projectsPage.filterSolo}
                      </span>
                      {project.tier === "featured" ? (
                        <span className="border border-[var(--hairline-dark)] px-2 py-0.5 text-paper">
                          {aDict.featuredBadge}
                        </span>
                      ) : null}
                      {project.demoId ? (
                        <Link
                          href={localePath(locale, `/lab?demo=${project.demoId}`)}
                          className="inline-flex items-center gap-1 border border-periwinkle/45 bg-periwinkle/10 px-2 py-0.5 text-periwinkle hover:bg-periwinkle hover:text-obsidian"
                        >
                          <FlaskConical className="h-3 w-3" aria-hidden="true" />
                          <span>{aDict.demoBadge}</span>
                        </Link>
                      ) : null}
                    </div>
                    <span className="font-mono text-[11px] text-silver tabular-nums">
                      {project.createdYear ?? aDict.compareNotVerified}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="font-display text-xl font-bold text-paper">
                      <Link
                        href={localePath(locale, `/projects/${project.slug}`)}
                        className="hover:text-periwinkle"
                      >
                        <HighlightText
                          text={project.title[locale]}
                          query={filters.query}
                        />
                      </Link>
                    </h2>
                    <p className="text-xs leading-relaxed text-silver sm:text-sm">
                      <HighlightText
                        text={project.summary[locale]}
                        query={filters.query}
                      />
                    </p>
                  </div>

                  {matchReasons.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-silver">{aDict.matchPrefix}:</span>
                      {matchReasons.slice(0, 3).map((r) => (
                        <span
                          key={`${r.field}:${r.value}`}
                          className="border border-periwinkle/35 bg-obsidian px-2 py-0.5 text-periwinkle"
                        >
                          {aDict.matchFields[r.field]} · {r.value}
                        </span>
                      ))}
                      {usedFuzzyMatch ? (
                        <span className="text-silver/75">{aDict.fuzzyMatchNote}</span>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-1.5">
                    {project.languages.map((lang) => (
                      <span
                        key={lang}
                        className="border border-[var(--hairline-dark)] bg-obsidian/70 px-2 py-0.5 font-mono text-[11px] text-paper"
                      >
                        {lang}
                      </span>
                    ))}
                    {project.tools.slice(0, 3).map((tool) => (
                      <span
                        key={tool}
                        className="border border-[var(--hairline-dark)]/60 px-2 py-0.5 text-[11px] text-silver"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 space-y-3 border-t border-[var(--hairline-dark)] pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid={`quick-view-${project.slug}`}
                      onClick={() => setQuickViewSlug(project.slug)}
                      className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3 py-1.5 text-xs font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{aDict.quickViewLabel}</span>
                    </button>
                    <button
                      type="button"
                      data-testid={`compare-toggle-${project.slug}`}
                      aria-pressed={isCompared}
                      onClick={() => handleToggleCompare(project.slug)}
                      className={`inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors ${
                        isCompared
                          ? "border-periwinkle bg-periwinkle text-obsidian"
                          : "border-[var(--hairline-dark)] bg-obsidian text-silver hover:border-periwinkle hover:text-paper"
                      }`}
                    >
                      <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isCompared ? aDict.removeFromCompare : aDict.addToCompare}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <Link
                      href={localePath(locale, `/projects/${project.slug}`)}
                      className="inline-flex min-h-[28px] items-center gap-1 font-medium text-periwinkle hover:underline"
                    >
                      <span>{dict.home.projects.viewCaseStudy}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <a
                      href={project.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[28px] items-center font-mono text-[11px] text-silver hover:text-paper"
                    >
                      {project.repo}
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="border-t border-[var(--hairline-dark)] pt-6 text-xs leading-relaxed text-silver/85">
        {dict.projectsPage.excludedNote}
      </p>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={aDict.filtersHeading}
          data-testid="mobile-filter-drawer"
          className="fixed inset-0 z-50 flex flex-col justify-end bg-obsidian/80 backdrop-blur-xs lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileFiltersOpen(false);
          }}
        >
          <div className="flex max-h-[85dvh] flex-col border-t border-[var(--hairline-dark)] bg-obsidian">
            <div className="flex items-center justify-between border-b border-[var(--hairline-dark)] bg-graphite px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-paper">
                {aDict.filtersHeading}
              </h2>
              <button
                ref={mobileDrawerCloseRef}
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label={aDict.closeFiltersMobile}
                className="inline-flex h-10 w-10 items-center justify-center border border-[var(--hairline-dark)] text-paper"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{renderFacetGroups()}</div>
            <div className="flex items-center justify-between gap-3 border-t border-[var(--hairline-dark)] bg-graphite px-5 py-4">
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[42px] border border-[var(--hairline-dark)] px-4 text-xs text-silver"
              >
                {aDict.clearAllFilters}
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="min-h-[42px] flex-1 bg-periwinkle px-4 text-sm font-semibold text-obsidian"
              >
                {aDict.applyFiltersMobile.replace("{count}", String(results.length))}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Sticky Compare Bar (positioned cleanly away from bottom-right Floating Ask Arif AI button) */}
      {comparedProjects.length > 0 ? (
        <div
          data-testid="compare-sticky-bar"
          role="region"
          aria-label={aDict.compareBarLabel.replace(
            "{count}",
            String(comparedProjects.length)
          )}
          className="fixed bottom-16 left-3 right-3 z-40 border border-periwinkle/65 bg-graphite/95 p-3 shadow-2xl backdrop-blur-sm sm:bottom-5 sm:left-6 sm:right-56"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-medium text-periwinkle tabular-nums">
                {aDict.compareBarLabel.replace(
                  "{count}",
                  String(comparedProjects.length)
                )}
              </span>
              {comparedProjects.map((p) => (
                <span
                  key={p.slug}
                  className="inline-flex items-center gap-1 border border-[var(--hairline-dark)] bg-obsidian px-2 py-0.5 text-[11px] text-paper"
                >
                  <span>{p.title[locale]}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleCompare(p.slug)}
                    aria-label={`${aDict.compareClearLabel} ${p.title[locale]}`}
                    className="text-silver hover:text-paper"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCompareOpen(false);
                  updateDiscrete((prev) => ({ ...prev, compare: [] }));
                }}
                className="min-h-[34px] border border-[var(--hairline-dark)] px-2.5 text-xs text-silver hover:text-paper"
              >
                {aDict.compareClearLabel}
              </button>
              <button
                type="button"
                data-testid="compare-open-modal-btn"
                disabled={comparedProjects.length < 2}
                onClick={() => setCompareOpen(true)}
                className="min-h-[34px] bg-periwinkle px-3.5 text-xs font-semibold text-obsidian disabled:cursor-not-allowed disabled:opacity-45"
              >
                {aDict.compareOpenLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Lazy Quick View Dialog */}
      {quickViewProject ? (
        <ProjectQuickViewDialog
          locale={locale}
          dict={dict}
          project={quickViewProject}
          allProjects={projects}
          onClose={() => setQuickViewSlug(null)}
          onSelectProject={(slug) => setQuickViewSlug(slug)}
        />
      ) : null}

      {/* Lazy Comparison Dialog */}
      {compareOpen && comparedProjects.length >= 2 ? (
        <ProjectComparisonModal
          locale={locale}
          dict={dict}
          projects={comparedProjects}
          onClose={() => setCompareOpen(false)}
          onRemoveSlug={(slug) => {
            updateDiscrete((prev) => {
              const next = prev.compare.filter((s) => s !== slug);
              if (next.length < 2) setCompareOpen(false);
              return { ...prev, compare: next };
            });
          }}
        />
      ) : null}
    </div>
  );
}
