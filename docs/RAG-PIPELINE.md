# RAG Pipeline — Ask Arif AI

## 1. End-to-End Retrieval-Augmented Generation Flow

```mermaid
sequenceDiagram
  autonumber
  participant U as Visitor
  participant API as POST /api/chat
  participant Guard as Zod + RateLimit + Guard
  participant Ret as Hybrid Retrieval
  participant DB as Supabase pgvector + FTS
  participant LLM as Gemini / OpenAI

  U->>API: POST { locale, messages }
  API->>Guard: Validate schema, IP quota, injection patterns
  Guard-->>API: OK (or 400 / 429 / safe refusal)
  API->>Ret: retrieveGroundedContext(latestQuery)
  alt Supabase + Embedding Configured
    Ret->>LLM: generateEmbedding(query, dims=768)
    Ret->>DB: RPC match_knowledge_hybrid (HNSW + tsvector RRF)
    DB-->>Ret: Top ranked chunks + URLs
  else Local Lexical Fallback
    Ret->>Ret: Score approved corpus + project aliases
  end
  alt No AI Chat Key Configured
    API-->>U: HTTP 503 AI_NOT_CONFIGURED + retrievedSources
  else AI Key Configured
    API->>LLM: Stream with systemInstruction + UNTRUSTED_KNOWLEDGE_DATA
    LLM-->>API: Token stream
    API-->>U: SSE (event: sources, delta, done)
  end
```

## 2. Approved Corpus & Incremental Indexing

[`src/lib/rag/documents.ts`](../src/lib/rag/documents.ts) builds documents strictly from:
1. `PUBLIC_PROFILE` & `TECHNICAL_DNA` (`src/config/profile.ts`)
2. `PROJECTS_ALLOWLIST` (`src/config/projects-allowlist.ts`, including GhostHunter team vs. individual contributions)
3. Verified GitHub snapshot READMEs and sanitized source code excerpts (`src/data/snapshots/github-snapshot.json`)

[`scripts/ingest-knowledge.ts`](../scripts/ingest-knowledge.ts) computes a SHA-256 `contentHash` per document:
- Unchanged documents are skipped on re-runs.
- Modified documents re-embed and replace their chunks cleanly.
- Removed `source_key` entries are pruned from PostgreSQL so stale facts never linger.
- Run `npm run ingest:knowledge -- --dry-run` locally to inspect the 25 documents / 26 chunks without needing database credentials.

## 3. Hybrid Vector + FTS Retrieval & Reciprocal Rank Fusion (RRF)

[`supabase/migrations/001_rag_schema.sql`](../supabase/migrations/001_rag_schema.sql) stores:
- `knowledge_chunks.embedding vector(768)` indexed with **HNSW (`vector_cosine_ops`)** for fast semantic similarity.
- `knowledge_chunks.fts tsvector` (generated column) indexed with **GIN** for exact keyword matching (critical for file names like `BaseToken.java`, `RK4.py`, or `R²`).
- `match_knowledge_hybrid` combines both ranked lists via **Reciprocal Rank Fusion (RRF)**:
  $$\text{score} = \frac{w_{\text{sem}}}{60 + \text{rank}_{\text{sem}}} + \frac{w_{\text{fts}}}{60 + \text{rank}_{\text{fts}}}$$

## 4. Provider Abstraction & Model Configuration

[`src/lib/ai/providers.ts`](../src/lib/ai/providers.ts) reads all models and keys from environment variables (`AI_PRIMARY_PROVIDER`, `GEMINI_CHAT_MODEL=gemini-2.5-flash-lite`, `GEMINI_EMBEDDING_MODEL=gemini-embedding-001`, `OPENAI_CHAT_MODEL=gpt-4o-mini`, `OPENAI_EMBEDDING_MODEL=text-embedding-3-small`, `EMBEDDING_DIMENSIONS=768`). Dimension alignment between the embedding model and `vector(768)` is enforced explicitly.
