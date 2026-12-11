import { createClient } from "@supabase/supabase-js";
import {
  generateEmbedding,
  getAiConfigurationStatus,
  getSupabaseServerKey,
  getSupabaseUrl,
} from "../ai/providers";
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

function getQueryAliases(normalizedQuery: string): string[] {
  const aliases: string[] = [];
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
    /language|dil|program|know|biliyor|marmara|university|üniversite|intern|staj|contact|iletişim|recruiter|özet|background|education|eğitim|english|ingilizce|cv|resume|özgeçmiş/i.test(
      normalizedQuery
    )
  ) {
    aliases.push("profile:public", "marmara", "internship", "c", "java", "python");
  }
  return aliases;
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

  // Prioritize verified structured metadata & profile over raw source snippets on tie
  if (doc.sourceType === "repo_metadata" || doc.sourceType === "profile") {
    score += 1.5;
  }

  return score;
}

function retrieveLocalLexical(query: string, limit: number): RetrievedChunk[] {
  const docs = buildApprovedKnowledgeDocuments();
  const queryTokens = tokenize(query);
  const aliases = getQueryAliases(query.toLocaleLowerCase("en-US"));

  const scored: RetrievedChunk[] = [];
  for (const doc of docs) {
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

  // Always include the verified public profile if score list is short or general
  const top = scored.slice(0, limit);
  const hasProfile = top.some((item) => item.sourceKey === "profile:public");
  if (!hasProfile) {
    const profileDoc = docs.find((d) => d.sourceKey === "profile:public");
    if (profileDoc) {
      top.push({
        sourceKey: profileDoc.sourceKey,
        sourceTitle: profileDoc.sourceTitle,
        sourceType: profileDoc.sourceType,
        repository: profileDoc.repository,
        filePath: profileDoc.filePath,
        publicUrl: profileDoc.publicUrl,
        content: profileDoc.content,
        score: 1,
      });
    }
  }

  return top;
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
  limit = 6
): Promise<RagRetrievalResult> {
  const status = getAiConfigurationStatus();

  if (status.supabaseConfigured && status.activeEmbeddingProvider) {
    try {
      const embedding = await generateEmbedding(query);
      const supabaseUrl = getSupabaseUrl();
      const supabaseKey = getSupabaseServerKey();
      if (embedding && supabaseKey && supabaseUrl) {
        const supabase = createClient(supabaseUrl, supabaseKey);

        const { data, error } = await supabase.rpc("match_knowledge_hybrid", {
          query_embedding: embedding,
          query_text: query,
          match_count: limit,
        });

        if (!error && Array.isArray(data) && data.length > 0) {
          const chunks: RetrievedChunk[] = data.map(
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

          // Always anchor meta/out-of-scope queries with verified owner public profile
          const hasProfile = chunks.some((item) => item.sourceKey === "profile:public");
          if (!hasProfile) {
            const profileDoc = buildApprovedKnowledgeDocuments().find(
              (d) => d.sourceKey === "profile:public"
            );
            if (profileDoc) {
              chunks.push({
                sourceKey: profileDoc.sourceKey,
                sourceTitle: profileDoc.sourceTitle,
                sourceType: profileDoc.sourceType,
                repository: profileDoc.repository,
                filePath: profileDoc.filePath,
                publicUrl: profileDoc.publicUrl,
                content: profileDoc.content,
                score: 0.005,
              });
            }
          }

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

  const localChunks = retrieveLocalLexical(query, limit);
  return {
    mode: "local-lexical",
    chunks: localChunks,
    citations: deduplicateCitations(localChunks),
    contextBlock: formatContextBlock(localChunks),
  };
}
