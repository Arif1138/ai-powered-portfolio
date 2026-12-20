"use client";

import { AskArifChat } from "@/components/assistant/AskArifChat";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface ProjectContextualAssistantProps {
  locale: Locale;
  dict: Dictionary;
  aiConfigured: boolean;
  projectSlug: string;
  projectTitle: string;
  hasLabDemo: boolean;
}

export function ProjectContextualAssistant({
  locale,
  dict,
  aiConfigured,
  projectSlug,
  projectTitle,
  hasLabDemo,
}: ProjectContextualAssistantProps) {
  const suggestedQuestions =
    locale === "tr"
      ? [
          `${projectTitle} projesinde hangi dil ve veri yapıları kullanıldı?`,
          `${projectTitle} mimarisini ve temel mühendislik kararlarını özetler misin?`,
          ...(hasLabDemo
            ? [
                `${projectTitle} için tarayıcı demosunun orijinal koddan farkları nelerdir?`,
              ]
            : [`${projectTitle} deposundaki doğrulanmış kaynak dosyalar hangileridir?`]),
        ]
      : [
          `What languages and data structures are used in ${projectTitle}?`,
          `Summarize the architecture and key engineering decisions in ${projectTitle}.`,
          ...(hasLabDemo
            ? [
                `How does the browser adaptation for ${projectTitle} differ from the original repository code?`,
              ]
            : [`Which verified source files are indexed for ${projectTitle}?`]),
        ];

  return (
    <section
      id="project-contextual-ai"
      aria-labelledby="project-contextual-ai-heading"
      data-testid="project-contextual-ai"
      className="space-y-4 border-t border-[var(--hairline-dark)] pt-10"
    >
      <div className="space-y-1.5">
        <h2
          id="project-contextual-ai-heading"
          className="font-display text-2xl font-semibold text-paper"
        >
          {dict.caseStudy.contextualAiHeading}
        </h2>
        <p className="max-w-2xl text-sm text-silver">
          {dict.caseStudy.contextualAiLead}
        </p>
      </div>

      <AskArifChat
        locale={locale}
        dict={dict}
        aiConfigured={aiConfigured}
        compact
        projectContext={{
          slug: projectSlug,
          title: projectTitle,
          suggestedQuestions,
        }}
      />
    </section>
  );
}
