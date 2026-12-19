"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from "lucide-react";
import { LabDemoShell } from "@/components/lab/LabDemoShell";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { generateNQueensTrace } from "@/lib/lab/n-queens-engine";
import { getLabDemoById } from "@/lib/lab/registry";

interface NQueensLabDemoProps {
  locale: Locale;
  dict: Dictionary;
  showCaseStudyLink?: boolean;
}

export function NQueensLabDemo({
  locale,
  dict,
  showCaseStudyLink = true,
}: NQueensLabDemoProps) {
  const demo = getLabDemoById("n-queens")!;
  const c = dict.labPage.controls;

  const [n, setN] = useState(5);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(140);
  const [galleryMode, setGalleryMode] = useState(false);
  const [solutionIdx, setSolutionIdx] = useState(0);

  const trace = useMemo(() => generateNQueensTrace(n), [n]);

  useEffect(() => {
    if (!playing || galleryMode) return;
    if (stepIdx >= trace.steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(trace.steps.length - 1, prev + 1));
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, galleryMode, stepIdx, trace.steps.length, speedMs]);

  const handleBoardSize = (nextN: number) => {
    setPlaying(false);
    setGalleryMode(false);
    setN(nextN);
    setStepIdx(0);
    setSolutionIdx(0);
  };

  const currentStep = trace.steps[stepIdx] ?? null;
  const displayedQueens = galleryMode
    ? trace.solutions[solutionIdx] ?? Array.from({ length: n }, () => -1)
    : currentStep?.queens ?? Array.from({ length: n }, () => -1);

  return (
    <LabDemoShell
      demo={demo}
      locale={locale}
      dict={dict}
      showCaseStudyLink={showCaseStudyLink}
      stateBarSlot={
        <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-paper tabular-nums">
          <span>
            N={n} · step{" "}
            <strong className="text-periwinkle">
              {galleryMode ? "SOLUTION" : `${stepIdx + 1}/${trace.steps.length}`}
            </strong>
          </span>
          <span>
            {c.nqAttempts}:{" "}
            <strong>
              {galleryMode ? trace.totalAttempts : currentStep?.attempts ?? 0}
            </strong>
          </span>
          <span>
            {c.nqBacktracks}:{" "}
            <strong>
              {galleryMode ? trace.totalBacktracks : currentStep?.backtracks ?? 0}
            </strong>
          </span>
          <span>
            {c.nqSolutions}:{" "}
            <strong className="text-periwinkle">
              {galleryMode
                ? `${solutionIdx + 1}/${trace.solutions.length}`
                : `${currentStep?.solutionCount ?? 0}/${trace.solutions.length}`}
            </strong>
          </span>
        </div>
      }
      canvasSlot={
        <div
          role="img"
          aria-label={`N-Queens ${n} by ${n} board showing ${trace.solutions.length} total solutions`}
          className="mx-auto grid aspect-square w-full max-w-[360px] gap-px border border-[var(--hairline-dark)] bg-[var(--hairline-dark)] p-px"
          style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: n * n }, (_, idx) => {
            const row = Math.floor(idx / n);
            const col = idx % n;
            const isLight = (row + col) % 2 === 0;
            const hasQueen = displayedQueens[row] === col;
            const isConflictTarget =
              !galleryMode &&
              currentStep?.type === "conflict" &&
              currentStep.row === row &&
              currentStep.col === col;
            const isConflictSource =
              !galleryMode &&
              currentStep?.type === "conflict" &&
              currentStep.conflictRow === row &&
              currentStep.conflictCol === col;
            const isBacktrack =
              !galleryMode &&
              currentStep?.type === "backtrack" &&
              currentStep.row === row &&
              currentStep.col === col;

            return (
              <div
                key={idx}
                className={`flex items-center justify-center font-display text-xl font-bold sm:text-2xl ${
                  isConflictTarget
                    ? "bg-red-500/45 text-paper"
                    : isConflictSource
                      ? "bg-amber-400/35 text-paper"
                      : isBacktrack
                        ? "bg-graphite ring-1 ring-inset ring-silver/60 text-silver"
                        : isLight
                          ? "bg-graphite/75 text-paper"
                          : "bg-obsidian text-paper"
                }`}
              >
                {hasQueen ? (
                  <span className="text-periwinkle" aria-hidden="true">
                    Q
                  </span>
                ) : isConflictTarget ? (
                  <span className="font-mono text-xs" aria-hidden="true">
                    ×
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      }
      controlsSlot={
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-silver">{c.nqBoardSize}</p>
            <div className="grid grid-cols-5 gap-1.5">
              {[4, 5, 6, 7, 8].map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => handleBoardSize(size)}
                  className={`min-h-[36px] border font-mono text-xs transition-colors ${
                    n === size
                      ? "border-periwinkle bg-periwinkle/18 text-periwinkle"
                      : "border-[var(--hairline-dark)] bg-obsidian text-silver hover:text-paper"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[var(--hairline-dark)] pt-3">
            <button
              type="button"
              onClick={() => {
                setGalleryMode(false);
                setPlaying((p) => !p);
              }}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 bg-paper px-3 py-2 text-xs font-semibold text-ink hover:bg-periwinkle"
            >
              {playing && !galleryMode ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {playing && !galleryMode
                  ? dict.labPage.pauseLabel
                  : dict.labPage.playLabel}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setGalleryMode(false);
                setPlaying(false);
                setStepIdx((prev) => Math.min(trace.steps.length - 1, prev + 1));
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3 py-2 text-xs text-paper hover:border-periwinkle hover:text-periwinkle"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.labPage.stepLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setGalleryMode(false);
                setStepIdx(0);
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3 py-2 text-xs text-silver hover:border-paper hover:text-paper"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.labPage.resetLabel}</span>
            </button>
          </div>

          <label className="block space-y-1 text-xs text-silver">
            <span className="flex justify-between">
              <span>{dict.labPage.speedLabel}</span>
              <span className="font-mono text-paper tabular-nums">{speedMs} ms</span>
            </span>
            <input
              type="range"
              min={30}
              max={450}
              step={10}
              value={speedMs}
              onChange={(e) => setSpeedMs(Number(e.target.value))}
              className="w-full accent-periwinkle"
            />
          </label>

          {/* Solution Gallery Browser */}
          {trace.solutions.length > 0 ? (
            <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-silver">{c.nqSolutions}</span>
                <span className="font-mono text-periwinkle tabular-nums">
                  {solutionIdx + 1} / {trace.solutions.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setGalleryMode(true);
                    setSolutionIdx(
                      (prev) =>
                        (prev - 1 + trace.solutions.length) % trace.solutions.length
                    );
                  }}
                  className="inline-flex min-h-[36px] items-center justify-center gap-1 border border-[var(--hairline-dark)] bg-graphite/70 px-2 py-1 text-xs text-paper hover:border-periwinkle"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{c.nqPrevSolution}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setGalleryMode(true);
                    setSolutionIdx((prev) => (prev + 1) % trace.solutions.length);
                  }}
                  className="inline-flex min-h-[36px] items-center justify-center gap-1 border border-[var(--hairline-dark)] bg-graphite/70 px-2 py-1 text-xs text-paper hover:border-periwinkle"
                >
                  <span>{c.nqNextSolution}</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      }
    />
  );
}
