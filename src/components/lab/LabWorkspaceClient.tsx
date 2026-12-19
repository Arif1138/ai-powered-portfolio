"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { isValidLabDemoId, LAB_DEMOS } from "@/lib/lab/registry";
import type { LabDemoId } from "@/lib/lab/types";

interface LabWorkspaceClientProps {
  locale: Locale;
  dict: Dictionary;
  initialDemo?: string;
}

const DemoLoading = () => (
  <div className="flex min-h-[320px] items-center justify-center border border-[var(--hairline-dark)] bg-graphite/35 p-8 font-mono text-xs text-silver">
    Loading interactive simulation…
  </div>
);

const SnakeLabDemo = dynamic(
  () => import("@/components/lab/SnakeLabDemo").then((m) => m.SnakeLabDemo),
  { ssr: false, loading: DemoLoading }
);
const BstLabDemo = dynamic(
  () => import("@/components/lab/BstLabDemo").then((m) => m.BstLabDemo),
  { ssr: false, loading: DemoLoading }
);
const GameOfLifeLabDemo = dynamic(
  () =>
    import("@/components/lab/GameOfLifeLabDemo").then(
      (m) => m.GameOfLifeLabDemo
    ),
  { ssr: false, loading: DemoLoading }
);
const NQueensLabDemo = dynamic(
  () =>
    import("@/components/lab/NQueensLabDemo").then((m) => m.NQueensLabDemo),
  { ssr: false, loading: DemoLoading }
);
const LotkaVolterraLabDemo = dynamic(
  () =>
    import("@/components/lab/LotkaVolterraLabDemo").then(
      (m) => m.LotkaVolterraLabDemo
    ),
  { ssr: false, loading: DemoLoading }
);
const HanoiLabDemo = dynamic(
  () => import("@/components/lab/HanoiLabDemo").then((m) => m.HanoiLabDemo),
  { ssr: false, loading: DemoLoading }
);

export function LabWorkspaceClient({
  locale,
  dict,
  initialDemo,
}: LabWorkspaceClientProps) {
  const defaultId: LabDemoId =
    initialDemo && isValidLabDemoId(initialDemo) ? initialDemo : "snake";
  const [activeId, setActiveId] = useState<LabDemoId>(defaultId);

  // Sync URL ?demo= on client without full page reload
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("demo");
    if (q && isValidLabDemoId(q)) {
      setActiveId(q);
    }
  }, []);

  const selectDemo = (id: LabDemoId) => {
    setActiveId(id);
    const url = new URL(window.location.href);
    url.searchParams.set("demo", id);
    window.history.replaceState({}, "", url.toString());
  };

  return (
    <div className="space-y-8">
      {/* Selector Tabs for all 6 verified demos */}
      <div
        role="tablist"
        aria-label={dict.labPage.selectDemoLabel}
        className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {LAB_DEMOS.map((demo, idx) => {
          const isSelected = demo.id === activeId;
          return (
            <button
              key={demo.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => selectDemo(demo.id)}
              className={`flex flex-col items-start gap-1.5 border p-4 text-left transition-colors ${
                isSelected
                  ? "border-periwinkle bg-periwinkle/14 text-paper"
                  : "border-[var(--hairline-dark)] bg-graphite/40 text-silver hover:border-periwinkle/50 hover:text-paper"
              }`}
            >
              <div className="flex w-full items-center justify-between text-xs font-mono">
                <span className="text-periwinkle tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="text-silver">{demo.language}</span>
              </div>
              <span className="font-display text-base font-semibold text-paper">
                {demo.title[locale]}
              </span>
              <span className="text-xs text-silver">{demo.owner}/{demo.repo}</span>
            </button>
          );
        })}
      </div>

      {/* Active Lazy-Loaded Demo Panel */}
      <div role="tabpanel">
        {activeId === "snake" ? (
          <SnakeLabDemo locale={locale} dict={dict} />
        ) : activeId === "bst" ? (
          <BstLabDemo locale={locale} dict={dict} />
        ) : activeId === "game-of-life" ? (
          <GameOfLifeLabDemo locale={locale} dict={dict} />
        ) : activeId === "n-queens" ? (
          <NQueensLabDemo locale={locale} dict={dict} />
        ) : activeId === "lotka-volterra" ? (
          <LotkaVolterraLabDemo locale={locale} dict={dict} />
        ) : (
          <HanoiLabDemo locale={locale} dict={dict} />
        )}
      </div>

      {/* Honest Deferred Titanic_Model Note */}
      <aside className="flex flex-col justify-between gap-4 border border-[var(--hairline-dark)] bg-graphite/30 p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h3 className="font-display text-base font-semibold text-paper">
            {dict.labPage.deferredTitle}
          </h3>
          <p className="max-w-3xl text-xs leading-relaxed text-silver sm:text-sm">
            {dict.labPage.deferredTitanicBody}
          </p>
        </div>
        <Link
          href={localePath(locale, "/projects/titanic-survival-model")}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 border border-[var(--hairline-dark)] bg-obsidian px-3.5 py-2 text-xs font-medium text-periwinkle hover:border-periwinkle"
        >
          <span>{dict.labPage.deferredLinkLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </aside>
    </div>
  );
}
