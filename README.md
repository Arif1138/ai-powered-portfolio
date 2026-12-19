# Beyond the Code

[Open the portfolio](https://ai-powered-portfolio-xi.vercel.app/) · [Recruiter view](https://ai-powered-portfolio-xi.vercel.app/recruiter) · [Ask Arif AI](https://ai-powered-portfolio-xi.vercel.app/assistant) · [Türkçe](https://ai-powered-portfolio-xi.vercel.app/tr)

A bilingual Next.js portfolio that lets visitors ask questions about my projects and follow the evidence back to GitHub. I directed the project and reviewed the implementation and tests with AI coding assistance.

## Try a question

Ask **“How do N-Queens, HanoiTower and Queues differ?”** A similarity search can return several passages about one project and leave the others out. The [retrieval layer](src/lib/rag/retrieval.ts) detects project names and includes their summaries alongside the highest-ranked matches.

## Follow the data

1. A [daily GitHub Actions workflow](.github/workflows/sync-github.yml) updates the public project catalog. The [discovery rules](src/lib/github/discovery.ts) filter the candidate repositories.
2. The [indexer](scripts/ingest-knowledge.ts) compares content hashes and embeds changed documents. Supabase stores text and vectors for hybrid search.
3. The [chat route](src/app/api/chat/route.ts) validates input, checks the shared quota and streams the answer with source links. The [provider module](src/lib/ai/providers.ts) supports Gemini and OpenAI.
4. Visitors can switch between English and Turkish or use the recruiter view to skip scroll animations.

## Local development

Use Node.js 22.20+ and npm 10+. From the project root, run the following commands.

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The public portfolio uses the checked-in snapshot. To enable optional services, copy `.env.example` to `.env.local` and follow the [deployment guide](docs/DEPLOYMENT.md). Keep server credentials out of Git.

Production chat requires the Supabase quota service. If quota checks are unavailable, chat returns HTTP 503. See the [database migrations](supabase/migrations) for the retrieval and rate-limit functions. Contact delivery uses Resend and a separate quota.

## Verification

| Command | What it checks |
| --- | --- |
| `npm run typecheck` and `npm run lint` | Types and lint rules |
| `npm test` | Unit and integration behavior |
| `npm run eval:rag` | Retrieval and injection checks in the [evaluation set](tests/eval/rag-eval-dataset.json) |
| `npm run build` | Production build |
| `npm run test:e2e` | Browser flows in desktop and mobile layouts |

The [Playwright configuration](playwright.config.ts) uses Chrome and a Windows startup command. Build first. The source-card test needs a working quota backend or a local test double when running the production server.

[Architecture](docs/ARCHITECTURE.md) · [Design](docs/DESIGN-SYSTEM.md) · [Motion](docs/MOTION-SYSTEM.md) · [RAG pipeline](docs/RAG-PIPELINE.md) · [Security](docs/SECURITY.md) · [Testing](docs/TESTING.md)
