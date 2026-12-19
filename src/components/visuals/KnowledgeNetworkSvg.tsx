"use client";

import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import type { SourceCitation } from "@/lib/rag/types";

export type AssistantStage =
  | "idle"
  | "retrieving"
  | "grounding"
  | "streaming"
  | "complete"
  | "blocked"
  | "error";

export interface RetrievalMeta {
  provider?: string;
  model?: string;
  retrievalMode?: string;
}

interface KnowledgeNodeSpec {
  id: string;
  x: number;
  y: number;
  labelEn: string;
  labelTr: string;
  domainEn: string;
  domainTr: string;
  anchorX: "start" | "middle" | "end";
  labelDx: number;
  labelDy: number;
}

const CORPUS_NODES: KnowledgeNodeSpec[] = [
  {
    id: "profile",
    x: 210,
    y: 52,
    labelEn: "Profile & Education",
    labelTr: "Profil ve Eğitim",
    domainEn: "Marmara CS",
    domainTr: "Marmara BM",
    anchorX: "middle",
    labelDx: 0,
    labelDy: -29,
  },
  {
    id: "ghost-hunter",
    x: 344,
    y: 112,
    labelEn: "GhostHunter",
    labelTr: "GhostHunter",
    domainEn: "JavaFX · Team",
    domainTr: "JavaFX · Ekip",
    anchorX: "start",
    labelDx: 13,
    labelDy: -2,
  },
  {
    id: "snake-game-c",
    x: 346,
    y: 236,
    labelEn: "SnakeGameOnC",
    labelTr: "SnakeGameOnC",
    domainEn: "Pure C · O(1)",
    domainTr: "Saf C · O(1)",
    anchorX: "start",
    labelDx: 13,
    labelDy: 8,
  },
  {
    id: "additional",
    x: 210,
    y: 290,
    labelEn: "Portfolio · BST · ML",
    labelTr: "Portföy · BST · ML",
    domainEn: "RAG / C / Python / Java",
    domainTr: "RAG / C / Python / Java",
    anchorX: "middle",
    labelDx: 0,
    labelDy: 24,
  },
  {
    id: "lotka-volterra-ode",
    x: 74,
    y: 236,
    labelEn: "Lotka-Volterra",
    labelTr: "Lotka-Volterra",
    domainEn: "Euler & RK4",
    domainTr: "Euler & RK4",
    anchorX: "end",
    labelDx: -13,
    labelDy: 8,
  },
  {
    id: "weather-conditions-ww2",
    x: 76,
    y: 112,
    labelEn: "WW2 Weather",
    labelTr: "WW2 Hava",
    domainEn: "RandomForest",
    domainTr: "RandomForest",
    anchorX: "end",
    labelDx: -13,
    labelDy: -2,
  },
];

export function mapCitationToNodeId(source: SourceCitation): string {
  const haystack = `${source.sourceType} ${source.repository ?? ""} ${source.publicUrl} ${source.sourceTitle}`.toLowerCase();
  if (haystack.includes("ghost-hunter") || haystack.includes("ghosthunter")) {
    return "ghost-hunter";
  }
  if (
    haystack.includes("snake-game") ||
    haystack.includes("snakegame") ||
    haystack.includes("demo=snake")
  ) {
    return "snake-game-c";
  }
  if (haystack.includes("weather")) {
    return "weather-conditions-ww2";
  }
  if (
    haystack.includes("lotka") ||
    haystack.includes("differential") ||
    haystack.includes("demo=lotka-volterra")
  ) {
    return "lotka-volterra-ode";
  }
  if (
    haystack.includes("binary-search-tree") ||
    haystack.includes("demo=bst") ||
    haystack.includes("demo=game-of-life") ||
    haystack.includes("demo=n-queens") ||
    haystack.includes("demo=hanoi") ||
    haystack.includes("titanic") ||
    haystack.includes("warrior-battle-arena") ||
    haystack.includes("smart-shopping") ||
    haystack.includes("rent-a-car") ||
    haystack.includes("course-registration") ||
    haystack.includes("conway") ||
    haystack.includes("n-queens") ||
    haystack.includes("hanoi") ||
    haystack.includes("ai-powered-portfolio") ||
    haystack.includes("beyond the code")
  ) {
    return "additional";
  }
  return "profile";
}

