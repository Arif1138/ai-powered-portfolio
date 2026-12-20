"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { ArrowUpRight, FlaskConical, MessageSquareText, X } from "lucide-react";
import {
  ATLAS_CONCEPT_MAP,
  type AtlasProjectRecord,
} from "@/lib/projects/atlas-shared";
import { getRelatedProjects } from "@/lib/projects/related";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { announceModalOpen, subscribeModalOpen } from "@/lib/ui/modal-bus";

interface ProjectQuickViewDialogProps {
  locale: Locale;
  dict: Dictionary;
  project: AtlasProjectRecord;
  allProjects: readonly AtlasProjectRecord[];
  onClose: () => void;
  onSelectProject: (slug: string) => void;
}

function formatDateUtc(iso: string | null, locale: Locale, fallback: string): string {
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

export default function ProjectQuickViewDialog({
  locale,
  dict,
  project,
  allProjects,
  onClose,
  onSelectProject,
}: ProjectQuickViewDialogProps) {
  const aDict = dict.projectsPage.atlas;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const related = useMemo(
    () => getRelatedProjects(project.slug, allProjects, 3),
    [project.slug, allProjects]
  );

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    announceModalOpen("project-quick-view");
    closeButtonRef.current?.focus();

    const unsub = subscribeModalOpen("project-quick-view", () => onClose());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      unsub();
      previousFocus?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-heading"
      data-testid="project-quick-view-dialog"
      className="fixed inset-0 z-50 flex items-end justify-end bg-obsidian/75 backdrop-blur-xs sm:items-stretch"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden border-t border-[var(--hairline-dark)] bg-obsidian shadow-2xl overscroll-contain sm:max-h-full sm:border-l sm:border-t-0"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--hairline-dark)] bg-graphite px-5 py-4 sm:px-6">
          <div className="space-y-1">
            <p className="text-xs text-periwinkle">{aDict.quickViewTitle}</p>
            <h2
              id="quick-view-heading"
              className="font-display text-2xl font-bold text-paper"
            >
              {project.title[locale]}
            </h2>
            <p className="text-sm text-silver">{project.subtitle[locale]}</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={aDict.quickViewClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[var(--hairline-dark)] text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-6">
          <div className="flex flex-wrap gap-2 text-xs">
            <span
              className={`border px-2.5 py-1 ${
                project.ownership === "team"
                  ? "border-amber-300/60 text-amber-200"
                  : "border-periwinkle/55 text-periwinkle"
              }`}
            >
              {project.ownership === "team"
                ? `${dict.caseStudy.ownershipTeam} (${project.teamSize})`
                : dict.caseStudy.ownershipSolo}
            </span>
            {project.tier === "featured" ? (
              <span className="border border-[var(--hairline-dark)] px-2.5 py-1 text-paper">
                {aDict.featuredBadge}
              </span>
            ) : null}
            {project.demoId ? (
              <span className="inline-flex items-center gap-1 border border-periwinkle/45 bg-periwinkle/10 px-2.5 py-1 text-periwinkle">
                <FlaskConical className="h-3 w-3" aria-hidden="true" />
                {aDict.demoBadge}
              </span>
            ) : null}
          </div>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-silver">
              {aDict.quickViewOverview}
            </h3>
            <p className="text-sm leading-relaxed text-paper/90 sm:text-base">
              {project.summary[locale]}
            </p>
          </section>

          <dl className="grid gap-4 border-y border-[var(--hairline-dark)] py-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-silver">{aDict.quickViewStack}</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {project.languages.map((lang) => (
                  <span
                    key={lang}
                    className="border border-[var(--hairline-dark)] px-2 py-0.5 font-mono text-xs text-paper"
                  >
                    {lang}
                  </span>
                ))}
              </dd>
              {project.tools.length > 0 ? (
                <dd className="mt-2 text-xs text-silver">
                  {project.tools.slice(0, 6).join(", ")}
                </dd>
              ) : (
                <dd className="mt-2 text-xs text-silver/75">
                  {aDict.quickViewNoToolsNote}
                </dd>
              )}
            </div>
            <div>
              <dt className="text-xs text-silver">{aDict.quickViewDates}</dt>
              <dd className="mt-1.5 space-y-1 font-mono text-xs text-paper tabular-nums">
                <div>
                  {aDict.compareRows.createdAt}:{" "}
                  {formatDateUtc(project.createdAt, locale, aDict.compareNotVerified)}
                </div>
                <div>
                  {aDict.compareRows.pushedAt}:{" "}
                  {formatDateUtc(project.pushedAt, locale, aDict.compareNotVerified)}
                </div>
              </dd>
              <dd className="mt-1.5 text-[11px] text-silver/80">
                {aDict.comparePushDisclaimer}
              </dd>
            </div>
          </dl>

          {project.concepts.length > 0 || project.algorithmsAndStructures.length > 0 ? (
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-silver">
                {aDict.quickViewConcepts}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {project.concepts.map((c) => (
                  <span
                    key={c}
                    className="border border-periwinkle/35 bg-graphite/60 px-2.5 py-1 text-xs text-paper"
                  >
                    {ATLAS_CONCEPT_MAP[c]?.label[locale] ?? c}
                  </span>
                ))}
              </div>
              {project.algorithmsAndStructures.length > 0 ? (
                <ul className="mt-2 space-y-1 text-xs text-silver">
                  {project.algorithmsAndStructures.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}

          <section className="space-y-2">
            {project.demoId ? (
              <Link
                href={localePath(locale, `/lab?demo=${project.demoId}`)}
                className="inline-flex min-h-[40px] items-center gap-2 border border-periwinkle/65 bg-periwinkle/15 px-4 py-2 text-sm font-medium text-periwinkle transition-colors hover:bg-periwinkle hover:text-obsidian"
              >
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                <span>{aDict.quickViewDemoLink}</span>
              </Link>
            ) : (
              <p className="text-xs text-silver">{aDict.quickViewNoDemoNote}</p>
            )}
          </section>

          {related.length > 0 ? (
            <section className="space-y-3 border-t border-[var(--hairline-dark)] pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-silver">
                {aDict.quickViewRelated}
              </h3>
              <div className="grid gap-2.5">
                {related.map((rel) => (
                  <button
                    key={rel.project.slug}
                    type="button"
                    onClick={() => onSelectProject(rel.project.slug)}
                    className="flex flex-col items-start gap-1 border border-[var(--hairline-dark)] bg-graphite/40 p-3 text-left transition-colors hover:border-periwinkle"
                  >
                    <span className="font-display text-sm font-semibold text-paper">
                      {rel.project.title[locale]}
                    </span>
                    <span className="text-xs text-silver">
                      {rel.reasons[locale].join(" / ")}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--hairline-dark)] bg-graphite px-5 py-4 sm:px-6">
          <Link
            href={localePath(locale, `/projects/${project.slug}`)}
            className="inline-flex min-h-[40px] items-center gap-1.5 bg-periwinkle px-4 py-2 text-sm font-semibold text-obsidian transition-opacity hover:opacity-90"
          >
            <span>{aDict.quickViewFullCaseStudy}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a
            href={project.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 border border-[var(--hairline-dark)] px-3.5 py-2 text-sm text-paper hover:border-paper"
          >
            <span>{aDict.quickViewSourceCode}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <Link
            href={localePath(locale, `/projects/${project.slug}#project-contextual-ai`)}
            className="inline-flex min-h-[40px] items-center gap-1.5 border border-periwinkle/50 px-3.5 py-2 text-sm text-periwinkle hover:bg-periwinkle/15"
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            <span>{aDict.quickViewAskAi}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
