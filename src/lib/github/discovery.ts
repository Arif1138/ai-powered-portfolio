import { createHash } from "node:crypto";
import path from "node:path";
import type {
  ExternalRepoOverride,
  ProjectConfig,
} from "../../config/projects-allowlist";
import { sanitizeRepoText } from "./sanitize";
import type {
  ExcludedRepoRecord,
  ExclusionReason,
  GitHubRepoSnapshot,
  GitHubSnapshotBundle,
  SyncChangeSummary,
} from "./types";

export interface GitHubApiRepoMeta {
  id?: number;
  name: string;
  full_name: string;
  owner?: {
    login?: string;
  };
  html_url: string;
  description: string | null;
  homepage: string | null;
  default_branch: string;
  topics?: string[];
  license: { spdx_id?: string | null } | null;
  stargazers_count: number;
  forks_count: number;
  created_at?: string;
  pushed_at: string;
  updated_at: string;
  private?: boolean;
  fork?: boolean;
  archived?: boolean;
  size?: number;
  language?: string | null;
}

export interface GitHubTreeEntry {
  path: string;
  type: "blob" | "tree" | "commit";
  size?: number;
}

export type RepoEligibilityResult =
  | {
      eligible: false;
      reason: ExclusionReason;
    }
  | {
      eligible: true;
      sourceFiles: string[];
      docFiles: string[];
      manifestFiles: string[];
      readmePath: string | null;
    };

const IGNORED_PATH_SEGMENTS = [
  "node_modules/",
  ".git/",
  "dist/",
  "build/",
  ".next/",
  "__pycache__/",
  "vendor/",
  "target/",
  "out/",
  "coverage/",
] as const;

const SOURCE_EXTENSION_LANGUAGES: Record<string, string> = {
  ".c": "C",
  ".h": "C/C++",
  ".cpp": "C++",
  ".cc": "C++",
  ".cxx": "C++",
  ".hpp": "C++",
  ".java": "Java",
  ".py": "Python",
  ".ipynb": "Python",
  ".ts": "TypeScript",
  ".tsx": "TypeScript",
  ".js": "JavaScript",
  ".jsx": "JavaScript",
  ".mjs": "JavaScript",
  ".cjs": "JavaScript",
  ".go": "Go",
  ".rs": "Rust",
  ".cs": "C#",
  ".kt": "Kotlin",
  ".kts": "Kotlin",
  ".swift": "Swift",
  ".rb": "Ruby",
  ".php": "PHP",
  ".sql": "SQL",
  ".sh": "Shell",
  ".html": "HTML",
  ".css": "CSS",
  ".scss": "SCSS",
  ".vue": "Vue",
  ".svelte": "Svelte",
  ".dart": "Dart",
  ".r": "R",
  ".m": "MATLAB/Objective-C",
};

const COMPILED_BINARY_EXTENSIONS = new Set([
  ".class",
  ".jar",
  ".war",
  ".ear",
  ".pyc",
  ".pyo",
  ".pyd",
  ".o",
  ".obj",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".a",
  ".lib",
  ".bin",
  ".out",
]);

const DOC_EXTENSIONS = new Set([".md", ".mdx", ".txt", ".rst", ".adoc"]);

const MANIFEST_BASENAMES = new Set([
  "package.json",
  "requirements.txt",
  "pyproject.toml",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "cargo.toml",
  "go.mod",
  "cmakelists.txt",
  "makefile",
]);

export function inferLanguageFromPath(filePath: string): string {
  const ext = path.posix.extname(filePath.toLowerCase());
  return SOURCE_EXTENSION_LANGUAGES[ext] ?? "Source";
}

function isIgnoredTreePath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, "/").toLowerCase();
  return IGNORED_PATH_SEGMENTS.some(
    (segment) => normalized.startsWith(segment) || normalized.includes(`/${segment}`)
  );
}

export function isManuallyExcluded(
  repoName: string,
  fullName: string,
  manualExcludeRepos: readonly string[]
): boolean {
  const nameLower = repoName.trim().toLowerCase();
  const fullLower = fullName.trim().toLowerCase();
  return manualExcludeRepos.some((entry) => {
    const target = entry.trim().toLowerCase();
    return target.length > 0 && (target === nameLower || target === fullLower);
  });
}

