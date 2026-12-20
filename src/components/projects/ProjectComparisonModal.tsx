"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, FlaskConical, X } from "lucide-react";
import type { AtlasProjectRecord } from "@/lib/projects/atlas-shared";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { announceModalOpen, subscribeModalOpen } from "@/lib/ui/modal-bus";

interface ProjectComparisonModalProps {
  locale: Locale;
  dict: Dictionary;
  projects: readonly AtlasProjectRecord[];
  onClose: () => void;
  onRemoveSlug: (slug: string) => void;
}

function formatUtcDate(iso: string | null, locale: Locale, fallback: string): string {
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

function formatLanguageBytes(proj: AtlasProjectRecord): string {
  if (Object.keys(proj.languageBytes).length === 0) {
    return proj.languages.join(", ");
  }
  return proj.languages
    .map((lang) => {
      const b = proj.languageBytes[lang];
      return typeof b === "number" && b > 0
        ? `${lang} (${b.toLocaleString("en-US")} B)`
        : lang;
    })
    .join(", ");
}

export default function ProjectComparisonModal({
  locale,
  dict,
  projects,
  onClose,
  onRemoveSlug,
}: ProjectComparisonModalProps) {
  const aDict = dict.projectsPage.atlas;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    announceModalOpen("project-compare");
    closeButtonRef.current?.focus();

    const unsub = subscribeModalOpen("project-compare", () => onClose());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      unsub();
      previousFocus?.focus?.();
    };
  }, [onClose]);

  const handleCopyShareLink = async () => {
    const slugs = projects.map((p) => p.slug).join(",");
    const basePath = localePath(locale, "/projects");
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${basePath}?compare=${encodeURIComponent(slugs)}`
        : `${basePath}?compare=${encodeURIComponent(slugs)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard API may be blocked in insecure contexts
    }
  };

  const rows: {
    key: keyof Dictionary["projectsPage"]["atlas"]["compareRows"];
    render: (proj: AtlasProjectRecord) => React.ReactNode;
  }[] = [
    {
      key: "ownership",
      render: (proj) => (
        <span
          className={
            proj.ownership === "team" ? "text-amber-200" : "text-periwinkle"
          }
        >
          {proj.ownership === "team"
            ? `${dict.caseStudy.ownershipTeam} (${proj.teamSize})`
            : dict.caseStudy.ownershipSolo}
        </span>
      ),
    },
    {
      key: "languages",
      render: (proj) => (
        <span className="font-mono text-xs text-paper">
          {formatLanguageBytes(proj)}
        </span>
      ),
    },
    {
      key: "tools",
      render: (proj) =>
        proj.tools.length > 0 ? (
          <span className="text-xs text-paper">{proj.tools.join(", ")}</span>
        ) : (
          <span className="text-xs italic text-silver/80">
            {aDict.compareNotVerified}
          </span>
        ),
    },
    {
      key: "purpose",
      render: (proj) => (
        <span className="text-xs leading-relaxed text-silver">
          {proj.problemStatement[locale] || aDict.compareNotVerified}
        </span>
      ),
    },
    {
      key: "algorithms",
      render: (proj) =>
        proj.algorithmsAndStructures.length > 0 ? (
          <ul className="space-y-1 text-xs text-paper">
            {proj.algorithmsAndStructures.map((a) => (
              <li key={a}>• {a}</li>
            ))}
          </ul>
        ) : (
          <span className="text-xs italic text-silver/80">
            {aDict.compareNotVerified}
          </span>
        ),
    },
    {
      key: "architecture",
      render: (proj) => (
        <span className="text-xs leading-relaxed text-silver">
          {proj.architectureSummary[locale] || aDict.compareNotVerified}
        </span>
      ),
    },
    {
      key: "demo",
      render: (proj) =>
        proj.demoId ? (
          <Link
            href={localePath(locale, `/lab?demo=${proj.demoId}`)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-periwinkle hover:underline"
          >
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{aDict.quickViewDemoLink}</span>
          </Link>
        ) : (
          <span className="text-xs text-silver">{aDict.noDemoLabel}</span>
        ),
    },
    {
      key: "createdAt",
      render: (proj) => (
        <span className="font-mono text-xs tabular-nums text-paper">
          {formatUtcDate(proj.createdAt, locale, aDict.compareNotVerified)}
        </span>
      ),
    },
    {
      key: "pushedAt",
      render: (proj) => (
        <span className="font-mono text-xs tabular-nums text-paper">
          {formatUtcDate(proj.pushedAt, locale, aDict.compareNotVerified)}
        </span>
      ),
    },
    {
      key: "links",
      render: (proj) => (
        <div className="flex flex-wrap gap-3 text-xs">
          <Link
            href={localePath(locale, `/projects/${proj.slug}`)}
            className="inline-flex items-center gap-1 text-periwinkle hover:underline"
          >
            <span>{dict.home.projects.viewCaseStudy}</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
          <a
            href={proj.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-silver hover:text-paper hover:underline"
          >
            <span>GitHub</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      ),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-heading"
      data-testid="project-compare-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 p-3 backdrop-blur-xs sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden border border-[var(--hairline-dark)] bg-obsidian shadow-2xl overscroll-contain"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--hairline-dark)] bg-graphite px-5 py-4 sm:px-6">
          <div className="space-y-1">
            <h2
              id="compare-modal-heading"
              className="font-display text-2xl font-bold text-paper"
            >
              {aDict.compareModalTitle}
            </h2>
            <p className="max-w-3xl text-xs text-silver sm:text-sm">
              {aDict.compareModalLead}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex min-h-[38px] items-center gap-1.5 border border-periwinkle/55 px-3 py-1.5 text-xs font-medium text-periwinkle transition-colors hover:bg-periwinkle hover:text-obsidian"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{aDict.compareLinkCopied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{aDict.compareCopyLink}</span>
                </>
              )}
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={aDict.compareCloseLabel}
              className="inline-flex h-10 w-10 items-center justify-center border border-[var(--hairline-dark)] text-paper hover:border-periwinkle hover:text-periwinkle"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {projects.length < 2 ? (
            <p className="text-sm text-silver">{aDict.compareMinHint}</p>
          ) : (
            <>
              {/* Desktop / Tablet Matrix */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full table-fixed border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--hairline-dark)]">
                      <th className="w-44 py-3 pr-4 text-xs font-medium text-silver">
                        —
                      </th>
                      {projects.map((proj) => (
                        <th key={proj.slug} className="px-4 py-3 align-top">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-display text-lg font-bold text-paper">
                                {proj.title[locale]}
                              </div>
                              <div className="font-mono text-[11px] font-normal text-silver">
                                {proj.owner}/{proj.repo}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveSlug(proj.slug)}
                              aria-label={`${aDict.compareClearLabel} ${proj.title[locale]}`}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center border border-[var(--hairline-dark)] text-silver hover:border-paper hover:text-paper"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline-dark)]/70">
                    {rows.map((row) => (
                      <tr key={row.key}>
                        <th className="py-4 pr-4 align-top text-xs font-medium text-silver">
                          {aDict.compareRows[row.key]}
                        </th>
                        {projects.map((proj) => (
                          <td key={proj.slug} className="px-4 py-4 align-top">
                            {row.render(proj)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="space-y-4 md:hidden">
                {projects.map((proj) => (
                  <article
                    key={proj.slug}
                    className="space-y-3 border border-[var(--hairline-dark)] bg-graphite/40 p-4"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-[var(--hairline-dark)] pb-3">
                      <div>
                        <h3 className="font-display text-lg font-bold text-paper">
                          {proj.title[locale]}
                        </h3>
                        <p className="font-mono text-[11px] text-silver">
                          {proj.owner}/{proj.repo}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveSlug(proj.slug)}
                        aria-label={`${aDict.compareClearLabel} ${proj.title[locale]}`}
                        className="inline-flex h-8 w-8 items-center justify-center border border-[var(--hairline-dark)] text-silver hover:text-paper"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <dl className="space-y-3">
                      {rows.map((row) => (
                        <div key={row.key}>
                          <dt className="text-[11px] font-medium text-silver">
                            {aDict.compareRows[row.key]}
                          </dt>
                          <dd className="mt-1">{row.render(proj)}</dd>
                        </div>
                      ))}
                    </dl>
                  </article>
                ))}
              </div>

              <p className="mt-5 text-[11px] text-silver/80">
                {aDict.comparePushDisclaimer}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
