export type KnowledgeSourceType =
  | "profile"
  | "cv"
  | "repo_metadata"
  | "readme"
  | "source_code";

export interface KnowledgeDocumentInput {
  sourceKey: string;
  sourceTitle: string;
  sourceType: KnowledgeSourceType;
  repository: string | null;
  filePath: string | null;
  commitSha: string | null;
  publicUrl: string;
  content: string;
  contentHash: string;
  structuredMeta: Record<string, unknown>;
}

export interface KnowledgeChunkInput {
  chunkIndex: number;
  content: string;
  tokenCount: number;
}

export interface SourceCitation {
  sourceTitle: string;
  sourceType: KnowledgeSourceType;
  repository: string | null;
  filePath: string | null;
  publicUrl: string;
}

export interface RetrievedChunk extends SourceCitation {
  sourceKey: string;
  content: string;
  score: number;
}

export interface RagRetrievalResult {
  mode: "supabase-hybrid" | "local-lexical";
  chunks: RetrievedChunk[];
  citations: SourceCitation[];
  contextBlock: string;
}
