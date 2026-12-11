import { createHash } from "node:crypto";
import { PUBLIC_PROFILE, TECHNICAL_DNA } from "../../config/profile";
import { EXCLUDED_REPOS, PROJECTS_ALLOWLIST } from "../../config/projects-allowlist";
import { getVerifiedGitHubSnapshot } from "../github/snapshot";
import type { KnowledgeDocumentInput } from "./types";

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function buildDoc(
  input: Omit<KnowledgeDocumentInput, "contentHash">
): KnowledgeDocumentInput {
  return {
    ...input,
    contentHash: sha256(
      JSON.stringify({
        title: input.sourceTitle,
        type: input.sourceType,
        url: input.publicUrl,
        content: input.content,
        meta: input.structuredMeta,
      })
    ),
  };
}

/**
 * Builds the approved, sanitized public knowledge corpus strictly from:
 * - PUBLIC_PROFILE & TECHNICAL_DNA (owner-approved)
 * - PROJECTS_ALLOWLIST (explicitly allowlisted solo & team repositories)
 * - Verified GitHub snapshot READMEs & code excerpts
 * Private fields (such as private emails or non-allowlisted repos) are never included.
 */
export function buildApprovedKnowledgeDocuments(): KnowledgeDocumentInput[] {
  const docs: KnowledgeDocumentInput[] = [];
  const snapshotBundle = getVerifiedGitHubSnapshot();

  // 1. Owner-approved Public Profile & Career Objectives
  const profileLines = [
    `Full Name: ${PUBLIC_PROFILE.fullName}`,
    `University: ${PUBLIC_PROFILE.university.en} (${PUBLIC_PROFILE.university.tr})`,
    `Department: ${PUBLIC_PROFILE.department.en} (${PUBLIC_PROFILE.department.tr})`,
    `Academic Year: ${PUBLIC_PROFILE.academicYear.en} (${PUBLIC_PROFILE.educationPeriod})`,
    `English Proficiency: ${PUBLIC_PROFILE.englishProficiency.note.en}`,
    `Known Programming Languages: ${PUBLIC_PROFILE.knownLanguages.join(", ")}`,
    `Technical Foundations: ${PUBLIC_PROFILE.technicalFoundations.join(", ")}`,
    `Career Interests: ${PUBLIC_PROFILE.careerInterests.join(", ")}`,
    `Internship Status: Open to Software Engineering, AI, Machine Learning, and Data Science internships.`,
    `GitHub Profile: ${PUBLIC_PROFILE.githubUrl}`,
    `LinkedIn Profile: ${PUBLIC_PROFILE.linkedin.url}`,
    `Public Email: Not publicly published yet (use GitHub or LinkedIn).`,
    `PDF Resume: Structured profile available at /resume; downloadable PDF not yet uploaded.`,
    `Excluded Repositories (omitted from featured/public showcase): ${EXCLUDED_REPOS.join(", ")} — currently contain compiled .class files without published .java source code and are intentionally excluded per owner instruction.`,
    `Turkish Statement: ${PUBLIC_PROFILE.turkishSupportingStatement}`,
  ].join("\n");

  docs.push(
    buildDoc({
      sourceKey: "profile:public",
      sourceTitle: "Arif Erdem Taşgın — Verified Public Profile",
      sourceType: "profile",
      repository: null,
      filePath: "src/config/profile.ts",
      commitSha: null,
      publicUrl: "/about",
      content: profileLines,
      structuredMeta: {
        university: PUBLIC_PROFILE.university.en,
        department: PUBLIC_PROFILE.department.en,
        educationPeriod: PUBLIC_PROFILE.educationPeriod,
        knownLanguages: [...PUBLIC_PROFILE.knownLanguages],
        technicalFoundations: [...PUBLIC_PROFILE.technicalFoundations],
        careerInterests: [...PUBLIC_PROFILE.careerInterests],
        openToInternship: PUBLIC_PROFILE.openToInternship,
      },
    })
  );

  // 2. Technical DNA Taxonomy
  const dnaText = TECHNICAL_DNA.map(
    (node) =>
      `## ${node.label.en} (${node.label.tr})\nEvidence tier: ${node.tier}\nSummary: ${node.summary.en}\nVerified files/repos: ${node.verifiedArtifacts.join(", ")}\nLinked project slugs: ${node.evidenceProjectSlugs.join(", ") || "portfolio-rag"}`
  ).join("\n\n");

  docs.push(
    buildDoc({
      sourceKey: "profile:technical-dna",
      sourceTitle: "Technical DNA & Verified Skill Evidence",
      sourceType: "profile",
      repository: null,
      filePath: "src/config/profile.ts",
      commitSha: null,
      publicUrl: "/#chapter-dna",
      content: dnaText,
      structuredMeta: {
        skills: TECHNICAL_DNA.map((n) => n.label.en),
      },
    })
  );

  // 3. Allowlisted Projects (Metadata + README + Code Excerpts)
  for (const project of PROJECTS_ALLOWLIST) {
    const snap = snapshotBundle.repos[project.slug];
    const repoFull = `${project.owner}/${project.repo}`;
    const caseStudyUrl = `/projects/${project.slug}`;

    const teamSection =
      project.teamContributions && project.teamContributions.length > 0
        ? `\nTeammates & Their Responsibilities:\n${project.teamContributions
            .map(
              (m) =>
                `- ${m.name} (${m.role.en}): ${m.highlights.en.join(" ")}`
            )
            .join("\n")}`
        : "";

    const metaContent = [
      `Project: ${project.title.en} (${project.title.tr})`,
      `Slug: ${project.slug}`,
      `Repository: ${repoFull} (${project.repoUrl})`,
      `Ownership: ${project.ownership === "team" ? `Team Project (${project.teamSize} developers)` : "Solo Project"}`,
      `Tier: ${project.tier}`,
      `Verified Languages: ${project.verifiedLanguages.join(", ")}`,
      `Language Bytes (GitHub): ${snap ? JSON.stringify(snap.languages) : "N/A"}`,
      `Verified Tools & Frameworks: ${project.verifiedTools.join(", ")}`,
      `Algorithms & Data Structures: ${project.algorithmsAndStructures.join("; ")}`,
      `Summary: ${project.summary.en}`,
      `Problem Statement: ${project.problemStatement.en}`,
      `Architecture: ${project.architectureSummary.en}`,
      `Arif Erdem Taşgın's Individual Contributions:\n${project.individualContributions.en.map((c) => `- ${c}`).join("\n")}`,
      teamSection,
      `Learning Outcomes: ${project.learningOutcomes.en.join(" ")}`,
    ]
      .filter(Boolean)
      .join("\n");

    docs.push(
      buildDoc({
        sourceKey: `project:${project.slug}:metadata`,
        sourceTitle: `${project.title.en} — Verified Case Study`,
        sourceType: "repo_metadata",
        repository: repoFull,
        filePath: null,
        commitSha: snap?.commitSha ?? null,
        publicUrl: caseStudyUrl,
        content: metaContent,
        structuredMeta: {
          slug: project.slug,
          ownership: project.ownership,
          tier: project.tier,
          verifiedLanguages: project.verifiedLanguages,
          algorithmsAndStructures: project.algorithmsAndStructures,
          keywords: [
            project.slug,
            project.repo,
            ...project.verifiedLanguages,
            ...project.verifiedTools,
          ],
        },
      })
    );

    if (snap?.readmeExcerpt) {
      docs.push(
        buildDoc({
          sourceKey: `project:${project.slug}:readme`,
          sourceTitle: `${repoFull} — README.md`,
          sourceType: "readme",
          repository: repoFull,
          filePath: "README.md",
          commitSha: snap.commitSha,
          publicUrl: `${project.repoUrl}/blob/${snap.defaultBranch}/README.md`,
          content: snap.readmeExcerpt,
          structuredMeta: {
            slug: project.slug,
            verifiedLanguages: project.verifiedLanguages,
          },
        })
      );
    }

    if (snap?.codeExcerpts) {
      for (const excerpt of snap.codeExcerpts) {
        docs.push(
          buildDoc({
            sourceKey: `project:${project.slug}:code:${excerpt.path}`,
            sourceTitle: `${repoFull} — ${excerpt.path}`,
            sourceType: "source_code",
            repository: repoFull,
            filePath: excerpt.path,
            commitSha: snap.commitSha,
            publicUrl: excerpt.url,
            content: `File: ${excerpt.path} (${excerpt.language}, ${excerpt.linesCount} lines)\n\n${excerpt.excerpt}`,
            structuredMeta: {
              slug: project.slug,
              language: excerpt.language,
              filePath: excerpt.path,
            },
          })
        );
      }
    }
  }

  return docs;
}
