"use client";

import { useState } from "react";
import type { LanguageDistributionItem } from "@/lib/github/activity";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface LanguageSpectrumChartProps {
  locale: Locale;
  dict: Dictionary["activityPage"]["languages"];
  items: LanguageDistributionItem[];
  totalBytes: number;
}

function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US").format(value);
}

export function LanguageSpectrumChart({
  locale,
  dict,
  items,
  totalBytes,
}: LanguageSpectrumChartProps) {
  const [mode, setMode] = useState<"bytes" | "projects">("bytes");
  const [selectedLang, setSelectedLang] = useState<string>(items[0]?.language ?? "");

  if (items.length === 0) {
    return (
      <section
        aria-labelledby="languages-heading"
        className="border border-[var(--hairline-dark)] bg-graphite/35 p-6 sm:p-8"
      >
        <h2 id="languages-heading" className="font-display text-2xl font-bold text-paper">
          {dict.heading}
        </h2>
        <p className="mt-3 text-sm text-silver">{dict.emptyState}</p>
      </section>
    );
  }

  const ordered = [...items].sort((a, b) =>
    mode === "bytes" ? b.bytes - a.bytes : b.projectCount - a.projectCount
  );
  const totalProjectLinks = ordered.reduce((sum, item) => sum + item.projectCount, 0);
  const activeItem =
    ordered.find((item) => item.language === selectedLang) ?? ordered[0]!;

  return (
    <section
      aria-labelledby="languages-heading"
      className="border border-[var(--hairline-dark)] bg-graphite/35 p-5 sm:p-8"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--hairline-dark)] pb-5 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <h2 id="languages-heading" className="font-display text-2xl font-bold text-paper sm:text-3xl">
            {dict.heading}
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-silver">{dict.lead}</p>
        </div>

        <div
          role="tablist"
          aria-label={dict.heading}
          className="inline-flex shrink-0 border border-[var(--hairline-dark)] bg-obsidian p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "bytes"}
            data-testid="lang-mode-bytes"
            onClick={() => setMode("bytes")}
            className={`px-3 py-1.5 transition-colors ${
              mode === "bytes"
                ? "bg-paper font-semibold text-ink"
                : "text-silver hover:text-paper"
            }`}
          >
            {dict.bytesTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "projects"}
            data-testid="lang-mode-projects"
            onClick={() => setMode("projects")}
            className={`px-3 py-1.5 transition-colors ${
              mode === "projects"
                ? "bg-paper font-semibold text-ink"
                : "text-silver hover:text-paper"
            }`}
          >
            {dict.projectsTab}
          </button>
        </div>
      </div>

      {/* Continuous scientific spectrum strip */}
      <div
        role="img"
        aria-label={
          mode === "bytes"
            ? `${dict.heading} — ${dict.bytesTab}`
            : `${dict.heading} — ${dict.projectsTab}`
        }
        className="mt-6 flex h-5 w-full overflow-hidden border border-[var(--hairline-dark)] bg-obsidian"
      >
        {ordered.map((item) => {
          const widthPct =
            mode === "bytes"
              ? totalBytes > 0
                ? (item.bytes / totalBytes) * 100
                : 0
              : totalProjectLinks > 0
                ? (item.projectCount / totalProjectLinks) * 100
                : 0;
          if (widthPct <= 0) return null;
          const isSelected = activeItem.language === item.language;
          return (
            <span
              key={item.language}
              title={`${item.language}: ${widthPct.toFixed(1)}%`}
              style={{
                width: `${widthPct}%`,
                backgroundColor: item.color,
                opacity: isSelected ? 1 : 0.72,
              }}
              className="block h-full border-r border-obsidian/60 transition-opacity duration-150 last:border-r-0"
            />
          );
        })}
      </div>

      {/* Active selection readout + dynamic table */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 border border-[var(--hairline-dark)] bg-obsidian/70 p-5 lg:col-span-4">
          <p className="text-xs font-medium text-silver">{dict.selectedLabel}</p>
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-3 w-3 shrink-0"
              style={{ backgroundColor: activeItem.color }}
            />
            <p className="font-display text-2xl font-bold text-paper">
              {activeItem.language}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-4 border-t border-[var(--hairline-dark)] pt-4 text-xs">
            <div>
              <dt className="text-silver">{dict.bytesTab}</dt>
              <dd className="mt-1 font-mono text-sm font-medium text-paper tabular-nums">
                {formatNumber(activeItem.bytes, locale)}
              </dd>
              <dd className="font-mono text-[11px] text-periwinkle tabular-nums">
                {activeItem.byteShare.toFixed(1)}%
              </dd>
            </div>
            <div>
              <dt className="text-silver">{dict.projectsTab}</dt>
              <dd className="mt-1 font-mono text-sm font-medium text-paper tabular-nums">
                {activeItem.projectCount}
              </dd>
              <dd className="font-mono text-[11px] text-periwinkle tabular-nums">
                {activeItem.projectShare.toFixed(1)}%
              </dd>
            </div>
          </dl>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:col-span-8">
          {ordered.map((item) => {
            const isSelected = activeItem.language === item.language;
            const barValue =
              mode === "bytes" ? item.byteShare : item.projectShare;
            return (
              <button
                key={item.language}
                type="button"
                onClick={() => setSelectedLang(item.language)}
                className={`flex flex-col gap-2 border p-3.5 text-left transition-colors ${
                  isSelected
                    ? "border-periwinkle bg-obsidian"
                    : "border-[var(--hairline-dark)] bg-obsidian/40 hover:border-silver/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-paper">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.language}</span>
                  </span>
                  <span className="font-mono text-silver tabular-nums">
                    {mode === "bytes"
                      ? `${formatNumber(item.bytes, locale)} B (${item.byteShare.toFixed(1)}%)`
                      : `${item.projectCount} ${dict.projectsUnit} (${item.projectShare.toFixed(1)}%)`}
                  </span>
                </div>
                <div className="h-1 w-full bg-graphite">
                  <div
                    className="h-full transition-transform duration-300 origin-left"
                    style={{
                      transform: `scaleX(${Math.max(0.015, Math.min(1, barValue / 100))})`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-5 border-t border-[var(--hairline-dark)] pt-4 text-xs leading-relaxed text-silver/85">
        {dict.disclaimer}
      </p>
    </section>
  );
}
