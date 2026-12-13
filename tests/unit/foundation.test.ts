import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CONTENT_REVIEW_CHECKLIST,
  getResumePdfUrl,
  PUBLIC_PROFILE,
} from "@/config/profile";
import {
  ADDITIONAL_PROJECTS,
  EXCLUDED_REPOS,
  FEATURED_PROJECTS,
  PROJECTS_ALLOWLIST,
} from "@/config/projects-allowlist";
import { enDictionary } from "@/lib/i18n/dictionaries/en";
import { trDictionary } from "@/lib/i18n/dictionaries/tr";

function collectShapeKeys(obj: unknown, prefix = ""): string[] {
  if (Array.isArray(obj)) {
    return obj.length > 0 ? collectShapeKeys(obj[0], `${prefix}[]`) : [prefix];
  }
  if (obj && typeof obj === "object") {
    return Object.keys(obj)
      .sort()
      .flatMap((key) =>
        collectShapeKeys(
          (obj as Record<string, unknown>)[key],
          prefix ? `${prefix}.${key}` : key
        )
      );
  }
  return [prefix];
}

describe("Portfolio Foundation Configuration", () => {
  it("stores approved public contact/CV paths, updated B1/GPA/training facts, and valid binary PDFs", () => {
    expect(PUBLIC_PROFILE.publicEmail).toBe("ariferdemtasgin@gmail.com");
    expect(PUBLIC_PROFILE.englishProficiency.level).toBe("B1");
    expect(PUBLIC_PROFILE.gpa.en).toBe("73.3/100");
    expect(PUBLIC_PROFILE.gpa.tr).toBe("73,3/100");
    expect(PUBLIC_PROFILE.careerInterests).toContain("Backend Development");
    expect(PUBLIC_PROFILE.additionalTraining[0].title.en).toContain("Atıl Samancıoğlu");
    expect(PUBLIC_PROFILE.additionalTraining[0].status.tr).toBe("Devam ediyor");
    expect(getResumePdfUrl("en")).toBe("/resume/arif-erdem-tasgin-cv-en.pdf");
    expect(getResumePdfUrl("tr")).toBe("/resume/arif-erdem-tasgin-cv-tr.pdf");

    for (const relUrl of [getResumePdfUrl("en"), getResumePdfUrl("tr")]) {
      const abs = path.resolve(process.cwd(), "public", relUrl.replace(/^\//, ""));
      expect(fs.existsSync(abs), `Missing PDF at ${abs}`).toBe(true);
      const head = fs.readFileSync(abs).subarray(0, 5).toString("ascii");
      expect(head).toBe("%PDF-");
    }

    expect(PUBLIC_PROFILE.githubUsername).toBe("Arif1138");
    expect(PUBLIC_PROFILE.linkedin.url).toBe("https://www.linkedin.com/in/ariferdemtasgin");
    expect(PUBLIC_PROFILE.linkedin.verified).toBe(true);
    expect(CONTENT_REVIEW_CHECKLIST.length).toBeGreaterThanOrEqual(1);
  });

  it("separates featured and additional projects and excludes .class-only repos", () => {
    expect(FEATURED_PROJECTS).toHaveLength(5);
    expect(ADDITIONAL_PROJECTS).toHaveLength(3);
    expect(PROJECTS_ALLOWLIST).toHaveLength(8);

    const repoNames = PROJECTS_ALLOWLIST.map((p) => p.repo);
    for (const excluded of EXCLUDED_REPOS) {
      expect(repoNames).not.toContain(excluded);
    }
  });

  it("models GhostHunter as an external 3-person team repo with separated contributions", () => {
    const ghostHunter = PROJECTS_ALLOWLIST.find((p) => p.slug === "ghost-hunter");
    expect(ghostHunter).toBeDefined();
    expect(ghostHunter?.owner).toBe("yakup-efe-akca");
    expect(ghostHunter?.repo).toBe("ghost-hunter-game");
    expect(ghostHunter?.ownership).toBe("team");
    expect(ghostHunter?.teamSize).toBe(3);
    expect(ghostHunter?.individualContributions.en.length).toBeGreaterThanOrEqual(4);
    expect(ghostHunter?.teamContributions?.length).toBe(2);
  });

  it("maintains strict key parity between English and Turkish dictionaries", () => {
    const enKeys = collectShapeKeys(enDictionary);
    const trKeys = collectShapeKeys(trDictionary);
    expect(enKeys).toEqual(trKeys);
  });
});
