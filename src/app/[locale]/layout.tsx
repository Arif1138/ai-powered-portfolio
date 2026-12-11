import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FloatingAssistantWidget } from "@/components/assistant/FloatingAssistantWidget";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getAiConfigurationStatus } from "@/lib/ai/providers";
import { getDictionary, isSupportedLocale, type Locale } from "@/lib/i18n";

export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "tr" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const dict = getDictionary(locale);

  return {
    title: dict.meta.siteTitle,
    description: dict.meta.siteDescription,
    openGraph: {
      title: dict.meta.siteTitle,
      description: dict.meta.siteDescription,
      type: "website",
      locale: locale === "tr" ? "tr_TR" : "en_US",
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: dict.meta.siteTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: dict.meta.siteTitle,
      description: dict.meta.siteDescription,
      images: ["/opengraph-image"],
    },
    alternates: {
      canonical: locale === "tr" ? "/tr" : "/",
      languages: {
        en: "/",
        tr: "/tr",
      },
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const typedLocale: Locale = locale;
  const dict = getDictionary(typedLocale);
  const aiConfigured = getAiConfigurationStatus().configured;

  return (
    <div lang={typedLocale} className="flex min-h-screen flex-col">
      <a href="#main-content" className="skip-link">
        {dict.nav.skipToContent}
      </a>
      <SiteHeader locale={typedLocale} dict={dict} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <FloatingAssistantWidget
        locale={typedLocale}
        dict={dict}
        aiConfigured={aiConfigured}
      />
      <SiteFooter locale={typedLocale} dict={dict} />
    </div>
  );
}
