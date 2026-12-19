import type { Metadata } from "next";
import { LabWorkspaceClient } from "@/components/lab/LabWorkspaceClient";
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
    routePath: "/lab",
    title: dict.meta.pageTitles.lab,
    description: dict.meta.pageDescriptions.lab,
    type: "website",
  });
}

export default async function LabPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const typedLocale: Locale = locale === "tr" ? "tr" : "en";
  const dict = getDictionary(typedLocale);

  return (
    <div className="bg-obsidian text-paper">
      <div className="mx-auto max-w-[1440px] space-y-10 px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
        <header className="space-y-4 border-b border-[var(--hairline-dark)] pb-10">
          <h1 className="font-display text-4xl font-bold tracking-tight text-paper sm:text-5xl lg:text-6xl">
            {dict.labPage.title}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-silver sm:text-lg">
            {dict.labPage.subtitle}
          </p>
          <div className="border-l-2 border-periwinkle/65 bg-graphite/40 px-4 py-3 text-xs leading-relaxed text-silver sm:text-sm">
            <strong className="text-paper">{dict.labPage.transparencyTitle}:</strong>{" "}
            {dict.labPage.transparencyBody}
          </div>
        </header>

        <LabWorkspaceClient locale={typedLocale} dict={dict} />
      </div>
    </div>
  );
}
