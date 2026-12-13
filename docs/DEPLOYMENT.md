# Deployment & External Service Setup Guide

## 1. Environment Variables

Copy `.env.example` to `.env.local` locally or configure the same keys in **Vercel → Project Settings → Environment Variables** (Server-only secrets must NOT use the `NEXT_PUBLIC_` prefix):

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `AI_PRIMARY_PROVIDER` | Optional (`gemini`) | `gemini` or `openai` |
| `GEMINI_API_KEY` | **Required (for live AI)** | Google AI Studio / Gemini API key |
| `GEMINI_CHAT_MODEL` | **Recommended** | Defaults to `gemini-3.5-flash-lite` |
| `GEMINI_EMBEDDING_MODEL` | Optional | Defaults to `gemini-embedding-001` |
| `OPENAI_API_KEY` | Optional fallback | OpenAI API key |
| `OPENAI_CHAT_MODEL` | Optional | Defaults to `gpt-4o-mini` |
| `OPENAI_EMBEDDING_MODEL` | Optional | Defaults to `text-embedding-3-small` |
| `EMBEDDING_DIMENSIONS` | Optional (`768`) | Must match `vector(768)` in SQL schema |
| `AI_RATE_LIMIT_PER_MIN` | **Recommended (`10`)** | Per-IP atomic chat requests per minute |
| `AI_DAILY_QUOTA` | **Required (`200`)** | Global shared atomic daily chat cap across all serverless instances |
| `SUPABASE_URL` | **Required in Production** | Base Supabase project URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_SECRET_KEY` | **Required in Production** | Supabase `sb_secret_...` server secret key (fail-closed `503 QUOTA_SERVICE_UNAVAILABLE` if unset/unreachable in production) |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional (legacy) | Legacy Supabase `service_role` JWT key (supported fallback if `SUPABASE_SECRET_KEY` is unset) |
| `GITHUB_TOKEN` | Optional | Higher rate limit (5,000 req/hr) for `sync:github` |
| `RESEND_API_KEY` | Optional (for `/contact`) | Resend server-side email API key |
| `CONTACT_FROM_EMAIL` | Optional (for `/contact`) | `onboarding@resend.dev` for sandbox testing, or verified domain sender for production |
| `CONTACT_TO_EMAIL` | Optional (for `/contact`) | Owner inbox (`ariferdemtasgin@gmail.com`) receiving contact messages |
| `CONTACT_RATE_LIMIT_PER_HOUR` | Optional (`3`) | Max contact submissions per IP per hour (atomic Supabase limit) |
| `CONTACT_DAILY_QUOTA` | Optional (`20`) | Global daily contact submission quota (atomic Supabase limit) |
| `NEXT_PUBLIC_SITE_URL` | **Recommended** | Canonical production URL (`https://your-domain.vercel.app`) for `sitemap.xml`, `robots.txt`, and OG |
| `SUPABASE_PUBLISHABLE_KEY` | Local audit only | Optional local `.env.local` key for `npm run verify:supabase-security` (do NOT add to Vercel) |

## 2. Supabase `pgvector` & Atomic Rate-Limit Setup

1. Create a Supabase project (Free Tier: `500 MB` DB, `5 GB` egress).
2. Open **SQL Editor** and execute the migrations in order:
   - [`supabase/migrations/001_rag_schema.sql`](../supabase/migrations/001_rag_schema.sql) — creates `knowledge_documents`, `knowledge_chunks`, HNSW/GIN indexes, `match_knowledge_hybrid`, enables RLS, and revokes all table + RPC privileges from `public`, `anon`, and `authenticated`.
   - [`supabase/migrations/002_rate_limit_quota.sql`](../supabase/migrations/002_rate_limit_quota.sql) — creates `api_rate_limit_counters` and atomic `consume_api_rate_limit` (using `FOR UPDATE` deterministic row locking and SHA-256 client hashes so rate limits and daily quotas are shared across all Vercel serverless instances), with all `public`/`anon`/`authenticated` access revoked.
   - [`supabase/migrations/003_contact_hourly_rate_limit.sql`](../supabase/migrations/003_contact_hourly_rate_limit.sql) — adds dedicated atomic hourly (`3/hr/IP`) and daily (`20/day`) RPC `consume_contact_rate_limit` on `api_rate_limit_counters` (`service_role` only).
3. **Resend Contact Setup Notes (Free Tier & Domain Verification):**
   - **Initial Sandbox Testing:** Resend's Free Tier supports `CONTACT_FROM_EMAIL=onboarding@resend.dev` without purchasing a domain, allowing delivery **only to the Resend account owner's verified email address** (`CONTACT_TO_EMAIL`).
   - **Unrestricted Production Sending:** To use a custom sender address and deliver reliably to any inbox without sandbox restrictions, add and verify a custom domain (SPF & DKIM DNS records) in Resend Dashboard and set `CONTACT_FROM_EMAIL="BEYOND THE CODE <contact@yourdomain.com>"`.
3. Populate embeddings locally (or after profile/project changes) with `.env.local` configured:
   ```bash
   npm run sync:github
   npm run ingest:knowledge
   ```
4. **Inactivity Note:** Supabase Free Tier pauses after 7 days of inactivity; `.github/workflows/sync-github.yml` runs weekly, and Vercel cron or manual visits keep the database active.

## 3. Vercel Production Deployment (Step-by-Step Checklist)

