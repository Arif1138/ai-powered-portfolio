import { expect, test } from "@playwright/test";

const REQUIRED_ROUTES = [
  "/",
  "/tr",
  "/about",
  "/projects",
  "/projects/ghost-hunter",
  "/assistant",
  "/recruiter",
  "/resume",
  "/contact",
  "/privacy",
];

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

test.describe("BEYOND THE CODE End-to-End Verification", () => {
  test("serves all required EN/TR routes with 200 and returns 404 on unknown route", async ({
    request,
  }) => {
    for (const route of REQUIRED_ROUTES) {
      const res = await request.get(route);
      expect(res.status(), `Route ${route}`).toBe(200);
    }

    const endpoints = [
      "/api/health",
      "/sitemap.xml",
      "/robots.txt",
      "/opengraph-image",
    ];
    for (const ep of endpoints) {
      const res = await request.get(ep);
      expect(res.status(), `Endpoint ${ep}`).toBe(200);
    }

    const notFound = await request.get("/non-existent-trajectory-xyz");
    expect(notFound.status()).toBe(404);
  });

  test("switches cleanly between EN and TR and preserves Turkish glyphs", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("#hero-headline")).toContainText("BEYOND THE CODE.");
    await page.getByRole("link", { name: "TR", exact: true }).click();
    await expect(page).toHaveURL(/\/tr$/);
    await expect(page.locator("#engineer-heading")).toContainText(/mühendis/i);
    await expect(page.locator("body")).toContainText("ğ");
    await page.getByRole("link", { name: "EN", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("#engineer-heading")).toContainText(/memory|pipelines|Marmara/i);
  });

  test("has zero horizontal overflow across 360px to 1920px viewports", async ({
    page,
  }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto("/");
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth + 1
      );
      expect(overflow, `Overflow at ${vp.width}x${vp.height}`).toBe(false);
    }
  });

  test("supports keyboard navigation, Technical DNA tabs, and floating Ask Arif AI dialog", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");

    // Skip link reachable via keyboard Tab
    await page.keyboard.press("Tab");
    const skipFocused = await page.evaluate(() =>
      document.activeElement?.classList.contains("skip-link")
    );
    expect(skipFocused).toBe(true);

    // Technical DNA tab switch
    const javaTab = page.getByRole("tab", { name: /Java/i });
    await javaTab.click();
    await expect(javaTab).toHaveAttribute("aria-selected", "true");

    // Mobile drawer check
    if (isMobile) {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const drawer = page.getByRole("dialog", { name: "Mobile navigation" });
      await expect(drawer).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
    }

    // Floating assistant dialog opens and closes cleanly on Escape
    await page.getByRole("button", { name: "Ask Arif AI" }).click();
    const dialog = page.getByRole("dialog", { name: "Ask Arif AI" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("respects prefers-reduced-motion without pinning or hiding content", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const track = page.locator("[data-projects-track]");
    await expect(track).toBeVisible();
    const horizontalAttr = await track.getAttribute("data-horizontal");
    expect(horizontalAttr).toBeNull();

    await expect(page.locator("#chapter-contact")).toBeVisible();
  });

  test("filters projects, verifies GhostHunter code evidence, and handles unconfigured AI & contact honestly", async ({
    page,
  }) => {
    await page.goto("/projects");
    await page.getByRole("button", { name: "Team", exact: true }).click();
    await expect(page).toHaveURL(/own=team/);
    await expect(page.getByText("GhostHunter (GhostHunterINC)")).toBeVisible();

    // Verify legacy ?ownership=team query param remains backward compatible
    await page.goto("/projects?ownership=team");
    await expect(page.getByText("GhostHunter (GhostHunterINC)")).toBeVisible();

    await page.goto("/projects/ghost-hunter");
    await expect(page.getByText("src/BaseToken.java").first()).toBeVisible();
    await expect(page.getByText("1 commit")).toBeVisible();

    await page.goto("/contact");
    await expect(
      page.getByText("Email Delivery Not Configured Yet")
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /unconfigured/i })
    ).toBeDisabled();

    await page.goto("/assistant");
    await page.getByRole("button", { name: "Was GhostHunter written in C?" }).click();
    await expect(page.getByText("Retrieved sources")).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByRole("link", { name: /GhostHunter/i }).first()
    ).toBeVisible({ timeout: 15000 });

    const assistantOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1
    );
    expect(assistantOverflow, "Overflow on /assistant after response").toBe(false);
  });

  test("scrolls cleanly through all 7 chapters on mobile without horizontal pinning or hidden sections", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const track = page.locator("[data-projects-track]");
    await expect(track).toBeVisible();
    expect(await track.getAttribute("data-horizontal")).toBeNull();

    const chapterIds = [
      "chapter-intro",
      "chapter-engineer",
      "chapter-dna",
      "chapter-projects",
      "chapter-assistant",
      "chapter-recruiter",
      "chapter-contact",
    ];

    for (const id of chapterIds) {
      const section = page.locator(`#${id}`);
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(350);
      await expect(section).toBeVisible();
      const opacity = await section.evaluate(
        (el) => Number.parseFloat(window.getComputedStyle(el).opacity || "1")
      );
      expect(opacity, `Opacity for #${id}`).toBeGreaterThanOrEqual(0.95);
    }

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1
    );
    expect(overflow).toBe(false);

    // Scroll to the bottom footer and ensure floating Ask Arif AI button never overlaps LinkedIn/footer links
    const footer = page.locator("footer");
    await footer.scrollIntoViewIfNeeded();
    const linkedInFooterLink = footer.getByRole("link", { name: "LinkedIn" });
    await expect(linkedInFooterLink).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/ariferdemtasgin"
    );
    const floatingBtn = page.getByRole("button", { name: "Ask Arif AI" });
    const linkBox = await linkedInFooterLink.boundingBox();
    const btnBox = await floatingBtn.boundingBox();
    expect(linkBox).not.toBeNull();
    expect(btnBox).not.toBeNull();
    if (linkBox && btnBox) {
      const overlaps =
        linkBox.x < btnBox.x + btnBox.width &&
        linkBox.x + linkBox.width > btnBox.x &&
        linkBox.y < btnBox.y + btnBox.height &&
        linkBox.y + linkBox.height > btnBox.y;
      expect(overlaps, "Floating Ask Arif AI button overlaps footer LinkedIn link").toBe(
        false
      );
    }
  });

  test("submits Ask Arif AI queries via both Ask button click and Enter key on desktop and mobile", async ({
    page,
  }) => {
    const submittedQuestions: string[] = [];

    await page.route("**/api/chat", async (route) => {
      const payload = route.request().postDataJSON() as {
        messages?: { role: string; content: string }[];
      };
      const question = payload.messages?.at(-1)?.content ?? "";
      submittedQuestions.push(question);

      const sseBody = [
        `event: sources`,
        `data: ${JSON.stringify([
          {
            sourceTitle: "N Queens — Verified Case Study",
            sourceType: "repo_metadata",
            repository: "Arif1138/N-Queens",
            filePath: null,
            publicUrl: "/projects/n-queens",
          },
        ])}`,
        ``,
        `event: delta`,
        `data: ${JSON.stringify({
          text: `Grounded answer for: ${question} ([TR PDF](/resume/arif-erdem-tasgin-cv-tr.pdf))`,
        })}`,
        ``,
        `event: done`,
        `data: ${JSON.stringify({
          provider: "gemini",
          model: "gemini-3.5-flash-lite",
          retrievalMode: "supabase-hybrid",
        })}`,
        ``,
      ].join("\n");

      await route.fulfill({
        status: 200,
        contentType: "text/event-stream; charset=utf-8",
        body: sseBody,
      });
    });

    await page.goto("/assistant");

    const input = page.getByPlaceholder("Type a question in English or Turkish…");
    const askButton = page.getByTestId("ask-submit-button");

    // Verify full-width / >=44px touch ergonomics on mobile and desktop
    const btnBox = await askButton.boundingBox();
    expect(btnBox).not.toBeNull();
    expect(btnBox!.height).toBeGreaterThanOrEqual(44);

    // 1. Submit by clicking the Ask button
    const firstQuestion = "Tell me about N-Queens and HanoiTower";
    await input.fill(firstQuestion);
    await expect(askButton).toBeEnabled();
    await askButton.click();
    await expect(page.getByText(`Grounded answer for: ${firstQuestion}`)).toBeVisible();

    // 2. Submit by pressing Enter
    const secondQuestion = "How does Queues work?";
    await input.fill(secondQuestion);
    await input.press("Enter");
    await expect(page.getByText(`Grounded answer for: ${secondQuestion}`)).toBeVisible();

    expect(submittedQuestions).toEqual([firstQuestion, secondQuestion]);

    // Verify Turkish assistant preserves static PDF links without /tr prefix rewriting
    await page.goto("/tr/assistant");
    const trInput = page.getByPlaceholder("Türkçe veya İngilizce bir soru yazın…");
    await trInput.fill("Türkçe CV nerede?");
    await trInput.press("Enter");
    await expect(page.getByRole("link", { name: "TR PDF" })).toHaveAttribute(
      "href",
      "/resume/arif-erdem-tasgin-cv-tr.pdf"
    );
  });

  test("serves locale-matched EN/TR PDF CVs with SAMEORIGIN framing and wires Resume & Recruiter views", async ({
    page,
    request,
  }) => {
    const enPdfRes = await request.get("/resume/arif-erdem-tasgin-cv-en.pdf");
    expect(enPdfRes.status()).toBe(200);
    expect(enPdfRes.headers()["content-type"]).toContain("application/pdf");
    expect(enPdfRes.headers()["x-frame-options"]).toBe("SAMEORIGIN");

    const trPdfRes = await request.get("/resume/arif-erdem-tasgin-cv-tr.pdf");
    expect(trPdfRes.status()).toBe(200);
    expect(trPdfRes.headers()["content-type"]).toContain("application/pdf");
    expect(trPdfRes.headers()["x-frame-options"]).toBe("SAMEORIGIN");

    const homeRes = await request.get("/");
    expect(homeRes.headers()["x-frame-options"]).toBe("DENY");

    // English Resume page
    await page.goto("/resume");
    await expect(page.getByTestId("resume-download-cv")).toHaveAttribute(
      "href",
      "/resume/arif-erdem-tasgin-cv-en.pdf"
    );
    await expect(page.getByTestId("resume-view-pdf")).toHaveAttribute(
      "href",
      "/resume/arif-erdem-tasgin-cv-en.pdf"
    );
    await expect(page.getByTestId("resume-pdf-frame")).toHaveAttribute(
      "src",
      /\/resume\/arif-erdem-tasgin-cv-en\.pdf/
    );
    await expect(page.getByText("73.3/100")).toBeVisible();
    await expect(page.getByText("ariferdemtasgin@gmail.com")).toBeVisible();

    // Turkish Resume page
    await page.goto("/tr/resume");
    await expect(page.getByTestId("resume-download-cv")).toHaveAttribute(
      "href",
      "/resume/arif-erdem-tasgin-cv-tr.pdf"
    );
    await expect(page.getByTestId("resume-pdf-frame")).toHaveAttribute(
      "src",
      /\/resume\/arif-erdem-tasgin-cv-tr\.pdf/
    );
    await expect(page.getByText("73,3/100")).toBeVisible();

    // Recruiter views (EN & TR) expose direct CV download & Resume links
    await page.goto("/recruiter");
    await expect(page.getByTestId("recruiter-download-cv")).toHaveAttribute(
      "href",
      "/resume/arif-erdem-tasgin-cv-en.pdf"
    );
    await expect(page.getByTestId("recruiter-view-resume")).toHaveAttribute(
      "href",
      "/resume"
    );

    await page.goto("/tr/recruiter");
    await expect(page.getByTestId("recruiter-download-cv")).toHaveAttribute(
      "href",
      "/resume/arif-erdem-tasgin-cv-tr.pdf"
    );
    await expect(page.getByTestId("recruiter-view-resume")).toHaveAttribute(
      "href",
      "/tr/resume"
    );

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1
    );
    expect(overflow).toBe(false);
  });

  test("renders bilingual contact form fields, privacy notice, direct email fallback, and server guards cleanly", async ({
    page,
    request,
  }) => {
    for (const localeUrl of ["/contact", "/tr/contact"]) {
      await page.goto(localeUrl);
      await expect(page.locator('input[name="fullName"]')).toBeVisible();
      await expect(page.locator('input[name="email"]')).toBeVisible();
      await expect(page.locator('input[name="company"]')).toBeVisible();
      await expect(page.locator('select[name="subject"] option')).toHaveCount(4);
      await expect(page.locator('textarea[name="message"]')).toBeVisible();
      await expect(
        page.getByRole("link", { name: "ariferdemtasgin@gmail.com" }).first()
      ).toHaveAttribute("href", "mailto:ariferdemtasgin@gmail.com");

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth + 1
      );
      expect(overflow, `Overflow on ${localeUrl}`).toBe(false);
    }

    // Server-side validation rejects header injection & incomplete payloads (0 emails sent)
    const badRes = await request.post("/api/contact", {
      data: {
        locale: "en",
        fullName: "Bad\r\nHeader",
        email: "invalid",
        subject: "internship",
        message: "short",
      },
    });
    expect(badRes.status()).toBe(400);

    // Honeypot trap silently drops bots with HTTP 200 and zero Resend calls
    const botRes = await request.post("/api/contact", {
      data: {
        locale: "tr",
        fullName: "Spam Bot",
        email: "bot@example.com",
        subject: "general",
        message: "Bot honeypot validation check with sufficient length.",
        website: "https://bot-trap.example",
      },
    });
    expect(botRes.status()).toBe(200);
  });

  test("exposes Google verification tag, self-canonicals, hreflang x-default, OG/Twitter tags, and JSON-LD across EN/TR routes", async ({
    page,
    request,
  }) => {
    const routesToCheck = [
      { path: "/", expectedCanonicalSuffix: "/", expectedEn: "/", expectedTr: "/tr" },
      { path: "/tr", expectedCanonicalSuffix: "/tr", expectedEn: "/", expectedTr: "/tr" },
      {
        path: "/projects",
        expectedCanonicalSuffix: "/projects",
        expectedEn: "/projects",
        expectedTr: "/tr/projects",
      },
      {
        path: "/tr/projects",
        expectedCanonicalSuffix: "/tr/projects",
        expectedEn: "/projects",
        expectedTr: "/tr/projects",
      },
      {
        path: "/projects/ghost-hunter",
        expectedCanonicalSuffix: "/projects/ghost-hunter",
        expectedEn: "/projects/ghost-hunter",
        expectedTr: "/tr/projects/ghost-hunter",
      },
      {
        path: "/tr/projects/ghost-hunter",
        expectedCanonicalSuffix: "/tr/projects/ghost-hunter",
        expectedEn: "/projects/ghost-hunter",
        expectedTr: "/tr/projects/ghost-hunter",
      },
      {
        path: "/resume",
        expectedCanonicalSuffix: "/resume",
        expectedEn: "/resume",
        expectedTr: "/tr/resume",
      },
      {
        path: "/tr/resume",
        expectedCanonicalSuffix: "/tr/resume",
        expectedEn: "/resume",
        expectedTr: "/tr/resume",
      },
      {
        path: "/recruiter",
        expectedCanonicalSuffix: "/recruiter",
        expectedEn: "/recruiter",
        expectedTr: "/tr/recruiter",
      },
      {
        path: "/tr/recruiter",
        expectedCanonicalSuffix: "/tr/recruiter",
        expectedEn: "/recruiter",
        expectedTr: "/tr/recruiter",
      },
    ];

    for (const item of routesToCheck) {
      await page.goto(item.path);

      // Google Search Console verification tag in <head>
      await expect(
        page.locator('head meta[name="google-site-verification"]')
      ).toHaveAttribute(
        "content",
        "Y3K1eN0qn_YtdLBv8jvZ6Ir8cIBc5ePadb_VEtbdErc"
      );

      // Must NOT emit accidental noindex on public pages
      const robotsContent = await page
        .locator('head meta[name="robots"]')
        .first()
        .getAttribute("content");
      expect(robotsContent ?? "", `robots meta on ${item.path}`).not.toContain(
        "noindex"
      );

      // Self-referencing canonical + EN/TR/x-default hreflang alternates
      const canonical = await page
        .locator('head link[rel="canonical"]')
        .getAttribute("href");
      expect(
        canonical ? new URL(canonical).pathname : "",
        `canonical on ${item.path}: ${canonical}`
      ).toBe(item.expectedCanonicalSuffix);

      const enAlt = await page
        .locator('head link[rel="alternate"][hreflang="en"]')
        .getAttribute("href");
      const trAlt = await page
        .locator('head link[rel="alternate"][hreflang="tr"]')
        .getAttribute("href");
      const xDefaultAlt = await page
        .locator('head link[rel="alternate"][hreflang="x-default"]')
        .getAttribute("href");
      expect(
        enAlt ? new URL(enAlt).pathname : "",
        `hreflang en on ${item.path}`
      ).toBe(item.expectedEn);
      expect(
        trAlt ? new URL(trAlt).pathname : "",
        `hreflang tr on ${item.path}`
      ).toBe(item.expectedTr);
      expect(xDefaultAlt).toBe(enAlt);

      // Open Graph + Twitter Card tags for rich LinkedIn/social previews
      await expect(page.locator('head meta[property="og:title"]')).toHaveCount(1);
      await expect(page.locator('head meta[property="og:description"]')).toHaveCount(1);
      await expect(page.locator('head meta[property="og:image"]')).toHaveCount(1);
      await expect(page.locator('head meta[property="og:site_name"]')).toHaveAttribute(
        "content",
        "BEYOND THE CODE"
      );
      await expect(page.locator('head meta[name="twitter:card"]')).toHaveAttribute(
        "content",
        "summary_large_image"
      );
    }

    // Verify home JSON-LD @graph includes Person, WebSite, and ProfilePage
    await page.goto("/");
    const ldJsonRaw = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent();
    const ldJson = JSON.parse(ldJsonRaw ?? "{}") as {
      "@graph"?: Array<{ "@type"?: string; name?: string; alternateName?: string }>;
    };
    const graphTypes = (ldJson["@graph"] ?? []).map((n) => n["@type"]);
    expect(graphTypes).toEqual(["Person", "WebSite", "ProfilePage"]);
    const person = (ldJson["@graph"] ?? []).find((n) => n["@type"] === "Person");
    expect(person?.name).toBe("Arif Erdem Taşgın");
    expect(person?.alternateName).toBe("Arif Erdem Tasgin");

    // Verify sitemap.xml emits xhtml:link hreflang alternates including x-default
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('hreflang="en"');
    expect(sitemapXml).toContain('hreflang="tr"');
    expect(sitemapXml).toContain('hreflang="x-default"');

    // Verify robots.txt allows / and only disallows /api/
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toMatch(/Allow:\s*\//i);
    expect(robotsTxt).toMatch(/Disallow:\s*\/api\//i);
    expect(robotsTxt).toMatch(/Sitemap:\s*.*\/sitemap\.xml/i);
  });

  test("serves bilingual Engineering Lab (/lab and /tr/lab), switches all 6 demos, and embeds demo + contextual AI on project pages", async ({
    page,
  }) => {
    await page.goto("/lab");
    await expect(
      page.getByRole("heading", { name: /Interactive Engineering Lab/i })
    ).toBeVisible();
    await expect(page.locator("[data-lab-demo='snake']")).toBeVisible();

    // Switch through BST, Conway, N-Queens, Lotka-Volterra, and Hanoi tabs
    for (const tabRegex of [
      /Binary Search Tree/i,
      /Conway/i,
      /N-Queens/i,
      /Lotka-Volterra/i,
      /Tower of Hanoi/i,
    ]) {
      const tab = page.getByRole("tab", { name: tabRegex });
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
    }

    // Verify Turkish /tr/lab route and honest Titanic deferral note
    await page.goto("/tr/lab");
    await expect(
      page.getByRole("heading", { name: /Etkileşimli Mühendislik Laboratuvarı/i })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Titanic_Model/i })
    ).toBeVisible();

    // Verify embedded playable demo & contextual Ask Arif AI on /projects/snake-game-c
    await page.goto("/projects/snake-game-c");
    await expect(page.locator("[data-lab-demo='snake']")).toBeVisible();
    await expect(page.getByTestId("project-contextual-ai")).toBeVisible();
  });

  test("renders Recruiter Mode 2.0 actions and safe reduced-motion 3D Hero fallback", async ({
    page,
  }) => {
    await page.goto("/recruiter");
    await expect(page.getByTestId("recruiter-download-cv")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Interactive Engineering Demos/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Contact Form/i })).toBeVisible();

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("[data-hero-3d-mode='fallback']")).toBeVisible();
  });

  test("supports Ask Arif AI 3.0 Recruiter prompt tab, sessionStorage reset, and Retry on failure", async ({
    page,
  }) => {
    await page.goto("/assistant");

    // Recruiter mode tab shows exact recruiter-oriented prompts
    const recruiterTab = page.getByRole("tab", { name: /^Recruiter$/i });
    await recruiterTab.click();
    await expect(recruiterTab).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("button", { name: /Which projects have interactive demonstrations/i })
    ).toBeVisible();

    // Force a mock 500 error to verify Retry button appears cleanly
    await page.route("**/api/chat", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ code: "TEST_ERR", message: "Simulated failure" }),
      });
    });

    await page
      .getByRole("button", { name: /Which projects have interactive demonstrations/i })
      .click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Simulated failure" })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Retry/i })).toBeVisible();

    // Switch mock to SSE response to test Copy Answer + New Conversation clear
    await page.unroute("**/api/chat");
    await page.route("**/api/chat", async (route) => {
      const sse = [
        'event: sources\ndata: [{"sourceTitle":"Interactive Engineering Lab","sourceType":"readme","repository":"Arif1138/ai-powered-portfolio","filePath":"src/lib/lab/registry.ts","publicUrl":"/lab"}]\n\n',
        'event: delta\ndata: {"text":"Six projects have interactive browser demos in the Engineering Lab."}\n\n',
        'event: done\ndata: {"provider":"gemini","model":"gemini-3.5-flash-lite","retrievalMode":"local-lexical","resolvedProjects":["snake-game-c"],"followUpSuggestions":["Tell me more about Snake Game."]}\n\n',
      ].join("");
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream; charset=utf-8",
        body: sse,
      });
    });

    await page.getByRole("button", { name: /Retry/i }).click();
    await expect(
      page.getByText(/Six projects have interactive browser demos/i)
    ).toBeVisible();
    // Retry must not duplicate the user prompt inside the conversation history
    await expect(
      page
        .locator('[aria-live="polite"]')
        .getByText(/Which projects have interactive demonstrations/i)
    ).toHaveCount(1);
    await expect(page.getByRole("button", { name: /Copy answer/i })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Tell me more about Snake Game/i })
    ).toBeVisible();

    // Reload restores conversation cleanly from sessionStorage
    await page.reload();
    await expect(
      page.getByText(/Six projects have interactive browser demos/i)
    ).toBeVisible();

    // Starting a new conversation during an in-flight delayed stream aborts it and prevents stale output
    await page.unroute("**/api/chat");
    await page.route("**/api/chat", async (route) => {
      await new Promise((r) => setTimeout(r, 900));
      try {
        await route.fulfill({
          status: 200,
          contentType: "text/event-stream; charset=utf-8",
          body: 'event: delta\ndata: {"text":"STALE_ABORTED_REPLY_SHOULD_NOT_APPEAR"}\n\nevent: done\ndata: {"resolvedProjects":[]}\n\n',
        });
      } catch {
        // Request may already be aborted by New Conversation
      }
    });

    await page
      .getByPlaceholder(/Type a question/i)
      .fill("Trigger delayed stream before reset");
    await page.getByTestId("ask-submit-button").click();
    await expect(
      page.getByRole("button", { name: /Stop/i })
    ).toBeVisible();
    await page.getByTestId("new-conversation-button").click();
    await expect(
      page.getByText(/Six projects have interactive browser demos/i)
    ).toHaveCount(0);
    await page.waitForTimeout(1100);
    await expect(
      page.getByText(/STALE_ABORTED_REPLY_SHOULD_NOT_APPEAR/i)
    ).toHaveCount(0);
    const storedLen = await page.evaluate(() => window.sessionStorage.length);
    expect(storedLen).toBe(0);

    // Verify New Conversation cleans corrupted sessionStorage without crashing
    await page.evaluate(() => {
      window.sessionStorage.setItem("ask-arif-v3:en:global", "{broken-json");
    });
    await page.reload();
    await expect(page.getByTestId("ask-submit-button")).toBeVisible();
    const cleaned = await page.evaluate(() =>
      window.sessionStorage.getItem("ask-arif-v3:en:global")
    );
    expect(cleaned).toBeNull();

    // Regression: a >1800-char Turn 1 assistant reply must be compacted on Turn 2 so API schema <=1200/turn never 400s
    const longReply =
      "1. [GhostHunter](https://github.com/yakup-efe-akca/ghost-hunter-game) — JavaFX game. " +
      "Additional verified engineering details. ".repeat(55);
    expect(longReply.length).toBeGreaterThan(1800);

    let turn2OutgoingLengths: number[] = [];
    await page.unroute("**/api/chat");
    await page.route("**/api/chat", async (route) => {
      const body = route.request().postDataJSON() as {
        messages: { role: string; content: string }[];
      };
      turn2OutgoingLengths = body.messages.map((m) => m.content.length);
      const isSecondTurn = body.messages.length > 1;
      if (isSecondTurn && turn2OutgoingLengths.some((len) => len > 1200)) {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({
            code: "VALIDATION_ERROR",
            message: "Too big: expected string to have <=1200 characters",
          }),
        });
        return;
      }
      const replyText = isSecondTurn
        ? "GhostHunter follow-up succeeded cleanly without HTTP 400."
        : longReply;
      const sse = [
        `event: delta\ndata: ${JSON.stringify({ text: replyText })}\n\n`,
        'event: done\ndata: {"provider":"gemini","model":"gemini-3.5-flash-lite","retrievalMode":"local-lexical","resolvedProjects":["ghost-hunter"],"followUpSuggestions":[]}\n\n',
      ].join("");
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream; charset=utf-8",
        body: sse,
      });
    });

    await page.getByPlaceholder(/Type a question/i).fill("List Arif's Java projects");
    await page.getByTestId("ask-submit-button").click();
    await expect(page.getByText(/JavaFX game\./i)).toBeVisible();

    await page.getByPlaceholder(/Type a question/i).fill("Tell me more about the first project.");
    await page.getByTestId("ask-submit-button").click();
    await expect(
      page.getByText(/GhostHunter follow-up succeeded cleanly without HTTP 400/i)
    ).toBeVisible();
    expect(turn2OutgoingLengths.length).toBe(3);
    expect(turn2OutgoingLengths.every((len) => len <= 1200)).toBe(true);
  });

  test("exposes complete SSR <head> SEO metadata on /assistant and /tr/assistant", async ({
    request,
  }) => {
    for (const check of [
      { path: "/assistant", canonical: "/assistant", lang: "en" },
      { path: "/tr/assistant", canonical: "/tr/assistant", lang: "tr" },
    ]) {
      const res = await request.get(check.path);
      expect(res.status()).toBe(200);
      const html = await res.text();
      const head = html.split("</head>")[0] ?? "";
      expect(head).toMatch(/<meta\s+name="description"\s+content="[^"]*Arif Erdem Taşgın[^"]*"/i);
      expect(head).toMatch(
        new RegExp(`<link\\s+rel="canonical"\\s+href="[^"]*${check.canonical}"`, "i")
      );
      expect(head).toMatch(/hrefLang="en"/i);
      expect(head).toMatch(/hrefLang="tr"/i);
      expect(head).toMatch(/hrefLang="x-default"/i);
      expect(head).toMatch(/property="og:description"/i);
      expect(head).toMatch(/name="twitter:description"/i);
    }
  });

  test("serves bilingual Engineering Activity Dashboard (/activity and /tr/activity) with filters, URL state, keyboard heatmap, SEO, and zero overflow", async ({
    page,
    request,
  }) => {
    for (const check of [
      { path: "/activity", canonical: "/activity" },
      { path: "/tr/activity", canonical: "/tr/activity" },
    ]) {
      const res = await request.get(check.path);
      expect(res.status()).toBe(200);
      const html = await res.text();
      const head = html.split("</head>")[0] ?? "";
      expect(head).toMatch(/<meta\s+name="description"\s+content="[^"]*Arif Erdem Taşgın[^"]*"/i);
      expect(head).toMatch(
        new RegExp(`<link\\s+rel="canonical"\\s+href="[^"]*${check.canonical}"`, "i")
      );
      expect(head).toMatch(/hrefLang="en"/i);
      expect(head).toMatch(/hrefLang="tr"/i);
      expect(head).toMatch(/hrefLang="x-default"/i);
    }

    await page.goto("/activity");
    await expect(page.getByRole("heading", { level: 1, name: /Engineering Activity/i })).toBeVisible();

    // Language spectrum tab toggle
    await page.getByTestId("lang-mode-projects").click();
    await expect(page.getByTestId("lang-mode-projects")).toHaveAttribute("aria-selected", "true");

    // Heatmap keyboard interaction
    const activeCell = page.locator('svg[role="grid"] [role="gridcell"][tabindex="0"]').first();
    if ((await activeCell.count()) > 0) {
      await activeCell.focus();
      await page.keyboard.press("ArrowLeft");
      await expect(page.getByTestId("heatmap-inspector")).toBeVisible();
    }

    // Repository explorer filtering + URL sync + clear
    await page.getByRole("button", { name: /^Team$/i }).click();
    await expect(page.getByTestId("explorer-item-ghost-hunter")).toBeVisible();
    expect(page.url()).toContain("own=team");
    await page.getByTestId("explorer-clear-filters").click();
    await expect(page.getByTestId("explorer-item-snake-game-c")).toBeVisible();

    // Demo-only filter
    await page.getByLabel(/Interactive demo only/i).check();
    expect(page.url()).toContain("demo=1");
    await expect(page.getByTestId("explorer-item-snake-game-c")).toBeVisible();

    // Zero horizontal overflow on EN & TR
    for (const route of ["/activity", "/tr/activity"]) {
      await page.goto(route);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasOverflow, `Horizontal overflow detected on ${route}`).toBe(false);
    }
  });

  test("serves Engineering Atlas (/projects & /tr/projects) with Grid/List/Atlas views, search, Quick View, Compare, Ctrl+K Command Palette & Related Projects", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/projects");
    await expect(
      page.getByRole("heading", { level: 1, name: /Engineering Atlas/i })
    ).toBeVisible();
    await expect(page.getByTestId("atlas-grid-view")).toBeVisible();

    // Search + highlight + Turkish-insensitive / exact tech boundary
    const searchInput = page.getByTestId("atlas-search-input");
    await searchInput.fill("Java");
    await expect(page.getByTestId("atlas-results-count")).toContainText(/of 20/i);
    await expect(page.getByTestId("quick-view-ghost-hunter")).toBeVisible();
    await expect(page.getByTestId("quick-view-ai-powered-portfolio")).toHaveCount(0);
    await page.getByTestId("atlas-clear-all").click();

    // Switch List -> Atlas -> Accessible Table View
    await page.getByTestId("atlas-view-list").click();
    await expect(page.getByTestId("atlas-list-view")).toBeVisible();
    expect(page.url()).toContain("view=list");

    await page.getByTestId("atlas-view-atlas").click();
    await expect(page.getByTestId("atlas-knowledge-map")).toBeVisible();
    expect(page.url()).toContain("view=atlas");
    await page.getByTestId("atlas-table-toggle").click();
    await expect(page.getByTestId("atlas-accessible-table")).toBeVisible();

    // Back to Grid for Quick View & Compare
    await page.getByTestId("atlas-view-grid").click();
    await expect(page.getByTestId("atlas-grid-view")).toBeVisible();

    // Quick View dialog + Escape close + focus restore
    const qvBtn = page.getByTestId("quick-view-snake-game-c");
    await qvBtn.click();
    await expect(page.getByTestId("project-quick-view-dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("project-quick-view-dialog")).toHaveCount(0);

    // Select 2 projects to compare + verify sticky dock does not overlap floating Ask Arif AI trigger
    await page.getByTestId("compare-toggle-snake-game-c").click();
    await page.getByTestId("compare-toggle-binary-search-tree-c").click();
    await expect(page.getByTestId("compare-sticky-bar")).toBeVisible();
    expect(page.url()).toContain("compare=snake-game-c%2Cbinary-search-tree-c");

    const overlap = await page.evaluate(() => {
      const bar = document.querySelector('[data-testid="compare-sticky-bar"]');
      const aiBtn = document.querySelector('button[aria-controls="floating-assistant-dialog"]');
      if (!bar || !aiBtn) return false;
      const a = bar.getBoundingClientRect();
      const b = aiBtn.getBoundingClientRect();
      const horiz = a.left < b.right && a.right > b.left;
      const vert = a.top < b.bottom && a.bottom > b.top;
      return horiz && vert;
    });
    expect(overlap, "Compare sticky bar overlaps floating Ask Arif AI button").toBe(false);

    await page.getByTestId("compare-open-modal-btn").click();
    await expect(page.getByTestId("project-compare-dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("project-compare-dialog")).toHaveCount(0);

    // Reload persistence for shareable compare URL
    await page.reload();
    await expect(page.getByTestId("project-compare-dialog")).toBeVisible();
    await page.keyboard.press("Escape");

    // Mobile filter drawer check
    if (isMobile) {
      await page.getByTestId("atlas-mobile-filters-btn").click();
      await expect(page.getByTestId("mobile-filter-drawer")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByTestId("mobile-filter-drawer")).toHaveCount(0);
    }

    // Global Command Palette (button on mobile, Ctrl+K on desktop)
    if (isMobile) {
      await page.getByTestId("command-palette-trigger").click();
    } else {
      await page.keyboard.press("Control+k");
    }
    await expect(page.getByTestId("command-palette-dialog")).toBeVisible();
    const cmdInput = page.getByTestId("command-palette-input");
    await cmdInput.fill("yilan");
    await expect(page.getByTestId("command-palette-dialog")).toContainText(/Snake/i);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("command-palette-dialog")).toHaveCount(0);

    // Related projects on case study page
    await page.goto("/projects/snake-game-c");
    await expect(page.getByTestId("related-projects-section")).toBeVisible();

    // Zero horizontal overflow on EN & TR Atlas routes
    for (const route of ["/projects", "/tr/projects"]) {
      await page.goto(route);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasOverflow, `Horizontal overflow detected on ${route}`).toBe(false);
    }
  });

  test("verifies #chapter-dna Command Palette navigation, deterministic Atlas links on truncated AI replies, and zero-duplicate Retry", async ({
    page,
    isMobile,
  }) => {
    // 1. Command Palette Technical DNA link -> /#chapter-dna (EN) & /tr#chapter-dna (TR)
    for (const [startUrl, expectedHash] of [
      ["/projects", "/#chapter-dna"],
      ["/tr/projects", "/tr#chapter-dna"],
    ] as const) {
      await page.goto(startUrl);
      await expect(async () => {
        if (!(await page.getByTestId("command-palette-dialog").isVisible())) {
          if (isMobile) {
            await page.getByTestId("command-palette-trigger").click();
          } else {
            await page.keyboard.press("Control+k");
          }
        }
        await expect(page.getByTestId("command-palette-dialog")).toBeVisible({
          timeout: 1500,
        });
      }).toPass({ timeout: 10000 });
      await page.getByTestId("command-palette-input").fill("DNA");
      const dnaOption = page
        .getByTestId("command-palette-dialog")
        .locator('button[role="option"]', { hasText: /DNA/i })
        .first();
      await expect(dnaOption).toBeVisible();
      await expect(dnaOption).toContainText("#chapter-dna");
      await dnaOption.click();
      await page.waitForURL(new RegExp(expectedHash.replace("#", "\\#")));
      await expect(page.locator("#chapter-dna")).toBeAttached();
    }

    // 2. Deterministic Atlas links appear even when reply truncates + mid-stream error Retry does not duplicate messages
    let callCount = 0;
    await page.route("**/api/chat", async (route) => {
      callCount += 1;
      if (callCount === 1) {
        const sse = [
          `event: atlas_meta\ndata: ${JSON.stringify({ validSlugs: ["snake-game-c"], verifiedLinks: [{ label: "Filter demos (6)", url: "/projects?demo=1" }] })}\n\n`,
          `event: delta\ndata: ${JSON.stringify({ text: "Partial demo list" })}\n\n`,
          `event: error\ndata: ${JSON.stringify({ code: "PROVIDER_ERROR", message: "An error occurred while generating the grounded response." })}\n\n`,
        ].join("");
        await route.fulfill({
          status: 200,
          contentType: "text/event-stream; charset=utf-8",
          body: sse,
        });
        return;
      }
      const sse = [
        `event: atlas_meta\ndata: ${JSON.stringify({ validSlugs: ["snake-game-c"], verifiedLinks: [{ label: "Filter demos (6)", url: "/projects?demo=1" }] })}\n\n`,
        `event: sources\ndata: ${JSON.stringify([])}\n\n`,
        `event: delta\ndata: ${JSON.stringify({ text: "1. Snake Game *(Response reached the length limit)*" })}\n\n`,
        `event: done\ndata: ${JSON.stringify({ truncated: true, resolvedProjects: ["snake-game-c"] })}\n\n`,
      ].join("");
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream; charset=utf-8",
        body: sse,
      });
    });

    await page.goto("/assistant");
    const chatInput = page.locator('input[type="text"]').first();
    await chatInput.fill("Which projects have interactive demos?");
    await page.getByTestId("ask-submit-button").click();

    await expect(
      page.getByRole("alert").filter({ hasText: /error occurred/i })
    ).toBeVisible();
    await expect(page.getByTestId("chat-verified-links")).toBeVisible();

    // Retry replaces the failed partial turn ONCE without duplicating user/assistant prompts
    await page.getByRole("button", { name: /Retry/i }).click();
    await expect(page.getByTestId("chat-truncated-badge")).toBeVisible();
    await expect(page.getByTestId("chat-verified-links")).toContainText(/Filter demos/i);
    expect(callCount).toBe(2);
    const userTurns = await page.getByText("Which projects have interactive demos?").count();
    expect(userTurns).toBe(1);
  });
});
