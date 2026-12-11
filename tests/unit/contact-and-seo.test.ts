import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it } from "vitest";
import { POST as contactPost } from "@/app/api/contact/route";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { PROJECTS_ALLOWLIST } from "@/config/projects-allowlist";
import { resetRateLimitsForTests } from "@/lib/security/rate-limit";

describe("Contact API & SEO Metadata", () => {
  beforeEach(() => {
    resetRateLimitsForTests();
  });

  it("validates contact input and returns honest 503 CONTACT_NOT_CONFIGURED when Resend vars are missing", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/contact", {
      method: "POST",
      body: JSON.stringify({ name: "A", email: "bad", message: "short" }),
    });
    const badRes = await contactPost(badReq);
    expect(badRes.status).toBe(400);

    const prevKey = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    try {
      const validReq = new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name: "Recruiter Name",
          email: "recruiter@example.com",
          message: "We would like to invite Arif to interview for our summer internship.",
        }),
      });
      const res = await contactPost(validReq);
      expect(res.status).toBe(503);
      const body = (await res.json()) as { code: string };
      expect(body.code).toBe("CONTACT_NOT_CONFIGURED");
    } finally {
      if (prevKey !== undefined) process.env.RESEND_API_KEY = prevKey;
    }
  });

  it("generates complete sitemap and robots rules covering EN, TR, and all allowlisted projects", () => {
    const robotsCfg = robots();
    expect(robotsCfg.sitemap).toContain("/sitemap.xml");

    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/tr/recruiter"))).toBe(true);
    for (const project of PROJECTS_ALLOWLIST) {
      expect(urls.some((u) => u.endsWith(`/projects/${project.slug}`))).toBe(true);
      expect(urls.some((u) => u.endsWith(`/tr/projects/${project.slug}`))).toBe(
        true
      );
    }
  });
});
