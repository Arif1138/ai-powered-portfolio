"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowUpRight, FlaskConical, RotateCcw } from "lucide-react";
import { PUBLIC_PROFILE } from "@/config/profile";
import {
  PROJECT_SLUG_TO_LAB_DEMO,
  type SkillClusterNode,
} from "@/config/technical-dna-graph";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { gsap, registerGsapPlugins, useGSAP } from "@/lib/motion/gsap-setup";

export interface TechnicalDnaProjectSummary {
  slug: string;
  title: {
    en: string;
    tr: string;
  };
  verifiedLanguages: string[];
}

interface TechnicalDnaExplorerProps {
  locale: Locale;
  dict: Dictionary;
  nodes: SkillClusterNode[];
  projects: TechnicalDnaProjectSummary[];
}

function SkillEngineeringSchematic({
  schematicKey,
  locale,
}: {
  schematicKey: SkillClusterNode["schematicKey"];
  locale: Locale;
}) {
  if (schematicKey === "c-systems") {
    return (
      <svg
        viewBox="0 0 520 170"
        role="img"
        aria-label={locale === "tr" ? "C bellek ve dairesel kuyruk şeması" : "C memory and circular queue schematic"}
        className="h-auto w-full"
        fill="none"
      >
        <rect x="14" y="14" width="224" height="142" stroke="rgba(240,240,232,0.18)" />
        <text x="26" y="34" fill="#9299FF" fontSize="10" fontFamily="var(--font-mono)">
          SnakeQueue cell[100] (FIFO)
        </text>
        {[0, 1, 2, 3, 4].map((idx) => (
          <g key={idx}>
            <rect
              x={26 + idx * 40}
              y="50"
              width="34"
              height="34"
              fill={idx === 1 || idx === 2 ? "rgba(146,153,255,0.22)" : "#08090C"}
              stroke={idx === 2 ? "#9299FF" : "rgba(240,240,232,0.35)"}
            />
            <text x={43 + idx * 40} y="71" textAnchor="middle" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-mono)">
              [{idx}]
            </text>
          </g>
        ))}
        <text x="66" y="102" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">front</text>
        <text x="106" y="102" fill="#9299FF" fontSize="9.5" fontFamily="var(--font-mono)">rear</text>
        <text x="26" y="136" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">rear = (rear + 1) % 100</text>
        <rect x="264" y="14" width="242" height="142" stroke="rgba(146,153,255,0.35)" />
        <text x="280" y="34" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-mono)">
          occupied[row][col] — O(1)
        </text>
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3, 4].map((c) => {
            const active = (r === 1 && c === 2) || (r === 1 && c === 3) || (r === 2 && c === 3);
            return (
              <rect
                key={`${r}-${c}`}
                x={280 + c * 23}
                y={46 + r * 23}
                width="19"
                height="19"
                fill={active ? "rgba(146,153,255,0.35)" : "#08090C"}
                stroke={active ? "#9299FF" : "rgba(240,240,232,0.2)"}
              />
            );
          })
        )}
        <text x="412" y="88" fill="#9299FF" fontSize="10" fontFamily="var(--font-mono)">1 = hit</text>
        <text x="412" y="106" fill="#A6ABB8" fontSize="10" fontFamily="var(--font-mono)">0 = free</text>
      </svg>
    );
  }

  if (schematicKey === "java-oop") {
    return (
      <svg
        viewBox="0 0 520 170"
        role="img"
        aria-label={locale === "tr" ? "Java çok biçimlilik ve arayüz hiyerarşisi" : "Java polymorphism and interface hierarchy"}
        className="h-auto w-full"
        fill="none"
      >
        <rect x="14" y="18" width="152" height="134" stroke="rgba(240,240,232,0.28)" fill="#08090C" />
        <text x="26" y="40" fill="#9299FF" fontSize="10.5" fontFamily="var(--font-mono)">GameLoop / Mall</text>
        <text x="26" y="62" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-body)">AnimationTimer (dt)</text>
        <text x="26" y="82" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">ArrayList&lt;Item&gt;</text>
        <text x="26" y="102" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">Vegan / Washable</text>
        <line x1="166" y1="85" x2="210" y2="85" stroke="#9299FF" strokeWidth="1.5" />
        <rect x="210" y="18" width="160" height="52" stroke="#9299FF" fill="rgba(146,153,255,0.1)" />
        <text x="290" y="39" textAnchor="middle" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-mono)">abstract BaseToken / Item</text>
        <text x="290" y="57" textAnchor="middle" fill="#9299FF" fontSize="9.2" fontFamily="var(--font-mono)">applyBenefit / calculatePrice</text>
        <line x1="290" y1="70" x2="290" y2="94" stroke="rgba(240,240,232,0.38)" />
        <line x1="214" y1="94" x2="454" y2="94" stroke="rgba(240,240,232,0.38)" />
        {[
          { x: 174, label: "HealthToken" },
          { x: 274, label: "Food / Dairy" },
          { x: 374, label: "Clothing / Top" },
        ].map((sub) => (
          <g key={sub.label}>
            <line x1={sub.x + 48} y1="94" x2={sub.x + 48} y2="110" stroke="rgba(240,240,232,0.38)" />
            <rect x={sub.x} y="110" width="96" height="40" stroke="rgba(240,240,232,0.3)" fill="#08090C" />
            <text x={sub.x + 48} y="134" textAnchor="middle" fill="#F0F0E8" fontSize="9.2" fontFamily="var(--font-mono)">{sub.label}</text>
          </g>
        ))}
      </svg>
    );
  }

  if (schematicKey === "python-ml") {
    return (
      <svg
        viewBox="0 0 520 170"
        role="img"
        aria-label={locale === "tr" ? "Python makine öğrenmesi akışı" : "Python machine learning pipeline schematic"}
        className="h-auto w-full"
        fill="none"
      >
        {[
          { x: 14, w: 110, title: "119,040 rows", sub: "Station Inner Join", accent: false },
          { x: 144, w: 112, title: "Leakage Guard", sub: "Drop Mean/MIN/MAX", accent: false },
          { x: 276, w: 108, title: "75 / 25 Split", sub: "Train StandardScaler", accent: false },
          { x: 404, w: 102, title: "R² = 0.9523", sub: "RandomForest", accent: true },
        ].map((box, idx) => (
          <g key={box.title}>
            <rect
              x={box.x}
              y="32"
              width={box.w}
              height="86"
              fill={box.accent ? "rgba(146,153,255,0.16)" : "#08090C"}
              stroke={box.accent ? "#9299FF" : "rgba(240,240,232,0.28)"}
            />
            <text x={box.x + box.w / 2} y="68" textAnchor="middle" fill="#F0F0E8" fontSize="10.5" fontFamily="var(--font-mono)">{box.title}</text>
            <text x={box.x + box.w / 2} y="92" textAnchor="middle" fill={box.accent ? "#9299FF" : "#A6ABB8"} fontSize="9.2" fontFamily="var(--font-body)">{box.sub}</text>
            {idx < 3 ? <line x1={box.x + box.w} y1="75" x2={box.x + box.w + 20} y2="75" stroke="#9299FF" strokeWidth="1.5" /> : null}
          </g>
        ))}
        <text x="14" y="146" fill="#A6ABB8" fontSize="8.8" fontFamily="var(--font-mono)">
          LinearRegression R²=0.4399 · Titanic: LogisticRegression + CM
        </text>
      </svg>
    );
  }

  if (schematicKey === "math-modeling") {
    return (
      <svg
        viewBox="0 0 520 170"
        role="img"
        aria-label={locale === "tr" ? "Lotka-Volterra faz portresi ve RK4 şeması" : "Lotka-Volterra phase portrait and RK4 schematic"}
        className="h-auto w-full"
        fill="none"
      >
        <line x1="30" y1="142" x2="250" y2="142" stroke="rgba(240,240,232,0.25)" />
        <line x1="30" y1="22" x2="30" y2="142" stroke="rgba(240,240,232,0.25)" />
        <ellipse cx="140" cy="84" rx="82" ry="44" stroke="#9299FF" strokeWidth="1.75" />
        <ellipse cx="140" cy="84" rx="52" ry="26" stroke="rgba(240,240,232,0.45)" strokeWidth="1.1" />
        <circle cx="140" cy="84" r="4" fill="#9299FF" />
        <text x="148" y="88" fill="#F0F0E8" fontSize="9.5" fontFamily="var(--font-mono)">(γ/δ, α/β)</text>
        <rect x="276" y="24" width="228" height="122" stroke="rgba(240,240,232,0.2)" fill="#08090C" />
        <text x="292" y="52" fill="#9299FF" fontSize="10.5" fontFamily="var(--font-mono)">dx/dt = αx - βxy</text>
        <text x="292" y="76" fill="#9299FF" fontSize="10.5" fontFamily="var(--font-mono)">dy/dt = δxy - γy</text>
        <text x="292" y="106" fill="#F0F0E8" fontSize="9.8" fontFamily="var(--font-mono)">RK4: h=0.01, t ∈ [0,40]</text>
        <text x="292" y="128" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">Conway: 20×40 B3/S23</text>
      </svg>
    );
  }

  if (schematicKey === "algorithms") {
    return (
      <svg
        viewBox="0 0 520 170"
        role="img"
        aria-label={locale === "tr" ? "Algoritmalar ve geri izleme şeması" : "Algorithms and backtracking schematic"}
        className="h-auto w-full"
        fill="none"
      >
        <rect x="14" y="20" width="152" height="130" stroke="rgba(240,240,232,0.24)" fill="#08090C" />
        <text x="26" y="44" fill="#9299FF" fontSize="10.2" fontFamily="var(--font-mono)">N-Queens Backtrack</text>
        <text x="26" y="70" fill="#F0F0E8" fontSize="9.8" fontFamily="var(--font-mono)">isSafe(row, col)</text>
        <text x="26" y="92" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">queens[row] = -1</text>
        <text x="26" y="116" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">N=5 → 10 solutions</text>

        <rect x="184" y="20" width="152" height="130" stroke="#9299FF" fill="rgba(146,153,255,0.08)" />
        <text x="196" y="44" fill="#9299FF" fontSize="10.2" fontFamily="var(--font-mono)">Tower of Hanoi</text>
        <text x="196" y="70" fill="#F0F0E8" fontSize="9.8" fontFamily="var(--font-mono)">aux = 6 - i - j</text>
        <text x="196" y="92" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">hanoi(n-1, i, aux)</text>
        <text x="196" y="116" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">Moves = 2ⁿ - 1</text>

        <rect x="354" y="20" width="152" height="130" stroke="rgba(240,240,232,0.24)" fill="#08090C" />
        <text x="366" y="44" fill="#9299FF" fontSize="10.2" fontFamily="var(--font-mono)">Asymptotic &amp; O(1)</text>
        <text x="366" y="70" fill="#F0F0E8" fontSize="9.8" fontFamily="var(--font-mono)">Snake occupancy grid</text>
        <text x="366" y="92" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">Conway B3/S23 scan</text>
        <text x="366" y="116" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">RK4 4-stage slope</text>
      </svg>
    );
  }

  if (schematicKey === "data-structures") {
    return (
      <svg
        viewBox="0 0 520 170"
        role="img"
        aria-label={locale === "tr" ? "İkili Arama Ağacı ve kuyruk yapısı" : "Binary Search Tree and queue structures"}
        className="h-auto w-full"
        fill="none"
      >
        <line x1="150" y1="36" x2="90" y2="86" stroke="rgba(240,240,232,0.35)" />
        <line x1="150" y1="36" x2="210" y2="86" stroke="#9299FF" strokeWidth="1.5" />
        <line x1="210" y1="86" x2="178" y2="136" stroke="#9299FF" strokeDasharray="3 3" />
        <line x1="210" y1="86" x2="246" y2="136" stroke="rgba(240,240,232,0.35)" />
        <circle cx="150" cy="36" r="14" fill="#08090C" stroke="#F0F0E8" />
        <circle cx="90" cy="86" r="13" fill="#08090C" stroke="rgba(240,240,232,0.5)" />
        <circle cx="210" cy="86" r="14" fill="rgba(146,153,255,0.22)" stroke="#9299FF" />
        <circle cx="178" cy="136" r="12" fill="#08090C" stroke="#9299FF" />
        <circle cx="246" cy="136" r="12" fill="#08090C" stroke="rgba(240,240,232,0.45)" />
        <text x="150" y="40" textAnchor="middle" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-mono)">50</text>
        <text x="90" y="90" textAnchor="middle" fill="#A6ABB8" fontSize="10" fontFamily="var(--font-mono)">30</text>
        <text x="210" y="90" textAnchor="middle" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-mono)">70</text>
        <text x="178" y="140" textAnchor="middle" fill="#9299FF" fontSize="9.2" fontFamily="var(--font-mono)">min</text>
        <rect x="292" y="20" width="212" height="130" stroke="rgba(240,240,232,0.22)" fill="#08090C" />
        <text x="306" y="46" fill="#9299FF" fontSize="10.2" fontFamily="var(--font-mono)">BST 3-Case Deletion</text>
        <text x="306" y="72" fill="#F0F0E8" fontSize="9.8" fontFamily="var(--font-body)">0-child: free(node)</text>
        <text x="306" y="94" fill="#F0F0E8" fontSize="9.8" fontFamily="var(--font-body)">1-child: bypass &amp; free</text>
        <text x="306" y="116" fill="#9299FF" fontSize="9.8" fontFamily="var(--font-body)">2-child: inorder successor</text>
      </svg>
    );
  }

  if (schematicKey === "backend") {
    return (
      <svg
        viewBox="0 0 520 170"
        role="img"
        aria-label={locale === "tr" ? "Backend API ve atomik kota mimarisi" : "Backend API and atomic quota architecture"}
        className="h-auto w-full"
        fill="none"
      >
        {[
          { x: 14, w: 112, t: "API Routes", s: "/chat & /contact", accent: false },
          { x: 144, w: 112, t: "Atomic RPC", s: "Supabase Row Lock", accent: true },
          { x: 274, w: 112, t: "Fail-Closed", s: "Hourly/Daily Quota", accent: false },
          { x: 404, w: 102, t: "Resend / SQL", s: "Verified Delivery", accent: false },
        ].map((step, idx) => (
          <g key={step.t}>
            <rect
              x={step.x}
              y="36"
              width={step.w}
              height="94"
              fill={step.accent ? "rgba(146,153,255,0.16)" : "#08090C"}
              stroke={step.accent ? "#9299FF" : "rgba(240,240,232,0.28)"}
            />
            <text x={step.x + step.w / 2} y="76" textAnchor="middle" fill="#F0F0E8" fontSize="10.2" fontFamily="var(--font-mono)">{step.t}</text>
            <text x={step.x + step.w / 2} y="100" textAnchor="middle" fill={step.accent ? "#9299FF" : "#A6ABB8"} fontSize="9" fontFamily="var(--font-body)">{step.s}</text>
            {idx < 3 ? <line x1={step.x + step.w} y1="83" x2={step.x + step.w + 18} y2="83" stroke="#9299FF" strokeWidth="1.5" /> : null}
          </g>
        ))}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 520 170"
      role="img"
      aria-label={locale === "tr" ? "Hibrit RAG ve Gemini mimarisi" : "Hybrid RAG and Gemini architecture"}
      className="h-auto w-full"
      fill="none"
    >
      {[
        { x: 14, w: 112, t: "pgvector + FTS", s: "768d RRF Hybrid", accent: false },
        { x: 144, w: 112, t: "Guardrails", s: "Prompt Injection", accent: false },
        { x: 274, w: 112, t: "Gemini 3.5", s: "Adaptive 600–1200t", accent: true },
        { x: 404, w: 102, t: "Citations", s: "Source + Lab Links", accent: false },
      ].map((step, idx) => (
        <g key={step.t}>
          <rect
            x={step.x}
            y="36"
            width={step.w}
            height="94"
            fill={step.accent ? "rgba(146,153,255,0.16)" : "#08090C"}
            stroke={step.accent ? "#9299FF" : "rgba(240,240,232,0.28)"}
          />
          <text x={step.x + step.w / 2} y="76" textAnchor="middle" fill="#F0F0E8" fontSize="10.2" fontFamily="var(--font-mono)">{step.t}</text>
          <text x={step.x + step.w / 2} y="100" textAnchor="middle" fill={step.accent ? "#9299FF" : "#A6ABB8"} fontSize="9" fontFamily="var(--font-body)">{step.s}</text>
          {idx < 3 ? <line x1={step.x + step.w} y1="83" x2={step.x + step.w + 18} y2="83" stroke="#9299FF" strokeWidth="1.5" /> : null}
        </g>
      ))}
    </svg>
  );
}

