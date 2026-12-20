"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, FlaskConical, GitFork, Search, Star, X } from "lucide-react";
import type { ExplorerRepositoryItem } from "@/lib/github/activity";
import {
  DEFAULT_EXPLORER_FILTERS,
  type ExplorerFilterState,
  type ExplorerOwnershipFilter,
  type ExplorerSortMode,
  filterAndSortRepositoriesWithMeta,
  parseExplorerFiltersFromSearchParams,
  serializeExplorerFiltersToSearchParams,
} from "@/lib/github/explorer-filters";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { HighlightText } from "./HighlightText";

interface RepositoryExplorerProps {
  locale: Locale;
  dict: Dictionary["activityPage"]["explorer"];
  items: ExplorerRepositoryItem[];
  availableLanguages: string[];
  syncUrl?: boolean;
}

function formatUtcDate(iso: string | null, locale: Locale): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(d);
}

/**
 * Modular Repository & Project Explorer designed for reuse in future
 * Advanced Project Explorer views. Supports search, multi-language filtering,
 * ownership toggle, demo-only filter, sorting, and shareable URL state.
 */
export function RepositoryExplorer({
  locale,
  dict,
  items,
  availableLanguages,
  syncUrl = true,
}: RepositoryExplorerProps) {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<ExplorerFilterState>(() =>
    syncUrl
      ? parseExplorerFiltersFromSearchParams(searchParams)
      : DEFAULT_EXPLORER_FILTERS
  );
  const isPopStateRef = useRef(false);

  // Sync active filters back to URL query string without triggering page navigation
  useEffect(() => {
    if (!syncUrl || typeof window === "undefined") return;
    if (isPopStateRef.current) {
      isPopStateRef.current = false;
      return;
    }
    const nextParams = serializeExplorerFiltersToSearchParams(filters);
    const qs = nextParams.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [filters, syncUrl]);

  // Browser back / forward compatibility
  useEffect(() => {
    if (!syncUrl || typeof window === "undefined") return;
    const onPopState = () => {
      isPopStateRef.current = true;
      setFilters(
        parseExplorerFiltersFromSearchParams(
          new URLSearchParams(window.location.search)
        )
      );
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [syncUrl]);

  const filteredItems = useMemo(
    () => filterAndSortRepositoriesWithMeta(items, filters, locale),
    [items, filters, locale]
  );

  const hasActiveFilters =
    filters.query.trim().length > 0 ||
    filters.languages.length > 0 ||
    filters.ownership !== "all" ||
    filters.demoOnly ||
    filters.sort !== "updated";

  const toggleLanguage = (language: string) => {
    setFilters((prev) => {
      const exists = prev.languages.includes(language);
      return {
        ...prev,
        languages: exists
          ? prev.languages.filter((l) => l !== language)
          : [...prev.languages, language],
      };
    });
  };

  const resultsText = dict.resultsCountLabel
    .replace("{count}", String(filteredItems.length))
    .replace("{total}", String(items.length));

  return (
    <section
      id="repository-explorer"
      aria-labelledby="explorer-heading"
      className="border border-[var(--hairline-dark)] bg-graphite/35 p-5 sm:p-8"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--hairline-dark)] pb-5 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <h2 id="explorer-heading" className="font-display text-2xl font-bold text-paper sm:text-3xl">
            {dict.heading}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-silver">{dict.lead}</p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span
            aria-live="polite"
            data-testid="explorer-results-count"
            className="font-mono font-medium text-periwinkle tabular-nums"
          >
            {resultsText}
          </span>
          {hasActiveFilters ? (
            <button
              type="button"
              data-testid="explorer-clear-filters"
              onClick={() => setFilters(DEFAULT_EXPLORER_FILTERS)}
              className="inline-flex items-center gap-1 border border-[var(--hairline-dark)] px-2.5 py-1 text-silver transition-colors hover:border-paper hover:text-paper"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              <span>{dict.clearFilters}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <label htmlFor="explorer-search" className="sr-only">
              {dict.searchLabel}
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver/70"
              aria-hidden="true"
            />
            <input
              id="explorer-search"
              type="search"
              value={filters.query}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, query: e.target.value }))
              }
              placeholder={dict.searchPlaceholder}
              className="min-h-[42px] w-full border border-[var(--hairline-dark)] bg-obsidian py-2 pl-9 pr-3 text-sm text-paper placeholder:text-silver/60 focus:border-periwinkle focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label={dict.ownershipLabel}
            className="flex border border-[var(--hairline-dark)] bg-obsidian p-0.5 text-xs md:col-span-3"
          >
            {(
              [
                { value: "all", label: dict.ownershipAll },
                { value: "owned", label: dict.ownershipOwned },
                { value: "team", label: dict.ownershipTeam },
              ] as { value: ExplorerOwnershipFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={filters.ownership === opt.value}
                onClick={() =>
                  setFilters((prev) => ({ ...prev, ownership: opt.value }))
                }
                className={`flex-1 px-2.5 py-2 transition-colors ${
                  filters.ownership === opt.value
                    ? "bg-paper font-semibold text-ink"
                    : "text-silver hover:text-paper"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="flex min-h-[42px] cursor-pointer items-center gap-2 border border-[var(--hairline-dark)] bg-obsidian px-3 text-xs text-silver transition-colors hover:border-periwinkle md:col-span-2">
            <input
              type="checkbox"
              checked={filters.demoOnly}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, demoOnly: e.target.checked }))
              }
              className="h-4 w-4 accent-[#9299FF]"
            />
            <span>{dict.demoOnlyLabel}</span>
          </label>

          <div className="md:col-span-2">
            <label htmlFor="explorer-sort" className="sr-only">
              {dict.sortLabel}
            </label>
            <select
              id="explorer-sort"
              value={filters.sort}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sort: e.target.value as ExplorerSortMode,
                }))
              }
              className="min-h-[42px] w-full border border-[var(--hairline-dark)] bg-obsidian px-3 text-xs text-paper focus:border-periwinkle focus:outline-none"
            >
              {(Object.keys(dict.sortOptions) as (keyof Dictionary["activityPage"]["explorer"]["sortOptions"])[]).map((key) => (
                <option key={key} value={key}>
                  {dict.sortOptions[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          role="group"
          aria-label={dict.languagesLabel}
          className="flex flex-wrap items-center gap-2"
        >
          <span className="mr-1 text-xs text-silver">{dict.languagesLabel}:</span>
          {availableLanguages.map((lang) => {
            const active = filters.languages.includes(lang);
            return (
              <button
                key={lang}
                type="button"
                aria-pressed={active}
                onClick={() => toggleLanguage(lang)}
                className={`border px-2.5 py-1 text-xs transition-colors ${
                  active
                    ? "border-periwinkle bg-periwinkle font-semibold text-obsidian"
                    : "border-[var(--hairline-dark)] bg-obsidian/50 text-silver hover:border-periwinkle/70 hover:text-paper"
                }`}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results list */}
      {filteredItems.length === 0 ? (
        <div className="mt-6 border border-dashed border-[var(--hairline-dark)] p-8 text-center">
          <p className="text-sm text-silver">{dict.emptyState}</p>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-[var(--hairline-dark)] border-y border-[var(--hairline-dark)]">
          {filteredItems.map(({ item }) => (
            <article
              key={item.slug}
              data-testid={`explorer-item-${item.slug}`}
              className="grid gap-4 py-5 lg:grid-cols-12 lg:items-start"
            >
              <div className="space-y-1.5 lg:col-span-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg font-semibold text-paper">
                    <Link
                      href={localePath(locale, `/projects/${item.slug}`)}
                      className="hover:text-periwinkle hover:underline"
                    >
                      <HighlightText
                        text={item.title[locale]}
                        query={filters.query}
                      />
                    </Link>
                  </h3>
                  <span
                    className={`border px-2 py-0.5 text-[11px] font-medium ${
                      item.ownership === "team"
                        ? "border-amber-400/50 text-amber-200"
                        : "border-[var(--hairline-dark)] text-silver"
                    }`}
                  >
                    {item.ownership === "team" ? dict.teamBadge : dict.ownedBadge}
                  </span>
                  {item.discoveredAutomatically ? (
                    <span className="border border-periwinkle/45 px-2 py-0.5 text-[11px] text-periwinkle">
                      {dict.autoDiscoveredBadge}
                    </span>
                  ) : null}
                </div>
                <p className="text-xs leading-relaxed text-silver">
                  <HighlightText
                    text={item.summary[locale]}
                    query={filters.query}
                  />
                </p>
                <p className="font-mono text-[11px] text-silver/75">
                  {item.fullName}
                </p>
              </div>

              <div className="space-y-2 lg:col-span-4">
                <div className="flex flex-wrap gap-1.5">
                  {item.languages.map((lang) => (
                    <span
                      key={lang}
                      className="border border-[var(--hairline-dark)] bg-obsidian px-2 py-0.5 text-[11px] text-paper"
                    >
                      {lang}
                    </span>
                  ))}
                  {item.topics.slice(0, 3).map((topic) => (
                    <span
                      key={topic}
                      className="border border-[var(--hairline-dark)] px-2 py-0.5 text-[11px] text-silver/85"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-silver tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3 w-3 text-periwinkle/80" aria-hidden="true" />
                    <span className="sr-only">{dict.starsLabel}:</span>
                    {item.stargazersCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="h-3 w-3 text-silver/80" aria-hidden="true" />
                    <span className="sr-only">{dict.forksLabel}:</span>
                    {item.forksCount}
                  </span>
                  <span>
                    {dict.createdLabel}: {formatUtcDate(item.createdAt, locale)}
                  </span>
                  <span>
                    {dict.updatedLabel}: {formatUtcDate(item.pushedAt, locale)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 lg:col-span-3 lg:flex-col lg:items-end lg:gap-1">
                <Link
                  href={localePath(locale, `/projects/${item.slug}`)}
                  className="inline-flex min-h-[28px] items-center gap-1 py-1 text-xs font-semibold text-paper hover:text-periwinkle hover:underline"
                >
                  <span>{dict.caseStudyLink}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                {item.demoId ? (
                  <Link
                    href={`${localePath(locale, "/lab")}?demo=${item.demoId}`}
                    className="inline-flex min-h-[28px] items-center gap-1 py-1 text-xs font-medium text-periwinkle hover:underline"
                  >
                    <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{dict.labDemoLink}</span>
                  </Link>
                ) : null}
                <a
                  href={item.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[28px] items-center gap-1 py-1 text-xs text-silver hover:text-paper hover:underline"
                >
                  <span>{dict.githubLink}</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {syncUrl ? (
        <p className="mt-4 text-xs text-silver/80">{dict.shareHint}</p>
      ) : null}
    </section>
  );
}
