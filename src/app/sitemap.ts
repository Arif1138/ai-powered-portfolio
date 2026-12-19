import type { MetadataRoute } from "next";
import { getAllApprovedProjects } from "@/lib/github/catalog";
import { getSiteUrl } from "@/lib/seo/metadata";

const STATIC_PATHS = [
  "",
  "/about",
  "/projects",
  "/lab",
  "/activity",
  "/assistant",
  "/recruiter",
  "/resume",
  "/contact",
  "/privacy",
] as const;

function parseSafeDate(raw: string): Date {
  const isoCandidate = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? `${raw}T00:00:00Z`
    : raw;
  const parsed = new Date(isoCandidate);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [];

  for (const path of STATIC_PATHS) {
    const enUrl = `${siteUrl}${path || "/"}`;
    const trUrl = `${siteUrl}/tr${path}`;
    const languages = {
      en: enUrl,
      tr: trUrl,
      "x-default": enUrl,
    };

    entries.push({
      url: enUrl,
      lastModified: now,
      changeFrequency: path === "" ? "weekly" : "monthly",
      priority: path === "" ? 1.0 : 0.8,
      alternates: { languages },
    });
    entries.push({
      url: trUrl,
      lastModified: now,
      changeFrequency: path === "" ? "weekly" : "monthly",
      priority: path === "" ? 0.95 : 0.75,
      alternates: { languages },
    });
  }

  for (const project of getAllApprovedProjects()) {
    const updated = parseSafeDate(project.lastUpdated);
    const enUrl = `${siteUrl}/projects/${project.slug}`;
    const trUrl = `${siteUrl}/tr/projects/${project.slug}`;
    const languages = {
      en: enUrl,
      tr: trUrl,
      "x-default": enUrl,
    };

    entries.push({
      url: enUrl,
      lastModified: updated,
      changeFrequency: "monthly",
      priority: project.tier === "featured" ? 0.9 : 0.7,
      alternates: { languages },
    });
    entries.push({
      url: trUrl,
      lastModified: updated,
      changeFrequency: "monthly",
      priority: project.tier === "featured" ? 0.85 : 0.65,
      alternates: { languages },
    });
  }

  return entries;
}
