"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { ProjectAbstractDiagram } from "@/components/visuals/ProjectAbstractDiagram";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface ProjectVisualShowcaseProps {
  slug: string;
  locale: Locale;
  dict: Dictionary;
  mode?: "compact" | "full";
  fallbackAlt: string;
}

const GHOST_ARTWORKS = [
  {
    id: "menu",
    label: "MainMenuImage.jpeg",
    src: "https://raw.githubusercontent.com/yakup-efe-akca/ghost-hunter-game/main/src/MainMenuImage.jpeg",
  },
  {
    id: "level1",
    label: "Level1.jpeg",
    src: "https://raw.githubusercontent.com/yakup-efe-akca/ghost-hunter-game/main/src/Level1.jpeg",
  },
  {
    id: "icon",
    label: "ghost_hunter_icon.png",
    src: "https://raw.githubusercontent.com/yakup-efe-akca/ghost-hunter-game/main/src/ghost_hunter_icon.png",
  },
] as const;

const SNAKE_PATH: { r: number; c: number }[] = [
  { r: 4, c: 2 },
  { r: 4, c: 3 },
  { r: 4, c: 4 },
  { r: 4, c: 5 },
  { r: 3, c: 5 },
  { r: 2, c: 5 },
  { r: 2, c: 6 },
  { r: 2, c: 7 },
  { r: 3, c: 7 },
  { r: 4, c: 7 },
  { r: 5, c: 7 },
  { r: 6, c: 7 },
  { r: 6, c: 6 },
  { r: 6, c: 5 },
  { r: 6, c: 4 },
  { r: 5, c: 4 },
];

