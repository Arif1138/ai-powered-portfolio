# BEYOND THE CODE — Arif Erdem Taşgın

Interactive, AI-powered personal engineering portfolio of **Arif Erdem Taşgın** (Second-year Computer Engineering student at Marmara University, GitHub: [`Arif1138`](https://github.com/Arif1138)).

It pairs an editorial scroll-driven showcase (**PHASE PORTRAIT**) with a source-grounded Retrieval-Augmented Generation assistant (**Ask Arif AI**) and a fast, zero-animation **Recruiter View**.

---

## Core Capabilities

- **PHASE PORTRAIT Scroll Storytelling:** 7-chapter GSAP (`ScrollTrigger`, `SplitText`, `DrawSVGPlugin`, `ScrollToPlugin`) narrative driven by *The Phase Construct* SVG, transitioning cleanly across dark Obsidian (`#08090C`) and light Paper (`#F0F0E8`) bands with full `prefers-reduced-motion` and mobile responsiveness.
- **Automated GitHub Discovery & Daily RAG Sync:** `.github/workflows/sync-github.yml` runs daily (and manually via `workflow_dispatch`) to discover eligible new public repositories under `Arif1138` plus manual external collaborations (`PROJECT_DISCOVERY_CONFIG`), filter out private/fork/empty/compiled-only repos, detect renames and deletions by stable numeric `repoId`, update `All Projects` & `src/data/snapshots/github-snapshot.json` only on real changes, and incrementally sync `Supabase pgvector` via `npm run ingest:knowledge`.
- **Ask Arif AI (Grounded RAG):** Hybrid semantic (`Supabase pgvector` HNSW) + full-text (`tsvector` RRF) + structured metadata retrieval with Google Gemini (`gemini-3.5-flash-lite` / `gemini-embedding-001`) primary and OpenAI (`gpt-4o-mini` / `text-embedding-3-small`) fallback, strict system instructions, prompt-injection defense, rate limiting, and clickable source citations.
- **Recruiter Fast-Track & Bilingual i18n (EN / TR):** Prefix-free default English (`/`) and Turkish (`/tr/...`) routes with compile-time dictionary key parity, dedicated `/recruiter` summary, `/resume`, `/projects/[slug]` case studies, and SEO/Open Graph/JSON-LD schemas.
- **Honest Fallbacks:** Missing API keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `RESEND_API_KEY`), unuploaded PDF CV, and unverified public email never produce fake AI responses or fake contact submissions.

---

## Quickstart

### Prerequisites
- **Node.js `22.20+`** and **npm `10+`** (on this Windows workstation, Node lives at `C:\Users\arife\AppData\Local\aurelia-tools\node` and PowerShell scripts use `npm.cmd` / `npx.cmd`).

### Installation & Local Development
```bash
npm install
cp .env.example .env.local
npm run dev
```

On Windows PowerShell 5.1:
```powershell
$env:Path = "C:\Users\arife\AppData\Local\aurelia-tools\node;" + $env:Path
npm.cmd install
Copy-Item .env.example .env.local
npm.cmd run dev
```

### Key Scripts
| Script | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production Next.js bundle |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm run lint` | Run ESLint (`next/core-web-vitals`, `next/typescript`) |
| `npm run test` | Run Vitest unit & integration tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run sync:github` | Sync allowlisted solo + team GitHub repos into verified snapshot |
| `npm run ingest:knowledge` | Index approved corpus into Supabase `pgvector` (supports `--dry-run`) |
| `npm run eval:rag` | Run 32-question RAG retrieval & prompt-injection evaluation |

---

## Repository Structure

```text
src/
├── app/
│   ├── [locale]/                 # 'en' (prefix-free '/') and 'tr' ('/tr/...') routes
│   ├── api/                      # /api/chat, /api/contact, /api/health
│   ├── icon.svg                  # SVG favicon
│   ├── opengraph-image.tsx       # Dynamic 1200x630 PNG social card
│   ├── robots.ts & sitemap.ts    # Search engine discovery
│   └── not-found.tsx             # Custom 404
├── config/
│   ├── profile.ts                # Owner-editable public profile & review checklist
│   └── projects-allowlist.ts     # Featured (4) + Additional (3) allowlisted repos
├── components/                   # Header, Footer, MotionStage, DNA graph, AskArifChat, ContactForm
├── data/snapshots/               # Verified GitHub snapshot JSON
└── lib/
    ├── ai/                       # System prompt & Gemini/OpenAI provider abstraction
    ├── github/                   # REST + raw fallback client, sanitizer, snapshot loader
    ├── i18n/                     # EN & TR dictionaries with type parity
    ├── motion/                   # GSAP plugin registration & matchMedia helpers
    ├── rag/                      # Corpus builder, chunker, hybrid retrieval
    ├── security/                 # Zod request guard, injection detector, rate limiter
    └── seo/                      # JSON-LD Person & SoftwareSourceCode builders
supabase/migrations/              # 001_rag_schema.sql (pgvector + HNSW + RRF RPC)
scripts/                          # sync-github.ts, ingest-knowledge.ts, eval-rag.ts
docs/                             # Educational architecture & interview preparation guides
```

---

## Pending Owner & External Configuration

1. **AI Assistant (`Ask Arif AI`):** Add `GEMINI_API_KEY` (or `OPENAI_API_KEY`) to `.env.local` / Vercel env vars. Optionally configure `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, apply [`supabase/migrations/001_rag_schema.sql`](supabase/migrations/001_rag_schema.sql), and run `npm run ingest:knowledge`.
2. **Contact Form Delivery:** Add `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, and `CONTACT_TO_EMAIL`.
3. **Owner Profile Items (in [`src/config/profile.ts`](src/config/profile.ts)):** Supply `publicEmail` and upload an approved PDF CV (`public/resume/...`) and set `resumePdfUrl`.

---

## Attribution & Engineering Transparency

- **Portfolio Web Platform & RAG Engineering:** Built collaboratively with AI agent assistance using Next.js App Router, GSAP, Supabase `pgvector`, and Vitest/Playwright.
- **Verified Software & ML Projects:** All technical evidence, algorithms, and code excerpts belong to Arif Erdem Taşgın's public repositories (and the 3-developer JavaFX `GhostHunter` collaboration at `yakup-efe-akca/ghost-hunter-game`, where individual vs. teammate roles are explicitly documented).
- **Further Reading:** See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md), [`docs/MOTION-SYSTEM.md`](docs/MOTION-SYSTEM.md), [`docs/RAG-PIPELINE.md`](docs/RAG-PIPELINE.md), [`docs/SECURITY.md`](docs/SECURITY.md), [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md), [`docs/TESTING.md`](docs/TESTING.md), and [`docs/INTERVIEW-PREPARATION.md`](docs/INTERVIEW-PREPARATION.md).
