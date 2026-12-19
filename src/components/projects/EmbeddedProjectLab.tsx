"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, FlaskConical } from "lucide-react";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import { getLabDemoByProjectSlug } from "@/lib/lab/registry";

interface EmbeddedProjectLabProps {
  slug: string;
  locale: Locale;
  dict: Dictionary;
}

const DemoLoading = () => (
  <div className="flex min-h-[260px] items-center justify-center border border-[var(--hairline-dark)] bg-graphite/35 p-6 font-mono text-xs text-silver">
    Loading interactive demo…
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

export function EmbeddedProjectLab({
  slug,
  locale,
  dict,
}: EmbeddedProjectLabProps) {
  const demo = getLabDemoByProjectSlug(slug);
  if (!demo) return null;

  return (
    <section
      aria-label={dict.caseStudy.interactiveLabHeading}
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 font-display text-xl font-semibold text-paper">
          <FlaskConical className="h-5 w-5 text-periwinkle" aria-hidden="true" />
          <span>{dict.caseStudy.interactiveLabHeading}</span>
        </div>
        <Link
          href={`${localePath(locale, "/lab")}?demo=${demo.id}`}
          className="inline-flex items-center gap-1.5 border border-periwinkle/55 bg-periwinkle/10 px-3 py-1.5 text-xs font-medium text-periwinkle hover:bg-periwinkle hover:text-obsidian"
        >
          <span>{dict.caseStudy.openFullLab}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {demo.id === "snake" ? (
        <SnakeLabDemo locale={locale} dict={dict} showCaseStudyLink={false} />
      ) : demo.id === "bst" ? (
        <BstLabDemo locale={locale} dict={dict} showCaseStudyLink={false} />
      ) : demo.id === "game-of-life" ? (
        <GameOfLifeLabDemo
          locale={locale}
          dict={dict}
          showCaseStudyLink={false}
        />
      ) : demo.id === "n-queens" ? (
        <NQueensLabDemo locale={locale} dict={dict} showCaseStudyLink={false} />
      ) : demo.id === "lotka-volterra" ? (
        <LotkaVolterraLabDemo
          locale={locale}
          dict={dict}
          showCaseStudyLink={false}
        />
      ) : (
        <HanoiLabDemo locale={locale} dict={dict} showCaseStudyLink={false} />
      )}
    </section>
  );
}