function mapSlugToNodeId(slug: string): string {
  if (slug === "ghost-hunter") return "ghost-hunter";
  if (slug === "snake-game-c") return "snake-game-c";
  if (slug === "weather-conditions-ww2") return "weather-conditions-ww2";
  if (slug === "lotka-volterra-ode") return "lotka-volterra-ode";
  return "additional";
}

function getStageText(stage: AssistantStage, dict: Dictionary): string {
  switch (stage) {
    case "retrieving":
      return dict.assistantPage.stageRetrieving;
    case "grounding":
      return dict.assistantPage.stageGrounding;
    case "streaming":
      return dict.assistantPage.stageStreaming;
    case "complete":
      return dict.assistantPage.stageComplete;
    case "blocked":
      return dict.assistantPage.stageBlocked;
    case "error":
      return dict.assistantPage.stageError;
    default:
      return dict.assistantPage.stageIdle;
  }
}

interface KnowledgeNetworkSvgProps {
  stage: AssistantStage;
  activeSources: SourceCitation[];
  contextProjectSlugs?: string[];
  hoveredSourceUrl: string | null;
  retrievalMeta: RetrievalMeta | null;
  locale: Locale;
  dict: Dictionary;
  compact?: boolean;
}

export function KnowledgeNetworkSvg({
  stage,
  activeSources,
  contextProjectSlugs = [],
  hoveredSourceUrl,
  retrievalMeta,
  locale,
  dict,
  compact = false,
}: KnowledgeNetworkSvgProps) {
  const activeNodeIds = new Set([
    ...activeSources.map(mapCitationToNodeId),
    ...contextProjectSlugs.map(mapSlugToNodeId),
  ]);
  const hoveredSource = hoveredSourceUrl
    ? activeSources.find((s) => s.publicUrl === hoveredSourceUrl)
    : undefined;
  const hoveredNodeId = hoveredSource ? mapCitationToNodeId(hoveredSource) : null;

  const isSearching = stage === "retrieving";
  const isBlockedOrError = stage === "blocked" || stage === "error";
  const hasGrounding =
    activeNodeIds.size > 0 &&
    (stage === "grounding" || stage === "streaming" || stage === "complete");

  const stageLabel = getStageText(stage, dict);

  return (
    <div className="border border-[var(--hairline-dark)] bg-obsidian/80 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline-dark)] pb-2.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 rounded-full transition-colors ${
              isBlockedOrError
                ? "bg-amber-400"
                : isSearching || stage === "streaming" || stage === "grounding"
                  ? "bg-periwinkle shadow-[0_0_8px_rgba(146,153,255,0.7)]"
                  : stage === "complete"
                    ? "bg-periwinkle"
                    : "bg-silver/50"
            }`}
          />
          <span className="text-xs font-medium text-paper">
            {dict.assistantPage.networkLabel}
          </span>
        </div>

        {activeSources.length > 0 ? (
          <span className="font-mono text-[11px] text-periwinkle tabular-nums">
            {activeSources.length} {dict.assistantPage.verifiedSourcesCountLabel}
          </span>
        ) : (
          <span className="font-mono text-[11px] text-silver/75 tabular-nums">
            pgvector · FTS
          </span>
        )}
      </div>

      {/* Live pipeline progress bar only when actively retrieving */}
      <div className="relative mb-2 h-[2px] w-full overflow-hidden bg-[var(--hairline-dark)]">
        {isSearching || stage === "grounding" ? (
          <div className="ai-rag-sweep h-full w-2/5 bg-periwinkle" />
        ) : stage === "streaming" ? (
          <div className="h-full w-3/4 bg-periwinkle/80 transition-all duration-300" />
        ) : stage === "complete" ? (
          <div className="h-full w-full bg-periwinkle/65 transition-all duration-300" />
        ) : null}
      </div>

      <svg
        viewBox="-48 -14 516 368"
        role="img"
        aria-label={dict.assistantPage.networkLabel}
        className={`mx-auto w-full select-none ${compact ? "max-h-[280px]" : "max-h-[340px]"}`}
        fill="none"
      >
        {/* Phase Portrait coordinate axes & dashed equilibrium rings */}
        <g stroke="rgba(240,240,232,0.09)" strokeWidth="1">
          <line x1="24" y1="170" x2="396" y2="170" />
          <line x1="210" y1="18" x2="210" y2="322" />
        </g>

        <g data-rag-ring="true">
          <circle
            cx="210"
            cy="170"
            r="116"
            stroke="rgba(146,153,255,0.2)"
            strokeWidth="1"
            strokeDasharray="3 7"
          />
          <circle
            cx="210"
            cy="170"
            r="68"
            stroke="rgba(240,240,232,0.12)"
            strokeWidth="1"
            strokeDasharray="2 6"
          />
        </g>

        {/* Closed phase trajectory linking verified corpus nodes */}
        <path
          data-rag-orbit="true"
          d="M 74 170 C 74 96, 138 48, 210 52 C 286 56, 348 102, 346 172 C 344 242, 284 290, 210 290 C 136 290, 74 242, 74 170 Z"
          stroke={isSearching ? "#9299FF" : "rgba(240,240,232,0.22)"}
          strokeWidth="1.25"
        />

        {/* Inter-node grounding edges from center hub to each verified corpus cluster */}
        {CORPUS_NODES.map((node) => {
          const isActive = activeNodeIds.has(node.id);
          const isHovered = hoveredNodeId === node.id;
          return (
            <g key={`edge-${node.id}`}>
              <line
                data-rag-edge="true"
                x1="210"
                y1="170"
                x2={node.x}
                y2={node.y}
                stroke={
                  isHovered || isActive
                    ? "#9299FF"
                    : isSearching
                      ? "rgba(146,153,255,0.45)"
                      : "rgba(240,240,232,0.16)"
                }
                strokeWidth={isHovered ? 2 : isActive ? 1.6 : 1}
                strokeDasharray={isActive || isHovered ? undefined : "3 5"}
              />
            </g>
          );
        })}

        {/* Central RAG Synthesis Hub */}
        <g data-rag-node="core">
          <circle
            cx="210"
            cy="170"
            r={isSearching || stage === "streaming" ? 27 : 23}
            stroke="#9299FF"
            strokeOpacity={hasGrounding || isSearching ? 0.65 : 0.3}
            strokeWidth="1"
          />
          <circle
            cx="210"
            cy="170"
            r="14"
            fill="#151820"
            stroke="#9299FF"
            strokeWidth="1.75"
          />
          <circle cx="210" cy="170" r="4" fill="#9299FF" />
          <text
            x="210"
            y="206"
            textAnchor="middle"
            fill="#F0F0E8"
            fontSize="10.5"
            fontWeight="600"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Ask Arif AI
          </text>
        </g>

        {/* Corpus Nodes */}
        {CORPUS_NODES.map((node) => {
          const isActive = activeNodeIds.has(node.id);
          const isHovered = hoveredNodeId === node.id;
          const label = locale === "tr" ? node.labelTr : node.labelEn;
          const domain = locale === "tr" ? node.domainTr : node.domainEn;

          return (
            <g key={node.id} data-rag-node={node.id}>
              {isHovered || isActive ? (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isHovered ? 13 : 10}
                  stroke="#9299FF"
                  strokeOpacity={isHovered ? 0.85 : 0.45}
                  strokeWidth="1.2"
                />
              ) : null}
              <circle
                cx={node.x}
                cy={node.y}
                r={isHovered ? 6 : 4.5}
                fill={isHovered || isActive ? "#9299FF" : "#08090C"}
                stroke={
                  isHovered || isActive
                    ? "#F0F0E8"
                    : isSearching
                      ? "#9299FF"
                      : "rgba(240,240,232,0.5)"
                }
                strokeWidth="1.4"
              />
              <text
                x={node.x + node.labelDx}
                y={node.y + node.labelDy}
                textAnchor={node.anchorX}
                fill={isHovered || isActive ? "#F0F0E8" : "#A6ABB8"}
                fontSize="11"
                fontWeight={isHovered || isActive ? "600" : "500"}
                style={{ fontFamily: "var(--font-body)" }}
              >
                {label}
              </text>
              <text
                x={node.x + node.labelDx}
                y={node.y + node.labelDy + 13}
                textAnchor={node.anchorX}
                fill={isHovered || isActive ? "#9299FF" : "rgba(166,171,184,0.72)"}
                fontSize="9.2"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {domain}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Honest telemetry status footer backed by actual SSE runtime state */}
      <div
        aria-live="polite"
        className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline-dark)] pt-2.5 text-xs"
      >
        <span className="text-silver">{stageLabel}</span>
        {retrievalMeta?.retrievalMode || retrievalMeta?.model ? (
          <span className="font-mono text-[11px] text-periwinkle/90 tabular-nums">
            {[retrievalMeta.retrievalMode, retrievalMeta.model]
              .filter(Boolean)
              .join(" · ")}
          </span>
        ) : null}
      </div>
    </div>
  );
}
