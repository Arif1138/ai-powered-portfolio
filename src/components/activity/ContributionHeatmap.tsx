"use client";

import { useMemo, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import type { ContributionDay, ContributionLevel, ContributionUnavailableReason, ContributionWeek } from "@/lib/github/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface ContributionHeatmapProps {
  locale: Locale;
  dict: Dictionary["activityPage"]["heatmap"];
  status: "available" | "unavailable";
  unavailableReason: ContributionUnavailableReason | null;
  isStale: boolean;
  from: string | null;
  to: string | null;
  total: number | null;
  activeDays: number;
  peakDay: { date: string; count: number } | null;
  weeks: ContributionWeek[];
}

const LEVEL_FILL: Record<ContributionLevel, string> = {
  NONE: "#151820",
  FIRST_QUARTILE: "rgba(146, 153, 255, 0.28)",
  SECOND_QUARTILE: "rgba(146, 153, 255, 0.50)",
  THIRD_QUARTILE: "rgba(146, 153, 255, 0.74)",
  FOURTH_QUARTILE: "#9299FF",
};

const LEVEL_STROKE: Record<ContributionLevel, string> = {
  NONE: "rgba(240, 240, 232, 0.08)",
  FIRST_QUARTILE: "rgba(146, 153, 255, 0.42)",
  SECOND_QUARTILE: "rgba(146, 153, 255, 0.65)",
  THIRD_QUARTILE: "rgba(146, 153, 255, 0.85)",
  FOURTH_QUARTILE: "#F0F0E8",
};

function formatUtcDate(ymd: string, locale: Locale): string {
  const d = new Date(`${ymd}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return ymd;
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function formatUtcMonth(ymd: string, locale: Locale): string {
  const d = new Date(`${ymd}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
    month: "short",
    timeZone: "UTC",
  }).format(d);
}

