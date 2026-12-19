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
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      title: dict.meta.siteTitle,
      description: dict.meta.siteDescription,
      type: "website",
      siteName: "BEYOND THE CODE",
      locale: locale === "tr" ? "tr_TR" : "en_US",
      alternateLocale: [locale === "tr" ? "en_US" : "tr_TR"],
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: dict.meta.siteTitle,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: dict.meta.siteTitle,
      description: dict.meta.siteDescription,
      images: [
        {
          url: "/opengraph-image",
          alt: dict.meta.siteTitle,
        },
      ],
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
