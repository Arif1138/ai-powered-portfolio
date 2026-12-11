import type { KnowledgeChunkInput } from "./types";

export interface ChunkOptions {
  maxTokens?: number;
  overlapTokens?: number;
}

export function estimateTokenCount(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words * 1.3));
}

/**
 * Splits markdown or source-text documents into bounded chunks along paragraph
 * and heading boundaries with configurable token overlap.
 */
export function chunkDocumentText(
  text: string,
  options: ChunkOptions = {}
): KnowledgeChunkInput[] {
  const maxTokens = options.maxTokens ?? 480;
  const overlapTokens = Math.min(options.overlapTokens ?? 60, Math.floor(maxTokens / 2));

  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const blocks = normalized
    .split(/\n{2,}|(?=^#{1,3}\s)/m)
    .map((b) => b.trim())
    .filter(Boolean);

  const chunks: KnowledgeChunkInput[] = [];
  let currentBlocks: string[] = [];
  let currentTokens = 0;

  const flush = () => {
    if (currentBlocks.length === 0) return;
    const joined = currentBlocks.join("\n\n").trim();
    chunks.push({
      chunkIndex: chunks.length,
      content: joined,
      tokenCount: estimateTokenCount(joined),
    });

    if (overlapTokens > 0) {
      const kept: string[] = [];
      let keptTokens = 0;
      for (let i = currentBlocks.length - 1; i >= 0; i -= 1) {
        const block = currentBlocks[i]!;
        const t = estimateTokenCount(block);
        if (keptTokens + t > overlapTokens && kept.length > 0) break;
        kept.unshift(block);
        keptTokens += t;
      }
      currentBlocks = kept;
      currentTokens = keptTokens;
    } else {
      currentBlocks = [];
      currentTokens = 0;
    }
  };

  for (const block of blocks) {
    const blockTokens = estimateTokenCount(block);
    if (blockTokens > maxTokens) {
      // Split oversized single block by lines
      const lines = block.split("\n");
      for (const line of lines) {
        const lineTokens = estimateTokenCount(line);
        if (currentTokens + lineTokens > maxTokens && currentBlocks.length > 0) {
          flush();
        }
        currentBlocks.push(line);
        currentTokens += lineTokens;
      }
      continue;
    }

    if (currentTokens + blockTokens > maxTokens && currentBlocks.length > 0) {
      flush();
    }
    currentBlocks.push(block);
    currentTokens += blockTokens;
  }

  if (currentBlocks.length > 0) {
    const joined = currentBlocks.join("\n\n").trim();
    const last = chunks[chunks.length - 1];
    if (!last || last.content !== joined) {
      chunks.push({
        chunkIndex: chunks.length,
        content: joined,
        tokenCount: estimateTokenCount(joined),
      });
    }
  }

  return chunks;
}
