import { describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { getAllApprovedProjects } from "@/lib/github/catalog";
import {
  buildLocaleAlternates,
  buildPageMetadata,
  GOOGLE_SITE_VERIFICATION,
} from "@/lib/seo/metadata";
import {
  buildHomeStructuredDataGraph,
  buildProfileStructuredDataGraph,
  buildProjectJsonLd,
} from "@/lib/seo/structured-data";

vi.mock("next/font/google", () => ({
  Bricolage_Grotesque: () => ({ variable: "--font-bricolage" }),
  IBM_Plex_Sans: () => ({ variable: "--font-ibm-plex" }),
  JetBrains_Mono: () => ({ variable: "--font-jetbrains" }),
}));

vi.mock("@/components/analytics/PortfolioAnalytics", () => ({
  PortfolioAnalytics: () => null,
}));

describe("Technical SEO, Verification, Sitemap, Alternates & Structured Data", () => {
  it("sets Google Search Console verification via Next.js Metadata API in root layout", async () => {
    const { metadata: rootMetadata } = await import("@/app/layout");

    expect(rootMetadata.verification?.google).toBe(
      GOOGLE_SITE_VERIFICATION
    );
    expect(rootMetadata.verification?.google).toBe(
      "Y3K1eN0qn_YtdLBv8jvZ6Ir8cIBc5ePadb_VEtbdErc"
    );
    expect(rootMetadata.keywords).toEqual(
      expect.arrayContaining(["Arif Erdem Taşgın", "Arif Erdem Tasgin"])
    );
  });

  it("builds self-referencing canonical URLs and EN/TR/x-default hreflang alternates", () => {
    expect(buildLocaleAlternates("en", "")).toEqual({
      canonical: "/",
      languages: { en: "/", tr: "/tr", "x-default": "/" },
    });
    expect(buildLocaleAlternates("tr", "")).toEqual({
      canonical: "/tr",
      languages: { en: "/", tr: "/tr", "x-default": "/" },
    });
    expect(buildLocaleAlternates("en", "/projects/ghost-hunter")).toEqual({
      canonical: "/projects/ghost-hunter",
      languages: {
        en: "/projects/ghost-hunter",
        tr: "/tr/projects/ghost-hunter",
        "x-default": "/projects/ghost-hunter",
      },
    });
    expect(buildLocaleAlternates("tr", "/resume")).toEqual({
      canonical: "/tr/resume",
      languages: {
        en: "/resume",
        tr: "/tr/resume",
        "x-default": "/resume",
      },
    });
  });

  it("generates complete OpenGraph, Twitter Card, LinkedIn-compatible image, and indexable robots metadata", () => {
    const enMeta = buildPageMetadata({
      locale: "en",
      routePath: "/projects/ghost-hunter",
      title: "GhostHunter — BEYOND THE CODE",
      description: "Verified JavaFX team project case study.",
      type: "article",
    });

    expect(enMeta.alternates?.canonical).toBe("/projects/ghost-hunter");
    expect(enMeta.alternates?.languages).toEqual({
      en: "/projects/ghost-hunter",
      tr: "/tr/projects/ghost-hunter",
      "x-default": "/projects/ghost-hunter",
    });
    expect(enMeta.robots).toMatchObject({ index: true, follow: true });
    expect(enMeta.openGraph).toMatchObject({
      type: "article",
      url: "/projects/ghost-hunter",
      siteName: "BEYOND THE CODE",
      locale: "en_US",
      alternateLocale: ["tr_TR"],
    });
    expect(enMeta.openGraph?.images).toEqual([
      expect.objectContaining({
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        type: "image/png",
      }),
    ]);
    expect(enMeta.twitter).toMatchObject({
      card: "summary_large_image",
      title: "GhostHunter — BEYOND THE CODE",
    });
  });

  it("includes all static routes and all auto-discovered approved GitHub projects in sitemap with hreflang alternates", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    const approvedProjects = getAllApprovedProjects();

    expect(approvedProjects.length).toBeGreaterThanOrEqual(5);

    for (const entry of entries) {
      expect(entry.alternates?.languages?.en).toBeTruthy();
      expect(entry.alternates?.languages?.tr).toBeTruthy();
      expect(entry.alternates?.languages?.["x-default"]).toBe(
        entry.alternates?.languages?.en
      );
    }

    for (const project of approvedProjects) {
      expect(urls.some((u) => u.endsWith(`/projects/${project.slug}`))).toBe(true);
      expect(urls.some((u) => u.endsWith(`/tr/projects/${project.slug}`))).toBe(true);
    }
    expect(urls.some((u) => u.endsWith("/lab"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/tr/lab"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/activity"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/tr/activity"))).toBe(true);

    const robotsCfg = robots();
    expect(robotsCfg.rules).toEqual([
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
    ]);
    expect(robotsCfg.sitemap).toContain("/sitemap.xml");
    expect(robotsCfg.host).toBeTruthy();
  });

  it("emits valid Person, WebSite, ProfilePage, and SoftwareSourceCode JSON-LD with Turkish and ASCII name variants", () => {
    const homeGraph = buildHomeStructuredDataGraph("en");
    expect(homeGraph["@context"]).toBe("https://schema.org");

    const types = homeGraph["@graph"].map((node) => node["@type"]);
    expect(types).toEqual(["Person", "WebSite", "ProfilePage"]);

    const person = homeGraph["@graph"][0] as Record<string, unknown>;
    expect(person.name).toBe("Arif Erdem Taşgın");
    expect(person.alternateName).toBe("Arif Erdem Tasgin");
    expect(person.sameAs).toEqual(
      expect.arrayContaining([
        "https://github.com/Arif1138",
        "https://www.linkedin.com/in/ariferdemtasgin",
      ])
    );

    const profileGraph = buildProfileStructuredDataGraph("tr", "/recruiter");
    expect(profileGraph["@graph"].map((node) => node["@type"])).toEqual([
      "Person",
      "ProfilePage",
    ]);

    const firstProject = getAllApprovedProjects()[0]!;
    const projectLd = buildProjectJsonLd(firstProject, "tr");
    expect(projectLd["@type"]).toBe("SoftwareSourceCode");
    expect(projectLd.inLanguage).toBe("tr");
    expect(projectLd.author).toMatchObject({
      name: "Arif Erdem Taşgın",
      alternateName: "Arif Erdem Tasgin",
    });
  });

  it("generates complete EN and TR metadata for /assistant and /tr/assistant", async () => {
    const { generateMetadata: generateAssistantMeta } = await import(
      "@/app/[locale]/assistant/page"
    );

    const enAssistant = await generateAssistantMeta({
      params: Promise.resolve({ locale: "en" }),
    });
    expect(enAssistant.title).toContain("Ask Arif AI");
    expect(enAssistant.description).toContain("Arif Erdem Taşgın");
    expect(enAssistant.alternates).toEqual({
      canonical: "/assistant",
      languages: {
        en: "/assistant",
        tr: "/tr/assistant",
        "x-default": "/assistant",
      },
    });
    expect(enAssistant.openGraph).toMatchObject({
      title: enAssistant.title,
      description: enAssistant.description,
      url: "/assistant",
      locale: "en_US",
    });
    expect(enAssistant.twitter).toMatchObject({
      card: "summary_large_image",
      title: enAssistant.title,
      description: enAssistant.description,
    });

    const trAssistant = await generateAssistantMeta({
      params: Promise.resolve({ locale: "tr" }),
    });
    expect(trAssistant.title).toContain("Ask Arif AI");
    expect(trAssistant.description).toContain("Arif Erdem Taşgın");
    expect(trAssistant.alternates).toEqual({
      canonical: "/tr/assistant",
      languages: {
        en: "/assistant",
        tr: "/tr/assistant",
        "x-default": "/assistant",
      },
    });
    expect(trAssistant.openGraph).toMatchObject({
      title: trAssistant.title,
      description: trAssistant.description,
      url: "/tr/assistant",
      locale: "tr_TR",
    });
    expect(trAssistant.twitter).toMatchObject({
      card: "summary_large_image",
      title: trAssistant.title,
      description: trAssistant.description,
    });

    const { generateMetadata: generateActivityMeta } = await import(
      "@/app/[locale]/activity/page"
    );
    const enActivity = await generateActivityMeta({
      params: Promise.resolve({ locale: "en" }),
    });
    expect(enActivity.title).toContain("Engineering Activity");
    expect(enActivity.description).toContain("Arif Erdem Taşgın");
    expect(enActivity.alternates).toEqual({
      canonical: "/activity",
      languages: {
        en: "/activity",
        tr: "/tr/activity",
        "x-default": "/activity",
      },
    });
    const trActivity = await generateActivityMeta({
      params: Promise.resolve({ locale: "tr" }),
    });
    expect(trActivity.alternates?.canonical).toBe("/tr/activity");
  });
});
