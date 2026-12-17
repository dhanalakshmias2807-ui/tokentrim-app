import { getModel, smallestOf } from "./pricing";
import { eligibleModels, tierFor } from "./tiers";
import type {
  LeverId,
  LeverResult,
  LineResult,
  ModelPrice,
  ReportResult,
  TaskType,
  WorkloadLine,
} from "./types";

const PER_M = 1_000_000;

const QUALITY_WORDS: Record<WorkloadLine["quality"], string> = {
  frontier: "frontier",
  good_enough: "good enough",
  cheapest: "cheapest that works",
};

/** Meterline committed-capacity discount: flat 20% off list price (assumption from the brief). */
export const COMMITTED_DISCOUNT = 0.2;

/** Share of cacheable prefix reads that actually hit the cache (rest are misses/writes). */
export const CACHE_HIT_RATE = 0.9;

/**
 * Share of requests that are "easy" enough to route to the provider's smallest model.
 * Assumption, documented in ARCHITECTURE.md: more structured tasks have more easy requests.
 */
export const ROUTING_EASY_SHARE: Record<TaskType, number> = {
  classification: 0.6,
  summarisation: 0.4,
  chat: 0.3,
  rag: 0.3,
  code: 0.1,
  agentic: 0,
};

/** Plain list-price cost per month: no caching, no batch. */
export function baseCost(model: ModelPrice, line: WorkloadLine): number {
  const perReq =
    (line.avgInputTokens * model.input + line.avgOutputTokens * model.output) / PER_M;
  return perReq * line.requestsPerMonth;
}

/** Monthly cost of the cacheable prefix if it is cached (hits at read price, misses at write/input price). */
function cachedCost(model: ModelPrice, line: WorkloadLine): number {
  const plain = baseCost(model, line);
  if (model.cacheRead === null || line.cacheablePrefixShare <= 0) return plain;
  const prefixTokens = line.avgInputTokens * line.cacheablePrefixShare * line.requestsPerMonth;
  const missPrice = model.cacheWrite ?? model.input;
  const prefixPlain = (prefixTokens * model.input) / PER_M;
  const prefixCached =
    (prefixTokens * (CACHE_HIT_RATE * model.cacheRead + (1 - CACHE_HIT_RATE) * missPrice)) / PER_M;
  // Never let caching make things more expensive.
  return plain - Math.max(0, prefixPlain - prefixCached);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Applies the levers in a fixed order so savings are never counted twice:
 *   1. downgrade  – pick the cheapest model that meets the quality bar
 *   2. routing    – only if we kept a bigger model: send easy requests to the provider's smallest model
 *   3. caching    – on the model mix chosen in steps 1–2
 *   4. batch      – on the deferrable share of what is left
 *   5. committed  – Meterline's 20% off whatever is left
 * Each lever's saving = cost before it − cost after it, so the savings add up exactly.
 */
export function analyseLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  const currentCost = baseCost(current, line);
  const levers: LeverResult[] = [];

  // 1. Downgrade
  const eligible = eligibleModels(line.quality, line.taskType)
    .map((m) => ({ model: m, cost: baseCost(m, line) }))
    .sort((a, b) => a.cost - b.cost);
  const best = eligible[0];
  const recommended = best && best.cost < currentCost ? best.model : current;
  let cost = baseCost(recommended, line);
  levers.push({
    lever: "downgrade",
    costAfter: cost,
    savings: currentCost - cost,
    note:
      recommended.id === current.id
        ? "Current model is already the cheapest that meets your quality bar."
        : `Switch to ${recommended.name}.`,
  });

  // 2. Routing (share of requests to the provider's smallest model)
  const small = smallestOf(recommended.provider);
  const easyShare = recommended.id === small.id ? 0 : ROUTING_EASY_SHARE[line.taskType];
  const mix = [
    { model: recommended, share: 1 - easyShare },
    { model: small, share: easyShare },
  ].filter((p) => p.share > 0);
  const partLine = (share: number): WorkloadLine => ({
    ...line,
    requestsPerMonth: line.requestsPerMonth * share,
  });
  const afterRouting = mix.reduce((s, p) => s + baseCost(p.model, partLine(p.share)), 0);
  levers.push({
    lever: "routing",
    costAfter: afterRouting,
    savings: cost - afterRouting,
    note:
      easyShare > 0
        ? `Route ~${Math.round(easyShare * 100)}% easy requests to ${small.name}.`
        : "No routing: already on the smallest model, or task is too complex.",
  });
  cost = afterRouting;

  // 3. Caching
  const afterCaching = mix.reduce((s, p) => s + cachedCost(p.model, partLine(p.share)), 0);
  levers.push({
    lever: "caching",
    costAfter: afterCaching,
    savings: cost - afterCaching,
    note:
      cost - afterCaching > 0
        ? "Cache the repeated prompt prefix."
        : "No saving: no repeated prefix, or this model has no cache price.",
  });
  cost = afterCaching;

  // 4. Batch: the deferrable share of each part pays the batch multiplier
  const afterBatch = mix.reduce((s, p) => {
    const c = cachedCost(p.model, partLine(p.share));
    const m = p.model.batchMultiplier;
    if (m === null) return s + c;
    return s + c * (1 - line.batchableShare) + c * line.batchableShare * m;
  }, 0);
  levers.push({
    lever: "batch",
    costAfter: afterBatch,
    savings: cost - afterBatch,
    note:
      cost - afterBatch > 0
        ? "Run requests that can wait 24h through the batch API."
        : "No saving: nothing can wait 24h, or this model has no batch API.",
  });
  cost = afterBatch;

  // 5. Committed capacity (Meterline)
  const afterCommitted = cost * (1 - COMMITTED_DISCOUNT);
  levers.push({
    lever: "committed",
    costAfter: afterCommitted,
    savings: cost - afterCommitted,
    note: "Meterline committed capacity: assumed flat 20% off list price.",
  });
  cost = afterCommitted;

  const alternatives = eligible.slice(0, 3).map((e) => ({
    modelId: e.model.id,
    monthlyCost: round2(e.cost),
    tier: tierFor(e.model, line.taskType),
  }));

  const bar = QUALITY_WORDS[line.quality];
  const reason =
    recommended.id === current.id
      ? `${current.name} is already the cheapest model that meets your "${bar}" bar for ${line.taskType}.`
      : `${recommended.name} meets your "${bar}" bar for ${line.taskType} at a lower list price than ${current.name}.`;

  return {
    line,
    currentCost,
    recommendedModelId: recommended.id,
    optimisedCost: cost,
    levers,
    alternatives,
    reason,
  };
}

export function analyseWorkload(lines: WorkloadLine[]): ReportResult {
  const results = lines.map(analyseLine);
  const savingsByLever: Record<LeverId, number> = {
    downgrade: 0,
    routing: 0,
    caching: 0,
    batch: 0,
    committed: 0,
  };
  for (const r of results) for (const l of r.levers) savingsByLever[l.lever] += l.savings;
  const currentMonthly = results.reduce((s, r) => s + r.currentCost, 0);
  const optimisedMonthly = results.reduce((s, r) => s + r.optimisedCost, 0);
  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    monthlySavings: currentMonthly - optimisedMonthly,
    annualSavings: (currentMonthly - optimisedMonthly) * 12,
    savingsByLever,
  };
}
