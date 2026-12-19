"use client";

import { useCallback, useEffect, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { LabDemoShell } from "@/components/lab/LabDemoShell";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import {
  countAliveCells,
  createGolPreset,
  GOL_COLS,
  GOL_ROWS,
  stepGolGeneration,
  type GolPresetId,
} from "@/lib/lab/game-of-life-engine";
import { getLabDemoById } from "@/lib/lab/registry";

interface GameOfLifeLabDemoProps {
  locale: Locale;
  dict: Dictionary;
  showCaseStudyLink?: boolean;
}

const PRESET_OPTIONS: { id: GolPresetId; label: string }[] = [
  { id: "gosper", label: "Gosper Gun" },
  { id: "glider", label: "Glider" },
  { id: "pulsar", label: "Pulsar" },
  { id: "blinker", label: "Blinker + Block" },
  { id: "random", label: "Random" },
];

export function GameOfLifeLabDemo({
  locale,
  dict,
  showCaseStudyLink = true,
}: GameOfLifeLabDemoProps) {
  const demo = getLabDemoById("game-of-life")!;
  const c = dict.labPage.controls;

  const [preset, setPreset] = useState<GolPresetId>("gosper");
  const [grid, setGrid] = useState<number[][]>(() => createGolPreset("gosper"));
  const [generation, setGeneration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [equilibrium, setEquilibrium] = useState(false);
  const [speedMs, setSpeedMs] = useState(180);

  const stepOnce = useCallback(() => {
    setGrid((prev) => {
      const res = stepGolGeneration(prev);
      if (res.isSame) {
        setEquilibrium(true);
        setPlaying(false);
        return prev;
      }
      setEquilibrium(false);
      setGeneration((g) => g + 1);
      return res.grid;
    });
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(stepOnce, speedMs);
    return () => window.clearInterval(timer);
  }, [playing, speedMs, stepOnce]);

  const loadPreset = (id: GolPresetId) => {
    setPlaying(false);
    setPreset(id);
    setGrid(createGolPreset(id));
    setGeneration(0);
    setEquilibrium(false);
  };

  const toggleCell = (r: number, col: number) => {
    setEquilibrium(false);
    setGrid((prev) =>
      prev.map((rowArr, ri) =>
        ri === r
          ? rowArr.map((val, ci) => (ci === col ? (val ? 0 : 1) : val))
          : rowArr
      )
    );
  };

  const aliveCount = countAliveCells(grid);

  return (
    <LabDemoShell
      demo={demo}
      locale={locale}
      dict={dict}
      showCaseStudyLink={showCaseStudyLink}
      stateBarSlot={
        <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-paper">
          <span>
            {c.golGeneration}: <strong className="text-periwinkle tabular-nums">{generation}</strong>
          </span>
          <span>
            {c.golAlive}: <strong className="text-periwinkle tabular-nums">{aliveCount}</strong> / {GOL_ROWS * GOL_COLS}
          </span>
          {equilibrium ? (
            <span className="text-periwinkle">{c.golEquilibrium}</span>
          ) : (
            <span className="text-silver">{GOL_ROWS}×{GOL_COLS} · B3/S23</span>
          )}
        </div>
      }
      canvasSlot={
        <div className="space-y-3">
          <div
            role="group"
            aria-label={`Conway's Game of Life ${GOL_ROWS} by ${GOL_COLS} interactive grid`}
            className="mx-auto grid w-full max-w-[640px] gap-px border border-[var(--hairline-dark)] bg-[var(--hairline-dark)] p-px"
            style={{ gridTemplateColumns: `repeat(${GOL_COLS}, minmax(0, 1fr))` }}
          >
            {grid.map((rowArr, r) =>
              rowArr.map((val, col) => (
                <button
                  key={`${r}-${col}`}
                  type="button"
                  aria-label={`Cell ${r},${col} ${val ? "alive" : "dead"}`}
                  aria-pressed={val === 1}
                  onClick={() => toggleCell(r, col)}
                  className={`aspect-square w-full p-0 transition-colors focus-visible:z-10 ${
                    val === 1
                      ? "bg-periwinkle"
                      : "bg-obsidian hover:bg-graphite"
                  }`}
                />
              ))
            )}
          </div>
          <p className="text-center text-xs text-silver">{c.golClickHint}</p>
        </div>
      }
      controlsSlot={
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 bg-paper px-3 py-2 text-xs font-semibold text-ink hover:bg-periwinkle"
            >
              {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{playing ? dict.labPage.pauseLabel : dict.labPage.playLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                stepOnce();
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3 py-2 text-xs text-paper hover:border-periwinkle hover:text-periwinkle"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.labPage.stepLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => loadPreset(preset)}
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
              min={60}
              max={500}
              step={20}
              value={speedMs}
              onChange={(e) => setSpeedMs(Number(e.target.value))}
              className="w-full accent-periwinkle"
            />
          </label>

          <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-4">
            <p className="text-xs font-medium text-silver">{c.golPresetLabel}</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => loadPreset(opt.id)}
                  className={`border px-2.5 py-1.5 text-xs transition-colors ${
                    preset === opt.id
                      ? "border-periwinkle bg-periwinkle/15 text-periwinkle"
                      : "border-[var(--hairline-dark)] bg-graphite/60 text-silver hover:text-paper"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      }
    />
  );
}
