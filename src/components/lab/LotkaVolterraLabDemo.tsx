"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { LabDemoShell } from "@/components/lab/LabDemoShell";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import {
  LOTKA_VOLTERRA_DEFAULT_PARAMS,
  LOTKA_VOLTERRA_README_PRESETS,
  simulateLotkaVolterra,
  type LotkaVolterraParams,
} from "@/lib/lab/lotka-volterra-engine";
import { getLabDemoById } from "@/lib/lab/registry";

interface LotkaVolterraLabDemoProps {
  locale: Locale;
  dict: Dictionary;
  showCaseStudyLink?: boolean;
}

export function LotkaVolterraLabDemo({
  locale,
  dict,
  showCaseStudyLink = true,
}: LotkaVolterraLabDemoProps) {
  const demo = getLabDemoById("lotka-volterra")!;
  const c = dict.labPage.controls;

  const [params, setParams] = useState<LotkaVolterraParams>(
    LOTKA_VOLTERRA_DEFAULT_PARAMS
  );
  const [showEuler, setShowEuler] = useState(true);

  const sim = useMemo(() => simulateLotkaVolterra(params), [params]);

  const width = 340;
  const height = 210;
  const pad = 28;
  const plotW = width - pad * 2;
  const plotH = height - pad * 2;
  const maxPop = sim.maxPopulation;

  const toTimePoints = (
    series: { t: number; x: number; y: number }[],
    key: "x" | "y"
  ) =>
    series
      .map((pt) => {
        const px = pad + (pt.t / params.tMax) * plotW;
        const py = height - pad - (Math.min(maxPop, pt[key]) / maxPop) * plotH;
        return `${px.toFixed(1)},${py.toFixed(1)}`;
      })
      .join(" ");

  const toPhasePoints = (series: { x: number; y: number }[]) =>
    series
      .map((pt) => {
        const px = pad + (Math.min(maxPop, pt.x) / maxPop) * plotW;
        const py = height - pad - (Math.min(maxPop, pt.y) / maxPop) * plotH;
        return `${px.toFixed(1)},${py.toFixed(1)}`;
      })
      .join(" ");

  const eqPx = pad + (Math.min(maxPop, sim.equilibrium.x) / maxPop) * plotW;
  const eqPy = height - pad - (Math.min(maxPop, sim.equilibrium.y) / maxPop) * plotH;

  return (
    <LabDemoShell
      demo={demo}
      locale={locale}
      dict={dict}
      showCaseStudyLink={showCaseStudyLink}
      stateBarSlot={
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-paper tabular-nums">
          <span>dx/dt = {params.alpha.toFixed(2)}x − {params.beta.toFixed(2)}xy</span>
          <span>dy/dt = {params.delta.toFixed(2)}xy − {params.gamma.toFixed(2)}y</span>
          <span className="text-periwinkle">
            {c.lvEquilibrium}: ({sim.equilibrium.x.toFixed(2)}, {sim.equilibrium.y.toFixed(2)})
          </span>
        </div>
      }
      canvasSlot={
        <div className="grid gap-5 md:grid-cols-2">
          {/* Population vs Time */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs text-paper">{c.lvTimeSeriesTitle}</p>
              <div className="flex items-center gap-3 font-mono text-[10px]">
                <span className="text-periwinkle">— {c.lvPreyLabel}</span>
                <span className="text-paper">— {c.lvPredatorLabel}</span>
              </div>
            </div>
            <svg
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label="Lotka-Volterra population versus time graph"
              className="h-auto w-full border border-[var(--hairline-dark)] bg-obsidian"
              fill="none"
            >
              <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="rgba(240,240,232,0.28)" />
              <line x1={pad} y1={pad} x2={pad} y2={height - pad} stroke="rgba(240,240,232,0.28)" />
              <polyline
                points={toTimePoints(sim.rk4, "x")}
                stroke="#9299FF"
                strokeWidth="1.8"
              />
              <polyline
                points={toTimePoints(sim.rk4, "y")}
                stroke="#F0F0E8"
                strokeWidth="1.5"
              />
              <text x={width - pad} y={height - 8} textAnchor="end" fill="#A6ABB8" fontSize="9" fontFamily="var(--font-mono)">
                t = {params.tMax}
              </text>
            </svg>
          </div>

          {/* Live Phase Portrait */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs text-paper">{c.lvPhasePortraitTitle}</p>
              <span className="font-mono text-[10px] text-silver">
                y: {c.lvPredatorLabel} · x: {c.lvPreyLabel}
              </span>
            </div>
            <svg
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label="Lotka-Volterra phase portrait comparing RK4 closed orbit and Euler drift"
              className="h-auto w-full border border-[var(--hairline-dark)] bg-obsidian"
              fill="none"
            >
              <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="rgba(240,240,232,0.28)" />
              <line x1={pad} y1={pad} x2={pad} y2={height - pad} stroke="rgba(240,240,232,0.28)" />
              {showEuler ? (
                <polyline
                  points={toPhasePoints(sim.euler)}
                  stroke="rgba(166,171,184,0.55)"
                  strokeWidth="1.2"
                  strokeDasharray="4 3"
                />
              ) : null}
              <polyline
                points={toPhasePoints(sim.rk4)}
                stroke="#9299FF"
                strokeWidth="1.9"
              />
              {/* Equilibrium Marker */}
              <circle cx={eqPx} cy={eqPy} r="5" fill="#F0F0E8" />
              <circle cx={eqPx} cy={eqPy} r="10" stroke="#9299FF" strokeOpacity="0.6" />
              <text x={width - pad} y={height - 8} textAnchor="end" fill="#A6ABB8" fontSize="9" fontFamily="var(--font-mono)">
                {c.lvPreyLabel}
              </text>
              <text x={pad} y="15" textAnchor="start" fill="#A6ABB8" fontSize="9" fontFamily="var(--font-mono)">
                {c.lvPredatorLabel}
              </text>
            </svg>
          </div>
        </div>
      }
      controlsSlot={
        <div className="space-y-3">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-silver">{c.lvPresetsLabel}</p>
            <div className="flex flex-wrap gap-1.5">
              {LOTKA_VOLTERRA_README_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setParams((prev) => ({
                      ...prev,
                      x0: preset.x0,
                      y0: preset.y0,
                    }))
                  }
                  className={`border px-2 py-1 font-mono text-[11px] transition-colors ${
                    params.x0 === preset.x0 && params.y0 === preset.y0
                      ? "border-periwinkle bg-periwinkle/15 text-periwinkle"
                      : "border-[var(--hairline-dark)] text-silver hover:text-paper"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--hairline-dark)] pt-3 text-xs text-silver">
            {[
              { key: "alpha" as const, label: c.lvAlpha, min: 0.3, max: 2.0, step: 0.1 },
              { key: "beta" as const, label: c.lvBeta, min: 0.3, max: 2.0, step: 0.1 },
              { key: "delta" as const, label: c.lvDelta, min: 0.3, max: 2.0, step: 0.1 },
              { key: "gamma" as const, label: c.lvGamma, min: 0.3, max: 2.0, step: 0.1 },
              { key: "x0" as const, label: c.lvX0, min: 0.2, max: 6.0, step: 0.1 },
              { key: "y0" as const, label: c.lvY0, min: 0.2, max: 4.0, step: 0.1 },
              { key: "stepH" as const, label: c.lvStepH, min: 0.01, max: 0.08, step: 0.01 },
            ].map((ctrl) => (
              <label key={ctrl.key} className="block space-y-0.5">
                <span className="flex justify-between">
                  <span>{ctrl.label}</span>
                  <span className="font-mono text-paper tabular-nums">
                    {params[ctrl.key].toFixed(2)}
                  </span>
                </span>
                <input
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  step={ctrl.step}
                  value={params[ctrl.key]}
                  onChange={(e) =>
                    setParams((prev) => ({
                      ...prev,
                      [ctrl.key]: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-periwinkle"
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline-dark)] pt-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-paper">
              <input
                type="checkbox"
                checked={showEuler}
                onChange={(e) => setShowEuler(e.target.checked)}
                className="accent-periwinkle"
              />
              <span>{c.lvShowEuler}</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setParams(LOTKA_VOLTERRA_DEFAULT_PARAMS);
                setShowEuler(true);
              }}
              className="inline-flex items-center gap-1 border border-[var(--hairline-dark)] px-2.5 py-1 text-xs text-silver hover:border-paper hover:text-paper"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.labPage.resetLabel}</span>
            </button>
          </div>
        </div>
      }
    />
  );
}
