import { describe, expect, it } from "vitest";
import { analyseLine, analyseWorkload, baseCost, COMMITTED_DISCOUNT } from "./engine";
import { getModel } from "./pricing";
import type { WorkloadLine } from "./types";

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    label: "Support bot",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good_enough",
    cacheablePrefixShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}

describe("baseCost", () => {
  it("matches a hand calculation from list prices", () => {
    // 40k × (2000 × $8 + 300 × $40) / 1M = 40k × 0.028 = $1,120
    expect(baseCost(getModel("gpt-6.3-astra"), line())).toBeCloseTo(1120, 6);
  });
});

describe("analyseLine", () => {
  it("never recommends a model below the quality bar", () => {
    const r = analyseLine(line({ quality: "frontier" }));
    const rec = getModel(r.recommendedModelId);
    expect(rec.baseTier).toBe(1);
  });

  it("keeps the current model when it is already the cheapest eligible one", () => {
    // Ministral 3 (3B) is the cheapest model in the price table ($0.10 in / $0.10 out).
    const r = analyseLine(line({ modelId: "ministral-3-3b", quality: "cheapest" }));
    expect(r.recommendedModelId).toBe("ministral-3-3b");
    expect(r.levers.find((l) => l.lever === "downgrade")!.savings).toBe(0);
  });

  it("does not double-count: lever savings add up exactly to the total saving", () => {
    const r = analyseLine(
      line({ cacheablePrefixShare: 0.7, batchableShare: 0.5, quality: "frontier" }),
    );
    const sum = r.levers.reduce((s, l) => s + l.savings, 0);
    expect(sum).toBeCloseTo(r.currentCost - r.optimisedCost, 6);
    // Every lever is applied on top of the previous one, so each one's saving is non-negative.
    for (const l of r.levers) expect(l.savings).toBeGreaterThanOrEqual(-1e-9);
  });

  it("gives zero caching saving when nothing is cacheable", () => {
    const r = analyseLine(line({ cacheablePrefixShare: 0 }));
    expect(r.levers.find((l) => l.lever === "caching")!.savings).toBeCloseTo(0, 9);
  });

  it("gives zero batch saving on a provider without a batch API", () => {
    const r = analyseLine(
      line({ modelId: "deepseek-flash", quality: "cheapest", taskType: "classification", batchableShare: 1 }),
    );
    // Cheapest eligible might switch provider; only assert when DeepSeek is kept.
    if (getModel(r.recommendedModelId).provider === "deepseek") {
      expect(r.levers.find((l) => l.lever === "batch")!.savings).toBeCloseTo(0, 9);
    }
    expect(r.optimisedCost).toBeLessThanOrEqual(r.currentCost);
  });

  it("applies the committed discount last, on the remaining cost", () => {
    const r = analyseLine(line({ batchableShare: 0.3, cacheablePrefixShare: 0.5 }));
    const beforeCommitted = r.levers.find((l) => l.lever === "batch")!.costAfter;
    expect(r.optimisedCost).toBeCloseTo(beforeCommitted * (1 - COMMITTED_DISCOUNT), 6);
  });

  it("does not route when the recommended model is already the smallest", () => {
    const r = analyseLine(line({ quality: "cheapest", taskType: "classification" }));
    if (getModel(r.recommendedModelId).isSmallest) {
      expect(r.levers.find((l) => l.lever === "routing")!.savings).toBe(0);
    }
  });
});

describe("analyseWorkload", () => {
  it("sums lines and annualises savings", () => {
    const rep = analyseWorkload([
      line(),
      line({ id: "l2", taskType: "classification", requestsPerMonth: 200_000, avgInputTokens: 500, avgOutputTokens: 20 }),
    ]);
    expect(rep.annualSavings).toBeCloseTo(rep.monthlySavings * 12, 6);
    const leverSum = Object.values(rep.savingsByLever).reduce((a, b) => a + b, 0);
    expect(leverSum).toBeCloseTo(rep.monthlySavings, 6);
  });
});