export function ContributionHeatmap({
  locale,
  dict,
  status,
  unavailableReason,
  isStale,
  from,
  to,
  total,
  activeDays,
  peakDay,
  weeks,
}: ContributionHeatmapProps) {
  const flatDays = useMemo(() => {
    const entries: { day: ContributionDay; wIdx: number; dIdx: number }[] = [];
    weeks.forEach((week, wIdx) => {
      week.days.forEach((day, dIdx) => {
        entries.push({ day, wIdx, dIdx });
      });
    });
    return entries;
  }, [weeks]);

  const defaultSelected = useMemo(() => {
    if (peakDay) return flatDays.find((e) => e.day.date === peakDay.date)?.day ?? null;
    return flatDays[flatDays.length - 1]?.day ?? null;
  }, [flatDays, peakDay]);

  const [selectedDay, setSelectedDay] = useState<ContributionDay | null>(defaultSelected);
  const cellRefs = useRef<Map<string, SVGRectElement>>(new Map());

  const monthMarkers = useMemo(() => {
    const markers: { label: string; wIdx: number }[] = [];
    let lastMonthKey = "";
    weeks.forEach((week, wIdx) => {
      const refDate = week.days[0]?.date ?? week.firstDay;
      const monthKey = refDate.slice(0, 7);
      if (monthKey !== lastMonthKey) {
        if (markers.length === 0 || wIdx - markers[markers.length - 1]!.wIdx >= 3) {
          markers.push({ label: formatUtcMonth(refDate, locale), wIdx });
        }
        lastMonthKey = monthKey;
      }
    });
    return markers;
  }, [weeks, locale]);

  if (status !== "available" || weeks.length === 0) {
    const reasonText =
      unavailableReason && dict.unavailableReasons[unavailableReason]
        ? dict.unavailableReasons[unavailableReason]
        : dict.unavailableReasons["api-error"];

    return (
      <section
        aria-labelledby="heatmap-heading"
        className="border border-[var(--hairline-dark)] bg-graphite/40 p-6 sm:p-8"
      >
        <div className="space-y-3">
          <h2 id="heatmap-heading" className="font-display text-2xl font-bold text-paper">
            {dict.heading}
          </h2>
          <div
            role="status"
            className="flex items-start gap-3 border-l-2 border-periwinkle/65 bg-obsidian/70 p-4 text-sm text-silver"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-periwinkle" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold text-paper">{dict.unavailableTitle}</p>
              <p className="leading-relaxed">{reasonText}</p>
            </div>
          </div>
          <p className="text-xs text-silver/80">{dict.disclaimer}</p>
        </div>
      </section>
    );
  }

  const CELL = 12;
  const GAP = 3;
  const LEFT_PAD = 30;
  const TOP_PAD = 22;
  const STEP = CELL + GAP;
  const svgWidth = LEFT_PAD + weeks.length * STEP + 4;
  const svgHeight = TOP_PAD + 7 * STEP + 4;
  const dayLabels =
    locale === "tr"
      ? [
          { row: 1, text: "Pzt" },
          { row: 3, text: "Çar" },
          { row: 5, text: "Cum" },
        ]
      : [
          { row: 1, text: "Mon" },
          { row: 3, text: "Wed" },
          { row: 5, text: "Fri" },
        ];

  const handleCellKeyDown = (
    event: React.KeyboardEvent<SVGRectElement>,
    wIdx: number,
    dIdx: number
  ) => {
    let nextW = wIdx;
    let nextD = dIdx;
    if (event.key === "ArrowRight") nextW += 1;
    else if (event.key === "ArrowLeft") nextW -= 1;
    else if (event.key === "ArrowDown") nextD += 1;
    else if (event.key === "ArrowUp") nextD -= 1;
    else if (event.key === "Home") {
      nextW = 0;
      nextD = 0;
    } else if (event.key === "End") {
      nextW = weeks.length - 1;
      nextD = (weeks[nextW]?.days.length ?? 1) - 1;
    } else {
      return;
    }

    event.preventDefault();
    const targetDay = weeks[nextW]?.days[nextD];
    if (targetDay) {
      setSelectedDay(targetDay);
      cellRefs.current.get(targetDay.date)?.focus();
    }
  };

  const activeInfo = selectedDay ?? defaultSelected;
  const summaryText = dict.summaryTemplate
    .replace("{from}", from ? formatUtcDate(from, locale) : "—")
    .replace("{to}", to ? formatUtcDate(to, locale) : "—")
    .replace("{total}", String(total ?? 0))
    .replace("{activeDays}", String(activeDays))
    .replace("{peakDate}", peakDay ? formatUtcDate(peakDay.date, locale) : "—")
    .replace("{peakCount}", String(peakDay?.count ?? 0));

  return (
    <section
      aria-labelledby="heatmap-heading"
      className="border border-[var(--hairline-dark)] bg-graphite/35 p-5 sm:p-8"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--hairline-dark)] pb-5 lg:flex-row lg:items-end">
        <div className="space-y-1.5">
          <h2 id="heatmap-heading" className="font-display text-2xl font-bold text-paper sm:text-3xl">
            {dict.heading}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-silver">{dict.lead}</p>
        </div>
        <dl className="flex flex-wrap gap-6 text-xs">
          <div>
            <dt className="text-silver">{dict.totalLabel}</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-paper tabular-nums">
              {total ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-silver">{dict.activeDaysLabel}</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold text-paper tabular-nums">
              {activeDays}
            </dd>
          </div>
          <div>
            <dt className="text-silver">{dict.peakDayLabel}</dt>
            <dd className="mt-0.5 font-mono text-sm font-medium text-periwinkle tabular-nums">
              {peakDay ? `${peakDay.count} (${peakDay.date})` : "—"}
            </dd>
          </div>
        </dl>
      </div>

      {isStale ? (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 border-l-2 border-amber-400/80 bg-amber-950/25 px-3.5 py-2 text-xs text-amber-100"
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{dict.staleBanner}</span>
        </div>
      ) : null}

      {/* Inspector + Legend bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div
          aria-live="polite"
          data-testid="heatmap-inspector"
          className="min-h-[28px] text-xs text-silver sm:text-sm"
        >
          {activeInfo ? (
            <span>
              <span className="font-mono font-medium text-paper tabular-nums">
                {activeInfo.date}
              </span>{" "}
              —{" "}
              {activeInfo.count > 0 ? (
                <span className="font-semibold text-periwinkle tabular-nums">
                  {activeInfo.count} {dict.contributionsWord}
                </span>
              ) : (
                <span>{dict.noContributionsWord}</span>
              )}
            </span>
          ) : (
            <span>{dict.selectPrompt}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-silver" aria-hidden="true">
          <span>{dict.legendLess}</span>
          {(
            [
              "NONE",
              "FIRST_QUARTILE",
              "SECOND_QUARTILE",
              "THIRD_QUARTILE",
              "FOURTH_QUARTILE",
            ] as const
          ).map((lvl) => (
            <span
              key={lvl}
              className="inline-block h-3 w-3 border"
              style={{
                backgroundColor: LEVEL_FILL[lvl],
                borderColor: LEVEL_STROKE[lvl],
              }}
            />
          ))}
          <span>{dict.legendMore}</span>
        </div>
      </div>

      {/* Contained horizontal scroll on narrow mobile viewports (zero page overflow) */}
      <div className="ai-chat-scroll mt-4 overflow-x-auto pb-2">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="grid"
          aria-label={dict.heading}
          className="block h-auto w-full min-w-[780px] select-none"
        >
          {monthMarkers.map((marker) => (
            <text
              key={`${marker.label}-${marker.wIdx}`}
              x={LEFT_PAD + marker.wIdx * STEP}
              y={13}
              fill="#A6ABB8"
              fontSize="10"
              fontFamily="var(--font-body), sans-serif"
            >
              {marker.label}
            </text>
          ))}
          {dayLabels.map((lbl) => (
            <text
              key={lbl.text}
              x={0}
              y={TOP_PAD + lbl.row * STEP + 9}
              fill="#A6ABB8"
              fontSize="10"
              fontFamily="var(--font-body), sans-serif"
            >
              {lbl.text}
            </text>
          ))}
          {weeks.map((week, wIdx) => (
            <g key={week.firstDay} role="row">
              {week.days.map((day, dIdx) => {
                const isSelected = activeInfo?.date === day.date;
                const isFocusable =
                  isSelected || (!activeInfo && wIdx === 0 && dIdx === 0);
                return (
                  <rect
                    key={day.date}
                    ref={(node) => {
                      if (node) cellRefs.current.set(day.date, node);
                      else cellRefs.current.delete(day.date);
                    }}
                    role="gridcell"
                    tabIndex={isFocusable ? 0 : -1}
                    data-date={day.date}
                    data-count={day.count}
                    aria-label={`${day.date}: ${day.count} ${dict.contributionsWord}`}
                    aria-selected={isSelected}
                    x={LEFT_PAD + wIdx * STEP}
                    y={TOP_PAD + dIdx * STEP}
                    width={CELL}
                    height={CELL}
                    rx={1.5}
                    fill={LEVEL_FILL[day.level]}
                    stroke={isSelected ? "#F0F0E8" : LEVEL_STROKE[day.level]}
                    strokeWidth={isSelected ? 1.5 : 0.75}
                    className="cursor-pointer outline-none transition-opacity duration-150 focus-visible:stroke-periwinkle focus-visible:stroke-2"
                    onMouseEnter={() => setSelectedDay(day)}
                    onFocus={() => setSelectedDay(day)}
                    onClick={() => setSelectedDay(day)}
                    onKeyDown={(event) => handleCellKeyDown(event, wIdx, dIdx)}
                  />
                );
              })}
            </g>
          ))}
        </svg>
      </div>

      <div className="mt-4 flex flex-col gap-3 border-t border-[var(--hairline-dark)] pt-4 sm:flex-row sm:items-start sm:justify-between">
        <p className="max-w-2xl text-xs leading-relaxed text-silver/85">
          {dict.disclaimer}
        </p>
        <details className="text-xs text-silver">
          <summary className="cursor-pointer select-none font-medium text-periwinkle hover:underline">
            {dict.summaryToggle}
          </summary>
          <p className="mt-2 max-w-md border-l border-periwinkle/50 pl-3 leading-relaxed text-paper/90">
            {summaryText}
          </p>
        </details>
      </div>
    </section>
  );
}
