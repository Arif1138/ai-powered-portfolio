"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from "lucide-react";
import { LabDemoShell } from "@/components/lab/LabDemoShell";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { getLabDemoById } from "@/lib/lab/registry";
import {
  createInitialSnakeState,
  getSnakeBodyOrdered,
  getSnakeHeadIndex,
  SNAKE_BOARD_SIZE,
  SNAKE_MAX_LEN,
  stepSnakeGame,
  type SnakeDirection,
  type SnakeGameState,
} from "@/lib/lab/snake-engine";

interface SnakeLabDemoProps {
  locale: Locale;
  dict: Dictionary;
  showCaseStudyLink?: boolean;
}

export function SnakeLabDemo({
  locale,
  dict,
  showCaseStudyLink = true,
}: SnakeLabDemoProps) {
  const demo = getLabDemoById("snake")!;
  const c = dict.labPage.controls;

  const [state, setState] = useState<SnakeGameState>(() =>
    createInitialSnakeState()
  );
  const [running, setRunning] = useState(false);
  const [speedMs, setSpeedMs] = useState(240);
  const pendingDirRef = useRef<SnakeDirection | undefined>(undefined);

  const advance = useCallback((dirOverride?: SnakeDirection) => {
    setState((prev) => {
      const next = stepSnakeGame(prev, dirOverride ?? pendingDirRef.current);
      pendingDirRef.current = undefined;
      if (next.gameOver) {
        setRunning(false);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!running || state.gameOver) return;
    const timer = window.setInterval(() => advance(), speedMs);
    return () => window.clearInterval(timer);
  }, [running, state.gameOver, speedMs, advance]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      let dir: SnakeDirection | null = null;
      if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") dir = "UP";
      else if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") dir = "DOWN";
      else if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") dir = "LEFT";
      else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") dir = "RIGHT";
      if (!dir) return;
      if (running) {
        event.preventDefault();
        pendingDirRef.current = dir;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [running]);

  const handleDirectionClick = (dir: SnakeDirection) => {
    pendingDirRef.current = dir;
    if (!running && !state.gameOver) {
      advance(dir);
    }
  };

  const handleReset = () => {
    setRunning(false);
    pendingDirRef.current = undefined;
    setState(createInitialSnakeState());
  };

  const bodyOrdered = getSnakeBodyOrdered(state.queue);
  const head = bodyOrdered[bodyOrdered.length - 1] ?? { row: 5, col: 4 };
  const headQueueIdx = getSnakeHeadIndex(state.queue);

  // Show 10 ring slots around front..rear so users can see circular buffer wrap-around clearly
  const visibleSlots: { idx: number; label: string; isHead: boolean; isFront: boolean; isRear: boolean }[] = [];
  const startSlot = (state.queue.front - 1 + SNAKE_MAX_LEN) % SNAKE_MAX_LEN;
  for (let i = 0; i < Math.min(10, Math.max(6, state.queue.length + 2)); i += 1) {
    const idx = (startSlot + i) % SNAKE_MAX_LEN;
    const item = state.queue.cell[idx];
    visibleSlots.push({
      idx,
      label: item ? `${item.row},${item.col}` : "—",
      isHead: idx === headQueueIdx,
      isFront: idx === state.queue.front,
      isRear: idx === state.queue.rear,
    });
  }

  const statusText = state.gameOver
    ? `${c.snakeGameOver} (${
        state.collisionReason === "wall"
          ? c.snakeCollisionWall
          : state.collisionReason === "self"
            ? c.snakeCollisionSelf
            : "MAX"
      })`
    : running
      ? c.snakePlaying
      : c.snakePaused;

  return (
    <LabDemoShell
      demo={demo}
      locale={locale}
      dict={dict}
      showCaseStudyLink={showCaseStudyLink}
      stateBarSlot={
        <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-paper">
          <span>
            {c.snakeScore}: <strong className="text-periwinkle tabular-nums">{state.score}</strong>
          </span>
          <span>
            {c.snakeStatus}: <strong className="text-paper">{statusText}</strong>
          </span>
          <span className="tabular-nums">
            front=<span className="text-silver">{state.queue.front}</span> head=
            <span className="text-periwinkle">{headQueueIdx}</span> rear=
            <span className="text-silver">{state.queue.rear}</span>
          </span>
          <span className="tabular-nums">
            len=<span className="text-paper">{state.queue.length}/{SNAKE_MAX_LEN}</span>
          </span>
        </div>
      }
      canvasSlot={
        <div className="space-y-5">
          <div className="grid items-center gap-6 md:grid-cols-12">
            {/* 10x10 Grid */}
            <div className="md:col-span-6">
              <div
                role="img"
                aria-label={`Snake 10 by 10 grid, score ${state.score}, head at row ${head.row} column ${head.col}`}
                className="mx-auto grid aspect-square w-full max-w-[296px] grid-cols-10 gap-px border border-[var(--hairline-dark)] bg-[var(--hairline-dark)] p-px"
              >
                {Array.from({ length: SNAKE_BOARD_SIZE * SNAKE_BOARD_SIZE }, (_, idx) => {
                  const r = Math.floor(idx / SNAKE_BOARD_SIZE);
                  const cIdx = idx % SNAKE_BOARD_SIZE;
                  const isHead = head.row === r && head.col === cIdx;
                  const isFood = state.food.row === r && state.food.col === cIdx;
                  const isOccupied = state.occupied[r]?.[cIdx] === true;
                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-center font-mono text-[9px] transition-colors ${
                        isHead
                          ? "bg-periwinkle text-obsidian font-bold"
                          : isOccupied
                            ? "bg-paper/85 text-obsidian"
                            : isFood
                              ? "border border-periwinkle bg-periwinkle/25 text-periwinkle"
                              : "bg-obsidian"
                      }`}
                    >
                      {isHead ? "@" : isFood ? "*" : ""}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Circular Queue Ring View */}
            <div className="space-y-3 md:col-span-6">
              <p className="font-mono text-xs text-periwinkle">{c.snakeQueueTitle}</p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-2">
                {visibleSlots.map((slot) => (
                  <div
                    key={slot.idx}
                    className={`flex items-center justify-between border px-2.5 py-1.5 font-mono text-[11px] tabular-nums ${
                      slot.isHead
                        ? "border-periwinkle bg-periwinkle/18 text-paper"
                        : slot.isFront
                          ? "border-paper/60 bg-graphite text-paper"
                          : slot.isRear
                            ? "border-dashed border-periwinkle/60 bg-obsidian text-periwinkle"
                            : "border-[var(--hairline-dark)] bg-obsidian/70 text-silver"
                    }`}
                  >
                    <span>
                      [{slot.idx}] {slot.label}
                    </span>
                    <span className="text-[10px]">
                      {slot.isHead
                        ? c.snakeHeadLabel
                        : slot.isFront
                          ? c.snakeTailLabel
                          : slot.isRear
                            ? "rear"
                            : ""}
                    </span>
                  </div>
                ))}
              </div>
              <p className="font-mono text-[11px] text-silver">
                occupied[{head.row}][{head.col}] = {String(state.occupied[head.row]?.[head.col] ?? false)}
              </p>
            </div>
          </div>
        </div>
      }
      controlsSlot={
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={state.gameOver}
              onClick={() => setRunning((prev) => !prev)}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 bg-paper px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-periwinkle disabled:opacity-45"
            >
              {running ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{running ? dict.labPage.pauseLabel : dict.labPage.playLabel}</span>
            </button>
            <button
              type="button"
              disabled={state.gameOver}
              onClick={() => {
                setRunning(false);
                advance();
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3 py-2 text-xs font-medium text-paper hover:border-periwinkle hover:text-periwinkle disabled:opacity-45"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.labPage.stepLabel}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3 py-2 text-xs font-medium text-silver hover:border-paper hover:text-paper"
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
              min={100}
              max={500}
              step={20}
              value={speedMs}
              onChange={(e) => setSpeedMs(Number(e.target.value))}
              className="w-full accent-periwinkle"
            />
          </label>

          {/* Accessible & Mobile D-Pad */}
          <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-4">
            <p className="text-xs text-silver">{c.snakeKeyHint}</p>
            <div className="mx-auto grid w-36 grid-cols-3 gap-1.5">
              <div />
              <button
                type="button"
                aria-label={c.snakeDirUp}
                onClick={() => handleDirectionClick("UP")}
                className="flex h-10 w-10 items-center justify-center border border-[var(--hairline-dark)] bg-graphite text-paper hover:border-periwinkle hover:text-periwinkle"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <div />
              <button
                type="button"
                aria-label={c.snakeDirLeft}
                onClick={() => handleDirectionClick("LEFT")}
                className="flex h-10 w-10 items-center justify-center border border-[var(--hairline-dark)] bg-graphite text-paper hover:border-periwinkle hover:text-periwinkle"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={c.snakeDirDown}
                onClick={() => handleDirectionClick("DOWN")}
                className="flex h-10 w-10 items-center justify-center border border-[var(--hairline-dark)] bg-graphite text-paper hover:border-periwinkle hover:text-periwinkle"
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={c.snakeDirRight}
                onClick={() => handleDirectionClick("RIGHT")}
                className="flex h-10 w-10 items-center justify-center border border-[var(--hairline-dark)] bg-graphite text-paper hover:border-periwinkle hover:text-periwinkle"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      }
    />
  );
}
