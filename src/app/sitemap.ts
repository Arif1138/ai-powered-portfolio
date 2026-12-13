import type { MetadataRoute } from "next";
import { getAllApprovedProjects } from "@/lib/github/catalog";

const STATIC_PATHS = [
  "",
  "/about",
  "/projects",
  "/assistant",
  "/recruiter",
  "/resume",
  "/contact",
  "/privacy",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "http://localhost:3000";
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [];

  for (const path of STATIC_PATHS) {
    entries.push({
      url: `${siteUrl}${path || "/"}`,
      lastModified: now,
      changeFrequency: path === "" ? "weekly" : "monthly",
      priority: path === "" ? 1.0 : 0.8,
    });
    entries.push({
      url: `${siteUrl}/tr${path}`,
      lastModified: now,
      changeFrequency: path === "" ? "weekly" : "monthly",
      priority: path === "" ? 0.95 : 0.75,
    });
  }

  for (const project of getAllApprovedProjects()) {
    const updated = new Date(`${project.lastUpdated}T00:00:00Z`);
    entries.push({
      url: `${siteUrl}/projects/${project.slug}`,
      lastModified: updated,
      changeFrequency: "monthly",
      priority: project.tier === "featured" ? 0.9 : 0.7,
    });
    entries.push({
      url: `${siteUrl}/tr/projects/${project.slug}`,
      lastModified: updated,
      changeFrequency: "monthly",
      priority: project.tier === "featured" ? 0.85 : 0.65,
    });
  }

  return entries;
}
