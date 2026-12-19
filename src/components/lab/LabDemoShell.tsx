"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import type { LabDemoDefinition } from "@/lib/lab/types";

interface LabDemoShellProps {
  demo: LabDemoDefinition;
  locale: Locale;
  dict: Dictionary;
  canvasSlot: React.ReactNode;
  controlsSlot: React.ReactNode;
  stateBarSlot?: React.ReactNode;
  showCaseStudyLink?: boolean;
}

export function LabDemoShell({
  demo,
  locale,
  dict,
  canvasSlot,
  controlsSlot,
  stateBarSlot,
  showCaseStudyLink = true,
}: LabDemoShellProps) {
  const lab = dict.labPage;

  return (
    <section
      aria-labelledby={`lab-demo-title-${demo.id}`}
      data-lab-demo={demo.id}
      className="space-y-6 border border-[var(--hairline-dark)] bg-graphite/45 p-5 sm:p-7"
    >
      {/* Header & Adaptation Disclosure */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--hairline-dark)] pb-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="border border-periwinkle/55 bg-periwinkle/12 px-2.5 py-1 font-medium text-periwinkle">
              {lab.adaptationLabel} {demo.owner}/{demo.repo}
            </span>
            <span className="border border-[var(--hairline-dark)] px-2.5 py-1 font-mono text-silver">
              {demo.language} · {demo.sourceFile}
            </span>
          </div>
          <h2
            id={`lab-demo-title-${demo.id}`}
            className="font-display text-2xl font-bold tracking-tight text-paper sm:text-3xl"
          >
            {demo.title[locale]}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-silver">
            {demo.tagline[locale]}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 text-xs">
          <a
            href={demo.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3 py-1.5 font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
          >
            <span>{lab.viewSourceLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          {showCaseStudyLink ? (
            <Link
              href={localePath(locale, `/projects/${demo.projectSlug}`)}
              className="inline-flex min-h-[38px] items-center gap-1.5 border border-periwinkle/50 bg-periwinkle/10 px-3 py-1.5 font-medium text-periwinkle transition-colors hover:bg-periwinkle hover:text-obsidian"
            >
              <span>{lab.viewCaseStudyLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      {/* Live Execution State Bar */}
      {stateBarSlot ? (
        <div
          aria-live="polite"
          className="border border-[var(--hairline-dark)] bg-obsidian/85 px-4 py-3"
        >
          <p className="mb-1.5 text-[11px] font-medium text-silver">
            {lab.stateHeading}
          </p>
          {stateBarSlot}
        </div>
      ) : null}

      {/* Main Interactive Canvas + Controls Grid */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 border border-[var(--hairline-dark)] bg-obsidian/90 p-4 sm:p-5 lg:col-span-8">
          {canvasSlot}
        </div>
        <div className="min-w-0 space-y-5 border border-[var(--hairline-dark)] bg-obsidian/70 p-4 sm:p-5 lg:col-span-4">
          {controlsSlot}
        </div>
      </div>

      {/* Algorithm Explanation & Original vs. Extension Comparison */}
      <div className="grid gap-5 border-t border-[var(--hairline-dark)] pt-5 md:grid-cols-3">
        <div className="space-y-2">
          <h3 className="font-display text-sm font-semibold text-paper">
            {lab.algorithmHeading}
          </h3>
          <p className="text-xs leading-relaxed text-silver sm:text-sm">
            {demo.explanation[locale]}
          </p>
        </div>

        <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
          <h3 className="font-display text-sm font-semibold text-periwinkle">
            {lab.originalHeading}
          </h3>
          <ul className="space-y-1.5 text-xs leading-relaxed text-silver">
            {demo.originalFeatures[locale].map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
          <h3 className="font-display text-sm font-semibold text-paper">
            {lab.extensionsHeading}
          </h3>
          <ul className="space-y-1.5 text-xs leading-relaxed text-silver">
            {demo.browserExtensions[locale].map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
