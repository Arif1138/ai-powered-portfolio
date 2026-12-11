import { describe, expect, it } from "vitest";
import { PROJECTS_ALLOWLIST } from "@/config/projects-allowlist";
import {
  extractNotebookCodePreview,
  sanitizeCodeExcerpt,
  sanitizeRepoText,
} from "@/lib/github/sanitize";
import {
  computeLanguageBreakdown,
  getProjectSnapshot,
  getVerifiedGitHubSnapshot,
} from "@/lib/github/snapshot";

describe("GitHub Synchronization & Sanitization", () => {
  it("strips dangerous script tags, inline handlers, and control characters", () => {
    const dirty =
      "Hello\u0007 <script>alert('xss')</script><img src=x onerror=\"steal()\">World";
    const cleaned = sanitizeRepoText(dirty);
    expect(cleaned).not.toContain("<script");
    expect(cleaned).not.toContain("onerror");
    expect(cleaned).not.toContain("\u0007");
    expect(cleaned).toContain("Hello");
    expect(cleaned).toContain("World");
  });

  it("caps code excerpts safely while preserving total line count", () => {
    const lines = Array.from({ length: 80 }, (_, idx) => `int x${idx} = ${idx};`).join("\n");
    const result = sanitizeCodeExcerpt(lines, 10);
    expect(result.linesCount).toBe(80);
    expect(result.excerpt.split("\n")).toHaveLength(10);
  });

  it("extracts code cells from valid Jupyter notebook JSON safely", () => {
    const nb = JSON.stringify({
      cells: [
        { cell_type: "markdown", source: ["# Title"] },
        { cell_type: "code", source: ["import pandas as pd\n", "print(1)"] },
      ],
    });
    const extracted = extractNotebookCodePreview(nb);
    expect(extracted).toContain("import pandas as pd");
    expect(extracted).not.toContain("# Title");
  });

  it("loads verified snapshot entries for all 7 allowlisted repositories", () => {
    const bundle = getVerifiedGitHubSnapshot();
    expect(Date.parse(bundle.syncedAt)).not.toBeNaN();

    for (const project of PROJECTS_ALLOWLIST) {
      const snap = getProjectSnapshot(project.slug);
      expect(snap).not.toBeNull();
      expect(snap?.codeExcerpts.length).toBeGreaterThanOrEqual(1);
      expect(snap?.readmeExcerpt.length).toBeGreaterThan(50);
    }

    const ghost = getProjectSnapshot("ghost-hunter");
    expect(ghost?.fullName).toBe("yakup-efe-akca/ghost-hunter-game");
    expect(ghost?.languages.Java).toBeGreaterThan(0);
    expect(ghost?.contributors.length).toBe(3);

    const breakdown = computeLanguageBreakdown({ Java: 800, Python: 200 });
    expect(breakdown[0]).toEqual({ name: "Java", bytes: 800, percentage: 80 });
    expect(getProjectSnapshot("non-existent-slug")).toBeNull();
  });
});
