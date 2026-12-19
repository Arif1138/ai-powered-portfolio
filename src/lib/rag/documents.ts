import { createHash } from "node:crypto";
import { PUBLIC_PROFILE, TECHNICAL_DNA } from "../../config/profile";
import { EXCLUDED_REPOS } from "../../config/projects-allowlist";
import { buildEngineeringActivityModel } from "../github/activity";
import { getAllApprovedProjects } from "../github/catalog";
import { getVerifiedGitHubSnapshot } from "../github/snapshot";
import type { GitHubSnapshotBundle } from "../github/types";
import { LAB_DEMOS } from "../lab/registry";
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
 * - Curated PROJECTS_ALLOWLIST + eligible auto-discovered public repositories
 * - Verified GitHub snapshot READMEs, dependency manifests & code excerpts
 * Private fields (such as private emails or private/excluded repos) are never included.
 */
export function buildApprovedKnowledgeDocuments(
  bundleOverride?: GitHubSnapshotBundle
): KnowledgeDocumentInput[] {
  const docs: KnowledgeDocumentInput[] = [];
  const snapshotBundle = bundleOverride ?? getVerifiedGitHubSnapshot();
  const approvedProjects = getAllApprovedProjects(snapshotBundle);

  const extraPublicExcluded = (snapshotBundle.discovery?.excludedRepos ?? [])
    .filter(
      (rec) =>
        rec.reason !== "private" &&
        !EXCLUDED_REPOS.some((name) =>
          rec.fullName.toLowerCase().endsWith(`/${name.toLowerCase()}`)
        )
    )
    .map((rec) => `${rec.fullName} (${rec.reason})`);

  // 1. Owner-approved Public Profile & Career Objectives
  const trainingLines = PUBLIC_PROFILE.additionalTraining
    .map(
      (t) =>
        `${t.title.en} (${t.status.en}) / ${t.title.tr} (${t.status.tr})`
    )
    .join("; ");

  const profileLines = [
    `Full Name: ${PUBLIC_PROFILE.fullName}`,
    `University: ${PUBLIC_PROFILE.university.en} (${PUBLIC_PROFILE.university.tr})`,
    `Department: ${PUBLIC_PROFILE.department.en} (${PUBLIC_PROFILE.department.tr})`,
    `Academic Year: ${PUBLIC_PROFILE.academicYear.en} (${PUBLIC_PROFILE.educationPeriod})`,
    `GPA (Not Ortalaması): ${PUBLIC_PROFILE.gpa.en} (${PUBLIC_PROFILE.gpa.tr})`,
    `Languages: ${PUBLIC_PROFILE.nativeLanguage.en}, English ${PUBLIC_PROFILE.englishProficiency.level} (${PUBLIC_PROFILE.nativeLanguage.tr}, İngilizce ${PUBLIC_PROFILE.englishProficiency.level})`,
    `Known Programming Languages: ${PUBLIC_PROFILE.knownLanguages.join(", ")}`,
    `Technical Foundations: ${PUBLIC_PROFILE.technicalFoundations.join(", ")}`,
    `Career Interests & Target Internships: ${PUBLIC_PROFILE.careerInterests.join(", ")} (Yazılım mühendisliği, yapay zekâ, makine öğrenmesi, veri bilimi ve backend geliştirme).`,
    `Additional Training (Ek Eğitim): ${trainingLines}`,
    `Internship Status: Open to Software Engineering, Backend Development, Artificial Intelligence, Machine Learning, and Data Science internships.`,
    `GitHub Profile: ${PUBLIC_PROFILE.githubUrl}`,
    `LinkedIn Profile: ${PUBLIC_PROFILE.linkedin.url}`,
    `Public Email: ${PUBLIC_PROFILE.publicEmail ?? "Not publicly published"}`,
    `Phone Number: Not publicly published (private; never disclosed).`,
    `Downloadable PDF Resumes: English PDF at ${PUBLIC_PROFILE.resumePdfUrls.en} and Turkish PDF at ${PUBLIC_PROFILE.resumePdfUrls.tr} (also viewable on /resume and /tr/resume).`,
    ...(EXCLUDED_REPOS.length > 0
      ? [
          `Excluded Repositories (omitted from featured/public showcase): ${EXCLUDED_REPOS.join(", ")} — currently contain compiled .class files without published .java source code and are intentionally excluded per owner instruction.`,
        ]
      : []),
    ...(extraPublicExcluded.length > 0
      ? [
          `Automatically Filtered Public Repositories (omitted from showcase): ${extraPublicExcluded.join(", ")}.`,
        ]
      : []),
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
        gpa: PUBLIC_PROFILE.gpa.en,
        englishLevel: PUBLIC_PROFILE.englishProficiency.level,
        publicEmail: PUBLIC_PROFILE.publicEmail,
        resumePdfUrls: PUBLIC_PROFILE.resumePdfUrls,
        knownLanguages: [...PUBLIC_PROFILE.knownLanguages],
        technicalFoundations: [...PUBLIC_PROFILE.technicalFoundations],
        careerInterests: [...PUBLIC_PROFILE.careerInterests],
        additionalTraining: PUBLIC_PROFILE.additionalTraining.map((t) => t.title.en),
        openToInternship: PUBLIC_PROFILE.openToInternship,
      },
    })
  );

  // 1b. Approved Public Bilingual CV (EN & TR PDFs)
  const cvContent = [
    `# Arif Erdem Taşgın — Official Public CV / Özgeçmiş`,
    `Role: Computer Engineering Student | Internship Candidate (Bilgisayar Mühendisliği Öğrencisi | Staj Adayı)`,
    `Public Contact Email: ${PUBLIC_PROFILE.publicEmail}`,
    `GitHub: https://github.com/Arif1138 | LinkedIn: https://www.linkedin.com/in/ariferdemtasgin`,
    `Portfolio: https://ai-powered-portfolio-xi.vercel.app`,
    `English CV PDF: ${PUBLIC_PROFILE.resumePdfUrls.en} (accessible at /resume)`,
    `Turkish CV PDF: ${PUBLIC_PROFILE.resumePdfUrls.tr} (accessible at /tr/resume)`,
    `Phone Number: Private (intentionally excluded from public portfolio & CVs).`,
    ``,
    `## Profile / Profil`,
    `Second-year Computer Engineering student at Marmara University, working on algorithms, data structures and practical software projects in C, Java and Python. Seeking internships in software engineering, backend development, artificial intelligence, machine learning and data science.`,
    `(TR): Marmara Üniversitesi Bilgisayar Mühendisliği 2. sınıf öğrencisi. C, Java ve Python ile algoritmalar, veri yapıları ve uygulamalı yazılım projeleri üzerine çalışıyorum. Yazılım mühendisliği, backend, yapay zekâ, makine öğrenmesi ve veri bilimi alanlarında staj arıyorum.`,
    ``,
    `## Education / Eğitim`,
    `Marmara University | Computer Engineering — 2025 - Present | Second year | GPA: 73.3/100 (Marmara Üniversitesi | Bilgisayar Mühendisliği | Not ortalaması: 73,3/100)`,
    ``,
    `## Additional Training / Ek Eğitim`,
    `Data Science and Machine Learning 2026: 100-Day Bootcamp - Atıl Samancıoğlu | In progress`,
    `(TR): Veri Bilimi ve Makine Öğrenmesi 2026: 100 Günlük Kamp - Atıl Samancıoğlu | Devam ediyor`,
    ``,
    `## Technical Skills / Teknik Beceriler`,
    `Programming: C, Java, Python`,
    `Foundations: Algorithms, data structures, object-oriented programming`,
    `Project technologies: JavaFX, Git/GitHub, Next.js, TypeScript, GSAP, Supabase, pgvector, Gemini API`,
    ``,
    `## Highlighted Projects in CV`,
    `- BEYOND THE CODE | AI-Assisted Portfolio: Interactive Next.js portfolio with AI-assisted development, Gemini API, Supabase/pgvector hybrid RAG, atomic usage quotas, and daily GitHub Actions sync.`,
    `- GhostHunter | Java, JavaFX: Three-person game development team; GameLoop and AnimationTimer-based delta time calculations.`,
    `- Weather Conditions in WW2 | Python, Machine Learning: Regression comparison on 119,040 records; Linear Regression test R² 0.4399, Random Forest test R² 0.9523.`,
    `- Snake Game in C | C, Data Structures: Modeled snake body and collision detection using a circular queue and occupancy matrix.`,
    ``,
    `## Languages / Diller`,
    `Turkish: Native (Türkçe: Ana dil) | English: B1 (İngilizce: B1)`,
  ].join("\n");

  docs.push(
    buildDoc({
      sourceKey: "cv:public",
      sourceTitle: "Arif Erdem Taşgın — Official Public CV (EN & TR PDFs)",
      sourceType: "cv",
      repository: null,
      filePath: "public/resume/arif-erdem-tasgin-cv-en.pdf",
      commitSha: null,
      publicUrl: "/resume",
      content: cvContent,
      structuredMeta: {
        gpa: PUBLIC_PROFILE.gpa.en,
        englishLevel: PUBLIC_PROFILE.englishProficiency.level,
        publicEmail: PUBLIC_PROFILE.publicEmail,
        enPdfUrl: PUBLIC_PROFILE.resumePdfUrls.en,
        trPdfUrl: PUBLIC_PROFILE.resumePdfUrls.tr,
        training: PUBLIC_PROFILE.additionalTraining[0].title.en,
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

  // 3. Approved Projects (Curated Allowlist + Auto-Discovered Public Repos)
  for (const project of approvedProjects) {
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

    const discoveredDepsLine =
      project.autoDiscovered && snap?.dependencies && snap.dependencies.length > 0
        ? `Detected Dependencies: ${snap.dependencies.join(", ")}`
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
      ...(discoveredDepsLine ? [discoveredDepsLine] : []),
      `Algorithms & Data Structures: ${project.algorithmsAndStructures.join("; ")}`,
      `Summary: ${project.summary.en}`,
      `Turkish Summary: ${project.summary.tr}`,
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
        content: project.autoDiscovered
          ? metaContent
          : metaContent.replace(`\nTurkish Summary: ${project.summary.tr}`, ""),
        structuredMeta: {
          slug: project.slug,
          ownership: project.ownership,
          tier: project.tier,
          verifiedLanguages: project.verifiedLanguages,
          algorithmsAndStructures: project.algorithmsAndStructures,
          ...(project.autoDiscovered ? { autoDiscovered: true } : {}),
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

  // 4. Interactive Engineering Lab Verified Knowledge Documents
  const labOverviewLines = [
    "# BEYOND THE CODE — Interactive Engineering Lab (/lab & /tr/lab)",
    "Six browser-based educational adaptations derived directly from Arif Erdem Taşgın's verified public C, Java, and Python GitHub repositories.",
    "Original GitHub repositories were NOT modified. Every demonstration explicitly separates verified original source-code logic from browser visualization extensions.",
    "",
    "## Available Interactive Demonstrations",
    ...LAB_DEMOS.map(
      (demo, idx) =>
        `${idx + 1}. **${demo.title.en}** (${demo.title.tr}) — Origin: ${demo.owner}/${demo.repo} (${demo.sourceFile}) | EN: /lab?demo=${demo.id} | TR: /tr/lab?demo=${demo.id} | Case study: /projects/${demo.projectSlug}`
    ),
    "",
    "## Deferred Experiment: Titanic_Model",
    "Arif1138/Titanic_Model does NOT store serialized trained model weights (.pkl/.joblib) — only project1.py and train.csv. To prevent inventing predictions or accuracy figures, no interactive prediction widget is included.",
  ].join("\n");

  docs.push(
    buildDoc({
      sourceKey: "lab:overview",
      sourceTitle: "Interactive Engineering Lab — All 6 Verified Demos",
      sourceType: "readme",
      repository: "Arif1138/ai-powered-portfolio",
      filePath: "src/lib/lab/registry.ts",
      commitSha: null,
      publicUrl: "/lab",
      content: labOverviewLines,
      structuredMeta: {
        kind: "lab-overview",
        demoIds: LAB_DEMOS.map((d) => d.id),
        enUrl: "/lab",
        trUrl: "/tr/lab",
      },
    })
  );

  for (const demo of LAB_DEMOS) {
    const demoContent = [
      `# Engineering Lab Adaptation: ${demo.title.en} (${demo.title.tr})`,
      `Original Repository: ${demo.owner}/${demo.repo} — ${demo.sourceFile} (${demo.sourceUrl})`,
      `Language: ${demo.language}`,
      `Localized Demo URLs: English /lab?demo=${demo.id} | Turkish /tr/lab?demo=${demo.id}`,
      `Case Study URLs: English /projects/${demo.projectSlug} | Turkish /tr/projects/${demo.projectSlug}`,
      `Tagline: ${demo.tagline.en} / ${demo.tagline.tr}`,
      "",
      "## 1. Original GitHub Source-Code Implementation",
      ...demo.originalFeatures.en.map((item) => `- ${item}`),
      "",
      "## 2. Additional Browser Visualization Capabilities (NOT in original repo)",
      ...demo.browserExtensions.en.map((item) => `- ${item}`),
      "",
      "## 3. Educational Explanation & Algorithmic Characteristics",
      demo.explanation.en,
      `(TR): ${demo.explanation.tr}`,
    ].join("\n");

    docs.push(
      buildDoc({
        sourceKey: `lab:demo:${demo.id}`,
        sourceTitle: `Engineering Lab — ${demo.title.en}`,
        sourceType: "readme",
        repository: `${demo.owner}/${demo.repo}`,
        filePath: demo.sourceFile,
        commitSha: null,
        publicUrl: `/lab?demo=${demo.id}`,
        content: demoContent,
        structuredMeta: {
          kind: "lab-demo",
          demoId: demo.id,
          projectSlug: demo.projectSlug,
          enDemoUrl: `/lab?demo=${demo.id}`,
          trDemoUrl: `/tr/lab?demo=${demo.id}`,
          originalSourceUrl: demo.sourceUrl,
        },
      })
    );
  }

  // 5. Verified Engineering Activity Dashboard Summary (compatible with sourceType CHECK constraint)
  const activityModel = buildEngineeringActivityModel(snapshotBundle);
  const ownedList = activityModel.explorerItems.filter((i) => i.ownership === "owned");
  const teamList = activityModel.explorerItems.filter((i) => i.ownership === "team");
  const recentlyUpdated = [...activityModel.explorerItems]
    .sort((a, b) => b.pushedAt.localeCompare(a.pushedAt))
    .slice(0, 6)
    .map((i) => `${i.fullName} (last pushed ${i.pushedAt.slice(0, 10)}, ${i.ownership})`)
    .join("; ");
  const languageLines = activityModel.languageDistribution
    .map((l) => `${l.language}: ${l.bytes} bytes (${l.byteShare}%), ${l.projectCount} project(s)`)
    .join("; ");
  const contribLine =
    activityModel.overview.publicContributions.status === "available"
      ? `Verified public GitHub contributions (${activityModel.overview.publicContributions.from} to ${activityModel.overview.publicContributions.to}, UTC): ${activityModel.overview.publicContributions.total} total (${activityModel.overview.publicContributions.commits} commit contributions, ${activityModel.overview.publicContributions.repositories} repository contributions; restricted/private contributions = 0).`
      : `Public GitHub contribution calendar status: unavailable (${activityModel.overview.publicContributions.unavailableReason ?? "not available"}). No artificial activity generated.`;

  const activitySummaryContent = [
    `Engineering Activity Dashboard — Arif Erdem Taşgın (${PUBLIC_PROFILE.githubUsername})`,
    `English Dashboard URL: /activity`,
    `Turkish Dashboard URL: /tr/activity`,
    `Account-wide Public GitHub Repositories: ${activityModel.overview.publicGitHubRepoStatus === "available" ? activityModel.overview.publicGitHubRepoCount : "unavailable"} (kept distinct from portfolio project count).`,
    `Portfolio Project Count: ${activityModel.overview.portfolioProjectCount} approved projects (${ownedList.length} personally owned by Arif1138, ${teamList.length} collaborative team project(s): ${teamList.map((t) => `${t.title.en} at ${t.fullName}`).join(", ") || "none"}).`,
    `Excluded Public Repositories: ${activityModel.overview.excludedPublicRepoCount}.`,
    `Interactive Browser Demos in Engineering Lab: ${activityModel.overview.interactiveDemoCount}.`,
    contribLine,
    `Programming Languages Across Verified Public Repositories (NOT personal proficiency scores): ${languageLines}.`,
    `Most Recently Updated/Pushed Repositories (note: push timestamps reflect repository pushes, NOT necessarily personal commit timestamps): ${recentlyUpdated}.`,
    `Team Attribution Rule: Activity on team repositories such as yakup-efe-akca/ghost-hunter-game is tracked separately as team repository activity and is never counted as Arif's personal contribution total.`,
    `Snapshot Synced At (UTC): ${activityModel.syncStatus.syncedAt} (source: ${activityModel.syncStatus.source}, stale: ${activityModel.syncStatus.isStale}).`,
  ].join("\n");

  docs.push(
    buildDoc({
      sourceKey: "activity:github-summary",
      sourceTitle: "Engineering Activity Dashboard — Verified Public GitHub Summary",
      sourceType: "readme",
      repository: `${PUBLIC_PROFILE.githubUsername}/ai-powered-portfolio`,
      filePath: "src/lib/github/activity.ts",
      commitSha: null,
      publicUrl: "/activity",
      content: activitySummaryContent,
      structuredMeta: {
        kind: "engineering-activity-summary",
        enUrl: "/activity",
        trUrl: "/tr/activity",
        portfolioProjectCount: activityModel.overview.portfolioProjectCount,
        ownedProjectCount: activityModel.overview.ownedProjectCount,
        teamProjectCount: activityModel.overview.teamProjectCount,
        publicGitHubRepoCount: activityModel.overview.publicGitHubRepoCount,
      },
    })
  );

  return docs;
}

export interface IncrementalIngestPlan {
  staleKeys: string[];
  unchangedKeys: string[];
  docsToUpsert: KnowledgeDocumentInput[];
}

/**
 * Computes deterministic incremental diff between existing indexed Supabase
 * `knowledge_documents` (source_key -> content_hash) and next approved corpus.
 * Shared by both CLI ingestion and unit tests.
 */
export function planIncrementalIngestion(
  existingHashes: ReadonlyMap<string, string>,
  nextDocs: readonly KnowledgeDocumentInput[]
): IncrementalIngestPlan {
  const approvedKeys = new Set(nextDocs.map((doc) => doc.sourceKey));
  const staleKeys = [...existingHashes.keys()].filter(
    (key) => !approvedKeys.has(key)
  );

  const unchangedKeys: string[] = [];
  const docsToUpsert: KnowledgeDocumentInput[] = [];

  for (const doc of nextDocs) {
    if (existingHashes.get(doc.sourceKey) === doc.contentHash) {
      unchangedKeys.push(doc.sourceKey);
    } else {
      docsToUpsert.push(doc);
    }
  }

  return {
    staleKeys,
    unchangedKeys,
    docsToUpsert,
  };
}
