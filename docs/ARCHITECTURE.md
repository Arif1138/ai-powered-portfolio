# Architecture Guide — BEYOND THE CODE

## 1. Architectural Overview

**BEYOND THE CODE** uses a modular **Next.js 15 App Router** architecture with strict separation between static/server-rendered portfolio content, client-side GSAP choreography, GitHub snapshot synchronization, and server-side RAG inference.

```mermaid
flowchart LR
  Visitor["Visitor Browser"] --> MW["Next.js Middleware (i18n Rewrite)"]
  MW --> Pages["App Router RSC Pages (/en, /tr)"]
  Pages --> Config["src/config/ (profile.ts, projects-allowlist.ts)"]
  Pages --> Snap["src/data/snapshots/github-snapshot.json"]
  Pages --> Motion["Client Motion Layer (GSAP + useGSAP)"]
  Visitor --> ChatUI["AskArifChat / FloatingWidget"]
  ChatUI --> ChatAPI["POST /api/chat (Zod + RateLimit + Guard)"]
  ChatAPI --> Rag["Hybrid RAG Retrieval"]
  Rag --> Supa["Supabase PostgreSQL + pgvector"]
  Rag --> Local["Verified Lexical Fallback"]
  ChatAPI --> LLM["Gemini API (Primary) / OpenAI (Fallback)"]
  GHActions["GitHub Actions Weekly Cron"] --> SyncScript["scripts/sync-github.ts"]
  SyncScript --> GHApi["GitHub REST + Raw Content"]
  SyncScript --> Snap
```

## 2. Routing & Internationalization Middleware

- Default locale `en` is served **without** a `/en` prefix (`/`), while Turkish is served under `/tr/...`.
- [`src/middleware.ts`](../src/middleware.ts) bypasses `/_next`, `/api`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml`, and static file extensions, serves `/tr/...` or `/en/...` directly, and internally rewrites prefix-free paths (like `/projects`) to `/en/projects`.
- **Key Lesson Learned (Bug Fixed During QA):** Earlier middleware issued a `307` redirect from `/en` back to `/`. Because Next.js 15.5 re-evaluated middleware on internal rewrites, `/` → rewrite `/en` → redirect `/` caused a `307` loop. Removing the `/en` redirect and expressing canonical URLs via `<link rel="canonical">` eliminated the loop while keeping prefix-free URLs clean.

## 3. Server vs. Client Boundaries

- **Server Components (default):** All pages (`page.tsx`, `about`, `projects`, `projects/[slug]`, `recruiter`, `resume`, `privacy`), JSON-LD generation, and snapshot reading run on the server with zero client bundle overhead.
- **Client Components (isolated leaves):**
  - [`HomeMotionStage`](../src/components/home/HomeMotionStage.tsx): GSAP timeline/ScrollTrigger orchestration.
  - [`TechnicalDnaExplorer`](../src/components/home/TechnicalDnaExplorer.tsx): Interactive SVG topology & tab panel.
  - [`AskArifChat`](../src/components/assistant/AskArifChat.tsx) & [`FloatingAssistantWidget`](../src/components/assistant/FloatingAssistantWidget.tsx): Streaming SSE client and accessible modal.
  - [`ProjectsDirectory`](../src/components/projects/ProjectsDirectory.tsx): URL query-synced filter tabs.
  - [`SiteHeader`](../src/components/layout/SiteHeader.tsx) & [`ContactForm`](../src/components/contact/ContactForm.tsx).

## 4. Why GitHub Data Uses Snapshots Instead of Live Render Fetches

Requesting GitHub's REST API on every page request would hit unauthenticated rate limits (`60 req/hr`), add latency spikes to TTFB/LCP, and break rendering during upstream outages. Instead:
1. `scripts/sync-github.ts` fetches metadata, language bytes, contributors, READMEs, and representative code excerpts into `src/data/snapshots/github-snapshot.json`.
2. Pages read the verified snapshot instantaneously at build/render time and display the `Snapshot synced` date.
3. GitHub Actions (`.github/workflows/sync-github.yml`) refreshes the snapshot weekly.

## 5. Scaling Path

- **Traffic:** Static/SSG pages scale cleanly on Vercel Edge/CDN (`103 kB` shared first-load JS).
- **Rate Limiting:** Currently uses an in-memory per-instance sliding window + daily counter in `src/lib/security/rate-limit.ts`. Across multi-region serverless instances, swap the store to Upstash Redis or Supabase rate-limit rows without changing callers.
- **Corpus Growth:** Adding new projects only requires an entry in `PROJECTS_ALLOWLIST`, running `npm run sync:github`, and running `npm run ingest:knowledge`.
