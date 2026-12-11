import type { Metadata } from "next";
import { AskArifChat } from "@/components/assistant/AskArifChat";
import { getAiConfigurationStatus } from "@/lib/ai/providers";
import { getDictionary, type Locale } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(locale);
  return { title: dict.meta.pageTitles.assistant };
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
      <div className="mx-auto max-w-[1120px] space-y-10 px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <header className="space-y-4">
          <h1 className="font-display text-4xl font-bold tracking-tight text-paper sm:text-6xl">
            {dict.assistantPage.title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-silver sm:text-lg">
            {dict.assistantPage.subtitle}
          </p>
        </header>

        <section className="border border-[var(--hairline-dark)] bg-graphite/60 p-6">
          <h2 className="font-display text-lg font-semibold text-periwinkle">
            {dict.assistantPage.guardrailsTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-silver">
            {dict.assistantPage.guardrailsBody}
          </p>
        </section>

        <AskArifChat
          locale={typedLocale}
          dict={dict}
          aiConfigured={aiStatus.configured}
        />
      </div>
    </div>
  );
}
