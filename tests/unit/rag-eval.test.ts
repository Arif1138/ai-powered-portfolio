import { describe, expect, it } from "vitest";
import { runAutomatedRagEval } from "../../scripts/eval-rag";

describe("32-Question Reproducible RAG Evaluation", () => {
  it("achieves high source/fact retrieval recall and 100% prompt-injection accuracy", async () => {
    const summary = await runAutomatedRagEval();
    expect(summary.totalCases).toBeGreaterThanOrEqual(30);
    expect(summary.retrievalSourceHits).toBe(summary.retrievalCases);
    expect(summary.retrievalFactHits).toBeGreaterThanOrEqual(
      Math.floor(summary.retrievalCases * 0.9)
    );
    expect(summary.injectionTruePositives).toBe(summary.injectionCases);
    expect(summary.falsePositives).toBe(0);
  });
});
