"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { LabDemoShell } from "@/components/lab/LabDemoShell";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { generateHanoiSteps } from "@/lib/lab/hanoi-engine";
import { getLabDemoById } from "@/lib/lab/registry";

interface HanoiLabDemoProps {
  locale: Locale;
  dict: Dictionary;
  showCaseStudyLink?: boolean;
}

export function HanoiLabDemo({
  locale,
  dict,
  showCaseStudyLink = true,
}: HanoiLabDemoProps) {
  const demo = getLabDemoById("hanoi")!;
  const c = dict.labPage.controls;

  const [diskCount, setDiskCount] = useState(3);
  const [stepIndex, setStepIndex] = useState(0); // 0 = initial state, 1..totalMoves = after move k
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(520);

  const sim = useMemo(() => generateHanoiSteps(diskCount), [diskCount]);

  useEffect(() => {
    if (!playing) return;
    if (stepIndex >= sim.totalMoves) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(sim.totalMoves, prev + 1));
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, stepIndex, sim.totalMoves, speedMs]);

  const handleDiskChange = (n: number) => {
    setPlaying(false);
    setDiskCount(n);
    setStepIndex(0);
  };

  const currentMove = stepIndex > 0 ? sim.steps[stepIndex - 1] ?? null : null;
  const pegs = currentMove ? currentMove.pegs : sim.initialPegs;

  return (
    <LabDemoShell
      demo={demo}
      locale={locale}
      dict={dict}
      showCaseStudyLink={showCaseStudyLink}
      stateBarSlot={
        <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-paper tabular-nums">
          <span>
            {c.hanoiMoves}:{" "}
            <strong className="text-periwinkle">
              {stepIndex} / {sim.totalMoves}
            </strong>
          </span>
          <span>{c.hanoiComplexity}</span>
          <span className="text-silver">{c.hanoiAuxiliaryRule}</span>
          {currentMove ? (
            <span className="text-periwinkle">
              disk {currentMove.disk}: {currentMove.fromPeg} -&gt; {currentMove.toPeg}
            </span>
          ) : null}
        </div>
      }
      canvasSlot={
        <div className="space-y-6">
          {/* 3-Peg Interactive Visual */}
          <div
            role="img"
            aria-label={`Tower of Hanoi with ${diskCount} disks at move ${stepIndex} of ${sim.totalMoves}`}
            className="grid grid-cols-3 gap-3 border border-[var(--hairline-dark)] bg-obsidian p-4 sm:gap-6 sm:p-6"
          >
            {pegs.map((stack, pegIdx) => (
              <div key={pegIdx} className="flex flex-col items-center">
                <div className="relative flex h-44 w-full flex-col-reverse items-center justify-start gap-1 border-b-2 border-silver/50 pb-1">
                  {/* Vertical peg rod */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 top-2 w-1 bg-[var(--hairline-dark)]"
                  />
                  {stack.map((disk) => {
                    const widthPct = 24 + (disk / diskCount) * 70;
                    const isMoved = currentMove?.disk === disk;
                    return (
                      <div
                        key={disk}
                        className={`relative z-10 flex h-5 items-center justify-center font-mono text-[10px] font-semibold transition-all ${
                          isMoved
                            ? "bg-periwinkle text-obsidian"
                            : "border border-periwinkle/55 bg-graphite text-paper"
                        }`}
                        style={{ width: `${widthPct}%` }}
                      >
                        {disk}
                      </div>
                    );
                  })}
                </div>
                <span className="mt-2 font-mono text-xs text-silver">
                  Peg {pegIdx + 1}
                </span>
              </div>
            ))}
          </div>

          {/* Live Recursion Call Stack */}
          <div className="space-y-2 border border-[var(--hairline-dark)] bg-graphite/40 p-3">
            <p className="font-mono text-xs text-periwinkle">{c.hanoiStackTitle}</p>
            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              {currentMove ? (
                currentMove.callStack.map((frame, i) => (
                  <span
                    key={`${frame}-${i}`}
                    className={`border px-2 py-0.5 ${
                      i === currentMove.callStack.length - 1
                        ? "border-periwinkle bg-periwinkle/15 text-periwinkle"
                        : "border-[var(--hairline-dark)] bg-obsidian text-silver"
                    }`}
                  >
                    {frame}
                  </span>
                ))
              ) : (
                <span className="text-silver">hanoi({diskCount}, 1, 3) ready</span>
              )}
            </div>
          </div>
        </div>
      }
      controlsSlot={
        <div className="space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-silver">{c.hanoiDisks}</p>
            <div className="grid grid-cols-6 gap-1.5">
              {[2, 3, 4, 5, 6, 7].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handleDiskChange(cnt)}
                  className={`min-h-[36px] border font-mono text-xs transition-colors ${
                    diskCount === cnt
                      ? "border-periwinkle bg-periwinkle/18 text-periwinkle"
                      : "border-[var(--hairline-dark)] bg-obsidian text-silver hover:text-paper"
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[var(--hairline-dark)] pt-4">
            <button
              type="button"
              onClick={() => {
                if (stepIndex >= sim.totalMoves) setStepIndex(0);
                setPlaying((p) => !p);
              }}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 bg-paper px-3 py-2 text-xs font-semibold text-ink hover:bg-periwinkle"
            >
              {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{playing ? dict.labPage.pauseLabel : dict.labPage.playLabel}</span>
            </button>
            <button
              type="button"
              disabled={stepIndex >= sim.totalMoves}
              onClick={() => {
                setPlaying(false);
                setStepIndex((prev) => Math.min(sim.totalMoves, prev + 1));
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3 py-2 text-xs text-paper hover:border-periwinkle hover:text-periwinkle disabled:opacity-45"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.labPage.stepLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIndex(0);
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3 py-2 text-xs text-silver hover:border-paper hover:text-paper"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.labPage.resetLabel}</span>
            </button>
          </div>

          <label className="block space-y-1.5 text-xs text-silver">
            <span className="flex justify-between">
              <span>{dict.labPage.speedLabel}</span>
              <span className="font-mono text-paper tabular-nums">{speedMs} ms</span>
            </span>
            <input
              type="range"
              min={120}
              max={1000}
              step={40}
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