function computeLotkaVolterraPaths(
  x0: number,
  y0: number,
  stepH: number
): { eulerPoints: string; rk4Points: string } {
  const fx = (x: number, y: number) => x - x * y;
  const fy = (x: number, y: number) => x * y - y;

  // Compute over t in [0, 14] so phase orbits show Euler outward spiral clearly without overflowing SVG
  const totalSteps = Math.round(14 / stepH);
  const eulerPts: Array<[number, number]> = [[x0, y0]];
  const rk4Pts: Array<[number, number]> = [[x0, y0]];

  let ex = x0;
  let ey = y0;
  let rx = x0;
  let ry = y0;

  for (let i = 0; i < totalSteps; i += 1) {
    const nextEx = ex + stepH * fx(ex, ey);
    const nextEy = ey + stepH * fy(ex, ey);
    ex = Math.min(8, Math.max(0.05, nextEx));
    ey = Math.min(8, Math.max(0.05, nextEy));
    eulerPts.push([ex, ey]);

    const k1 = fx(rx, ry);
    const l1 = fy(rx, ry);
    const k2 = fx(rx + (k1 * stepH) / 2, ry + (l1 * stepH) / 2);
    const l2 = fy(rx + (k1 * stepH) / 2, ry + (l1 * stepH) / 2);
    const k3 = fx(rx + (k2 * stepH) / 2, ry + (l2 * stepH) / 2);
    const l3 = fy(rx + (k2 * stepH) / 2, ry + (l2 * stepH) / 2);
    const k4 = fx(rx + stepH * k3, ry + stepH * l3);
    const l4 = fy(rx + stepH * k3, ry + stepH * l3);
    rx = rx + (stepH / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    ry = ry + (stepH / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
    rk4Pts.push([rx, ry]);
  }

  let maxCoord = 4.6;
  for (const [x, y] of [...eulerPts, ...rk4Pts]) {
    maxCoord = Math.max(maxCoord, x * 1.08, y * 1.08);
  }
  maxCoord = Math.min(maxCoord, 8.2);

  const mapPt = ([x, y]: [number, number]) => {
    const px = 34 + (x / maxCoord) * 340;
    const py = 192 - (y / maxCoord) * 164;
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  };

  const stride = stepH <= 0.01 ? 3 : 1;
  return {
    eulerPoints: eulerPts.filter((_, i) => i % stride === 0).map(mapPt).join(" "),
    rk4Points: rk4Pts.filter((_, i) => i % stride === 0).map(mapPt).join(" "),
  };
}

export function ProjectVisualShowcase({
  slug,
  locale,
  dict,
  mode = "full",
  fallbackAlt,
}: ProjectVisualShowcaseProps) {
  const vis = dict.home.projects.visualizers;
  const isCompact = mode === "compact";

  // GhostHunter state
  const [ghostTab, setGhostTab] = useState<"art" | "arch">("art");
  const [ghostArtIdx, setGhostArtIdx] = useState(0);

  // Snake state
  const [snakeStepIdx, setSnakeStepIdx] = useState(3);
  const [snakePlaying, setSnakePlaying] = useState(false);

  // Lotka-Volterra state (verified initial conditions from README.md)
  const [lvConditionIdx, setLvConditionIdx] = useState(3); // default (4.0, 0.2) matches main.py
  const [lvStepH, setLvStepH] = useState<0.01 | 0.05>(0.05);

  useEffect(() => {
    if (slug !== "snake-game-c" || !snakePlaying) return;
    const timer = window.setInterval(() => {
      setSnakeStepIdx((prev) => (prev + 1) % SNAKE_PATH.length);
    }, 450);
    return () => window.clearInterval(timer);
  }, [slug, snakePlaying]);

  const initialConditions = useMemo(
    () => [
      { label: "(1.1, 1.0)", x0: 1.1, y0: 1.0 },
      { label: "(2.0, 1.0)", x0: 2.0, y0: 1.0 },
      { label: "(4.0, 1.0)", x0: 4.0, y0: 1.0 },
      { label: "(4.0, 0.2)", x0: 4.0, y0: 0.2 },
    ],
    []
  );

  const lvPaths = useMemo(() => {
    const cond = initialConditions[lvConditionIdx] ?? initialConditions[3]!;
    return computeLotkaVolterraPaths(cond.x0, cond.y0, lvStepH);
  }, [initialConditions, lvConditionIdx, lvStepH]);

  if (slug === "ghost-hunter") {
    const activeArt = GHOST_ARTWORKS[ghostArtIdx] ?? GHOST_ARTWORKS[0];
    return (
      <div className="flex h-full flex-col justify-between gap-3 bg-obsidian p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setGhostTab("art")}
              className={`border px-2.5 py-1 text-xs transition-colors ${
                ghostTab === "art"
                  ? "border-periwinkle bg-periwinkle/15 text-paper"
                  : "border-[var(--hairline-dark)] text-silver hover:text-paper"
              }`}
            >
              {vis.ghostArtTab}
            </button>
            <button
              type="button"
              onClick={() => setGhostTab("arch")}
              className={`border px-2.5 py-1 text-xs transition-colors ${
                ghostTab === "arch"
                  ? "border-periwinkle bg-periwinkle/15 text-paper"
                  : "border-[var(--hairline-dark)] text-silver hover:text-paper"
              }`}
            >
              {vis.ghostArchTab}
            </button>
          </div>
          {ghostTab === "art" ? (
            <div className="flex gap-1.5">
              {GHOST_ARTWORKS.map((art, idx) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setGhostArtIdx(idx)}
                  className={`border px-2 py-0.5 font-mono text-[10.5px] transition-colors ${
                    ghostArtIdx === idx
                      ? "border-periwinkle text-periwinkle"
                      : "border-[var(--hairline-dark)] text-silver hover:text-paper"
                  }`}
                >
                  {art.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {ghostTab === "art" ? (
          <div className={`relative flex items-center justify-center overflow-hidden border border-[var(--hairline-dark)] bg-graphite/40 ${isCompact ? "h-[168px]" : "h-[260px] sm:h-[300px]"}`}>
            <Image
              src={activeArt.src}
              alt={`GhostHunter verified repository asset ${activeArt.label}`}
              width={640}
              height={360}
              loading="eager"
              className="max-h-full w-auto object-contain"
            />
          </div>
        ) : (
          <div className={`grid gap-3 border border-[var(--hairline-dark)] bg-graphite/40 p-3 text-xs sm:grid-cols-2 ${isCompact ? "min-h-[168px]" : "min-h-[260px]"}`}>
            <div className="space-y-1.5 border border-periwinkle/50 bg-obsidian/90 p-3">
              <p className="font-mono text-[11px] text-periwinkle">
                {locale === "tr" ? "Arif Bireysel Katkı" : "Arif Individual Scope"}
              </p>
              <p className="font-semibold text-paper">
                GameLoop (AnimationTimer) &amp; BaseToken
              </p>
              <p className="leading-relaxed text-silver">
                Delta-time (<code>second</code>), <code>localToScene</code> bounding collision,{" "}
                <code>Math.atan2</code> 360° vacuum scanner, <code>HealthToken</code> /{" "}
                <code>RangeToken</code> / <code>EyeToken</code>, debug hitboxes.
              </p>
            </div>
            <div className="space-y-1.5 border border-[var(--hairline-dark)] bg-obsidian/70 p-3">
              <p className="font-mono text-[11px] text-silver">
                {locale === "tr" ? "Ekip Arkadaşları (2 Geliştirici)" : "Teammates (2 Developers)"}
              </p>
              <p className="font-semibold text-paper">
                Level State, Spawner &amp; HUD/Panels
              </p>
              <p className="leading-relaxed text-silver">
                Yakup Efe Akça: <code>GameLoop</code> scaffolding, <code>Config</code> HashMap,
                spawner &amp; <code>Hunter</code>. Yavuz Selim Durdubaş: <code>BarsAndTimes</code>{" "}
                HUD, menus &amp; art integration.
              </p>
            </div>
          </div>
        )}

        <p className="text-[11px] text-silver">{vis.ghostAssetDisclaimer}</p>
      </div>
    );
  }

  if (slug === "weather-conditions-ww2") {
    return (
      <div className="flex h-full flex-col justify-between gap-3 bg-obsidian p-3 sm:p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2.5 border border-[var(--hairline-dark)] bg-graphite/40 p-3">
            <p className="text-[11px] font-medium text-periwinkle">
              {vis.ww2MetricsHeading}
            </p>
            <div className="space-y-2 text-xs">
              <div>
                <div className="mb-1 flex justify-between font-mono text-silver">
                  <span>LinearRegression</span>
                  <span>0.4399</span>
                </div>
                <div className="h-2.5 w-full bg-obsidian">
                  <div className="h-full bg-silver/65" style={{ width: "44%" }} />
                </div>
              </div>
              <div>
                <div className="mb-1 flex justify-between font-mono text-paper">
                  <span>RandomForestRegressor</span>
                  <span className="text-periwinkle">0.9523</span>
                </div>
                <div className="h-2.5 w-full bg-obsidian">
                  <div className="h-full bg-periwinkle" style={{ width: "95.2%" }} />
                </div>
              </div>
            </div>
            <p className="font-mono text-[10.5px] text-silver">
              {vis.ww2SplitNote}
            </p>
          </div>

          <div className="space-y-2 border border-[var(--hairline-dark)] bg-graphite/40 p-3">
            <p className="text-[11px] font-medium text-paper">
              {vis.ww2LeakageHeading}
            </p>
            <div className="space-y-1.5 font-mono text-[11px]">
              {[
                { name: "MeanTemp (dropped)", corr: "0.969", w: "96.9%", accent: true },
                { name: "MinTemp (dropped)", corr: "0.878", w: "87.8%", accent: true },
                { name: "Snowfall", corr: "-0.322", w: "32.2%", accent: false },
                { name: "STA / Precip", corr: "0.092 / 0.004", w: "9.2%", accent: false },
              ].map((row) => (
                <div key={row.name} className="space-y-0.5">
                  <div className="flex justify-between text-silver">
                    <span>{row.name}</span>
                    <span className={row.accent ? "text-periwinkle" : "text-silver"}>
                      {row.corr}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-obsidian">
                    <div
                      className={row.accent ? "h-full bg-periwinkle/80" : "h-full bg-silver/45"}
                      style={{ width: row.w }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="text-[11px] text-silver">{vis.ww2SplitHeading}</p>
      </div>
    );
  }

  if (slug === "snake-game-c") {
    const snakeLen = 4;
    const bodyCells: { r: number; c: number; role: "head" | "body" | "tail" }[] = [];
    for (let i = 0; i < snakeLen; i += 1) {
      const idx = (snakeStepIdx - i + SNAKE_PATH.length) % SNAKE_PATH.length;
      const cell = SNAKE_PATH[idx]!;
      bodyCells.push({
        ...cell,
        role: i === 0 ? "head" : i === snakeLen - 1 ? "tail" : "body",
      });
    }
    const foodCell = SNAKE_PATH[(snakeStepIdx + 4) % SNAKE_PATH.length]!;
    const head = bodyCells[0]!;
    const rearIdx = (snakeStepIdx + 1) % 100;
    const frontIdx = (snakeStepIdx - snakeLen + 1 + 100) % 100;

    return (
      <div className="flex h-full flex-col justify-between gap-3 bg-obsidian p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSnakeStepIdx((prev) => (prev + 1) % SNAKE_PATH.length)}
              className="inline-flex items-center gap-1 border border-[var(--hairline-dark)] px-2.5 py-1 text-xs text-paper hover:border-periwinkle hover:text-periwinkle"
            >
              <SkipForward className="h-3 w-3" aria-hidden="true" />
              <span>{vis.snakeStep}</span>
            </button>
            <button
              type="button"
              onClick={() => setSnakePlaying((prev) => !prev)}
              className="inline-flex items-center gap-1 border border-periwinkle/60 px-2.5 py-1 text-xs text-periwinkle hover:bg-periwinkle hover:text-obsidian"
            >
              {snakePlaying ? (
                <Pause className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{snakePlaying ? vis.snakePause : vis.snakePlay}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSnakePlaying(false);
                setSnakeStepIdx(3);
              }}
              aria-label={vis.snakeReset}
              className="inline-flex items-center gap-1 border border-[var(--hairline-dark)] px-2 py-1 text-xs text-silver hover:text-paper"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          <span className="font-mono text-[11px] text-periwinkle tabular-nums">
            front={frontIdx} rear={rearIdx}
          </span>
        </div>

        <div className="grid items-center gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <div
              role="img"
              aria-label="10 by 10 C Snake occupancy grid visualizer"
              className="mx-auto grid w-full max-w-[164px] grid-cols-10 gap-px border border-[var(--hairline-dark)] bg-[var(--hairline-dark)] p-px"
            >
              {Array.from({ length: 100 }, (_, cellIdx) => {
                const r = Math.floor(cellIdx / 10);
                const c = cellIdx % 10;
                const match = bodyCells.find((b) => b.r === r && b.c === c);
                const isFood = foodCell.r === r && foodCell.c === c;
                return (
                  <div
                    key={cellIdx}
                    className={`aspect-square ${
                      match?.role === "head"
                        ? "bg-periwinkle"
                        : match
                          ? "bg-paper/80"
                          : isFood
                            ? "border border-periwinkle bg-periwinkle/25"
                            : "bg-obsidian"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="space-y-2 border border-[var(--hairline-dark)] bg-graphite/40 p-3 font-mono text-[11px] sm:col-span-6">
            <p className="text-periwinkle">{vis.snakeLookupLabel}</p>
            <p className="text-paper">
              occupied[{head.r}][{head.c}] = true
            </p>
            <p className="text-silver">MAX_SNAKE_LEN = 100 (10×10)</p>
            <p className="text-silver">
              dequeue: cell[{frontIdx}] -&gt; free
            </p>
          </div>
        </div>

        <p className="text-[11px] text-silver">{vis.snakeDisclaimer}</p>
      </div>
    );
  }

  if (slug === "lotka-volterra-ode") {
    return (
      <div className="flex h-full flex-col justify-between gap-2.5 bg-obsidian p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-silver">{vis.lvInitialLabel}:</span>
            {initialConditions.map((cond, idx) => (
              <button
                key={cond.label}
                type="button"
                onClick={() => setLvConditionIdx(idx)}
                className={`border px-2 py-0.5 font-mono text-[10.5px] transition-colors ${
                  lvConditionIdx === idx
                    ? "border-periwinkle bg-periwinkle/15 text-periwinkle"
                    : "border-[var(--hairline-dark)] text-silver hover:text-paper"
                }`}
              >
                {cond.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-silver">{vis.lvStepLabel}:</span>
            {([0.01, 0.05] as const).map((hVal) => (
              <button
                key={hVal}
                type="button"
                onClick={() => setLvStepH(hVal)}
                className={`border px-2 py-0.5 font-mono text-[10.5px] transition-colors ${
                  lvStepH === hVal
                    ? "border-paper text-paper"
                    : "border-[var(--hairline-dark)] text-silver hover:text-paper"
                }`}
              >
                {hVal}
              </button>
            ))}
          </div>
        </div>

        <svg
          viewBox="0 0 400 212"
          role="img"
          aria-label="Lotka-Volterra Euler vs RK4 phase portrait"
          className={`w-full border border-[var(--hairline-dark)] bg-graphite/35 ${isCompact ? "h-[148px]" : "h-[240px] sm:h-[260px]"}`}
          fill="none"
        >
          <line x1="34" y1="192" x2="380" y2="192" stroke="rgba(240,240,232,0.22)" />
          <line x1="34" y1="20" x2="34" y2="192" stroke="rgba(240,240,232,0.22)" />
          <polyline
            points={lvPaths.eulerPoints}
            stroke="rgba(166,171,184,0.62)"
            strokeWidth="1.3"
            strokeDasharray="4 4"
            fill="none"
          />
          <polyline
            points={lvPaths.rk4Points}
            stroke="#9299FF"
            strokeWidth="2"
            fill="none"
          />
          <text x="366" y="205" textAnchor="end" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">
            Prey x(t)
          </text>
          <text x="42" y="30" fill="#A6ABB8" fontSize="9.5" fontFamily="var(--font-mono)">
            Predator y(t)
          </text>
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap gap-3">
            <span className="inline-flex items-center gap-1.5 text-periwinkle">
              <span className="inline-block h-0.5 w-3 bg-periwinkle" />
              {vis.lvRk4Label}
            </span>
            <span className="inline-flex items-center gap-1.5 text-silver">
              <span className="inline-block h-0.5 w-3 border-t border-dashed border-silver" />
              {vis.lvEulerLabel}
            </span>
          </div>
          <span className="font-mono text-silver">{vis.lvEquationsNote}</span>
        </div>
      </div>
    );
  }

  if (slug === "ai-powered-portfolio") {
    return (
      <div className="flex h-full flex-col justify-between gap-3 bg-obsidian p-3 sm:p-4">
        <p className="text-[11px] font-medium text-periwinkle">
          {vis.portfolioArchHeading}
        </p>
        <svg
          viewBox="0 0 460 156"
          role="img"
          aria-label="BEYOND THE CODE system architecture diagram"
          className="w-full border border-[var(--hairline-dark)] bg-graphite/35"
          fill="none"
        >
          {[
            { x: 12, w: 96, title: "Next.js 15", sub: "GSAP + Canvas" },
            { x: 126, w: 96, title: "Atomic Quota", sub: "Postgres 42501" },
            { x: 240, w: 96, title: "Hybrid RAG", sub: "pgvector + FTS" },
            { x: 354, w: 94, title: "Gemini 3.5", sub: "SSE + Cards" },
          ].map((node, i) => (
            <g key={node.title}>
              <rect
                x={node.x}
                y="34"
                width={node.w}
                height="86"
                fill={i === 2 ? "rgba(146,153,255,0.16)" : "#08090C"}
                stroke={i === 2 ? "#9299FF" : "rgba(240,240,232,0.28)"}
              />
              <text
                x={node.x + node.w / 2}
                y="72"
                textAnchor="middle"
                fill="#F0F0E8"
                fontSize="10.5"
                fontFamily="var(--font-mono)"
              >
                {node.title}
              </text>
              <text
                x={node.x + node.w / 2}
                y="94"
                textAnchor="middle"
                fill={i === 2 ? "#9299FF" : "#A6ABB8"}
                fontSize="9"
                fontFamily="var(--font-body)"
              >
                {node.sub}
              </text>
              {i < 3 ? (
                <line
                  x1={node.x + node.w}
                  y1="77"
                  x2={node.x + node.w + 18}
                  y2="77"
                  stroke="#9299FF"
                  strokeWidth="1.5"
                />
              ) : null}
            </g>
          ))}
        </svg>
        <p className="text-[11px] text-silver">{vis.portfolioQaNote}</p>
      </div>
    );
  }

  return <ProjectAbstractDiagram slug={slug} alt={fallbackAlt} />;
}
