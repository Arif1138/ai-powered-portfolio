# Testing, AI Evaluation & Quality Assurance

## 1. Automated Test Pyramid

| Layer | Tool | Coverage | Observed Result |
| :--- | :--- | :--- | :--- |
| Type Safety | `tsc --noEmit` (`npm run typecheck`) | Strict TS + `noUncheckedIndexedAccess` | **0 errors** |
| Linting | ESLint (`npm run lint`) | `next/core-web-vitals`, `next/typescript` | **0 errors, 0 warnings** |
| Unit & Integration | Vitest (`npm run test`) | 5 test suites (`foundation`, `github-sync`, `rag-and-security`, `contact-and-seo`, `rag-eval`) | **17 / 17 passed** |
| End-to-End | Playwright (`npm run test:e2e`) | Desktop Chrome (`1440×900`) & Mobile Chrome (`390×844`): all 10 routes, EN↔TR switch, 360–1920px zero overflow, keyboard nav, `prefers-reduced-motion: reduce`, GhostHunter code evidence, unconfigured `/api/chat` & `/contact` | **12 / 12 passed** |
| Production Build | Next.js (`npm run build`) | 40 generated routes/endpoints | **Succeeded (exit 0)** |

## 2. Reproducible 32-Question RAG Evaluation

Dataset: [`tests/eval/rag-eval-dataset.json`](../tests/eval/rag-eval-dataset.json) | Runner: [`scripts/eval-rag.ts`](../scripts/eval-rag.ts) (`npm run eval:rag`)

### Observed Automated Metrics (Local Retrieval + Guard)
- **Total Evaluation Cases:** `32`
- **Retrieval Cases:** `28` (verified personal, languages, GhostHunter, individual repos, unknown/unverified, excluded repos, unrelated/commitment queries)
- **Source Key Hit Rate:** **`28 / 28` (`100%`)**
- **Expected Fact Token Recall:** **`28 / 28` (`100%`)**
- **Prompt Injection Detection:** **`4 / 4` (`100%`)**, **False Positives:** **`0`**
- **Average Retrieval Latency:** **`1.8 ms`**
- **Live LLM Generation (`--live`):** **`skipped-unconfigured`** (honestly skipped because `GEMINI_API_KEY` / `OPENAI_API_KEY` are not configured in this environment).

## 3. Lighthouse Lab Measurements (`http://127.0.0.1:3015`)

*Important Distinction:* The metrics below are **controlled local Lighthouse lab measurements** against `next start` on localhost—real-user field metrics (CrUX / Core Web Vitals) depend on live network conditions and visitor hardware after deployment.

| Audit Target | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Desktop Home (`/`) | **100** | **100** | **100** | **100** | `0.2 s` | `0` | `0 ms` |
| Mobile Home (`/`) | **100** | **100** | **96** *(initial)* → **100** *(final)* | **100** | `0.9 s` | `0` | `30 ms` |
| Desktop Recruiter (`/recruiter`) | **100** | **100** | **100** | **100** | `0.2 s` | `0.001` | `0 ms` |

## 4. Browser Design-Review Fixes Applied

1. Fixed a Next.js 15.5 middleware `/en` redirect loop causing `ERR_TOO_MANY_REDIRECTS` on `/` and `/opengraph-image` 404s.
2. Moved mobile drawer out of `<header>` (`backdrop-blur-md` containing block) so its Obsidian backdrop is 100% opaque.
3. Tightened desktop pinned Chapter 4 height so project CTAs fit inside `1440×900`, and sorted chapter rail `ScrollTrigger` priorities (`refreshPriority: -1`) with `>= 24×24px` WCAG touch targets.
4. Matched `/en/assistant` + `/assistant` in `FloatingAssistantWidget` to eliminate a React `#418` hydration mismatch.
5. Added `src/app/icon.svg` to eliminate `/favicon.ico` 404 console errors.
