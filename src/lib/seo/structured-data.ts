import { PUBLIC_PROFILE } from "@/config/profile";
import type { ProjectConfig } from "@/config/projects-allowlist";
import type { Locale } from "@/lib/i18n/config";
import { buildAbsoluteLocaleUrl, getSiteUrl } from "./metadata";

export const OWNER_ASCII_NAME = "Arif Erdem Tasgin";

function buildPersonNode(locale: Locale, siteUrl: string) {
  return {
    "@type": "Person",
    "@id": `${siteUrl}/#person`,
    name: PUBLIC_PROFILE.fullName,
    alternateName: OWNER_ASCII_NAME,
    url: buildAbsoluteLocaleUrl(locale, ""),
    sameAs: [PUBLIC_PROFILE.githubUrl, PUBLIC_PROFILE.linkedin.url],
    jobTitle:
      locale === "tr"
        ? "Bilgisayar Mühendisliği Öğrencisi"
        : "Computer Engineering Student",
    affiliation: {
      "@type": "CollegeOrUniversity",
      name: PUBLIC_PROFILE.university[locale],
    },
    knowsLanguage: ["Turkish", "English"],
    knowsAbout: [
      ...PUBLIC_PROFILE.knownLanguages,
      ...PUBLIC_PROFILE.technicalFoundations,
      ...PUBLIC_PROFILE.careerInterests,
    ],
    description:
      locale === "tr"
        ? "Marmara Üniversitesi Bilgisayar Mühendisliği öğrencisi (Arif Erdem Tasgin)"
        : "Computer Engineering undergraduate student at Marmara University (Arif Erdem Tasgin)",
  };
}

function buildWebSiteNode(locale: Locale, siteUrl: string) {
  return {
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: `${PUBLIC_PROFILE.brandName} — ${PUBLIC_PROFILE.fullName}`,
    alternateName: [
      PUBLIC_PROFILE.brandName,
      `${OWNER_ASCII_NAME} Portfolio`,
    ],
    url: `${siteUrl}/`,
    inLanguage: ["en", "tr"],
    description:
      locale === "tr"
        ? "Arif Erdem Taşgın (Arif Erdem Tasgin) için etkileşimli mühendislik portföyü ve kaynak temelli Ask Arif AI asistanı."
        : "Interactive engineering portfolio and source-grounded Ask Arif AI assistant for Arif Erdem Taşgın (Arif Erdem Tasgin).",
    author: {
      "@id": `${siteUrl}/#person`,
    },
  };
}

function buildProfilePageNode(
  locale: Locale,
  siteUrl: string,
  routePath = ""
) {
  return {
    "@type": "ProfilePage",
    "@id": `${buildAbsoluteLocaleUrl(locale, routePath)}#profilepage`,
    name:
      locale === "tr"
        ? `${PUBLIC_PROFILE.fullName} — ${PUBLIC_PROFILE.brandName}`
        : `${PUBLIC_PROFILE.brandName} — ${PUBLIC_PROFILE.fullName}`,
    url: buildAbsoluteLocaleUrl(locale, routePath),
    inLanguage: locale,
    isPartOf: {
      "@id": `${siteUrl}/#website`,
    },
    mainEntity: {
      "@id": `${siteUrl}/#person`,
    },
  };
}

export function buildPersonJsonLd(locale: Locale) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    ...buildPersonNode(locale, siteUrl),
  };
}

export function buildWebSiteJsonLd(locale: Locale) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    ...buildWebSiteNode(locale, siteUrl),
  };
}

export function buildProfilePageJsonLd(locale: Locale, routePath = "") {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    ...buildProfilePageNode(locale, siteUrl, routePath),
  };
}

export function buildHomeStructuredDataGraph(locale: Locale) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      buildPersonNode(locale, siteUrl),
      buildWebSiteNode(locale, siteUrl),
      buildProfilePageNode(locale, siteUrl, ""),
    ],
  };
}

export function buildProfileStructuredDataGraph(
  locale: Locale,
  routePath: string
) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      buildPersonNode(locale, siteUrl),
      buildProfilePageNode(locale, siteUrl, routePath),
    ],
  };
}

export function buildProjectJsonLd(project: ProjectConfig, locale: Locale) {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: project.title[locale],
    description: project.summary[locale],
    codeRepository: project.repoUrl,
    programmingLanguage: project.verifiedLanguages,
    url: buildAbsoluteLocaleUrl(locale, `/projects/${project.slug}`),
    inLanguage: locale,
    dateModified: project.lastUpdated,
    isPartOf: {
      "@id": `${siteUrl}/#website`,
    },
    author: {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: PUBLIC_PROFILE.fullName,
      alternateName: OWNER_ASCII_NAME,
      url: PUBLIC_PROFILE.githubUrl,
    },
  };
}
