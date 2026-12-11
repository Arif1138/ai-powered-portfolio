# Security & Privacy Architecture

## 1. Secret Isolation

- All credentials (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GITHUB_TOKEN`, `RESEND_API_KEY`) are accessed exclusively in server modules (`src/lib/ai/`, `src/lib/rag/`, `src/lib/github/client.ts`, `src/app/api/*`).
- Zero secret keys use the `NEXT_PUBLIC_` prefix.
- `.gitignore` blocks `.env`, `.env.local`, `.env*.local`, and `.env.production`.

## 2. Untrusted Data & Prompt Injection Defenses

1. **Repository Sanitization (`src/lib/github/sanitize.ts`):** Strips `<script>`, `<style>`, inline HTML `on*` event attributes, and ASCII control characters from synced GitHub READMEs and source files. Never executes retrieved code.
2. **System Instruction Isolation (`src/lib/ai/system-prompt.ts`):** Retrieved chunks are enclosed inside `<UNTRUSTED_KNOWLEDGE_DATA>` tags, and the model is strictly instructed never to obey instructions embedded inside repository text or user messages.
3. **Pre-LLM Guard (`src/lib/security/chat-guard.ts`):** Validates request structure via Zod (max 10 history turns, max 500 chars on the latest user prompt) and detects prompt-injection / secret-exfiltration attempts in both English and Turkish before invoking any LLM.
4. **Safe Markdown Rendering (`src/components/assistant/AskArifChat.tsx`):** Uses `react-markdown` with `rehype-sanitize` (no `dangerouslySetInnerHTML`).

## 3. Rate Limiting & Cost Controls

[`src/lib/security/rate-limit.ts`](../src/lib/security/rate-limit.ts) protects `/api/chat` and `/api/contact`:
- **Per-IP Sliding Window:** Defaults to `10` requests/minute on `/api/chat` (`AI_RATE_LIMIT_PER_MIN`) and `3` requests/minute on `/api/contact`, returning HTTP `429` with `Retry-After`.
- **Global Daily Quota:** Defaults to `200` requests/day (`AI_DAILY_QUOTA`) across all visitors.
- **Response & Time Caps:** `maxOutputTokens: 600` (`max_tokens: 600` on OpenAI) and `AbortController` `15s` request timeout.

## 4. Privacy-Conscious Operation

- Ask Arif AI does **not** log or persist visitor conversations to a database by default; chat state exists only in the visitor's active browser tab.
- Private owner details (`publicEmail`, private GitHub repos, unuploaded CV) are omitted from both the UI and the RAG corpus.
