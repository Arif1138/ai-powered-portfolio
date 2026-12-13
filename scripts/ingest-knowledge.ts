import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  generateEmbedding,
  getAiConfigurationStatus,
  getSupabaseServerKey,
  getSupabaseUrl,
} from "../src/lib/ai/providers";
import { chunkDocumentText } from "../src/lib/rag/chunker";
import {
  buildApprovedKnowledgeDocuments,
  planIncrementalIngestion,
} from "../src/lib/rag/documents";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateEmbeddingWithRetry(
  text: string,
  maxAttempts = 3
): Promise<number[] | null> {
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const embedding = await generateEmbedding(text);
      if (embedding && embedding.length > 0) {
        return embedding;
      }
      lastError = new Error("Empty embedding returned");
    } catch (error) {
      lastError = error;
    }

    if (attempt < maxAttempts) {
      const delayMs = 1000 * attempt;
      console.warn(
        `[ingest-knowledge] Embedding attempt ${attempt}/${maxAttempts} failed; retrying in ${delayMs}ms...`
      );
      await sleep(delayMs);
    }
  }
  if (lastError) {
    throw lastError;
  }
  return null;
}

function loadLocalEnv() {
  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envLocalPath);
  }
}

async function main() {
  loadLocalEnv();
  const dryRun = process.argv.includes("--dry-run");
  const docs = buildApprovedKnowledgeDocuments();
  const chunkedDocs = docs.map((doc) => ({
    doc,
    chunks: chunkDocumentText(doc.content),
  }));

  const totalChunks = chunkedDocs.reduce(
    (sum, item) => sum + item.chunks.length,
    0
  );

  console.log(
    `[ingest-knowledge] Prepared ${docs.length} approved documents and ${totalChunks} chunks.`
  );

  if (dryRun) {
    for (const { doc, chunks } of chunkedDocs) {
      console.log(
        `  - ${doc.sourceKey} (${doc.sourceType}): ${chunks.length} chunk(s), hash=${doc.contentHash.slice(0, 12)}`
      );
    }
    return;
  }

  const aiStatus = getAiConfigurationStatus();
  const supabaseUrl = getSupabaseUrl();
  const supabaseKey = getSupabaseServerKey();
  if (
    !aiStatus.supabaseConfigured ||
    !supabaseKey ||
    !supabaseUrl ||
    !aiStatus.activeEmbeddingProvider
  ) {
    console.error(
      "[ingest-knowledge] Missing SUPABASE_URL, SUPABASE_SECRET_KEY (sb_secret_...) / SUPABASE_SERVICE_ROLE_KEY, or AI embedding API key. Run with --dry-run to inspect local corpus."
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // Fetch existing documents for incremental hash comparison & stale pruning
  const { data: existingRows, error: selectErr } = await supabase
    .from("knowledge_documents")
    .select("id, source_key, content_hash");

  if (selectErr) {
    throw selectErr;
  }

  const existingHashes = new Map<string, string>();
  for (const row of existingRows ?? []) {
    existingHashes.set(row.source_key, row.content_hash);
  }

  const plan = planIncrementalIngestion(existingHashes, docs);
  const { staleKeys, unchangedKeys, docsToUpsert } = plan;
  const upsertKeys = new Set(docsToUpsert.map((d) => d.sourceKey));

  if (staleKeys.length > 0) {
    const { error: deleteErr } = await supabase
      .from("knowledge_documents")
      .delete()
      .in("source_key", staleKeys);
    if (deleteErr) throw deleteErr;
    console.log(`[ingest-knowledge] Pruned ${staleKeys.length} stale documents.`);
  }

  let reindexedCount = 0;
  const skippedCount = unchangedKeys.length;

  for (const { doc, chunks } of chunkedDocs) {
    if (!upsertKeys.has(doc.sourceKey)) {
      continue;
    }

    const { data: upsertedDoc, error: upsertErr } = await supabase
      .from("knowledge_documents")
      .upsert(
        {
          source_key: doc.sourceKey,
          source_title: doc.sourceTitle,
          source_type: doc.sourceType,
          repository: doc.repository,
          file_path: doc.filePath,
          commit_sha: doc.commitSha,
          public_url: doc.publicUrl,
          content_hash: doc.contentHash,
          structured_meta: doc.structuredMeta,
          last_indexed_at: new Date().toISOString(),
        },
        { onConflict: "source_key" }
      )
      .select("id")
      .single();

    if (upsertErr || !upsertedDoc) {
      throw upsertErr ?? new Error(`Failed upserting ${doc.sourceKey}`);
    }

    const { error: clearChunksErr } = await supabase
      .from("knowledge_chunks")
      .delete()
      .eq("document_id", upsertedDoc.id);
    if (clearChunksErr) throw clearChunksErr;

    const rowsToInsert = [];
    for (const chunk of chunks) {
      const embedding = await generateEmbeddingWithRetry(chunk.content);
      if (!embedding) {
        throw new Error(`Embedding generation failed for ${doc.sourceKey}`);
      }
      rowsToInsert.push({
        document_id: upsertedDoc.id,
        chunk_index: chunk.chunkIndex,
        content: chunk.content,
        token_count: chunk.tokenCount,
        embedding,
      });
    }

    const { error: insertChunksErr } = await supabase
      .from("knowledge_chunks")
      .insert(rowsToInsert);
    if (insertChunksErr) throw insertChunksErr;

    reindexedCount += 1;
  }

  console.log(
    `[ingest-knowledge] Complete: totalDocs=${docs.length}, reindexed=${reindexedCount}, unchanged=${skippedCount}, pruned=${staleKeys.length}.`
  );
}

main().catch((error) => {
  console.error("[ingest-knowledge] Fatal error:", error);
  process.exit(1);
});
