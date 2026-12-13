import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { NextRequest } from "next/server";
import { render, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sanitizeAnalyticsEvent } from "@/lib/analytics/sanitize";
import { getDictionary } from "@/lib/i18n";
import { config as middlewareConfig, middleware } from "@/middleware";

const mockAnalyticsRender = vi.fn();

vi.mock("@vercel/analytics/next", () => ({
  Analytics: (props: Record<string, unknown>) => {
    mockAnalyticsRender(props);
    return null;
  },
}));

afterEach(() => {
  cleanup();
  mockAnalyticsRender.mockClear();
});

describe("Privacy-First Vercel Web Analytics Integration", () => {
  it("strips query parameters and hash fragments across EN/TR routes", () => {
    const cleanRoutes = [
      "https://ai-powered-portfolio-xi.vercel.app/?email=visitor@example.com&token=secret#contact",
      "https://ai-powered-portfolio-xi.vercel.app/tr?message=gizli&q=staj#ask-arif",
      "https://ai-powered-portfolio-xi.vercel.app/projects/ghost-hunter?tab=architecture#top",
      "https://ai-powered-portfolio-xi.vercel.app/tr/resume?download=1",
      "https://ai-powered-portfolio-xi.vercel.app/recruiter?ref=linkedin",
      "https://ai-powered-portfolio-xi.vercel.app/assistant?prompt=hello",
    ];

    const expected = [
      "https://ai-powered-portfolio-xi.vercel.app/",
      "https://ai-powered-portfolio-xi.vercel.app/tr",
      "https://ai-powered-portfolio-xi.vercel.app/projects/ghost-hunter",
      "https://ai-powered-portfolio-xi.vercel.app/tr/resume",
      "https://ai-powered-portfolio-xi.vercel.app/recruiter",
      "https://ai-powered-portfolio-xi.vercel.app/assistant",
    ];

    cleanRoutes.forEach((rawUrl, index) => {
      const sanitized = sanitizeAnalyticsEvent({
        type: "pageview",
        url: rawUrl,
      });
      expect(sanitized).toEqual({
        type: "pageview",
        url: expected[index],
      });
    });
  });

  it("drops API routes and URLs containing emails or secret key prefixes", () => {
    const blockedUrls = [
      "https://ai-powered-portfolio-xi.vercel.app/api/contact",
      "https://ai-powered-portfolio-xi.vercel.app/api/chat?locale=tr",
      "https://ai-powered-portfolio-xi.vercel.app/contact/visitor@example.com",
      "https://ai-powered-portfolio-xi.vercel.app/debug/re_test_123456",
      "https://ai-powered-portfolio-xi.vercel.app/debug/sb_secret_abcdef",
      "https://ai-powered-portfolio-xi.vercel.app/debug/AIzaSyDummyToken",
      "https://ai-powered-portfolio-xi.vercel.app/debug/sk-proj-dummy",
      "not-a-valid-url",
    ];

    for (const url of blockedUrls) {
      expect(sanitizeAnalyticsEvent({ type: "pageview", url })).toBeNull();
    }
  });

  it("bypasses /_vercel analytics script and beacon paths in middleware without rewriting to /en", () => {
    for (const analyticsPath of [
      "/_vercel/insights/script.js",
      "/_vercel/insights/view",
      "/_vercel/insights/event",
    ]) {
      const res = middleware(
        new NextRequest(`https://ai-powered-portfolio-xi.vercel.app${analyticsPath}`)
      );
      expect(res.headers.get("x-middleware-rewrite")).toBeNull();
    }

    const projectRes = middleware(
      new NextRequest(
        "https://ai-powered-portfolio-xi.vercel.app/projects/ghost-hunter"
      )
    );
    expect(projectRes.headers.get("x-middleware-rewrite")).toBe(
      "https://ai-powered-portfolio-xi.vercel.app/en/projects/ghost-hunter"
    );

    expect(middlewareConfig.matcher[0]).toContain("_vercel");
  });

  it("mounts PortfolioAnalytics once on Vercel with beforeSend wired and skips outside Vercel", async () => {
    const { PortfolioAnalytics } = await import(
      "@/components/analytics/PortfolioAnalytics"
    );
    render(createElement(PortfolioAnalytics, { enabled: false }));
    expect(mockAnalyticsRender).not.toHaveBeenCalled();

    cleanup();
    render(createElement(PortfolioAnalytics, { enabled: true }));

    expect(mockAnalyticsRender).toHaveBeenCalledTimes(1);
    expect(mockAnalyticsRender.mock.calls[0]?.[0]).toEqual({
      beforeSend: sanitizeAnalyticsEvent,
    });

    const rootLayoutSource = fs.readFileSync(
      path.join(process.cwd(), "src", "app", "layout.tsx"),
      "utf8"
    );
    const localeLayoutSource = fs.readFileSync(
      path.join(process.cwd(), "src", "app", "[locale]", "layout.tsx"),
      "utf8"
    );

    const rootTagMatches =
      rootLayoutSource.match(/<PortfolioAnalytics\s+enabled=\{process\.env\.VERCEL === "1"\}\s*\/>/g) ??
      [];
    expect(rootTagMatches).toHaveLength(1);
    expect(localeLayoutSource).not.toContain("@vercel/analytics");
    expect(localeLayoutSource).not.toContain("PortfolioAnalytics");
  });

  it("documents Vercel Web Analytics and non-collection guarantees in EN and TR privacy policies", () => {
    const en = getDictionary("en");
    const tr = getDictionary("tr");

    expect(en.privacyPage.sections).toHaveLength(5);
    expect(tr.privacyPage.sections).toHaveLength(5);

    const enSection = en.privacyPage.sections[4]!;
    const trSection = tr.privacyPage.sections[4]!;

    expect(enSection.heading).toContain("Analytics");
    expect(enSection.body).toContain("Vercel Web Analytics");
    expect(enSection.body).toContain("Hobby");
    expect(enSection.body).toContain("without setting tracking cookies");
    expect(enSection.body).toContain("Contact form contents");
    expect(enSection.body).toContain("Ask Arif AI chat messages");

    expect(trSection.heading).toContain("Analiti");
    expect(trSection.body).toContain("Vercel Web Analytics");
    expect(trSection.body).toContain("Hobby");
    expect(trSection.body).toContain("takip çerezi yerleştirmeden");
    expect(trSection.body).toContain("İletişim formu içerikleri");
    expect(trSection.body).toContain("Ask Arif AI sohbet mesajları");
  });
});
