"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { LabDemoShell } from "@/components/lab/LabDemoShell";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import {
  bstCountNodes,
  bstDeleteWithTrace,
  bstGetHeight,
  bstInorder,
  bstInsertWithTrace,
  bstPostorder,
  bstPreorder,
  bstSearchWithTrace,
  buildSampleBst,
  computeBstLayout,
  type BstNode,
  type BstStepTrace,
} from "@/lib/lab/bst-engine";
import { getLabDemoById } from "@/lib/lab/registry";

interface BstLabDemoProps {
  locale: Locale;
  dict: Dictionary;
  showCaseStudyLink?: boolean;
}

export function BstLabDemo({
  locale,
  dict,
  showCaseStudyLink = true,
}: BstLabDemoProps) {
  const demo = getLabDemoById("bst")!;
  const c = dict.labPage.controls;

  const [root, setRoot] = useState<BstNode | null>(() => buildSampleBst());
  const [inputVal, setInputVal] = useState("45");
  const [trace, setTrace] = useState<BstStepTrace[]>([]);
  const [traceIdx, setTraceIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(550);
  const [traversalOrder, setTraversalOrder] = useState<number[]>([]);
  const [traversalLabel, setTraversalLabel] = useState<string>("");

  const playTrace = (nextTrace: BstStepTrace[]) => {
    setTrace(nextTrace);
    setTraceIdx(0);
    setPlaying(nextTrace.length > 1);
  };

  useEffect(() => {
    if (!playing || trace.length === 0) return;
    if (traceIdx >= trace.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setTraceIdx((prev) => Math.min(trace.length - 1, prev + 1));
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, trace, traceIdx, speedMs]);

  const parseValue = (): number | null => {
    const parsed = Number.parseInt(inputVal.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < -999 || parsed > 999) return null;
    return parsed;
  };

  const handleInsert = () => {
    const val = parseValue();
    if (val === null) return;
    const res = bstInsertWithTrace(root, val);
    setRoot(res.root);
    setTraversalLabel("");
    setTraversalOrder([]);
    playTrace(res.trace);
  };

  const handleDelete = () => {
    const val = parseValue();
    if (val === null) return;
    const res = bstDeleteWithTrace(root, val);
    setRoot(res.root);
    setTraversalLabel("");
    setTraversalOrder([]);
    playTrace(res.trace);
  };

  const handleSearch = () => {
    const val = parseValue();
    if (val === null) return;
    const res = bstSearchWithTrace(root, val);
    setTraversalLabel("");
    setTraversalOrder([]);
    playTrace(res.trace);
  };

  const runTraversal = (mode: "inorder" | "preorder" | "postorder") => {
    const seq =
      mode === "inorder"
        ? bstInorder(root)
        : mode === "preorder"
          ? bstPreorder(root)
          : bstPostorder(root);
    setTraversalOrder(seq);
    setTraversalLabel(mode.toUpperCase());
    const nextTrace: BstStepTrace[] = seq.map((val, idx) => ({
      visitedPath: seq.slice(0, idx + 1),
      activeNode: val,
      note: `${mode.toUpperCase()}[${idx}] = ${val}`,
    }));
    playTrace(nextTrace);
  };

  const layout = useMemo(() => computeBstLayout(root), [root]);
  const activeStep = trace[traceIdx] ?? null;
  const visitedSet = new Set(activeStep?.visitedPath ?? []);
  const height = bstGetHeight(root);
  const count = bstCountNodes(root);

  return (
    <LabDemoShell
      demo={demo}
      locale={locale}
      dict={dict}
      showCaseStudyLink={showCaseStudyLink}
      stateBarSlot={
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-paper">
          <span>
            {c.bstNodes}: <strong className="text-periwinkle tabular-nums">{count}</strong>
          </span>
          <span>
            {c.bstHeight}: <strong className="text-periwinkle tabular-nums">{height}</strong>
          </span>
          <span className="text-silver">
            {activeStep ? activeStep.note : "Ready (main() sample loaded)"}
          </span>
          {traversalLabel && traversalOrder.length > 0 ? (
            <span className="text-periwinkle">
              {traversalLabel}: [{traversalOrder.join(", ")}]
            </span>
          ) : null}
        </div>
      }
      canvasSlot={
        <svg
          viewBox="0 0 560 280"
          role="img"
          aria-label={`Binary Search Tree with ${count} nodes and height ${height}`}
          className="h-auto w-full"
          fill="none"
        >
          {layout.map((node) =>
            node.parentX !== null && node.parentY !== null ? (
              <line
                key={`e-${node.value}`}
                x1={node.parentX}
                y1={node.parentY}
                x2={node.x}
                y2={node.y}
                stroke={
                  visitedSet.has(node.value)
                    ? "#9299FF"
                    : "rgba(240,240,232,0.28)"
                }
                strokeWidth={visitedSet.has(node.value) ? 2 : 1.25}
              />
            ) : null
          )}
          {layout.map((node) => {
            const isActive = activeStep?.activeNode === node.value;
            const isVisited = visitedSet.has(node.value);
            return (
              <g key={`n-${node.value}`}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isActive ? 20 : 17}
                  fill={
                    isActive
                      ? "#9299FF"
                      : isVisited
                        ? "rgba(146,153,255,0.22)"
                        : "#151820"
                  }
                  stroke={isActive || isVisited ? "#9299FF" : "rgba(240,240,232,0.5)"}
                  strokeWidth={isActive ? 2 : 1.2}
                />
                <text
                  x={node.x}
                  y={node.y + 4}
                  textAnchor="middle"
                  fill={isActive ? "#08090C" : "#F0F0E8"}
                  fontSize="12"
                  fontWeight={isActive ? "700" : "500"}
                  fontFamily="var(--font-mono)"
                >
                  {node.value}
                </text>
              </g>
            );
          })}
          {layout.length === 0 ? (
            <text
              x="280"
              y="140"
              textAnchor="middle"
              fill="#A6ABB8"
              fontSize="13"
              fontFamily="var(--font-mono)"
            >
              NULL (empty tree)
            </text>
          ) : null}
        </svg>
      }
      controlsSlot={
        <div className="space-y-4">
          <div className="space-y-2">
            <input
              type="number"
              min={-999}
              max={999}
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder={c.bstValuePlaceholder}
              aria-label={c.bstValuePlaceholder}
              className="w-full border border-[var(--hairline-dark)] bg-obsidian px-3 py-2 font-mono text-sm text-paper focus:border-periwinkle"
            />
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={handleInsert}
                className="min-h-[38px] bg-paper px-2 py-1.5 text-xs font-semibold text-ink hover:bg-periwinkle"
              >
                {c.bstInsert}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="min-h-[38px] border border-[var(--hairline-dark)] bg-obsidian px-2 py-1.5 text-xs font-medium text-paper hover:border-periwinkle hover:text-periwinkle"
              >
                {c.bstDelete}
              </button>
              <button
                type="button"
                onClick={handleSearch}
                className="min-h-[38px] border border-periwinkle/55 bg-periwinkle/12 px-2 py-1.5 text-xs font-medium text-periwinkle hover:bg-periwinkle hover:text-obsidian"
              >
                {c.bstSearch}
              </button>
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-3">
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => runTraversal("inorder")}
                className="min-h-[36px] border border-[var(--hairline-dark)] bg-graphite/70 px-2 py-1 text-xs text-paper hover:border-periwinkle hover:text-periwinkle"
              >
                {c.bstInorder}
              </button>
              <button
                type="button"
                onClick={() => runTraversal("preorder")}
                className="min-h-[36px] border border-[var(--hairline-dark)] bg-graphite/70 px-2 py-1 text-xs text-silver hover:border-periwinkle hover:text-paper"
              >
                {c.bstPreorder}
              </button>
              <button
                type="button"
                onClick={() => runTraversal("postorder")}
                className="min-h-[36px] border border-[var(--hairline-dark)] bg-graphite/70 px-2 py-1 text-xs text-silver hover:border-periwinkle hover:text-paper"
              >
                {c.bstPostorder}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-[var(--hairline-dark)] pt-3">
            <button
              type="button"
              disabled={trace.length === 0}
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex min-h-[36px] items-center gap-1 border border-[var(--hairline-dark)] px-2.5 py-1 text-xs text-paper hover:border-periwinkle disabled:opacity-40"
            >
              {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{playing ? dict.labPage.pauseLabel : dict.labPage.playLabel}</span>
            </button>
            <button
              type="button"
              disabled={trace.length === 0 || traceIdx >= trace.length - 1}
              onClick={() => {
                setPlaying(false);
                setTraceIdx((i) => Math.min(trace.length - 1, i + 1));
              }}
              className="inline-flex min-h-[36px] items-center gap-1 border border-[var(--hairline-dark)] px-2.5 py-1 text-xs text-paper hover:border-periwinkle disabled:opacity-40"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.labPage.stepLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setRoot(buildSampleBst());
                setTrace([]);
                setTraceIdx(0);
                setTraversalOrder([]);
                setTraversalLabel("");
              }}
              className="inline-flex min-h-[36px] items-center gap-1 border border-[var(--hairline-dark)] px-2.5 py-1 text-xs text-silver hover:border-paper hover:text-paper"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{c.bstLoadPreset}</span>
            </button>
          </div>

          <label className="block space-y-1 text-xs text-silver">
            <span className="flex justify-between">
              <span>{dict.labPage.speedLabel}</span>
              <span className="font-mono text-paper tabular-nums">{speedMs} ms</span>
            </span>
            <input
              type="range"
              min={200}
              max={1000}
              step={50}
              value={speedMs}
              onChange={(e) => setSpeedMs(Number(e.target.value))}
              className="w-full accent-periwinkle"
            />
          </label>
        </div>
      }
    />
  );
}
