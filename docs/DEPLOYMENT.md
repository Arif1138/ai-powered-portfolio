# Deployment & External Service Setup Guide

## 1. Environment Variables

Copy `.env.example` to `.env.local` locally or configure the same keys in **Vercel → Project Settings → Environment Variables**:

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `AI_PRIMARY_PROVIDER` | Optional (`gemini`) | `gemini` or `openai` |
| `GEMINI_API_KEY` | For live AI | Google AI Studio / Gemini API key |
| `GEMINI_CHAT_MODEL` | Optional | Defaults to `gemini-2.5-flash-lite` |
| `GEMINI_EMBEDDING_MODEL` | Optional | Defaults to `gemini-embedding-001` |
| `OPENAI_API_KEY` | Optional fallback | OpenAI API key |
| `OPENAI_CHAT_MODEL` | Optional | Defaults to `gpt-4o-mini` |
| `OPENAI_EMBEDDING_MODEL` | Optional | Defaults to `text-embedding-3-small` |
| `EMBEDDING_DIMENSIONS` | Optional (`768`) | Must match `vector(768)` in SQL schema |
| `AI_RATE_LIMIT_PER_MIN` | Optional (`10`) | Per-IP chat requests per minute |
| `AI_DAILY_QUOTA` | Optional (`200`) | Global daily chat cap |
| `SUPABASE_URL` | Optional (for pgvector) | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Optional (for pgvector) | Supabase new `sb_secret_...` server secret key (preferred) |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional (legacy) | Legacy Supabase `service_role` JWT key (supported fallback) |
| `GITHUB_TOKEN` | Optional | Higher rate limit (5,000 req/hr) for `sync:github` |
| `RESEND_API_KEY` | Optional (for `/contact`) | Resend email API key |
| `CONTACT_FROM_EMAIL` | Optional | Verified sender address in Resend |
| `CONTACT_TO_EMAIL` | Optional | Owner inbox receiving contact messages |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical production URL (for `sitemap.xml`, `robots.txt`, OG) |

## 2. Supabase `pgvector` Setup

1. Create a Supabase project (Free Tier: `500 MB` DB, `5 GB` egress).
2. Open **SQL Editor** and execute [`supabase/migrations/001_rag_schema.sql`](../supabase/migrations/001_rag_schema.sql).
3. Run locally with `.env.local` populated:
   ```bash
   npm run sync:github
   npm run ingest:knowledge
   ```
4. **Inactivity Note:** Supabase Free Tier pauses after 7 days of inactivity; `.github/workflows/sync-github.yml` runs weekly, or you can add a scheduled knowledge refresh.

## 3. Vercel Production Deployment

1. Import `Arif1138/ai-powered-portfolio` into Vercel (Hobby Plan: `$0/mo`, `100 GB` bandwidth).
2. Set `NEXT_PUBLIC_SITE_URL` and your chosen AI/Supabase/Resend keys in Vercel Environment Variables.
3. Deploy from `main`. CI checks run automatically via `.github/workflows/ci.yml`.
4. Verify `/api/health` returns `ok: true` and `ai.configured: true` once keys are added.

## 4. Cost Control & Monitoring

- Keep `AI_RATE_LIMIT_PER_MIN` and `AI_DAILY_QUOTA` active, and configure hard spending caps in Google AI Studio / OpenAI billing dashboards.
- Monitor Vercel Function Logs for HTTP `429` or `503` spikes without logging private prompt contents.
- **Disclaimer:** External free tiers (Vercel Hobby, Supabase Free, Gemini AI Studio Free Tier) are subject to provider quota changes and are never guaranteed to remain free indefinitely.
