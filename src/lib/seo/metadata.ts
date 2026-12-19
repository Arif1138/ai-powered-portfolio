import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n/config";

export const GOOGLE_SITE_VERIFICATION =
  "Y3K1eN0qn_YtdLBv8jvZ6Ir8cIBc5ePadb_VEtbdErc";

const OG_IMAGE_PATH = "/opengraph-image";

/**
 * Resolves the canonical public origin for metadata, sitemaps, robots.txt,
 * and structured data without trailing slashes.
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const vercelProdHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProdHost) {
    const withScheme = /^https?:\/\//i.test(vercelProdHost)
      ? vercelProdHost
      : `https://${vercelProdHost}`;
    return withScheme.replace(/\/+$/, "");
  }

  return "http://localhost:3000";
}

function normalizeRoutePath(routePath: string): string {
  if (!routePath || routePath === "/") return "";
  return routePath.startsWith("/")
    ? routePath.replace(/\/+$/, "")
    : `/${routePath.replace(/\/+$/, "")}`;
}

export function buildLocaleUrlPath(locale: Locale, routePath = ""): string {
  const normalized = normalizeRoutePath(routePath);
  if (locale === "tr") {
    return normalized ? `/tr${normalized}` : "/tr";
  }
  return normalized || "/";
}

export function buildAbsoluteLocaleUrl(locale: Locale, routePath = ""): string {
  const siteUrl = getSiteUrl();
  const path = buildLocaleUrlPath(locale, routePath);
  return path === "/" ? `${siteUrl}/` : `${siteUrl}${path}`;
}

export function buildLocaleAlternates(locale: Locale, routePath = "") {
  const enPath = buildLocaleUrlPath("en", routePath);
  const trPath = buildLocaleUrlPath("tr", routePath);

  return {
    canonical: locale === "tr" ? trPath : enPath,
    languages: {
      en: enPath,
      tr: trPath,
      "x-default": enPath,
    },
  };
}

export interface BuildPageMetadataOptions {
  locale: Locale;
  routePath: string;
  title: string;
  description: string;
  type?: "website" | "article" | "profile";
  imageAlt?: string;
}

export function buildPageMetadata({
  locale,
  routePath,
  title,
  description,
  type = "website",
  imageAlt,
}: BuildPageMetadataOptions): Metadata {
  const canonicalPath = buildLocaleUrlPath(locale, routePath);
  const altText = imageAlt ?? title;

  return {
    title,
    description,
    alternates: buildLocaleAlternates(locale, routePath),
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
      title,
      description,
      type,
      url: canonicalPath,
      siteName: "BEYOND THE CODE",
      locale: locale === "tr" ? "tr_TR" : "en_US",
      alternateLocale: [locale === "tr" ? "en_US" : "tr_TR"],
      images: [
        {
          url: OG_IMAGE_PATH,
          width: 1200,
          height: 630,
          alt: altText,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [
        {
          url: OG_IMAGE_PATH,
          alt: altText,
        },
      ],
    },
  };
}
