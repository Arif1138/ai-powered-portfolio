"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  FlaskConical,
  RotateCcw,
  Table2,
  GitBranch,
} from "lucide-react";
import {
  ATLAS_CONCEPT_MAP,
  buildAtlasGraphData,
  type AtlasGraphNode,
  type AtlasProjectRecord,
} from "@/lib/projects/atlas-shared";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface ProjectAtlasGraphProps {
  locale: Locale;
  dict: Dictionary;
  projects: readonly AtlasProjectRecord[];
  onQuickView: (slug: string) => void;
  onFilterLanguage: (lang: string) => void;
  onFilterConcept: (conceptId: string) => void;
}

const NODE_HALF_W = 86;
const NODE_HALF_H = 16;

export default function ProjectAtlasGraph({
  locale,
  dict,
  projects,
  onQuickView,
  onFilterLanguage,
  onFilterConcept,
}: ProjectAtlasGraphProps) {
  const gDict = dict.projectsPage.atlas.graph;
  const [includeConcepts, setIncludeConcepts] = useState(true);
  const [tableMode, setTableMode] = useState(false);
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const graph = useMemo(
    () =>
      buildAtlasGraphData(projects, {
        includeConcepts,
        page,
        maxProjectsPerPage: 24,
      }),
    [projects, includeConcepts, page]
  );

  const nodeById = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, n])),
    [graph.nodes]
  );

  const activeFocusId = hoveredId ?? selectedId;

  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!activeFocusId) return set;
    set.add(activeFocusId);
    for (const edge of graph.edges) {
      if (edge.from === activeFocusId) set.add(edge.to);
      if (edge.to === activeFocusId) set.add(edge.from);
    }
    return set;
  }, [activeFocusId, graph.edges]);

  const activeNode: AtlasGraphNode | null = selectedId
    ? nodeById.get(selectedId) ?? null
    : null;

  const selectedProject: AtlasProjectRecord | null = useMemo(() => {
    if (!activeNode?.projectSlug) return null;
    return projects.find((p) => p.slug === activeNode.projectSlug) ?? null;
  }, [activeNode, projects]);

  const selectedConnections = useMemo(() => {
    if (!activeNode) return [];
    const linkedIds = new Set<string>();
    for (const edge of graph.edges) {
      if (edge.from === activeNode.id) linkedIds.add(edge.to);
      if (edge.to === activeNode.id) linkedIds.add(edge.from);
    }
    return [...linkedIds]
      .map((id) => nodeById.get(id))
      .filter((n): n is AtlasGraphNode => Boolean(n));
  }, [activeNode, graph.edges, nodeById]);

  // Deterministic keyboard navigation order (column 0 -> 1 -> 2, top-to-bottom)
  const focusOrderIds = useMemo(
    () =>
      [...graph.nodes]
        .sort((a, b) => a.column - b.column || a.y - b.y || a.x - b.x)
        .map((n) => n.id),
    [graph.nodes]
  );

  const handleNodeKeyDown = (
    event: React.KeyboardEvent<SVGGElement>,
    nodeId: string
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelectedId((prev) => (prev === nodeId ? null : nodeId));
      return;
    }
    const idx = focusOrderIds.indexOf(nodeId);
    if (idx === -1) return;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      const nextId = focusOrderIds[(idx + 1) % focusOrderIds.length]!;
      const el = document.getElementById(`atlas-node-${nextId.replace(/[^a-z0-9_-]/gi, "-")}`);
      el?.focus();
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      const prevId =
        focusOrderIds[(idx - 1 + focusOrderIds.length) % focusOrderIds.length]!;
      const el = document.getElementById(`atlas-node-${prevId.replace(/[^a-z0-9_-]/gi, "-")}`);
      el?.focus();
    }
  };

  const formatNodeShort = (node: AtlasGraphNode): string => {
    const raw = node.label[locale];
    const maxLen = node.kind === "project" ? 20 : node.kind === "concept" ? 19 : 14;
    return raw.length <= maxLen ? raw : `${raw.slice(0, maxLen - 1).trimEnd()}…`;
  };

  return (
    <section
      aria-labelledby="atlas-graph-heading"
      data-testid="atlas-knowledge-map"
      className="space-y-5 border border-[var(--hairline-dark)] bg-graphite/35 p-4 sm:p-6"
    >
      {/* Top toolbar */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--hairline-dark)] pb-4 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <h2 id="atlas-graph-heading" className="font-display text-2xl font-bold text-paper">
            {gDict.heading}
          </h2>
          <p className="max-w-2xl text-sm text-silver">{gDict.lead}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            aria-pressed={includeConcepts}
            onClick={() => {
              setIncludeConcepts((prev) => !prev);
              setSelectedId(null);
            }}
            className={`min-h-[36px] border px-3 py-1.5 transition-colors ${
              includeConcepts
                ? "border-periwinkle bg-periwinkle/15 text-periwinkle"
                : "border-[var(--hairline-dark)] text-silver hover:text-paper"
            }`}
          >
            {gDict.showConceptsToggle}
          </button>
          <button
            type="button"
            aria-pressed={tableMode}
            data-testid="atlas-table-toggle"
            onClick={() => setTableMode((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center gap-1.5 border border-[var(--hairline-dark)] px-3 py-1.5 text-silver transition-colors hover:border-paper/40 hover:text-paper"
          >
            {tableMode ? (
              <>
                <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{gDict.showGraphToggle}</span>
              </>
            ) : (
              <>
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{gDict.accessibleTableToggle}</span>
              </>
            )}
          </button>
          {selectedId ? (
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex min-h-[36px] items-center gap-1 border border-[var(--hairline-dark)] px-3 py-1.5 text-silver transition-colors hover:border-paper hover:text-paper"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{gDict.resetSelection}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Legend & Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-silver">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-paper/70 bg-paper/20" aria-hidden="true" />
            {gDict.legendLanguage}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 border border-periwinkle/70 bg-graphite" aria-hidden="true" />
            {gDict.legendProject}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-4 border border-amber-300/80 bg-graphite" aria-hidden="true" />
            {gDict.legendTeam}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-periwinkle" aria-hidden="true" />
            {gDict.legendDemo}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rotate-45 border border-periwinkle/60" aria-hidden="true" />
            {gDict.legendConcept}
          </span>
        </div>

        {graph.isWindowed ? (
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span>
              {gDict.pageWindowLabel
                .replace("{start}", String(graph.windowStart + 1))
                .replace("{end}", String(graph.windowEnd))
                .replace("{total}", String(graph.totalProjects))}
            </span>
            <button
              type="button"
              disabled={graph.currentPage <= 0}
              onClick={() => {
                setPage((p) => Math.max(0, p - 1));
                setSelectedId(null);
              }}
              aria-label={gDict.prevPage}
              className="inline-flex h-8 w-8 items-center justify-center border border-[var(--hairline-dark)] text-paper disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={graph.currentPage >= graph.pageCount - 1}
              onClick={() => {
                setPage((p) => Math.min(graph.pageCount - 1, p + 1));
                setSelectedId(null);
              }}
              aria-label={gDict.nextPage}
              className="inline-flex h-8 w-8 items-center justify-center border border-[var(--hairline-dark)] text-paper disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Main Map + Inspector Grid */}
      {tableMode ? (
        <div
          data-testid="atlas-accessible-table"
          className="overflow-x-auto border border-[var(--hairline-dark)] bg-obsidian"
        >
          <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
            <thead className="border-b border-[var(--hairline-dark)] bg-graphite/60 text-silver">
              <tr>
                <th className="px-4 py-3 font-medium">{gDict.colProjects}</th>
                <th className="px-4 py-3 font-medium">{gDict.colLanguages}</th>
                <th className="px-4 py-3 font-medium">{gDict.colConcepts}</th>
                <th className="px-4 py-3 font-medium text-right">
                  {dict.projectsPage.atlas.listColumns.actions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline-dark)]/70">
              {projects.map((proj) => (
                <tr key={proj.slug} className="hover:bg-graphite/30">
                  <td className="px-4 py-3 font-medium text-paper">
                    <Link
                      href={localePath(locale, `/projects/${proj.slug}`)}
                      className="hover:text-periwinkle hover:underline"
                    >
                      {proj.title[locale]}
                    </Link>
                    {proj.ownership === "team" ? (
                      <span className="ml-2 border border-amber-300/50 px-1.5 py-0.5 text-[10px] text-amber-200">
                        {dict.projectsPage.filterTeam}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-paper">
                    {proj.languages.join(", ")}
                  </td>
                  <td className="px-4 py-3 text-xs text-silver">
                    {proj.concepts
                      .map((c) => ATLAS_CONCEPT_MAP[c]?.label[locale] ?? c)
                      .join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onQuickView(proj.slug)}
                      className="inline-flex min-h-[30px] items-center gap-1 border border-[var(--hairline-dark)] px-2.5 py-1 text-xs text-periwinkle hover:border-periwinkle"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{dict.projectsPage.atlas.quickViewLabel}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-12">
          <div className="overflow-x-auto border border-[var(--hairline-dark)] bg-obsidian p-2 xl:col-span-9">
            <svg
              viewBox={`0 0 ${graph.width} ${graph.height}`}
              role="img"
              aria-label={gDict.heading}
              className="mx-auto block h-auto min-w-[780px] w-full select-none"
            >
              {/* Subtle phase-portrait coordinate background */}
              <defs>
                <radialGradient id="atlas-radial" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="rgba(146,153,255,0.06)" />
                  <stop offset="100%" stopColor="rgba(8,9,12,0)" />
                </radialGradient>
              </defs>
              <rect width={graph.width} height={graph.height} fill="url(#atlas-radial)" />
              <ellipse
                cx={graph.width / 2}
                cy={graph.height / 2}
                rx={graph.width * 0.42}
                ry={graph.height * 0.42}
                fill="none"
                stroke="rgba(240,240,232,0.05)"
                strokeDasharray="4 6"
              />
              <ellipse
                cx={graph.width / 2}
                cy={graph.height / 2}
                rx={graph.width * 0.25}
                ry={graph.height * 0.28}
                fill="none"
                stroke="rgba(146,153,255,0.06)"
              />

              {/* Column headers */}
              <text
                x={115}
                y={26}
                textAnchor="middle"
                fill="#A6ABB8"
                fontSize="11"
                fontFamily="var(--font-body)"
              >
                {gDict.colLanguages}
              </text>
              <text
                x={graph.width / 2}
                y={26}
                textAnchor="middle"
                fill="#F0F0E8"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="var(--font-body)"
              >
                {gDict.colProjects}
              </text>
              {includeConcepts ? (
                <text
                  x={graph.width - 135}
                  y={26}
                  textAnchor="middle"
                  fill="#A6ABB8"
                  fontSize="11"
                  fontFamily="var(--font-body)"
                >
                  {gDict.colConcepts}
                </text>
              ) : null}

              {/* Verified edges */}
              <g aria-hidden="true">
                {graph.edges.map((edge) => {
                  const a = nodeById.get(edge.from);
                  const b = nodeById.get(edge.to);
                  if (!a || !b) return null;

                  const x1 = a.kind === "project" ? a.x + NODE_HALF_W : a.x + 12;
                  const x2 = b.kind === "project" ? b.x - NODE_HALF_W : b.x - 12;
                  const mx = (x1 + x2) / 2;

                  const isHighlighted =
                    !activeFocusId ||
                    edge.from === activeFocusId ||
                    edge.to === activeFocusId;
                  const strokeColor =
                    activeFocusId && isHighlighted
                      ? "#9299FF"
                      : edge.kind === "language"
                        ? "rgba(240,240,232,0.14)"
                        : "rgba(146,153,255,0.14)";
                  const opacity = activeFocusId ? (isHighlighted ? 0.92 : 0.08) : 0.7;

                  return (
                    <path
                      key={edge.id}
                      d={`M ${x1} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${x2} ${b.y}`}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={activeFocusId && isHighlighted ? 1.8 : 1}
                      style={{ opacity }}
                      className="motion-safe:transition-opacity motion-safe:duration-200"
                    />
                  );
                })}
              </g>

              {/* Nodes */}
              {graph.nodes.map((node) => {
                const isSelected = selectedId === node.id;
                const isConnected = !activeFocusId || connectedNodeIds.has(node.id);
                const opacity = isConnected ? 1 : 0.18;
                const domId = `atlas-node-${node.id.replace(/[^a-z0-9_-]/gi, "-")}`;

                return (
                  <g
                    key={node.id}
                    id={domId}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.label[locale]} (${node.connectedCount})`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      setSelectedId((prev) => (prev === node.id ? null : node.id))
                    }
                    onMouseEnter={() => setHoveredId(node.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setHoveredId(node.id)}
                    onBlur={() => setHoveredId(null)}
                    onKeyDown={(e) => handleNodeKeyDown(e, node.id)}
                    style={{ opacity }}
                    className="cursor-pointer outline-none focus-visible:outline-none motion-safe:transition-opacity motion-safe:duration-200"
                  >
                    {node.kind === "language" ? (
                      <>
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={isSelected ? 11 : 8}
                          fill={isSelected ? "#9299FF" : "#151820"}
                          stroke={isSelected ? "#F0F0E8" : "#9299FF"}
                          strokeWidth={1.5}
                        />
                        <text
                          x={node.x - 16}
                          y={node.y + 4}
                          textAnchor="end"
                          fill="#F0F0E8"
                          fontSize="11"
                          fontFamily="var(--font-mono)"
                        >
                          {formatNodeShort(node)}
                        </text>
                      </>
                    ) : node.kind === "concept" ? (
                      <>
                        <rect
                          x={node.x - 7}
                          y={node.y - 7}
                          width={14}
                          height={14}
                          transform={`rotate(45 ${node.x} ${node.y})`}
                          fill={isSelected ? "#9299FF" : "#151820"}
                          stroke={isSelected ? "#F0F0E8" : "rgba(146,153,255,0.85)"}
                          strokeWidth={1.4}
                        />
                        <text
                          x={node.x + 15}
                          y={node.y + 4}
                          textAnchor="start"
                          fill="#D6DAE4"
                          fontSize="10.5"
                          fontFamily="var(--font-body)"
                        >
                          {formatNodeShort(node)}
                        </text>
                      </>
                    ) : (
                      <>
                        <rect
                          x={node.x - NODE_HALF_W}
                          y={node.y - NODE_HALF_H}
                          width={NODE_HALF_W * 2}
                          height={NODE_HALF_H * 2}
                          fill={isSelected ? "#23273A" : "#151820"}
                          stroke={
                            isSelected
                              ? "#9299FF"
                              : node.ownership === "team"
                                ? "rgba(252,211,77,0.75)"
                                : node.tier === "featured"
                                  ? "rgba(146,153,255,0.68)"
                                  : "rgba(240,240,232,0.28)"
                          }
                          strokeWidth={isSelected ? 2 : 1.1}
                        />
                        {node.hasDemo ? (
                          <circle
                            cx={node.x + NODE_HALF_W - 10}
                            cy={node.y}
                            r={3.5}
                            fill="#9299FF"
                          />
                        ) : null}
                        <text
                          x={node.x - NODE_HALF_W + 9}
                          y={node.y + 4}
                          textAnchor="start"
                          fill="#F0F0E8"
                          fontSize="10.5"
                          fontFamily="var(--font-body)"
                        >
                          {formatNodeShort(node)}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
            </svg>
            <p className="px-2 pb-1 pt-2 text-[11px] text-silver/80">
              {gDict.keyboardHint}
            </p>
          </div>

          {/* Live Inspector Panel */}
          <aside
            aria-live="polite"
            className="flex flex-col justify-between gap-4 border border-[var(--hairline-dark)] bg-obsidian p-4 xl:col-span-3"
          >
            {activeNode ? (
              <div className="space-y-4">
                <div className="space-y-1 border-b border-[var(--hairline-dark)] pb-3">
                  <p className="text-xs text-periwinkle">
                    {activeNode.kind === "project"
                      ? activeNode.ownership === "team"
                        ? gDict.legendTeam
                        : gDict.legendProject
                      : activeNode.kind === "language"
                        ? gDict.legendLanguage
                        : gDict.legendConcept}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-paper">
                    {activeNode.label[locale]}
                  </h3>
                  {selectedProject ? (
                    <p className="text-xs leading-relaxed text-silver">
                      {selectedProject.summary[locale]}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-silver">
                    {gDict.inspectorConnections} ({selectedConnections.length})
                  </p>
                  <ul className="flex flex-wrap gap-1.5">
                    {selectedConnections.map((conn) => (
                      <li key={conn.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(conn.id)}
                          className="border border-[var(--hairline-dark)] bg-graphite/60 px-2 py-1 text-[11px] text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                        >
                          {conn.label[locale]}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  {activeNode.kind === "project" && selectedProject ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onQuickView(selectedProject.slug)}
                        className="inline-flex min-h-[38px] items-center justify-center gap-2 border border-periwinkle/65 bg-periwinkle/15 px-3 py-2 text-xs font-medium text-periwinkle transition-colors hover:bg-periwinkle hover:text-obsidian"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{dict.projectsPage.atlas.quickViewLabel}</span>
                      </button>
                      <Link
                        href={localePath(locale, `/projects/${selectedProject.slug}`)}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 border border-[var(--hairline-dark)] px-3 py-2 text-xs text-paper transition-colors hover:border-paper"
                      >
                        <span>{dict.home.projects.viewCaseStudy}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {selectedProject.demoId ? (
                        <Link
                          href={localePath(locale, `/lab?demo=${selectedProject.demoId}`)}
                          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 border border-[var(--hairline-dark)] px-3 py-2 text-xs text-periwinkle transition-colors hover:border-periwinkle"
                        >
                          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{dict.projectsPage.atlas.quickViewDemoLink}</span>
                        </Link>
                      ) : null}
                    </>
                  ) : null}
                  {activeNode.kind === "language" && activeNode.languageName ? (
                    <button
                      type="button"
                      onClick={() => onFilterLanguage(activeNode.languageName!)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-2 border border-periwinkle/65 px-3 py-2 text-xs font-medium text-periwinkle hover:bg-periwinkle hover:text-obsidian"
                    >
                      <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{gDict.inspectorFilterByNode}</span>
                    </button>
                  ) : null}
                  {activeNode.kind === "concept" && activeNode.conceptId ? (
                    <button
                      type="button"
                      onClick={() => onFilterConcept(activeNode.conceptId!)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-2 border border-periwinkle/65 px-3 py-2 text-xs font-medium text-periwinkle hover:bg-periwinkle hover:text-obsidian"
                    >
                      <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{gDict.inspectorFilterByNode}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-silver">
                {gDict.inspectorPlaceholder}
              </p>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
