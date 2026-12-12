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

function SkillEngineeringSchematic({
  skillId,
  locale,
}: {
  skillId: string;
  locale: Locale;
}) {
  if (skillId === "c-systems") {
    return (
      <svg
        viewBox="0 0 520 190"
        role="img"
        aria-label={locale === "tr" ? "C bellek ve dairesel kuyruk şeması" : "C memory and circular queue schematic"}
        className="h-auto w-full"
        fill="none"
      >
        <rect x="14" y="20" width="220" height="150" stroke="rgba(240,240,232,0.18)" />
        <text x="26" y="40" fill="#9299FF" fontSize="10" fontFamily="var(--font-mono)">
          SnakeQueue cell[100] (FIFO Ring)
        </text>
        {[0, 1, 2, 3, 4].map((idx) => (
          <g key={idx}>
            <rect
              x={26 + idx * 38}
              y="56"
              width="34"
              height="34"
              fill={idx === 1 || idx === 2 ? "rgba(146,153,255,0.22)" : "#08090C"}
              stroke={idx === 2 ? "#9299FF" : "rgba(240,240,232,0.35)"}
            />
            <text
              x={43 + idx * 38}
              y="77"
              textAnchor="middle"
              fill="#F0F0E8"
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              [{idx}]
            </text>
          </g>
        ))}
        <text x="64" y="108" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">
          front
        </text>
        <text x="102" y="108" fill="#9299FF" fontSize="9.5" fontFamily="var(--font-mono)">
          rear
        </text>
        <text x="26" y="144" fill="#A6ABB8" fontSize="10" fontFamily="var(--font-mono)">
          enqueue: rear = (rear + 1) % MAX
        </text>

        <rect x="266" y="20" width="240" height="150" stroke="rgba(146,153,255,0.35)" />
        <text x="280" y="40" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-mono)">
          occupied[row][col] — O(1)
        </text>
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3, 4].map((c) => {
            const active = (r === 1 && c === 2) || (r === 1 && c === 3) || (r === 2 && c === 3);
            return (
              <rect
                key={`${r}-${c}`}
                x={280 + c * 24}
                y={54 + r * 24}
                width="20"
                height="20"
                fill={active ? "rgba(146,153,255,0.35)" : "#08090C"}
                stroke={active ? "#9299FF" : "rgba(240,240,232,0.2)"}
              />
            );
          })
        )}
        <text x="415" y="96" fill="#9299FF" fontSize="10" fontFamily="var(--font-mono)">
          1 = hit
        </text>
        <text x="415" y="114" fill="#A6ABB8" fontSize="10" fontFamily="var(--font-mono)">
          0 = free
        </text>
      </svg>
    );
  }

  if (skillId === "java-oop") {
    return (
      <svg
        viewBox="0 0 520 190"
        role="img"
        aria-label={locale === "tr" ? "Java BaseToken çok biçimlilik diyagramı" : "Java BaseToken polymorphism diagram"}
        className="h-auto w-full"
        fill="none"
      >
        <rect x="14" y="22" width="150" height="146" stroke="rgba(240,240,232,0.28)" fill="#08090C" />
        <text x="26" y="44" fill="#9299FF" fontSize="10.5" fontFamily="var(--font-mono)">
          GameLoop
        </text>
        <text x="26" y="64" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-body)">
          AnimationTimer (dt)
        </text>
        <text x="26" y="84" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">
          localToScene()
        </text>
        <text x="26" y="102" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">
          Math.atan2(dy, dx)
        </text>
        <text x="26" y="122" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">
          size()-1 -&gt; 0 loop
        </text>

        <line x1="164" y1="95" x2="210" y2="95" stroke="#9299FF" strokeWidth="1.5" />

        <rect x="210" y="22" width="140" height="58" stroke="#9299FF" fill="rgba(146,153,255,0.1)" />
        <text x="280" y="44" textAnchor="middle" fill="#F0F0E8" fontSize="10.5" fontFamily="var(--font-mono)">
          abstract BaseToken
        </text>
        <text x="280" y="63" textAnchor="middle" fill="#9299FF" fontSize="9.5" fontFamily="var(--font-mono)">
          + applyBenefit(Hunter)
        </text>

        <line x1="280" y1="80" x2="280" y2="104" stroke="rgba(240,240,232,0.38)" />
        <line x1="205" y1="104" x2="462" y2="104" stroke="rgba(240,240,232,0.38)" />
        {[
          { x: 170, label: "HealthToken" },
          { x: 280, label: "RangeToken" },
          { x: 390, label: "EyeToken" },
        ].map((sub) => (
          <g key={sub.label}>
            <line x1={sub.x + 42} y1="104" x2={sub.x + 42} y2="122" stroke="rgba(240,240,232,0.38)" />
            <rect x={sub.x} y="122" width="88" height="44" stroke="rgba(240,240,232,0.3)" fill="#08090C" />
            <text x={sub.x + 44} y="148" textAnchor="middle" fill="#F0F0E8" fontSize="9.5" fontFamily="var(--font-mono)">
              {sub.label}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  if (skillId === "python-ml") {
    return (
      <svg
        viewBox="0 0 520 190"
        role="img"
        aria-label={locale === "tr" ? "Python veri sızıntısız makine öğrenmesi akışı" : "Python leakage-free ML pipeline schematic"}
        className="h-auto w-full"
        fill="none"
      >
        {[
          { x: 16, w: 108, title: "119,040 rows", sub: "Station Inner Join", accent: false },
          { x: 144, w: 112, title: "Leakage Guard", sub: "Drop Mean/MIN/MAX", accent: false },
          { x: 276, w: 108, title: "75 / 25 Split", sub: "Train StandardScaler", accent: false },
          { x: 404, w: 102, title: "R² = 0.952", sub: "RandomForest", accent: true },
        ].map((box, idx) => (
          <g key={box.title}>
            <rect
              x={box.x}
              y="46"
              width={box.w}
              height="92"
              fill={box.accent ? "rgba(146,153,255,0.16)" : "#08090C"}
              stroke={box.accent ? "#9299FF" : "rgba(240,240,232,0.28)"}
            />
            <text
              x={box.x + box.w / 2}
              y="84"
              textAnchor="middle"
              fill="#F0F0E8"
              fontSize="11"
              fontFamily="var(--font-mono)"
            >
              {box.title}
            </text>
            <text
              x={box.x + box.w / 2}
              y="108"
              textAnchor="middle"
              fill={box.accent ? "#9299FF" : "#A6ABB8"}
              fontSize="9.5"
              fontFamily="var(--font-body)"
            >
              {box.sub}
            </text>
            {idx < 3 ? (
              <line x1={box.x + box.w} y1="92" x2={box.x + box.w + 20} y2="92" stroke="#9299FF" strokeWidth="1.5" />
            ) : null}
          </g>
        ))}
        <text x="16" y="166" fill="#A6ABB8" fontSize="10" fontFamily="var(--font-mono)">
          LinearRegression baseline: R² = 0.4399  |  RK4.py numerical stepper: h = 0.01
        </text>
      </svg>
    );
  }

  if (skillId === "algorithms") {
    return (
      <svg
        viewBox="0 0 520 190"
        role="img"
        aria-label={locale === "tr" ? "Algoritmalar ve sayısal integratör şeması" : "Algorithms and numerical integrators schematic"}
        className="h-auto w-full"
        fill="none"
      >
        <rect x="16" y="24" width="150" height="142" stroke="rgba(240,240,232,0.25)" fill="#08090C" />
        <text x="28" y="48" fill="#9299FF" fontSize="10.5" fontFamily="var(--font-mono)">
          O(1) Grid Lookup
        </text>
        <text x="28" y="72" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-body)">
          Snake self-collision
        </text>
        <text x="28" y="92" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">
          No O(N) tail scan
        </text>

        <rect x="184" y="24" width="156" height="142" stroke="#9299FF" fill="rgba(146,153,255,0.1)" />
        <text x="196" y="48" fill="#9299FF" fontSize="10.5" fontFamily="var(--font-mono)">
          RK4 4-Stage Slope
        </text>
        <path d="M 204 134 C 218 76, 286 68, 320 120" stroke="#F0F0E8" strokeWidth="1.5" />
        <circle cx="216" cy="112" r="3" fill="#9299FF" />
        <circle cx="262" cy="84" r="3" fill="#9299FF" />
        <circle cx="308" cy="108" r="3" fill="#9299FF" />
        <text x="196" y="152" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">
          (k1 + 2k2 + 2k3 + k4)/6
        </text>

        <rect x="358" y="24" width="146" height="142" stroke="rgba(240,240,232,0.25)" fill="#08090C" />
        <text x="370" y="48" fill="#9299FF" fontSize="10.5" fontFamily="var(--font-mono)">
          Backtracking
        </text>
        <text x="370" y="72" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-body)">
          N-Queens + Asymptotic
        </text>
        <text x="370" y="92" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">
          prune &amp; backtrack
        </text>
      </svg>
    );
  }

  if (skillId === "data-structures") {
    return (
      <svg
        viewBox="0 0 520 190"
        role="img"
        aria-label={locale === "tr" ? "İkili Arama Ağacı ve kuyruk yapısı" : "Binary Search Tree and queue structures"}
        className="h-auto w-full"
        fill="none"
      >
        <line x1="150" y1="44" x2="90" y2="96" stroke="rgba(240,240,232,0.35)" />
        <line x1="150" y1="44" x2="210" y2="96" stroke="#9299FF" strokeWidth="1.5" />
        <line x1="210" y1="96" x2="178" y2="148" stroke="#9299FF" strokeDasharray="3 3" />
        <line x1="210" y1="96" x2="246" y2="148" stroke="rgba(240,240,232,0.35)" />
        <circle cx="150" cy="44" r="15" fill="#08090C" stroke="#F0F0E8" />
        <circle cx="90" cy="96" r="14" fill="#08090C" stroke="rgba(240,240,232,0.5)" />
        <circle cx="210" cy="96" r="15" fill="rgba(146,153,255,0.22)" stroke="#9299FF" />
        <circle cx="178" cy="148" r="12" fill="#08090C" stroke="#9299FF" />
        <circle cx="246" cy="148" r="12" fill="#08090C" stroke="rgba(240,240,232,0.45)" />
        <text x="150" y="48" textAnchor="middle" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-mono)">50</text>
        <text x="90" y="100" textAnchor="middle" fill="#A6ABB8" fontSize="10" fontFamily="var(--font-mono)">25</text>
        <text x="210" y="100" textAnchor="middle" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-mono)">75</text>
        <text x="178" y="152" textAnchor="middle" fill="#9299FF" fontSize="9.5" fontFamily="var(--font-mono)">min</text>

        <rect x="292" y="28" width="212" height="134" stroke="rgba(240,240,232,0.22)" fill="#08090C" />
        <text x="306" y="54" fill="#9299FF" fontSize="10.5" fontFamily="var(--font-mono)">
          BST 3-Case Deletion
        </text>
        <text x="306" y="78" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-body)">
          0-child: free(node)
        </text>
        <text x="306" y="98" fill="#F0F0E8" fontSize="10" fontFamily="var(--font-body)">
          1-child: bypass &amp; free
        </text>
        <text x="306" y="118" fill="#9299FF" fontSize="10" fontFamily="var(--font-body)">
          2-child: inorder successor
        </text>
        <text x="306" y="142" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">
          + FIFO Queue / LinkedList
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 520 190"
      role="img"
      aria-label={locale === "tr" ? "Hibrit RAG ve atomik kota mimarisi" : "Hybrid RAG and atomic quota schematic"}
      className="h-auto w-full"
      fill="none"
    >
      {[
        { x: 14, w: 112, t: "pgvector + FTS", s: "768d RRF Hybrid", accent: false },
        { x: 144, w: 112, t: "Atomic Quota", s: "42501 RLS + Fail-Closed", accent: false },
        { x: 274, w: 112, t: "Gemini 3.5", s: "Grounded Stream SSE", accent: true },
        { x: 404, w: 102, t: "Citations", s: "Source Cards", accent: false },
      ].map((step, idx) => (
        <g key={step.t}>
          <rect
            x={step.x}
            y="42"
            width={step.w}
            height="100"
            fill={step.accent ? "rgba(146,153,255,0.16)" : "#08090C"}
            stroke={step.accent ? "#9299FF" : "rgba(240,240,232,0.28)"}
          />
          <text x={step.x + step.w / 2} y="82" textAnchor="middle" fill="#F0F0E8" fontSize="10.5" fontFamily="var(--font-mono)">
            {step.t}
          </text>
          <text x={step.x + step.w / 2} y="106" textAnchor="middle" fill={step.accent ? "#9299FF" : "#A6ABB8"} fontSize="9" fontFamily="var(--font-body)">
            {step.s}
          </text>
          {idx < 3 ? (
            <line x1={step.x + step.w} y1="92" x2={step.x + step.w + 18} y2="92" stroke="#9299FF" strokeWidth="1.5" />
          ) : null}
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
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? "");

  const activeIndex = Math.max(
    0,
    nodes.findIndex((node) => node.id === selectedId)
  );
  const activeNode = nodes[activeIndex] ?? nodes[0];

  const { contextSafe } = useGSAP(
    () => {
      registerGsapPlugins();
    },
    { scope: containerRef }
  );

  const handleSelect = contextSafe((id: string) => {
    setSelectedId(id);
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
        duration: 0.32,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
      }
    );
  });

  if (!activeNode) return null;

  const linkedProjects = projects.filter((project) =>
    activeNode.evidenceProjectSlugs.includes(project.slug)
  );

  return (
    <div ref={containerRef} className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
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
              onClick={() => handleSelect(node.id)}
              className={`group flex items-center justify-between gap-4 border-b border-[var(--hairline-dark)] px-3 py-4 text-left transition-colors ${
                isSelected
                  ? "border-l-2 border-l-periwinkle bg-graphite/70 text-paper"
                  : "text-silver hover:bg-graphite/35 hover:text-paper"
              }`}
            >
              <span className="flex items-baseline gap-3.5">
                <span className="font-mono text-xs text-periwinkle tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="font-display text-lg font-medium sm:text-xl">
                  {node.label[locale]}
                </span>
              </span>
              <span
                className={`text-right text-xs transition-colors ${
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
        data-dna-reveal="true"
        className="border border-[var(--hairline-dark)] bg-graphite/70 p-5 sm:p-8 lg:col-span-7"
      >
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline-dark)] pb-4">
            <h3 className="font-display text-2xl font-semibold text-paper sm:text-3xl">
              {activeNode.label[locale]}
            </h3>
            <span className="border border-periwinkle/45 bg-obsidian/70 px-3 py-1 text-xs font-medium text-periwinkle">
              {dict.home.dna.tierLabels[activeNode.tier]}
            </span>
          </div>

          <div
            ref={schematicRef}
            className="border border-[var(--hairline-dark)] bg-obsidian/85 p-3 sm:p-4"
          >
            <p className="mb-2 text-xs font-medium text-silver">
              {dict.home.dna.schematicTitle}
            </p>
            <SkillEngineeringSchematic skillId={activeNode.id} locale={locale} />
          </div>

          <p className="max-w-2xl text-base leading-relaxed text-silver">
            {activeNode.summary[locale]}
          </p>

          <div className="grid gap-6 border-t border-[var(--hairline-dark)] pt-5 sm:grid-cols-2">
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-silver">
                {dict.home.dna.artifactsHeading}
              </h4>
              <div className="flex flex-wrap gap-2">
                {activeNode.verifiedArtifacts.map((artifact) => (
                  <code
                    key={artifact}
                    className="border border-[var(--hairline-dark)] bg-obsidian/85 px-2.5 py-1 font-mono text-xs text-paper"
                  >
                    {artifact}
                  </code>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-medium text-silver">
                {dict.home.dna.evidenceHeading}
              </h4>
              {linkedProjects.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {linkedProjects.map((project) => (
                    <Link
                      key={project.slug}
                      href={localePath(locale, `/projects/${project.slug}`)}
                      className="inline-flex items-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3 py-1.5 text-xs font-medium text-paper transition-colors hover:border-periwinkle hover:text-periwinkle"
                    >
                      <span>{project.title[locale]}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-silver">
                  {dict.home.dna.noLinkedProjects}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