export function TechnicalDnaExplorer({
  locale,
  dict,
  nodes,
  projects,
}: TechnicalDnaExplorerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const schematicRef = useRef<HTMLDivElement>(null);
  const [selectedSkillId, setSelectedSkillId] = useState<string>(nodes[0]?.id ?? "");
  const [hoveredSkillId, setHoveredSkillId] = useState<string | null>(null);
  const [selectedProjectSlug, setSelectedProjectSlug] = useState<string | null>(null);

  const activeSkillId = hoveredSkillId ?? selectedSkillId;
  const activeIndex = Math.max(
    0,
    nodes.findIndex((node) => node.id === selectedSkillId)
  );
  const activeNode = nodes[activeIndex] ?? nodes[0];

  const skillIdsForSelectedProject = useMemo(() => {
    if (!selectedProjectSlug) return new Set<string>();
    return new Set(
      nodes
        .filter((node) => node.projectSlugs.includes(selectedProjectSlug))
        .map((node) => node.id)
    );
  }, [nodes, selectedProjectSlug]);

  const { contextSafe } = useGSAP(
    () => {
      registerGsapPlugins();
    },
    { scope: containerRef }
  );

  const handleSelectSkill = contextSafe((id: string) => {
    setSelectedSkillId(id);
    setSelectedProjectSlug(null);
    if (!schematicRef.current) return;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    gsap.fromTo(
      schematicRef.current,
      { autoAlpha: 0.45, y: 6 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.28,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
      }
    );
  });

  if (!activeNode) return null;

  const displayedSkill =
    nodes.find((n) => n.id === activeSkillId) ?? activeNode;

  const linkedProjects = projects.filter((project) =>
    activeNode.projectSlugs.includes(project.slug)
  );

  const selectedProjectObj = selectedProjectSlug
    ? projects.find((p) => p.slug === selectedProjectSlug) ?? null
    : null;

  // Radial orbital coordinates for the 10 skill cluster nodes around Arif
  const center = { x: 260, y: 200 };
  const radiusX = 186;
  const radiusY = 148;
  const radialNodes = nodes.map((node, index) => {
    const angle = (index / nodes.length) * Math.PI * 2 - Math.PI / 2;
    return {
      node,
      x: center.x + Math.cos(angle) * radiusX,
      y: center.y + Math.sin(angle) * radiusY,
    };
  });

  return (
    <div ref={containerRef} className="space-y-8">
      {/* Top Row: Interactive Orbital Network + Active Cluster Detail */}
      <div className="grid items-start gap-8 lg:grid-cols-12">
        <div className="space-y-3 border border-[var(--hairline-dark)] bg-graphite/45 p-4 sm:p-5 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-silver">
              {dict.home.dna.networkHint}
            </p>
            {selectedProjectSlug ? (
              <button
                type="button"
                onClick={() => setSelectedProjectSlug(null)}
                className="inline-flex items-center gap-1 border border-[var(--hairline-dark)] px-2 py-1 text-xs text-silver transition-colors hover:border-periwinkle hover:text-periwinkle"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>{dict.home.dna.resetSelection}</span>
              </button>
            ) : null}
          </div>

          <svg
            viewBox="0 0 520 400"
            role="group"
            aria-label={dict.home.dna.title}
            className="h-auto w-full select-none"
            fill="none"
          >
            {/* Subtle orbital rings */}
            <ellipse
              cx={center.x}
              cy={center.y}
              rx={radiusX}
              ry={radiusY}
              stroke="rgba(240,240,232,0.1)"
              strokeDasharray="4 6"
            />
            <ellipse
              cx={center.x}
              cy={center.y}
              rx={radiusX * 0.56}
              ry={radiusY * 0.56}
              stroke="rgba(146,153,255,0.18)"
            />

            {/* Edges from central node to 10 verified skill clusters */}
            {radialNodes.map(({ node, x, y }) => {
              const highlighted = selectedProjectSlug
                ? skillIdsForSelectedProject.has(node.id)
                : activeSkillId === node.id;
              return (
                <line
                  key={`edge-${node.id}`}
                  x1={center.x}
                  y1={center.y}
                  x2={x}
                  y2={y}
                  stroke={
                    highlighted
                      ? "#9299FF"
                      : "rgba(240,240,232,0.16)"
                  }
                  strokeWidth={highlighted ? 2 : 1}
                />
              );
            })}

            {/* Central Node: Arif Erdem Taşgın */}
            <g>
              <circle
                cx={center.x}
                cy={center.y}
                r="46"
                fill="#08090C"
                stroke="#9299FF"
                strokeWidth="1.6"
              />
              <text
                x={center.x}
                y={center.y - 5}
                textAnchor="middle"
                fill="#F0F0E8"
                fontSize="11"
                fontWeight="600"
                fontFamily="var(--font-display)"
              >
                {PUBLIC_PROFILE.fullName.split(" ").slice(0, 2).join(" ")}
              </text>
              <text
                x={center.x}
                y={center.y + 10}
                textAnchor="middle"
                fill="#9299FF"
                fontSize="10"
                fontWeight="600"
                fontFamily="var(--font-display)"
              >
                Taşgın
              </text>
              <text
                x={center.x}
                y={center.y + 24}
                textAnchor="middle"
                fill="#A6ABB8"
                fontSize="7.5"
                fontFamily="var(--font-mono)"
              >
                {dict.home.dna.centralNodeRole}
              </text>
            </g>

            {/* 10 Clickable / Hoverable Skill Cluster Nodes */}
            {radialNodes.map(({ node, x, y }) => {
              const isSelected = node.id === selectedSkillId;
              const isHighlighted = selectedProjectSlug
                ? skillIdsForSelectedProject.has(node.id)
                : activeSkillId === node.id;
              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.shortLabel[locale]} ${node.projectSlugs.length} — ${node.label[locale]}`}
                  onClick={() => handleSelectSkill(node.id)}
                  onMouseEnter={() => setHoveredSkillId(node.id)}
                  onMouseLeave={() => setHoveredSkillId(null)}
                  onFocus={() => setHoveredSkillId(node.id)}
                  onBlur={() => setHoveredSkillId(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleSelectSkill(node.id);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isHighlighted ? 34 : 29}
                    fill={
                      isSelected
                        ? "rgba(146,153,255,0.22)"
                        : isHighlighted
                          ? "rgba(146,153,255,0.14)"
                          : "#151820"
                    }
                    stroke={
                      isHighlighted
                        ? "#9299FF"
                        : "rgba(240,240,232,0.32)"
                    }
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  <text
                    x={x}
                    y={y - 1}
                    textAnchor="middle"
                    fill="#F0F0E8"
                    fontSize="10"
                    fontWeight={isHighlighted ? "600" : "500"}
                    fontFamily="var(--font-body)"
                  >
                    {node.shortLabel[locale]}
                  </text>{" "}
                  <text
                    x={x}
                    y={y + 13}
                    textAnchor="middle"
                    fill={isHighlighted ? "#9299FF" : "#A6ABB8"}
                    fontSize="8.5"
                    fontFamily="var(--font-mono)"
                  >
                    {node.projectSlugs.length}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Detail Panel */}
        <div
          role="tabpanel"
          id={`dna-panel-${activeNode.id}`}
          aria-labelledby={`dna-tab-${activeNode.id}`}
          data-dna-reveal="true"
          className="space-y-5 border border-[var(--hairline-dark)] bg-graphite/70 p-5 sm:p-7 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline-dark)] pb-4">
            <h3 className="font-display text-2xl font-semibold text-paper sm:text-3xl">
              {displayedSkill.label[locale]}
            </h3>
            <span className="border border-periwinkle/45 bg-obsidian/70 px-3 py-1 text-xs font-medium text-periwinkle">
              {dict.home.dna.tierLabels[displayedSkill.tier]}
            </span>
          </div>

          <div
            ref={schematicRef}
            className="border border-[var(--hairline-dark)] bg-obsidian/85 p-3 sm:p-4"
          >
            <p className="mb-2 text-xs font-medium text-silver">
              {dict.home.dna.schematicTitle}
            </p>
            <SkillEngineeringSchematic
              schematicKey={displayedSkill.schematicKey}
              locale={locale}
            />
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-silver sm:text-base">
            {displayedSkill.summary[locale]}
          </p>

          <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-4">
            <h4 className="text-xs font-medium text-silver">
              {dict.home.dna.artifactsHeading}
            </h4>
            <div className="flex flex-wrap gap-2">
              {displayedSkill.verifiedArtifacts.map((artifact) => (
                <code
                  key={artifact}
                  className="border border-[var(--hairline-dark)] bg-obsidian/85 px-2.5 py-1 font-mono text-xs text-paper"
                >
                  {artifact}
                </code>
              ))}
            </div>
          </div>

          {/* Highlighted skills when a specific project is selected */}
          {selectedProjectObj ? (
            <div
              aria-live="polite"
              className="space-y-2 border border-periwinkle/45 bg-obsidian/90 p-3.5"
            >
              <p className="text-xs font-medium text-periwinkle">
                {dict.home.dna.skillsUsedInProject}:{" "}
                <strong className="text-paper">
                  {selectedProjectObj.title[locale]}
                </strong>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {nodes
                  .filter((n) => skillIdsForSelectedProject.has(n.id))
                  .map((n) => (
                    <span
                      key={n.id}
                      className="border border-periwinkle/40 bg-periwinkle/10 px-2 py-0.5 text-xs text-paper"
                    >
                      {n.label[locale]}
                    </span>
                  ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Synchronized Accessible Keyboard Tablist for all 10 clusters */}
      <div
        role="tablist"
        aria-label={dict.home.dna.title}
        className="flex flex-wrap gap-2 border-y border-[var(--hairline-dark)] py-4"
      >
        {nodes.map((node, index) => {
          const isSelected = node.id === activeNode.id;
          const matchesProject = skillIdsForSelectedProject.has(node.id);
          return (
            <button
              key={node.id}
              type="button"
              role="tab"
              id={`dna-tab-${node.id}`}
              aria-selected={isSelected}
              aria-controls={`dna-panel-${node.id}`}
              onClick={() => handleSelectSkill(node.id)}
              onMouseEnter={() => setHoveredSkillId(node.id)}
              onMouseLeave={() => setHoveredSkillId(null)}
              className={`inline-flex items-center gap-2 border px-3 py-2 text-xs font-medium transition-colors sm:text-sm ${
                isSelected
                  ? "border-periwinkle bg-periwinkle/15 text-paper"
                  : matchesProject
                    ? "border-periwinkle/60 bg-graphite text-periwinkle"
                    : "border-[var(--hairline-dark)] bg-graphite/40 text-silver hover:border-periwinkle/50 hover:text-paper"
              }`}
            >
              <span className="font-mono text-[11px] text-periwinkle tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>{node.label[locale]}</span>
              <span className="font-mono text-[11px] text-silver/80 tabular-nums">
                ({node.projectSlugs.length})
              </span>
            </button>
          );
        })}
      </div>

      {/* Verified Linked Projects Filter Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-paper">
            {dict.home.dna.projectsMatchingSkill}:{" "}
            <span className="text-periwinkle">{activeNode.label[locale]}</span>
          </h3>
          <p className="text-xs text-silver">{dict.home.dna.selectProjectHint}</p>
        </div>

        <div
          aria-live="polite"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {linkedProjects.map((project) => {
            const isProjectSelected = selectedProjectSlug === project.slug;
            const labDemoId = PROJECT_SLUG_TO_LAB_DEMO[project.slug];
            return (
              <div
                key={project.slug}
                className={`flex flex-col justify-between gap-3 border p-4 transition-colors ${
                  isProjectSelected
                    ? "border-periwinkle bg-periwinkle/10"
                    : "border-[var(--hairline-dark)] bg-graphite/45 hover:border-periwinkle/50"
                }`}
              >
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedProjectSlug((prev) =>
                        prev === project.slug ? null : project.slug
                      )
                    }
                    aria-pressed={isProjectSelected}
                    className="w-full text-left font-display text-base font-semibold text-paper transition-colors hover:text-periwinkle"
                  >
                    {project.title[locale]}
                  </button>
                  <p className="font-mono text-[11px] text-silver">
                    {project.verifiedLanguages.join(", ")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-[var(--hairline-dark)]/70 pt-2.5 text-xs">
                  <Link
                    href={localePath(locale, `/projects/${project.slug}`)}
                    className="inline-flex items-center gap-1 font-medium text-periwinkle hover:underline"
                  >
                    <span>{dict.home.projects.viewCaseStudy}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  {labDemoId ? (
                    <Link
                      href={`${localePath(locale, "/lab")}?demo=${labDemoId}`}
                      className="inline-flex items-center gap-1 font-medium text-paper hover:text-periwinkle"
                    >
                      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{dict.home.dna.openLabDemo}</span>
                    </Link>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
