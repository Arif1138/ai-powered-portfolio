import { PUBLIC_PROFILE } from "@/config/profile";
import type { ProjectConfig } from "@/config/projects-allowlist";
import type { Locale } from "@/lib/i18n/config";

export function buildPersonJsonLd(locale: Locale) {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "http://localhost:3000";

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: PUBLIC_PROFILE.fullName,
    url: locale === "tr" ? `${siteUrl}/tr` : siteUrl,
    sameAs: [PUBLIC_PROFILE.githubUrl, PUBLIC_PROFILE.linkedin.url],
    affiliation: {
      "@type": "CollegeOrUniversity",
      name: PUBLIC_PROFILE.university[locale],
    },
    knowsAbout: [
      ...PUBLIC_PROFILE.knownLanguages,
      ...PUBLIC_PROFILE.technicalFoundations,
      ...PUBLIC_PROFILE.careerInterests,
    ],
    description:
      locale === "tr"
        ? "Marmara Üniversitesi Bilgisayar Mühendisliği öğrencisi"
        : "Computer Engineering undergraduate student at Marmara University",
  };
}

export function buildProjectJsonLd(project: ProjectConfig, locale: Locale) {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "http://localhost:3000";

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: project.title[locale],
    description: project.summary[locale],
    codeRepository: project.repoUrl,
    programmingLanguage: project.verifiedLanguages,
    url:
      locale === "tr"
        ? `${siteUrl}/tr/projects/${project.slug}`
        : `${siteUrl}/projects/${project.slug}`,
    dateModified: project.lastUpdated,
    author: {
      "@type": "Person",
      name: PUBLIC_PROFILE.fullName,
      url: PUBLIC_PROFILE.githubUrl,
    },
  };
}
