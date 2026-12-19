"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import {
  KnowledgeNetworkSvg,
  type AssistantStage,
  type RetrievalMeta,
} from "@/components/visuals/KnowledgeNetworkSvg";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";
import type { SourceCitation } from "@/lib/rag/types";
import { AskArifChat } from "./AskArifChat";

interface AskArifExperienceProps {
  locale: Locale;
  dict: Dictionary;
  aiConfigured: boolean;
  variant: "homepage" | "dedicated";
}

export function AskArifExperience({
  locale,
  dict,
  aiConfigured,
  variant,
}: AskArifExperienceProps) {
  const [stage, setStage] = useState<AssistantStage>("idle");
  const [activeSources, setActiveSources] = useState<SourceCitation[]>([]);
  const [contextProjectSlugs, setContextProjectSlugs] = useState<string[]>([]);
  const [retrievalMeta, setRetrievalMeta] = useState<RetrievalMeta | null>(null);
  const [hoveredSourceUrl, setHoveredSourceUrl] = useState<string | null>(null);

  const isHomepage = variant === "homepage";

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:col-span-5">
        {isHomepage ? (
          <div className="space-y-4">
            <h2
              id="assistant-heading"
              className="font-display text-4xl font-bold tracking-tight text-paper sm:text-5xl"
            >
              {dict.home.assistantSection.headline}
            </h2>
            <p className="text-base leading-relaxed text-silver sm:text-lg">
              {dict.home.assistantSection.lead}
            </p>
            <div className="pt-1">
              <Link
                href={localePath(locale, "/assistant")}
                className="inline-flex items-center gap-2 border border-periwinkle/60 px-5 py-3 text-sm font-medium text-periwinkle transition-colors hover:bg-periwinkle hover:text-obsidian"
              >
                <span>{dict.home.assistantSection.openFullAssistant}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <section className="border border-[var(--hairline-dark)] bg-graphite/60 p-5">
            <h2 className="font-display text-base font-semibold text-periwinkle">
              {dict.assistantPage.guardrailsTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-silver">
              {dict.assistantPage.guardrailsBody}
            </p>
          </section>
        )}

        <KnowledgeNetworkSvg
          stage={stage}
          activeSources={activeSources}
          contextProjectSlugs={contextProjectSlugs}
          hoveredSourceUrl={hoveredSourceUrl}
          retrievalMeta={retrievalMeta}
          locale={locale}
          dict={dict}
          compact={isHomepage}
        />
      </div>

      <div className="min-w-0 lg:col-span-7">
        <AskArifChat
          locale={locale}
          dict={dict}
          aiConfigured={aiConfigured}
          compact={isHomepage}
          onStageChange={setStage}
          onSourcesChange={setActiveSources}
          onContextProjectsChange={setContextProjectSlugs}
          onRetrievalMetaChange={setRetrievalMeta}
          onHoverSourceChange={setHoveredSourceUrl}
        />
      </div>
    </div>
  );
}