1. **Import Repository:** Go to Vercel Dashboard → *Add New… → Project* → import `Arif1138/ai-powered-portfolio` on the **Hobby Plan** (`$0/mo`, `100 GB` bandwidth).
2. **Framework & Build:** Leave Next.js defaults (`npm run build`, output `.next`). Confirm Node.js runtime `22.x`.
3. **Environment Variables (Production & Preview as needed):**
   - `AI_PRIMARY_PROVIDER=gemini`
   - `GEMINI_API_KEY=<your Google AI Studio key>`
   - `GEMINI_CHAT_MODEL=gemini-3.5-flash-lite`
   - `GEMINI_EMBEDDING_MODEL=gemini-embedding-001`
   - `EMBEDDING_DIMENSIONS=768`
   - `AI_RATE_LIMIT_PER_MIN=10`
   - `AI_DAILY_QUOTA=200`
   - `SUPABASE_URL=https://<your-project-ref>.supabase.co`
   - `SUPABASE_SECRET_KEY=sb_secret_<your-secret-key>`
   - `NEXT_PUBLIC_SITE_URL=https://<your-vercel-domain>` (update if attaching a custom domain)
   - *(Optional for contact form)* `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`
4. **Never add** `.env.local` or `NEXT_PUBLIC_` prefixes to `GEMINI_API_KEY` or `SUPABASE_SECRET_KEY`.
5. **Deploy & Post-Deploy Verification Checklist:**
   - `GET https://<domain>/api/health` → verify `ok: true`, `ai.configured: true`, `ai.supabaseConfigured: true`, `distributedRateLimitConfigured: true`, and `chatModel: "gemini-3.5-flash-lite"`.
   - Security Headers check (`curl -I https://<domain>/`) → verify `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
   - Bilingual Live RAG check on `/assistant` and `/tr/assistant` → ask `"Was GhostHunter written in C?"` and `"Arif hangi programlama dillerini biliyor?"`, confirming real streamed answers and clickable citations.
   - Rate Limit verification → burst >10 `/api/chat` requests in 60s and confirm `HTTP 429` + `Retry-After` is enforced consistently across serverless invocations.
   - Verify `/sitemap.xml`, `/robots.txt`, `/recruiter`, `/projects/ghost-hunter`, and `/contact` return `200`.

## 4. Automated Daily GitHub Discovery & GitHub Actions Secrets

[`.github/workflows/sync-github.yml`](../.github/workflows/sync-github.yml) runs automatically every day at `04:00 UTC` (and on manual `workflow_dispatch`). It executes `npm run sync:github`, which:

- Refreshes all manually curated projects in `PROJECTS_ALLOWLIST` (`Featured Projects` and curated case studies remain intact).
- Discovers public repositories under `Arif1138` plus any collaborative external repositories listed in `PROJECT_DISCOVERY_CONFIG.manualIncludeRepos` (`src/config/projects-allowlist.ts`).
- Excludes private repos, forks, empty repos (`size === 0` or empty tree), compiled-only repos (e.g., `.class`-only artifacts), and entries in `PROJECT_DISCOVERY_CONFIG.manualExcludeRepos`.
- Detects newly added, updated, renamed (by stable numeric `repoId`), and deleted repositories without creating no-op commits when snapshot content is unchanged.
- Runs `npm run ingest:knowledge` incrementally on **every run** (even if the snapshot file did not change on that run), ensuring any previously interrupted or failed RAG sync recovers automatically while issuing **zero embedding API calls** whenever Supabase SHA-256 `content_hash` values already match, and pruning stale/deleted keys from Supabase.
- Commits `src/data/snapshots/github-snapshot.json` only when changed (under least-privilege `permissions: contents: write`), which triggers Vercel's Git integration, and optionally invokes `VERCEL_DEPLOY_HOOK_URL` (free on Vercel Hobby) so bot-authored commits reliably deploy without requiring a paid Vercel team seat or exposing a personal email in bot commits.

Configure these **GitHub Actions Secrets** under **GitHub Repository → Settings → Secrets and variables → Actions → New repository secret**:

| Secret Name | Required? | Description |
| :--- | :--- | :--- |
| `SUPABASE_URL` | **Required for RAG sync** | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_SECRET_KEY` | **Required for RAG sync** | Supabase `sb_secret_...` key (or legacy `SUPABASE_SERVICE_ROLE_KEY`) |
| `GEMINI_API_KEY` | **Required for RAG sync** | Google AI Studio / Gemini API key for `gemini-embedding-001` |
| `VERCEL_DEPLOY_HOOK_URL` | Optional (Recommended free safeguard) | Vercel **Project Settings → Git → Deploy Hooks** URL targeting `main`, used when `github-actions[bot]` commits are skipped by Hobby Git author rules |
| `OPENAI_API_KEY` | Optional | Fallback OpenAI key if switching primary embeddings |
| `AI_PRIMARY_PROVIDER` | Optional | Defaults to `gemini` |
| `GEMINI_EMBEDDING_MODEL` | Optional | Defaults to `gemini-embedding-001` |

*(Note: `GITHUB_TOKEN` is provided automatically by GitHub Actions — do not create a manual `GITHUB_TOKEN` secret.)*

## 5. Cost Control & Monitoring

- Keep `AI_RATE_LIMIT_PER_MIN` and `AI_DAILY_QUOTA` active, and configure hard spending caps / budget alerts in Google AI Studio / OpenAI billing dashboards.
- Production `/api/chat` enforces **fail-closed** quota protection (`503 QUOTA_SERVICE_UNAVAILABLE`) whenever `SUPABASE_URL`/`SUPABASE_SECRET_KEY` or `consume_api_rate_limit` is unavailable, so cold starts or transient database outages never permit unthrottled AI consumption.
- Monitor Vercel Function Logs for HTTP `429` or `503` spikes (error logs never print visitor prompts, raw IPs, or secret keys).
- **Disclaimer:** External free tiers (Vercel Hobby, Supabase Free, Gemini AI Studio Free Tier) are subject to provider quota changes and are never guaranteed to remain free indefinitely.
