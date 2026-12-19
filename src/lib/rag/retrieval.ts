import { createClient } from "@supabase/supabase-js";
import type { ProjectConfig } from "../../config/projects-allowlist";
import {
  generateEmbedding,
  getAiConfigurationStatus,
  getSupabaseServerKey,
  getSupabaseUrl,
} from "../ai/providers";
import { getAllApprovedProjects } from "../github/catalog";
import { chunkDocumentText } from "./chunker";
import { buildApprovedKnowledgeDocuments } from "./documents";
import type {
  KnowledgeDocumentInput,
  RagRetrievalResult,
  RetrievedChunk,
  SourceCitation,
} from "./types";

const STOP_WORDS = new Set([
  "the",
  "is",
  "are",
  "was",
  "were",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "and",
  "or",
  "a",
  "an",
  "what",
  "which",
  "who",
  "how",
  "does",
  "did",
  "has",
  "have",
  "with",
  "about",
  "ve",
  "veya",
  "bir",
  "ne",
  "hangi",
  "nasıl",
  "mi",
  "mı",
  "mu",
  "mü",
  "ile",
  "için",
  "hakkında",
]);

function tokenize(text: string): string[] {
  return text
    .toLocaleLowerCase("en-US")
    .replace(/[^\p{L}\p{N}_-]+/gu, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitCamelCaseAndSeparators(raw: string): string {
  return raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("en-US");
}

function containsWholePhrase(normalizedSpaceText: string, phrase: string): boolean {
  const clean = phrase.trim().toLocaleLowerCase("en-US");
  if (clean.length < 3) return false;
  const re = new RegExp(`(^|\\s)${escapeRegExp(clean)}(\\s|$)`, "i");
  return re.test(normalizedSpaceText);
}

const CURATED_PROJECT_MATCHERS: { slug: string; pattern: RegExp }[] = [
  { slug: "ghost-hunter", pattern: /\bghost\s*hunter|\bghosthunter/i },
  { slug: "snake-game-c", pattern: /\bsnake\b|\byılan/i },
  { slug: "weather-conditions-ww2", pattern: /\bweather|\bww2\b|\bworld war/i },
  { slug: "lotka-volterra-ode", pattern: /\blotka|\bvolterra|\brk4\b|\beuler\b/i },
  { slug: "binary-search-tree-c", pattern: /\bbst\b|\bbinary\s*search\s*tree/i },
  { slug: "titanic-survival-model", pattern: /\btitanic\b/i },
  { slug: "warrior-battle-arena-java", pattern: /\bwarrior\b|\bgelismisarena/i },
  { slug: "ai-powered-portfolio", pattern: /\bai-powered-portfolio|\bbeyond\s*the\s*code\b/i },
  { slug: "smart-shopping-system", pattern: /\bshopping\s*mall\s*simulator\b|\bsmart\s*shopping/i },
  { slug: "java-rent-a-car-simulation", pattern: /\brent[-_\s]*a[-_\s]*car\b|\brental\s*system\b/i },
  { slug: "course-registration-system", pattern: /\bcourse\s*registration\b|\bassigninfo\b/i },
  { slug: "conway-s-game-of-life", pattern: /\bconway\b|\bgame\s*of\s*life\b|\bcellular\s*automat/i },
];

const RESTORED_JAVA_PRIORITY_SLUGS = [
  "smart-shopping-system",
  "java-rent-a-car-simulation",
  "course-registration-system",
  "conway-s-game-of-life",
] as const;

const OOP_PRIORITY_SLUGS = [
  "smart-shopping-system",
  "course-registration-system",
  "java-rent-a-car-simulation",
  "ghost-hunter",
  "warrior-battle-arena-java",
] as const;

/**
 * Dynamically detects all approved curated or auto-discovered project slugs
 * referenced in a visitor query (including multi-project questions such as
 * "N-Queens, HanoiTower, or queues", Java project comparisons, or OOP
 * inquiries). Capped at 6 to bound prompt size/cost.
 */
export function detectMentionedProjectSlugs(
  query: string,
  projects: readonly ProjectConfig[] = getAllApprovedProjects()
): string[] {
  const lower = query.toLocaleLowerCase("en-US");
  const normalizedSpace = lower
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const compactQuery = normalizedSpace.replace(/\s+/g, "");
  const matched: string[] = [];

  for (const project of projects) {
    const slugSpace = project.slug.replace(/-/g, " ").toLocaleLowerCase("en-US");
    const repoSpace = project.repo
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLocaleLowerCase("en-US");
    const camelSpace = splitCamelCaseAndSeparators(project.repo);
    const repoCompact = project.repo
      .toLocaleLowerCase("en-US")
      .replace(/[^a-z0-9]/g, "");

    const curatedRule = CURATED_PROJECT_MATCHERS.find((m) => m.slug === project.slug);
    const hits =
      lower.includes(project.slug.toLocaleLowerCase("en-US")) ||
      lower.includes(project.repo.toLocaleLowerCase("en-US")) ||
      containsWholePhrase(normalizedSpace, slugSpace) ||
      containsWholePhrase(normalizedSpace, repoSpace) ||
      containsWholePhrase(normalizedSpace, camelSpace) ||
      (repoCompact.length >= 6 && compactQuery.includes(repoCompact)) ||
      Boolean(curatedRule?.pattern.test(query));

    if (hits && !matched.includes(project.slug)) {
      matched.push(project.slug);
    }
    if (matched.length >= 6) {
      break;
    }
  }

  if (matched.length === 0) {
    const asksRestoredJava =
      /restored|restore|geri\s*yüklen|dört|four/iu.test(query) &&
      /java/iu.test(query);

    if (asksRestoredJava) {
      return RESTORED_JAVA_PRIORITY_SLUGS.filter((slug) =>
        projects.some((p) => p.slug === slug)
      );
    }

    const asksJavaProjects =
      /(?<![\p{L}\p{N}])java(?![\p{L}\p{N}]).*(proj|repo|compare|karşılaştır|four|dört|restored|neler|list|uygulama)/iu.test(
        query
      ) ||
      /(proj|repo|compare|karşılaştır|four|dört|restored).*(?<![\p{L}\p{N}])java(?![\p{L}\p{N}])/iu.test(
        query
      );

    if (asksJavaProjects) {
      return projects
        .filter((p) => p.verifiedLanguages.includes("Java"))
        .map((p) => p.slug)
        .slice(0, 6);
    }

    const asksOop =
      /(?<![\p{L}\p{N}])oop(?![\p{L}\p{N}])|nesne\s*tabanlı|nesne\s*yönelimli|object[- ]oriented/iu.test(
        query
      );
    if (asksOop) {
      const oopProjects = projects.filter(
        (p) =>
          p.verifiedTools.some((tool) => tool.toLowerCase() === "oop") ||
          p.verifiedLanguages.includes("Java")
      );
      oopProjects.sort((a, b) => {
        const ai = OOP_PRIORITY_SLUGS.indexOf(
          a.slug as (typeof OOP_PRIORITY_SLUGS)[number]
        );
        const bi = OOP_PRIORITY_SLUGS.indexOf(
          b.slug as (typeof OOP_PRIORITY_SLUGS)[number]
        );
        const rankA = ai === -1 ? OOP_PRIORITY_SLUGS.length : ai;
        const rankB = bi === -1 ? OOP_PRIORITY_SLUGS.length : bi;
        return rankA - rankB;
      });
      return oopProjects.map((p) => p.slug).slice(0, 5);
    }
  }

  return matched;
}

function getQueryAliases(normalizedQuery: string, mentionedSlugs: readonly string[]): string[] {
  const aliases = [...mentionedSlugs];
  if (/ghost\s*hunter|oyun|game|javafx/i.test(normalizedQuery)) {
    aliases.push("ghost-hunter", "ghosthunter", "java", "javafx", "basetoken");
  }
  if (/snake|yılan|kuyruk|occupancy|collision/i.test(normalizedQuery)) {
    aliases.push("snake-game-c", "circular", "queue", "occupancy");
  }
  if (/weather|ww2|savaş|sıcaklık|temperature|forest/i.test(normalizedQuery)) {
    aliases.push("weather-conditions-ww2", "randomforestregressor", "scikit-learn");
  }
  if (/lotka|volterra|rk4|euler|differential|diferansiyel/i.test(normalizedQuery)) {
    aliases.push("lotka-volterra-ode", "rk4", "euler", "phase");
  }
  if (/bst|binary\s*search|ağaç|tree/i.test(normalizedQuery)) {
    aliases.push("binary-search-tree-c", "binarysearchtree", "inorder");
  }
  if (/titanic|logistic|confusion/i.test(normalizedQuery)) {
    aliases.push("titanic-survival-model", "logistic", "confusion");
  }
  if (/warrior|arena|savaşçı/i.test(normalizedQuery)) {
    aliases.push("warrior-battle-arena-java", "gelismisarena");
  }
  if (
    /language|dil|program|know|biliyor|marmara|university|üniversite|intern|staj|contact|iletişim|recruiter|özet|background|education|eğitim|english|ingilizce|cv|resume|özgeçmiş|gpa|not\s*ortalaması|ortalama|bootcamp|kamp|samancıoğlu|atıl|backend|email|e-posta|mail|phone|telefon/i.test(
      normalizedQuery
    )
  ) {
    aliases.push(
      "profile:public",
      "cv:public",
      "marmara",
      "internship",
      "backend",
      "73.3/100",
      "b1",
      "c",
      "java",
      "python"
    );
  }
  return [...new Set(aliases)];
}

const LAB_QUERY_PATTERN =
  /(?<![\p{L}\p{N}])(demo\p{L}*|lab|laboratuvar\p{L}*|tarayıcı\p{L}*|uyarlama\p{L}*|browser|visualizer|görselleştir\p{L}*|interactive|etkileşimli|interaktif|simulation|simülasyon\p{L}*|fark\p{L}*|differ\p{L}*|orijinal\s+(?:[\p{L}\p{N}]+\s+)?kod\p{L}*|original\s+(?:[\p{L}\p{N}]+\s+)?code|deneyebilirim|try\s+(?:it|this|the)\s+demo)(?![\p{L}\p{N}])/iu;

const ACTIVITY_QUERY_PATTERN =
  /(?<![\p{L}\p{N}])(how\s+many\s+(?:projects|of\s+them)|kaç\s+proje|kaç\s+(?:tanesi\s+)?kişisel|toplam\s+proje|github\s+activity|github\s+aktivite\p{L}*|github\s+(?:katkı|contribution)\p{L}*|aktivite\s+panosu|activity\s+dashboard|contributions|contribution\s+(?:calendar|stats|statistics|heatmap|history|count|graph)|katkı\s+(?:takvim|sayı|ısı|harita|istatistik)\p{L}*|heatmap|recently\s+updated|most\s+recently\s+updated|en\s+son\s+güncellen\p{L}*|son\s+güncellen\p{L}*|yakın\s+zamanda\s+güncellen\p{L}*|language\s+distribution|dil\s+dağılım\p{L}*|which\s+(?:programming\s+)?languages\s+(?:appear|are\s+used)|languages?\s+(?:are\s+used|appear)|hangi\s+(?:programlama\s+)?diller|personal\s+and\s+how\s+many\s+are\s+team|kişisel.*ekip|team\s+projects|ekip\s+proje\p{L}*|ortak\s+proje\p{L}*)(?![\p{L}\p{N}])/iu;

function matchesLabQuery(query: string): boolean {
  return (
    LAB_QUERY_PATTERN.test(query.toLocaleLowerCase("tr-TR")) ||
    LAB_QUERY_PATTERN.test(query.toLocaleLowerCase("en-US"))
  );
}

export function matchesActivityQuery(query: string): boolean {
  return (
    ACTIVITY_QUERY_PATTERN.test(query.toLocaleLowerCase("tr-TR")) ||
    ACTIVITY_QUERY_PATTERN.test(query.toLocaleLowerCase("en-US"))
  );
}

function extractProjectSlugFromSourceKey(sourceKey: string): string | null {
  if (!sourceKey.startsWith("project:")) return null;
  const parts = sourceKey.split(":");
  return parts[1] ?? null;
}

function toChunkFromDoc(doc: KnowledgeDocumentInput, score = 0.005): RetrievedChunk {
  const firstChunk = chunkDocumentText(doc.content)[0];
  return {
    sourceKey: doc.sourceKey,
    sourceTitle: doc.sourceTitle,
    sourceType: doc.sourceType,
    repository: doc.repository,
    filePath: doc.filePath,
    publicUrl: doc.publicUrl,
    content: firstChunk?.content ?? doc.content,
    score,
  };
}

/**
 * Applies multi-project coverage and per-repository diversity capping so
 * multi-project questions include every explicitly mentioned project while
 * keeping prompt context bounded (<= 10 chunks) with zero extra API calls.
 */
function applyMultiProjectDiversityAndCoverage(params: {
  candidates: readonly RetrievedChunk[];
  mentionedSlugs: readonly string[];
  allDocs: readonly KnowledgeDocumentInput[];
  limit: number;
  wantsLabDocs?: boolean;
  wantsActivityDoc?: boolean;
}): RetrievedChunk[] {
  const {
    candidates,
    mentionedSlugs,
    allDocs,
    limit,
    wantsLabDocs = false,
    wantsActivityDoc = false,
  } = params;
  const maxTotal = Math.min(10, Math.max(limit + 1, mentionedSlugs.length + 4));
  const selected: RetrievedChunk[] = [];
  const seenSourceKeys = new Set<string>();
  const repoCounts = new Map<string, number>();

  const pushChunk = (chunk: RetrievedChunk) => {
    if (seenSourceKeys.has(chunk.sourceKey) || selected.length >= maxTotal) {
      return;
    }
    seenSourceKeys.add(chunk.sourceKey);
    selected.push(chunk);
    const slug = extractProjectSlugFromSourceKey(chunk.sourceKey);
    if (slug) {
      repoCounts.set(slug, (repoCounts.get(slug) ?? 0) + 1);
    }
  };

  // 1. Guarantee metadata coverage for every explicitly mentioned project (up to 6)
  for (const slug of mentionedSlugs) {
    const metadataKey = `project:${slug}:metadata`;
    const fromCandidates =
      candidates.find((c) => c.sourceKey === metadataKey) ??
      candidates.find((c) => extractProjectSlugFromSourceKey(c.sourceKey) === slug);

    if (fromCandidates) {
      pushChunk(fromCandidates);
      continue;
    }

    const fromCatalog = allDocs.find((d) => d.sourceKey === metadataKey);
    if (fromCatalog) {
      pushChunk(toChunkFromDoc(fromCatalog, 0.99));
    }
  }

  // 1b. For single-project deep questions (e.g. ShoppingMallSimulator OOP), include README alongside metadata
  if (mentionedSlugs.length === 1) {
    const singleSlug = mentionedSlugs[0]!;
    const readmeKey = `project:${singleSlug}:readme`;
    if (!seenSourceKeys.has(readmeKey)) {
      const readmeCandidate = candidates.find((c) => c.sourceKey === readmeKey);
      if (readmeCandidate) {
        pushChunk(readmeCandidate);
      } else {
        const readmeDoc = allDocs.find((d) => d.sourceKey === readmeKey);
        if (readmeDoc) {
          pushChunk(toChunkFromDoc(readmeDoc, 0.95));
        }
      }
    }
  }

  // 2. Fill remaining budget from candidates with per-repo cap = 2 when diverse candidates exist
  const maxPerRepo = mentionedSlugs.length >= 2 ? 2 : 3;
  const deferred: RetrievedChunk[] = [];

  for (const candidate of candidates) {
    if (selected.length >= maxTotal) break;
    if (seenSourceKeys.has(candidate.sourceKey)) continue;

    const slug = extractProjectSlugFromSourceKey(candidate.sourceKey);
    if (slug && (repoCounts.get(slug) ?? 0) >= maxPerRepo) {
      deferred.push(candidate);
      continue;
    }
    pushChunk(candidate);
  }

  for (const candidate of deferred) {
    if (selected.length >= maxTotal) break;
    pushChunk(candidate);
  }

  // 3. Always anchor with verified owner public profile if room or if profile not present
  const hasProfile = selected.some((item) => item.sourceKey === "profile:public");
  if (!hasProfile) {
    const profileDoc = allDocs.find((d) => d.sourceKey === "profile:public");
    if (profileDoc) {
      if (selected.length >= maxTotal && selected.length > mentionedSlugs.length + 1) {
        selected.pop();
      }
      if (selected.length < maxTotal) {
        pushChunk(toChunkFromDoc(profileDoc, 0.005));
      }
    }
  }

  // 4. Prioritize verified Engineering Lab documents when query references demos/lab/adaptations
  // (Placed after profile anchor so lab docs are never evicted to make room for profile.)
  if (wantsLabDocs) {
    const labTargets =
      mentionedSlugs.length > 0
        ? allDocs.filter(
            (d) =>
              d.sourceKey.startsWith("lab:demo:") &&
              mentionedSlugs.includes(String(d.structuredMeta.projectSlug ?? ""))
          )
        : allDocs.filter((d) => d.sourceKey === "lab:overview");

    for (const doc of labTargets) {
      if (seenSourceKeys.has(doc.sourceKey)) continue;
      if (selected.length >= maxTotal) {
        // Evict the lowest-priority non-metadata, non-profile, non-lab chunk
        const evictIdx = selected.findLastIndex(
          (item) =>
            item.sourceKey !== "profile:public" &&
            !item.sourceKey.startsWith("lab:") &&
            !mentionedSlugs.includes(extractProjectSlugFromSourceKey(item.sourceKey) ?? "")
        );
        const fallbackIdx = selected.findLastIndex(
          (item) =>
            item.sourceKey !== "profile:public" &&
            !item.sourceKey.startsWith("lab:") &&
            !item.sourceKey.endsWith(":metadata")
        );
        const idxToDrop = evictIdx !== -1 ? evictIdx : fallbackIdx;
        if (idxToDrop !== -1) {
          seenSourceKeys.delete(selected[idxToDrop]!.sourceKey);
          selected.splice(idxToDrop, 1);
        } else {
          break;
        }
      }
      pushChunk(
        candidates.find((c) => c.sourceKey === doc.sourceKey) ??
          toChunkFromDoc(doc, 0.94)
      );
    }
  }

  // 5. Prioritize verified Engineering Activity summary when query asks about counts, languages, team vs owned, recent updates, or /activity
  if (wantsActivityDoc) {
    const activityDoc = allDocs.find((d) => d.sourceKey === "activity:github-summary");
    if (activityDoc && !seenSourceKeys.has(activityDoc.sourceKey)) {
      if (selected.length >= maxTotal) {
        const evictIdx = selected.findLastIndex(
          (item) =>
            item.sourceKey !== "profile:public" &&
            !item.sourceKey.startsWith("lab:") &&
            item.sourceKey !== "activity:github-summary"
        );
        if (evictIdx !== -1) {
          seenSourceKeys.delete(selected[evictIdx]!.sourceKey);
          selected.splice(evictIdx, 1);
        }
      }
      pushChunk(
        candidates.find((c) => c.sourceKey === activityDoc.sourceKey) ??
          toChunkFromDoc(activityDoc, 0.95)
      );
    }
  }

  return selected;
}

function scoreLocalChunk(
  queryTokens: string[],
  aliases: string[],
  doc: KnowledgeDocumentInput,
  content: string
): number {
  const haystack = `${doc.sourceTitle}\n${doc.sourceKey}\n${content}`.toLocaleLowerCase(
    "en-US"
  );
  let score = 0;

  for (const token of queryTokens) {
    if (haystack.includes(token)) {
      score += 2.5;
    }
    if (doc.sourceTitle.toLocaleLowerCase("en-US").includes(token)) {
      score += 3;
    }
  }

  for (const alias of aliases) {
    if (doc.sourceKey.toLocaleLowerCase("en-US").includes(alias)) {
      score += 8;
    } else if (haystack.includes(alias)) {
      score += 3.5;
    }
  }

  // Prioritize verified structured metadata, CV, & profile over raw source snippets on tie
  if (
    doc.sourceType === "repo_metadata" ||
    doc.sourceType === "profile" ||
    doc.sourceType === "cv"
  ) {
    score += 1.5;
  }

  return score;
}

function retrieveLocalLexical(
  query: string,
  limit: number,
  allDocs: readonly KnowledgeDocumentInput[],
  mentionedSlugs: readonly string[]
): RetrievedChunk[] {
  const queryTokens = tokenize(query);
  const aliases = getQueryAliases(query.toLocaleLowerCase("en-US"), mentionedSlugs);

  const scored: RetrievedChunk[] = [];
  for (const doc of allDocs) {
    const chunks = chunkDocumentText(doc.content);
    for (const chunk of chunks) {
      const score = scoreLocalChunk(queryTokens, aliases, doc, chunk.content);
      if (score > 0) {
        scored.push({
          sourceKey: doc.sourceKey,
          sourceTitle: doc.sourceTitle,
          sourceType: doc.sourceType,
          repository: doc.repository,
          filePath: doc.filePath,
          publicUrl: doc.publicUrl,
          content: chunk.content,
          score,
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);

  return applyMultiProjectDiversityAndCoverage({
    candidates: scored,
    mentionedSlugs,
    allDocs,
    limit,
    wantsLabDocs: LAB_QUERY_PATTERN.test(query),
  });
}

function deduplicateCitations(chunks: RetrievedChunk[]): SourceCitation[] {
  const seen = new Set<string>();
  const citations: SourceCitation[] = [];
  for (const chunk of chunks) {
    if (seen.has(chunk.publicUrl)) continue;
    seen.add(chunk.publicUrl);
    citations.push({
      sourceTitle: chunk.sourceTitle,
      sourceType: chunk.sourceType,
      repository: chunk.repository,
      filePath: chunk.filePath,
      publicUrl: chunk.publicUrl,
    });
  }
  return citations;
}

function formatContextBlock(chunks: RetrievedChunk[]): string {
  return chunks
    .map(
      (chunk, idx) =>
        `[Source ${idx + 1}] Title: ${chunk.sourceTitle}\nURL: ${chunk.publicUrl}\nType: ${chunk.sourceType}\nContent:\n${chunk.content}`
    )
    .join("\n\n---\n\n");
}

export async function retrieveGroundedContext(
  query: string,
  limit = 6,
  options?: { activeProjectSlug?: string; resolvedProjectSlugs?: readonly string[] }
): Promise<RagRetrievalResult> {
  const status = getAiConfigurationStatus();
  const allDocs = buildApprovedKnowledgeDocuments();
  const detectedSlugs = detectMentionedProjectSlugs(query);
  const combined = new Set<string>();
  if (options?.activeProjectSlug?.trim()) combined.add(options.activeProjectSlug.trim());
  for (const slug of options?.resolvedProjectSlugs ?? []) {
    if (slug.trim()) combined.add(slug.trim());
  }
  for (const slug of detectedSlugs) {
    combined.add(slug);
  }
  const mentionedSlugs = [...combined].slice(0, 6);
  const wantsLabDocs = matchesLabQuery(query);
  const wantsActivityDoc = matchesActivityQuery(query);

  if (status.supabaseConfigured && status.activeEmbeddingProvider) {
    try {
      const embedding = await generateEmbedding(query);
      const supabaseUrl = getSupabaseUrl();
      const supabaseKey = getSupabaseServerKey();
      if (embedding && supabaseKey && supabaseUrl) {
        const supabase = createClient(supabaseUrl, supabaseKey);

        const candidateCount = Math.max(limit * 2, 12);
        const { data, error } = await supabase.rpc("match_knowledge_hybrid", {
          query_embedding: embedding,
          query_text: query,
          match_count: candidateCount,
        });

        if (!error && Array.isArray(data) && data.length > 0) {
          const candidates: RetrievedChunk[] = data.map(
            (row: {
              source_key: string;
              source_title: string;
              source_type: RetrievedChunk["sourceType"];
              repository: string | null;
              file_path: string | null;
              public_url: string;
              content: string;
              combined_score: number;
            }) => ({
              sourceKey: row.source_key,
              sourceTitle: row.source_title,
              sourceType: row.source_type,
              repository: row.repository,
              filePath: row.file_path,
              publicUrl: row.public_url,
              content: row.content,
              score: row.combined_score,
            })
          );

          const chunks = applyMultiProjectDiversityAndCoverage({
            candidates,
            mentionedSlugs,
            allDocs,
            limit,
            wantsLabDocs,
            wantsActivityDoc,
          });

          return {
            mode: "supabase-hybrid",
            chunks,
            citations: deduplicateCitations(chunks),
            contextBlock: formatContextBlock(chunks),
          };
        }
      }
    } catch (error) {
      console.warn(
        "[rag] Supabase hybrid retrieval failed, falling back to local lexical:",
        error instanceof Error ? error.message : "unknown error"
      );
    }
  }

  const localChunks = retrieveLocalLexical(query, limit, allDocs, mentionedSlugs);
  const localFinal =
    wantsLabDocs || wantsActivityDoc
      ? applyMultiProjectDiversityAndCoverage({
          candidates: localChunks,
          mentionedSlugs,
          allDocs,
          limit,
          wantsLabDocs,
          wantsActivityDoc,
        })
      : localChunks;
  return {
    mode: "local-lexical",
    chunks: localFinal,
    citations: deduplicateCitations(localFinal),
    contextBlock: formatContextBlock(localFinal),
  };
}
