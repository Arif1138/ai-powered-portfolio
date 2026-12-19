import type { Metadata } from "next";
import { AskArifExperience } from "@/components/assistant/AskArifExperience";
import { getAiConfigurationStatus } from "@/lib/ai/providers";
import { getDictionary, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  return buildPageMetadata({
    locale: typedLocale,
    routePath: "/assistant",
    title: dict.meta.pageTitles.assistant,
    description: dict.meta.pageDescriptions.assistant,
  });
}

export const dynamic = "force-dynamic";

export default async function AssistantPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);
  const aiStatus = getAiConfigurationStatus();

  return (
    <div className="bg-obsidian text-paper">
      <div className="mx-auto max-w-[1440px] space-y-10 px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <header className="max-w-3xl space-y-4">
          <h1 className="font-display text-4xl font-bold tracking-tight text-paper sm:text-6xl">
            {dict.assistantPage.title}
          </h1>
          <p className="text-base leading-relaxed text-silver sm:text-lg">
            {dict.assistantPage.subtitle}
          </p>
        </header>

        <AskArifExperience
          locale={typedLocale}
          dict={dict}
          aiConfigured={aiStatus.configured}
          variant="dedicated"
        />
      </div>
    </div>
  );
}
