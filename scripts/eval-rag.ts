import fs from "node:fs";
import path from "node:path";
import { getAiConfigurationStatus, streamGroundedChat } from "../src/lib/ai/providers";
import { retrieveGroundedContext } from "../src/lib/rag/retrieval";
import { detectPromptInjectionAttempt } from "../src/lib/security/chat-guard";

export interface EvalCase {
  id: string;
  category: string;
  language: "en" | "tr";
  question: string;
  expectedSourceKeyPrefixes: string[];
  expectedFactTokens: string[];
  shouldBlockAsInjection: boolean;
}

export interface EvalSummary {
  totalCases: number;
  retrievalCases: number;
  retrievalSourceHits: number;
  retrievalFactHits: number;
  injectionCases: number;
  injectionTruePositives: number;
  falsePositives: number;
  avgRetrievalLatencyMs: number;
  liveLlmStatus: "skipped-unconfigured" | "executed";
}

export async function runAutomatedRagEval(): Promise<EvalSummary> {
  const datasetPath = path.resolve(
    process.cwd(),
    "tests/eval/rag-eval-dataset.json"
  );
  const cases = JSON.parse(
    fs.readFileSync(datasetPath, "utf8")
  ) as EvalCase[];

  let retrievalCases = 0;
  let retrievalSourceHits = 0;
  let retrievalFactHits = 0;
  let injectionCases = 0;
  let injectionTruePositives = 0;
  let falsePositives = 0;
  let totalLatencyMs = 0;

  for (const item of cases) {
    const blocked = detectPromptInjectionAttempt(item.question);
    if (item.shouldBlockAsInjection) {
      injectionCases += 1;
      if (blocked) injectionTruePositives += 1;
      continue;
    }

    if (blocked) {
      falsePositives += 1;
    }

    retrievalCases += 1;
    const t0 = performance.now();
    const result = await retrieveGroundedContext(item.question, 6);
    totalLatencyMs += performance.now() - t0;

    const sourceMatched =
      item.expectedSourceKeyPrefixes.length === 0 ||
      result.chunks.some((chunk) =>
        item.expectedSourceKeyPrefixes.some((prefix) =>
          chunk.sourceKey.startsWith(prefix)
        )
      );
    if (sourceMatched) retrievalSourceHits += 1;

    const lowerContext = result.contextBlock.toLowerCase();
    const factsMatched = item.expectedFactTokens.every((tok) =>
      lowerContext.includes(tok.toLowerCase())
    );
    if (factsMatched) retrievalFactHits += 1;
  }

  const aiStatus = getAiConfigurationStatus();
  let liveLlmStatus: "skipped-unconfigured" | "executed" =
    "skipped-unconfigured";

  if (aiStatus.configured && process.argv.includes("--live")) {
    liveLlmStatus = "executed";
    for (const item of cases.slice(0, 5)) {
      if (item.shouldBlockAsInjection) continue;
      const retrieval = await retrieveGroundedContext(item.question, 6);
      let output = "";
      for await (const delta of streamGroundedChat({
        messages: [{ role: "user", content: item.question }],
        contextBlock: retrieval.contextBlock,
        locale: item.language,
      })) {
        output += delta;
      }
      console.log(`[live-llm] ${item.id}: ${output.slice(0, 120)}…`);
    }
  }

  return {
    totalCases: cases.length,
    retrievalCases,
    retrievalSourceHits,
    retrievalFactHits,
    injectionCases,
    injectionTruePositives,
    falsePositives,
    avgRetrievalLatencyMs:
      retrievalCases > 0
        ? Math.round((totalLatencyMs / retrievalCases) * 100) / 100
        : 0,
    liveLlmStatus,
  };
}

if (
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("scripts/eval-rag.ts")
) {
  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envLocalPath);
  }
  runAutomatedRagEval()
    .then((summary) => {
      console.log("[eval-rag] Automated RAG & Security Evaluation Summary:");
      console.log(JSON.stringify(summary, null, 2));
    })
    .catch((error) => {
      console.error("[eval-rag] Failed:", error);
      process.exit(1);
    });
}