/**
 * Evaluates whether a repository is eligible for automatic inclusion in
 * All Projects & RAG. Explicitly checks privacy, fork, empty, compiled-only,
 * and manual exclusion rules without ever executing repository code.
 */
export function evaluateRepoEligibility(
  repoMeta: Pick<
    GitHubApiRepoMeta,
    "name" | "full_name" | "private" | "fork" | "size"
  >,
  treeEntries: readonly GitHubTreeEntry[],
  manualExcludeRepos: readonly string[]
): RepoEligibilityResult {
  if (
    isManuallyExcluded(repoMeta.name, repoMeta.full_name, manualExcludeRepos)
  ) {
    return { eligible: false, reason: "manual-exclude" };
  }

  if (repoMeta.private === true) {
    return { eligible: false, reason: "private" };
  }

  if (repoMeta.fork === true) {
    return { eligible: false, reason: "fork" };
  }

  if (repoMeta.size === 0) {
    return { eligible: false, reason: "empty" };
  }

  const blobs = treeEntries
    .filter((entry) => entry.type === "blob" && !isIgnoredTreePath(entry.path))
    .map((entry) => entry.path);

  if (blobs.length === 0) {
    return { eligible: false, reason: "empty" };
  }

  const sourceFiles: string[] = [];
  const compiledFiles: string[] = [];
  const docFiles: string[] = [];
  const manifestFiles: string[] = [];
  let readmePath: string | null = null;

  for (const filePath of blobs) {
    const base = path.posix.basename(filePath);
    const lowerBase = base.toLowerCase();
    const ext = path.posix.extname(lowerBase);

    if (lowerBase === "readme.md" || lowerBase === "readme.mdx" || lowerBase === "readme.txt") {
      if (!readmePath || !readmePath.includes("/")) {
        readmePath = filePath;
      }
    }

    if (MANIFEST_BASENAMES.has(lowerBase)) {
      manifestFiles.push(filePath);
    }

    if (ext in SOURCE_EXTENSION_LANGUAGES) {
      sourceFiles.push(filePath);
    } else if (COMPILED_BINARY_EXTENSIONS.has(ext)) {
      compiledFiles.push(filePath);
    } else if (DOC_EXTENSIONS.has(ext)) {
      docFiles.push(filePath);
    }
  }

  if (sourceFiles.length === 0 && compiledFiles.length > 0) {
    return { eligible: false, reason: "compiled-only" };
  }

  if (sourceFiles.length === 0) {
    return { eligible: false, reason: "no-source-files" };
  }

  return {
    eligible: true,
    sourceFiles,
    docFiles,
    manifestFiles,
    readmePath,
  };
}

/**
 * Selects up to `maxFiles` representative source files for static code excerpt extraction.
 */
export function selectRepresentativeSourceFiles(
  sourceFiles: readonly string[],
  maxFiles = 3
): { path: string; language: string }[] {
  const scorePath = (filePath: string): number => {
    const lower = filePath.toLowerCase();
    const base = path.posix.basename(lower);
    const depth = filePath.split("/").length;
    let score = 100 - depth * 10;

    if (
      base.startsWith("main.") ||
      base.startsWith("app.") ||
      base.startsWith("index.") ||
      base.endsWith(".ipynb")
    ) {
      score += 35;
    }
    if (lower.startsWith("src/")) score += 20;
    if (lower.includes("test") || lower.includes("spec") || base.includes(".min.")) {
      score -= 40;
    }
    if (base.endsWith(".d.ts") || base.endsWith(".config.ts") || base.endsWith(".config.js")) {
      score -= 25;
    }
    if (base.endsWith(".css") || base.endsWith(".html") || base.endsWith(".scss")) {
      score -= 10;
    }
    return score;
  };

  return [...sourceFiles]
    .sort((a, b) => {
      const diff = scorePath(b) - scorePath(a);
      return diff !== 0 ? diff : a.localeCompare(b);
    })
    .slice(0, maxFiles)
    .map((filePath) => ({
      path: filePath,
      language: inferLanguageFromPath(filePath),
    }));
}

