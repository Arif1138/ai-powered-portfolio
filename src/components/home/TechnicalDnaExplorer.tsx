"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { TechnicalDnaNode } from "@/config/profile";
import type { ProjectConfig } from "@/config/projects-allowlist";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { gsap, registerGsapPlugins, useGSAP } from "@/lib/motion/gsap-setup";

interface TechnicalDnaExplorerProps {
  locale: Locale;
  dict: Dictionary;
  nodes: TechnicalDnaNode[];
  projects: ProjectConfig[];
}

const NODE_COORDS: { x: number; y: number }[] = [
  { x: 180, y: 42 },
  { x: 296, y: 108 },
  { x: 296, y: 232 },
  { x: 180, y: 298 },
  { x: 64, y: 232 },
  { x: 64, y: 108 },
];

export function TechnicalDnaExplorer({
  locale,
  dict,
  nodes,
  projects,
}: TechnicalDnaExplorerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pulseRingRef = useRef<SVGCircleElement>(null);
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? "");

  const activeIndex = Math.max(
    0,
    nodes.findIndex((node) => node.id === selectedId)
  );
  const activeNode = nodes[activeIndex] ?? nodes[0];
  const activeCoord = NODE_COORDS[activeIndex % NODE_COORDS.length] ?? {
    x: 180,
    y: 170,
  };

  const { contextSafe } = useGSAP(
    () => {
      registerGsapPlugins();
    },
    { scope: containerRef }
  );

  const handleSelect = contextSafe((id: string, index: number) => {
    setSelectedId(id);
    const coord = NODE_COORDS[index % NODE_COORDS.length];
    if (!coord || !pulseRingRef.current) return;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      gsap.set(pulseRingRef.current, { attr: { cx: coord.x, cy: coord.y } });
      return;
    }
    gsap.to(pulseRingRef.current, {
      attr: { cx: coord.x, cy: coord.y },
      duration: 0.35,
      ease: "power2.out",
    });
  });

  if (!activeNode) return null;

  const linkedProjects = projects.filter((project) =>
    activeNode.evidenceProjectSlugs.includes(project.slug)
  );

  return (
    <div ref={containerRef} className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <div className="space-y-6 lg:col-span-5">
        {/* Interactive Phase Topology Graph */}
        <div
          data-dna-reveal="true"
          className="border border-[var(--hairline-dark)] bg-graphite/40 p-4"
        >
          <svg
            viewBox="0 0 360 340"
            role="img"
            aria-label={dict.home.dna.title}
            className="mx-auto h-auto w-full max-w-[320px]"
            fill="none"
          >
            <circle
              cx="180"
              cy="170"
              r="128"
              stroke="rgba(240,240,232,0.14)"
              strokeDasharray="4 6"
            />
            <circle
              cx="180"
              cy="170"
              r="34"
              stroke="rgba(146,153,255,0.35)"
            />
            <text
              x="180"
              y="174"
              textAnchor="middle"
              fill="#A6ABB8"
              fontSize="11"
              fontFamily="var(--font-mono)"
            >
              DNA
            </text>

            {/* Connecting spokes */}
            {nodes.map((node, index) => {
              const coord = NODE_COORDS[index % NODE_COORDS.length]!;
              const isSelected = node.id === activeNode.id;
              return (
                <line
                  key={`spoke-${node.id}`}
                  x1="180"
                  y1="170"
                  x2={coord.x}
                  y2={coord.y}
                  stroke={isSelected ? "#9299FF" : "rgba(240,240,232,0.16)"}
                  strokeWidth={isSelected ? "1.75" : "1"}
                />
              );
            })}

            {/* Moving focus ring */}
            <circle
              ref={pulseRingRef}
              cx={activeCoord.x}
              cy={activeCoord.y}
              r="20"
              stroke="#9299FF"
              strokeOpacity="0.6"
              strokeWidth="1.25"
            />

            {/* Interactive SVG nodes */}
            {nodes.map((node, index) => {
              const coord = NODE_COORDS[index % NODE_COORDS.length]!;
              const isSelected = node.id === activeNode.id;
              return (
                <g
                  key={`node-${node.id}`}
                  role="button"
                  tabIndex={0}
                  aria-label={node.label[locale]}
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(node.id, index)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      handleSelect(node.id, index);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  <circle
                    cx={coord.x}
                    cy={coord.y}
                    r="13"
                    fill={isSelected ? "#9299FF" : "#151820"}
                    stroke={isSelected ? "#F0F0E8" : "rgba(240,240,232,0.45)"}
                    strokeWidth="1.5"
                  />
                  <text
                    x={coord.x}
                    y={coord.y + 4}
                    textAnchor="middle"
                    fill={isSelected ? "#08090C" : "#F0F0E8"}
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="var(--font-mono)"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div
          role="tablist"
          aria-label={dict.home.dna.title}
          className="flex flex-col border-t border-[var(--hairline-dark)]"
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
                onClick={() => handleSelect(node.id, index)}
                className={`group flex items-baseline justify-between gap-4 border-b border-[var(--hairline-dark)] py-4 text-left transition-colors ${
                  isSelected ? "text-paper" : "text-silver hover:text-paper"
                }`}
              >
                <span className="flex items-baseline gap-4">
                  <span className="font-mono text-xs text-periwinkle tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="font-display text-lg font-medium sm:text-xl">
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
      </div>

      <div
        role="tabpanel"
        id={`dna-panel-${activeNode.id}`}
        aria-labelledby={`dna-tab-${activeNode.id}`}
        data-dna-reveal="true"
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
