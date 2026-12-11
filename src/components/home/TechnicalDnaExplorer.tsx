"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { TechnicalDnaNode } from "@/config/profile";
import type { ProjectConfig } from "@/config/projects-allowlist";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface TechnicalDnaExplorerProps {
  locale: Locale;
  dict: Dictionary;
  nodes: TechnicalDnaNode[];
  projects: ProjectConfig[];
}

export function TechnicalDnaExplorer({
  locale,
  dict,
  nodes,
  projects,
}: TechnicalDnaExplorerProps) {
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? "");
  const activeNode = nodes.find((node) => node.id === selectedId) ?? nodes[0];

  if (!activeNode) return null;

  const linkedProjects = projects.filter((project) =>
    activeNode.evidenceProjectSlugs.includes(project.slug)
  );

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <div
        role="tablist"
        aria-label={dict.home.dna.title}
        className="flex flex-col border-t border-[var(--hairline-dark)] lg:col-span-5"
      >
        {nodes.map((node, index) => {
          const isSelected = node.id === activeNode.id;
          return (
            <button
              key={node.id}
              type="button"
              role="tab"
              id={`dna-tab-${node.id}`}
              aria-selected={isSelected}
              aria-controls={`dna-panel-${node.id}`}
              onClick={() => setSelectedId(node.id)}
              className={`group flex items-baseline justify-between gap-4 border-b border-[var(--hairline-dark)] py-5 text-left transition-colors ${
                isSelected
                  ? "text-paper"
                  : "text-silver hover:text-paper"
              }`}
            >
              <span className="flex items-baseline gap-4">
                <span className="font-mono text-xs text-periwinkle tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="font-display text-xl font-medium sm:text-2xl">
                  {node.label[locale]}
                </span>
              </span>
              <span
                className={`text-xs transition-colors ${
                  isSelected ? "text-periwinkle" : "text-silver/70"
                }`}
              >
                {dict.home.dna.tierLabels[node.tier]}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`dna-panel-${activeNode.id}`}
        aria-labelledby={`dna-tab-${activeNode.id}`}
        className="flex flex-col justify-between border border-[var(--hairline-dark)] bg-graphite/60 p-6 sm:p-10 lg:col-span-7"
      >
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline-dark)] pb-4">
            <h3 className="font-display text-2xl font-semibold text-paper sm:text-3xl">
              {activeNode.label[locale]}
            </h3>
            <span className="border border-periwinkle/45 px-3 py-1 text-xs font-medium text-periwinkle">
              {dict.home.dna.tierLabels[activeNode.tier]}
            </span>
          </div>

          <p className="max-w-2xl text-base leading-relaxed text-silver sm:text-lg">
            {activeNode.summary[locale]}
          </p>

          <div className="space-y-2">
            <h4 className="text-sm font-medium text-paper">
              {dict.home.dna.artifactsHeading}
            </h4>
            <div className="flex flex-wrap gap-2">
              {activeNode.verifiedArtifacts.map((artifact) => (
                <code
                  key={artifact}
                  className="border border-[var(--hairline-dark)] bg-obsidian/80 px-2.5 py-1 font-mono text-xs text-paper"
                >
                  {artifact}
                </code>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-[var(--hairline-dark)] pt-6">
          <h4 className="mb-3 text-sm font-medium text-paper">
            {dict.home.dna.evidenceHeading}
          </h4>
          {linkedProjects.length > 0 ? (
            <div className="flex flex-wrap gap-3">
              {linkedProjects.map((project) => (
                <Link
                  key={project.slug}
                  href={localePath(locale, `/projects/${project.slug}`)}
                  className="inline-flex items-center gap-2 border border-[var(--hairline-dark)] bg-obsidian px-4 py-2 text-sm text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                >
                  <span>{project.title[locale]}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-silver">
              {dict.home.dna.noLinkedProjects}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
