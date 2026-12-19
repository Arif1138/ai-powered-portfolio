import type { Metadata } from "next";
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
    routePath: "/privacy",
    title: dict.meta.pageTitles.privacy,
    description: dict.meta.pageDescriptions.privacy,
  });
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);

  return (
    <div className="bg-obsidian text-paper">
      <div className="mx-auto max-w-[860px] space-y-10 px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <header className="space-y-4 border-b border-[var(--hairline-dark)] pb-8">
          <h1 className="font-display text-4xl font-bold tracking-tight text-paper sm:text-5xl">
            {dict.privacyPage.title}
          </h1>
          <p className="text-base text-silver sm:text-lg">
            {dict.privacyPage.subtitle}
          </p>
        </header>

        <div className="space-y-8">
          {dict.privacyPage.sections.map((section) => (
            <section key={section.heading} className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-periwinkle">
                {section.heading}
              </h2>
              <p className="text-base leading-relaxed text-silver">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