function cleanDependencyName(raw: string): string | null {
  const sanitized = sanitizeRepoText(raw, 80)
    .replace(/['"`]/g, "")
    .trim();
  if (!sanitized || sanitized.length > 64) return null;
  if (!/^[a-zA-Z0-9@_./:-]+$/.test(sanitized)) return null;
  return sanitized;
}

/**
 * Statically extracts package/library dependencies from known manifest formats
 * without executing any code or package scripts.
 */
export function extractDependenciesFromManifest(
  filePath: string,
  rawContent: string
): string[] {
  if (!rawContent) return [];
  const base = path.posix.basename(filePath).toLowerCase();
  const found: string[] = [];

  if (base === "package.json") {
    try {
      const pkg = JSON.parse(rawContent) as {
        dependencies?: Record<string, unknown>;
        devDependencies?: Record<string, unknown>;
      };
      for (const key of Object.keys(pkg.dependencies ?? {})) {
        const clean = cleanDependencyName(key);
        if (clean) found.push(clean);
      }
      if (found.length < 10) {
        for (const key of Object.keys(pkg.devDependencies ?? {})) {
          const clean = cleanDependencyName(key);
          if (clean && !found.includes(clean)) found.push(clean);
        }
      }
    } catch {
      return [];
    }
  } else if (base === "requirements.txt") {
    for (const rawLine of rawContent.split(/\r?\n/)) {
      const line = rawLine.split("#")[0]?.trim() ?? "";
      if (!line || line.startsWith("-")) continue;
      const pkg = line.split(/[=<>!~[;\s]/)[0] ?? "";
      const clean = cleanDependencyName(pkg);
      if (clean) found.push(clean);
    }
  } else if (base === "pyproject.toml") {
    const depArrayMatch = rawContent.match(/dependencies\s*=\s*\[([\s\S]*?)\]/i);
    if (depArrayMatch?.[1]) {
      const items = depArrayMatch[1].match(/["']([^"']+)["']/g) ?? [];
      for (const quoted of items) {
        const pkg = quoted.replace(/['"]/g, "").split(/[=<>!~[;\s]/)[0] ?? "";
        const clean = cleanDependencyName(pkg);
        if (clean) found.push(clean);
      }
    }
  } else if (base === "pom.xml") {
    const depBlocks = rawContent.match(/<dependency>[\s\S]*?<\/dependency>/gi) ?? [];
    for (const block of depBlocks) {
      const artifactMatch = block.match(/<artifactId>([^<]+)<\/artifactId>/i);
      const clean = cleanDependencyName(artifactMatch?.[1] ?? "");
      if (clean) found.push(clean);
    }
  } else if (base === "build.gradle" || base === "build.gradle.kts") {
    const matches =
      rawContent.matchAll(
        /(?:implementation|api|compileOnly|runtimeOnly)\s*\(?\s*["']([^"']+)["']/g
      ) ?? [];
    for (const match of matches) {
      const coord = match[1] ?? "";
      const parts = coord.split(":");
      const pkg = parts.length >= 2 ? `${parts[0]}:${parts[1]}` : coord;
      const clean = cleanDependencyName(pkg);
      if (clean) found.push(clean);
    }
  } else if (base === "cargo.toml") {
    const sectionMatch = rawContent.match(/\[dependencies\]([\s\S]*?)(?:\n\[|$)/i);
    if (sectionMatch?.[1]) {
      for (const line of sectionMatch[1].split(/\r?\n/)) {
        const trimmed = line.split("#")[0]?.trim() ?? "";
        if (!trimmed || !trimmed.includes("=")) continue;
        const pkg = trimmed.split("=")[0]?.trim() ?? "";
        const clean = cleanDependencyName(pkg);
        if (clean) found.push(clean);
      }
    }
  } else if (base === "go.mod") {
    for (const line of rawContent.split(/\r?\n/)) {
      const match = line.trim().match(/^(?:require\s+)?([^\s/]+\/[^\s/]+(?:\/[^\s]+)?)\s+v[\d.]+/);
      const clean = cleanDependencyName(match?.[1] ?? "");
      if (clean) found.push(clean);
    }
  } else if (base === "cmakelists.txt") {
    found.push("CMake");
    for (const match of rawContent.matchAll(/find_package\(\s*([A-Za-z0-9_+-]+)/gi)) {
      const clean = cleanDependencyName(match[1] ?? "");
      if (clean) found.push(clean);
    }
  } else if (base === "makefile") {
    found.push("Make");
  }

  return [...new Set(found)].slice(0, 12);
}

export function slugifyRepoName(
  repoName: string,
  owner: string,
  repoId: number | null | undefined,
  reservedSlugs: ReadonlySet<string>
): string {
  const base =
    repoName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `repo-${repoId ?? "project"}`;

  if (!reservedSlugs.has(base)) {
    return base;
  }

  const withOwner = `${base}-${owner.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  if (!reservedSlugs.has(withOwner)) {
    return withOwner;
  }

  return `${base}-${repoId ?? "ext"}`;
}

function formatRepoTitle(repoName: string): string {
  const cleaned = sanitizeRepoText(repoName, 120)
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || repoName;
}

function extractCleanReadmeLead(readmeExcerpt: string): string | null {
  if (!readmeExcerpt) return null;
  const paragraphs = readmeExcerpt
    .replace(/```[\s\S]*?```/g, "")
    .split(/\r?\n\s*\r?\n/)
    .map((block) =>
      block
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(
          (line) =>
            line.length > 0 &&
            !line.startsWith("#") &&
            !line.startsWith("![") &&
            !line.startsWith("[![") &&
            !line.startsWith("<img")
        )
        .join(" ")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[`*_~]/g, "")
        .trim()
    )
    .filter((text) => text.length >= 24);

  const lead = paragraphs[0];
  if (!lead) return null;
  return lead.length > 320 ? `${lead.slice(0, 317).trimEnd()}...` : lead;
}

/**
 * Generates an accurate, evidence-only bilingual ProjectConfig for an
 * auto-discovered repository without fabricating features, benchmarks,
 * or unverified ownership claims.
 */
export function buildDiscoveredProjectConfig(params: {
  slug: string;
  meta: GitHubApiRepoMeta;
  snapshot: GitHubRepoSnapshot;
  override?: ExternalRepoOverride;
}): ProjectConfig {
  const { slug, meta, snapshot, override } = params;
  const owner = meta.owner?.login ?? snapshot.owner;
  const titleText = formatRepoTitle(meta.name);

  const sortedLanguages = Object.entries(snapshot.languages)
    .filter(([, bytes]) => bytes > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([lang]) => lang);

  const verifiedLanguages =
    sortedLanguages.length > 0
      ? sortedLanguages
      : meta.language
        ? [meta.language]
        : [
            ...new Set(
              snapshot.codeExcerpts.map((c) => c.language).filter(Boolean)
            ),
          ];

  const finalLanguages =
    verifiedLanguages.length > 0 ? verifiedLanguages : ["Source Code"];

  const verifiedTools = [
    ...new Set([
      ...(snapshot.dependencies ?? []),
      ...(snapshot.topics ?? []).slice(0, 6),
    ]),
  ].slice(0, 8);

  const cleanDescription = snapshot.description
    ? sanitizeRepoText(snapshot.description, 400)
    : null;
  const readmeLead = extractCleanReadmeLead(snapshot.readmeExcerpt);
  const inspectedFiles = snapshot.inspectedFiles ?? snapshot.codeExcerpts.map((c) => c.path);

  const ownership =
    override?.ownership ??
    (snapshot.contributors.length > 1 ? "team" : "solo");
  const teamSize =
    override?.teamSize ??
    (ownership === "team" ? Math.max(2, snapshot.contributors.length) : 1);

  const langList = finalLanguages.join(", ");
  const toolNoteEn =
    verifiedTools.length > 0
      ? ` Detected packages/tools from manifests and repository metadata: ${verifiedTools.join(", ")}.`
      : "";
  const toolNoteTr =
    verifiedTools.length > 0
      ? ` Depo manifest dosyaları ve üst verilerinden doğrulanan araçlar: ${verifiedTools.join(", ")}.`
      : "";

  const filesNoteEn =
    inspectedFiles.length > 0
      ? ` Inspected repository files include ${inspectedFiles.slice(0, 4).join(", ")}.`
      : "";
  const filesNoteTr =
    inspectedFiles.length > 0
      ? ` İncelenen doğrulanmış kaynak dosyalar: ${inspectedFiles.slice(0, 4).join(", ")}.`
      : "";

  const summaryEn = cleanDescription
    ? `${cleanDescription} Verified in ${langList}.${toolNoteEn}`
    : readmeLead
      ? `${readmeLead} Verified repository languages: ${langList}.${toolNoteEn}`
      : `Public GitHub repository (${meta.full_name}) automatically verified in ${langList}.${toolNoteEn}${filesNoteEn}`;

  const rawEvidenceLead = cleanDescription ?? readmeLead;
  const summaryTr = rawEvidenceLead
    ? `${meta.full_name} herkese açık GitHub deposudur; doğrulanan diller: ${langList}.${toolNoteTr} Doğrulanmış depo özeti: "${rawEvidenceLead}"`
    : `${meta.full_name} herkese açık GitHub deposudur ve ${langList} kullanılarak geliştirilmiştir.${toolNoteTr}${filesNoteTr}`;

  const problemEn = cleanDescription
    ? `Public repository documentation states the core focus as: "${cleanDescription}". Only facts observed in repository metadata, README, and source excerpts are reported here.`
    : `Detailed problem framing is tracked directly inside the public repository README and source files for ${meta.full_name}; no unverified claims are synthesized beyond inspected code.`;

  const problemTr = cleanDescription
    ? `Depo açıklamasında odak alanı şu şekilde belirtilmektedir: "${cleanDescription}". Burada yalnızca depo üst verileri, README ve incelenen kaynak kodlarla doğrulanan bilgiler sunulur.`
    : `${meta.full_name} deposunun kapsamı doğrulanmış README ve kaynak kod alıntılarından izlenir; incelenmeyen teknik iddialar üretilmez.`;

  const archEn = `Implemented with ${langList}${
    verifiedTools.length > 0 ? ` alongside ${verifiedTools.join(", ")}` : ""
  }.${filesNoteEn || " Source tree verified via GitHub REST inspection."}`;

  const archTr = `${langList}${
    verifiedTools.length > 0 ? ` ve ${verifiedTools.join(", ")}` : ""
  } kullanılarak yapılandırılmıştır.${filesNoteTr || " Kaynak ağaç yapısı GitHub REST API üzerinden doğrulanmıştır."}`;

  const arifContrib = snapshot.contributors.find(
    (c) => c.login.toLowerCase() === "arif1138"
  );

  const individualEn: string[] = [];
  const individualTr: string[] = [];

  if (ownership === "solo") {
    individualEn.push(
      `Public repository published under Arif1138 (${meta.full_name}) with verified ${langList} source files.`
    );
    individualTr.push(
      `Arif1138 (${meta.full_name}) hesabı altında yayınlanan, ${langList} kaynak dosyalarıyla doğrulanmış herkese açık depo.`
    );
  } else if (arifContrib) {
    individualEn.push(
      `Recorded as contributor @${arifContrib.login} on ${meta.full_name} (${arifContrib.contributions} public commit(s) observed in GitHub contributor metadata).`
    );
    individualTr.push(
      `${meta.full_name} deposunda @${arifContrib.login} katkıcısı olarak kayıtlıdır (GitHub katkıcı verisinde ${arifContrib.contributions} açık commit görülmüştür).`
    );
  } else {
    individualEn.push(
      `Collaborative external repository included via manual portfolio override; granular individual breakdown awaits owner editorial review.`
    );
    individualTr.push(
      `Manuel portfolyo istisnasıyla eklenen ortak harici depo; ayrıntılı bireysel katkı kırılımı sahip onayıyla güncellenecektir.`
    );
  }

  if (override?.note) {
    individualEn.push(override.note.en);
    individualTr.push(override.note.tr);
  }

  if (inspectedFiles.length > 0) {
    individualEn.push(
      `Verified source files sampled for case study & RAG indexing: ${inspectedFiles.slice(0, 3).join(", ")}.`
    );
    individualTr.push(
      `Vaka çalışması ve RAG indekslemesi için örneklenen doğrulanmış dosyalar: ${inspectedFiles.slice(0, 3).join(", ")}.`
    );
  }

  const outcomesEn = [
    `Automatically verified source composition (${langList}) without speculative claims.`,
    ...(verifiedTools.length > 0
      ? [`Dependency inspection confirmed: ${verifiedTools.join(", ")}.`]
      : []),
  ];
  const outcomesTr = [
    `Doğrulanmış kaynak kodu bileşimi (${langList}) tahmin içermeden otomatik olarak indekslendi.`,
    ...(verifiedTools.length > 0
      ? [`Bağımlılık analizi ile doğrulanan araçlar: ${verifiedTools.join(", ")}.`]
      : []),
  ];

  const sourceReferences: { label: string; url: string }[] = [
    {
      label: meta.full_name,
      url: meta.html_url,
    },
  ];
  if (snapshot.readmeExcerpt) {
    sourceReferences.push({
      label: "README.md",
      url: `${meta.html_url}/blob/${snapshot.defaultBranch}/README.md`,
    });
  }
  for (const excerpt of snapshot.codeExcerpts.slice(0, 3)) {
    sourceReferences.push({
      label: excerpt.path,
      url: excerpt.url,
    });
  }

  return {
    slug,
    owner,
    repo: meta.name,
    defaultBranch: meta.default_branch || "main",
    repoUrl: meta.html_url,
    liveDemoUrl: meta.homepage?.trim() ? meta.homepage.trim() : null,
    ownership,
    tier: "additional",
    teamSize,
    title: {
      en: titleText,
      tr: titleText,
    },
    subtitle: {
      en: `${ownership === "team" ? "Collaborative" : "Public"} ${langList} Repository`,
      tr: `${ownership === "team" ? "Ortak" : "Herkese Açık"} ${langList} Deposu`,
    },
    summary: {
      en: summaryEn,
      tr: summaryTr,
    },
    problemStatement: {
      en: problemEn,
      tr: problemTr,
    },
    architectureSummary: {
      en: archEn,
      tr: archTr,
    },
    verifiedLanguages: finalLanguages,
    verifiedTools,
    algorithmsAndStructures: [],
    individualContributions: {
      en: individualEn,
      tr: individualTr,
    },
    learningOutcomes: {
      en: outcomesEn,
      tr: outcomesTr,
    },
    evidenceMedia: {
      kind: "abstract-diagram",
      alt: {
        en: `Abstract technical diagram representing ${meta.full_name}`,
        tr: `${meta.full_name} deposunu temsil eden soyut teknik diyagram`,
      },
      caption: {
        en: "Abstract technical diagram — automatically generated from verified GitHub repository metadata without fabricated screenshots.",
        tr: "Soyut teknik diyagram — sahte ekran görüntüsü olmadan doğrulanmış GitHub depo verilerinden otomatik üretilmiştir.",
      },
    },
    sourceReferences,
    status: meta.archived
      ? {
          en: "Archived Public Repository",
          tr: "Arşivlenmiş Açık Depo",
        }
      : {
          en: "Auto-Synced Public Repository",
          tr: "Otomatik Senkronize Edilen Açık Depo",
        },
    lastUpdated: (snapshot.pushedAt || meta.pushed_at || new Date().toISOString()).slice(0, 10),
    autoDiscovered: true,
  };
}

function stableSortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stableSortValue);
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = stableSortValue(record[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Computes a deterministic SHA-256 fingerprint over repository and discovery
 * content while excluding volatile `syncedAt`, `source`, and `discovery.changes`
 * so unchanged runs never produce spurious commits.
 */
export function computeSnapshotFingerprint(
  bundle: GitHubSnapshotBundle | null | undefined
): string {
  if (!bundle) return "";
  const activity = bundle.activity;
  const canonical = {
    repos: stableSortValue(bundle.repos ?? {}),
    discoveredProjects: stableSortValue(
      [...(bundle.discovery?.discoveredProjects ?? [])].sort((a, b) =>
        a.slug.localeCompare(b.slug)
      )
    ),
    excludedRepos: stableSortValue(
      [...(bundle.discovery?.excludedRepos ?? [])].sort((a, b) =>
        a.fullName.localeCompare(b.fullName)
      )
    ),
    activity: activity
      ? stableSortValue({
          profile: {
            login: activity.profile.login,
            publicRepos: activity.profile.publicRepos,
            accountCreatedAt: activity.profile.accountCreatedAt,
            status: activity.profile.status,
          },
          contributionCalendar: {
            status: activity.contributionCalendar.status,
            unavailableReason:
              activity.contributionCalendar.status === "unavailable"
                ? activity.contributionCalendar.unavailableReason ?? null
                : null,
            from: activity.contributionCalendar.from,
            to: activity.contributionCalendar.to,
            totalContributions: activity.contributionCalendar.totalContributions,
            totalCommitContributions: activity.contributionCalendar.totalCommitContributions,
            totalRepositoryContributions:
              activity.contributionCalendar.totalRepositoryContributions,
            totalPullRequestContributions:
              activity.contributionCalendar.totalPullRequestContributions,
            totalIssueContributions: activity.contributionCalendar.totalIssueContributions,
            weeks: activity.contributionCalendar.weeks,
          },
          recentPublicEvents: {
            status: activity.recentPublicEvents.status,
            items: activity.recentPublicEvents.items,
          },
        })
      : null,
  };
  return createHash("sha256").update(JSON.stringify(canonical), "utf8").digest("hex");
}

function repoSnapshotContentKey(snap: GitHubRepoSnapshot): string {
  return createHash("sha256")
    .update(
      JSON.stringify(
        stableSortValue({
          repoId: snap.repoId ?? null,
          fullName: snap.fullName,
          description: snap.description,
          homepage: snap.homepage,
          topics: snap.topics,
          license: snap.license,
          isArchived: snap.isArchived ?? false,
          createdAt: snap.createdAt ?? null,
          pushedAt: snap.pushedAt,
          commitSha: snap.commitSha,
          languages: snap.languages,
          dependencies: snap.dependencies ?? [],
          readmeExcerpt: snap.readmeExcerpt,
          contributors: snap.contributors,
          codeExcerpts: snap.codeExcerpts,
        })
      ),
      "utf8"
    )
    .digest("hex");
}

/**
 * Detects added, updated, renamed (via stable GitHub numeric repoId),
 * and deleted repositories between two snapshots.
 */
export function detectSyncChanges(
  previous: GitHubSnapshotBundle | null | undefined,
  nextRepos: Record<string, GitHubRepoSnapshot>,
  nextDiscoveredProjects: readonly ProjectConfig[]
): SyncChangeSummary {
  const prevRepos = previous?.repos ?? {};
  const added: string[] = [];
  const updated: string[] = [];
  const renamed: { from: string; to: string; repoId: number }[] = [];
  const deleted: string[] = [];

  const prevByRepoId = new Map<number, GitHubRepoSnapshot>();
  const prevBySlug = new Map<string, GitHubRepoSnapshot>();

  for (const snap of Object.values(prevRepos)) {
    prevBySlug.set(snap.slug, snap);
    if (typeof snap.repoId === "number") {
      prevByRepoId.set(snap.repoId, snap);
    }
  }

  const matchedPrevSlugs = new Set<string>();

  for (const nextSnap of Object.values(nextRepos)) {
    const byId =
      typeof nextSnap.repoId === "number"
        ? prevByRepoId.get(nextSnap.repoId)
        : undefined;
    const matchedPrev = byId ?? prevBySlug.get(nextSnap.slug);

    if (!matchedPrev) {
      added.push(nextSnap.fullName);
      continue;
    }

    matchedPrevSlugs.add(matchedPrev.slug);

    if (
      typeof nextSnap.repoId === "number" &&
      matchedPrev.fullName.toLowerCase() !== nextSnap.fullName.toLowerCase()
    ) {
      renamed.push({
        from: matchedPrev.fullName,
        to: nextSnap.fullName,
        repoId: nextSnap.repoId,
      });
    } else if (repoSnapshotContentKey(matchedPrev) !== repoSnapshotContentKey(nextSnap)) {
      updated.push(nextSnap.fullName);
    }
  }

  for (const prevSnap of Object.values(prevRepos)) {
    if (!matchedPrevSlugs.has(prevSnap.slug)) {
      deleted.push(prevSnap.fullName);
    }
  }

  // Also flag newly synthesized ProjectConfig entries whose metadata changed without repo snapshot diff
  const prevDiscoveredBySlug = new Map(
    (previous?.discovery?.discoveredProjects ?? []).map((p) => [p.slug, p])
  );
  for (const proj of nextDiscoveredProjects) {
    const fullName = `${proj.owner}/${proj.repo}`;
    const prevProj = prevDiscoveredBySlug.get(proj.slug);
    if (
      prevProj &&
      JSON.stringify(stableSortValue(prevProj)) !== JSON.stringify(stableSortValue(proj)) &&
      !added.includes(fullName) &&
      !updated.includes(fullName) &&
      !renamed.some((r) => r.to === fullName)
    ) {
      updated.push(fullName);
    }
  }

  return {
    added: added.sort(),
    updated: updated.sort(),
    renamed: renamed.sort((a, b) => a.to.localeCompare(b.to)),
    deleted: deleted.sort(),
  };
}

export function buildExcludedRecord(
  meta: Pick<GitHubApiRepoMeta, "id" | "full_name">,
  reason: ExclusionReason
): ExcludedRepoRecord {
  return {
    fullName: meta.full_name,
    repoId: meta.id ?? null,
    reason,
  };
}
