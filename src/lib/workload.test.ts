import { describe, expect, it } from "vitest";
import { analyseWorkload } from "./engine";
import { isAlreadyEfficient, LEVER_ORDER } from "./report";
import type { WorkloadLine } from "./types";
import { blankLine, exampleWorkload, isValidLine, sanitizeWorkload, validateLine } from "./workload";

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    ...blankLine(),
    requestsPerMonth: 10_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 200,
    ...overrides,
  };
}

describe("validateLine", () => {
  it("rejects an empty new line and accepts a filled one", () => {
    expect(isValidLine(blankLine())).toBe(false);
    expect(isValidLine(line())).toBe(true);
  });

  it("rejects fractions, negatives and out-of-range shares", () => {
    const e = validateLine(
      line({ requestsPerMonth: 10.5, avgInputTokens: -1, cacheablePrefixShare: 1.2, batchableShare: -0.1 }),
    );
    expect(Object.keys(e).sort()).toEqual(
      ["avgInputTokens", "batchableShare", "cacheablePrefixShare", "requestsPerMonth"].sort(),
    );
  });

  it("allows zero output tokens", () => {
    expect(validateLine(line({ avgOutputTokens: 0 })).avgOutputTokens).toBeUndefined();
  });
});

describe("sanitizeWorkload (data saved in the browser)", () => {
  it("returns an empty list for anything that is not an array", () => {
    expect(sanitizeWorkload(null)).toEqual([]);
    expect(sanitizeWorkload({ lines: [] })).toEqual([]);
    expect(sanitizeWorkload("hello")).toEqual([]);
  });

  it("replaces unknown models, tasks and quality levels with defaults and clamps shares", () => {
    const [l] = sanitizeWorkload([
      {
        id: "x",
        label: "Old line",
        modelId: "a-model-that-was-removed",
        requestsPerMonth: 500,
        avgInputTokens: 100,
        avgOutputTokens: "lots",
        taskType: "poetry",
        quality: "perfect",
        cacheablePrefixShare: 5,
        batchableShare: -3,
      },
    ]);
    expect(l.id).toBe("x");
    expect(l.modelId).toBe(blankLine().modelId);
    expect(l.taskType).toBe("chat");
    expect(l.quality).toBe("good_enough");
    expect(l.avgOutputTokens).toBe(0);
    expect(l.cacheablePrefixShare).toBe(1);
    expect(l.batchableShare).toBe(0);
  });

  it("survives a JSON round trip unchanged", () => {
    const lines = exampleWorkload();
    expect(sanitizeWorkload(JSON.parse(JSON.stringify(lines)))).toEqual(lines);
  });
});

describe("isAlreadyEfficient", () => {
  it("is true when only the committed discount is left", () => {
    // Already on the cheapest model, nothing cacheable or batchable.
    const r = analyseWorkload([line({ modelId: "ministral-3-3b", quality: "cheapest", taskType: "classification" })]);
    expect(r.savingsByLever.committed).toBeGreaterThan(0);
    expect(isAlreadyEfficient(r)).toBe(true);
  });

  it("is false for the example workload, which runs a frontier model for a mid-tier job", () => {
    const r = analyseWorkload(exampleWorkload());
    expect(isAlreadyEfficient(r)).toBe(false);
  });

  it("lever savings shown in the chart add up to the total saving", () => {
    const r = analyseWorkload(exampleWorkload());
    const sum = LEVER_ORDER.reduce((s, l) => s + r.savingsByLever[l], 0);
    expect(sum).toBeCloseTo(r.monthlySavings, 6);
  });
});
