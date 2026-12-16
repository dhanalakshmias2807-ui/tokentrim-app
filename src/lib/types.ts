// Shared types for the TokenTrim cost engine.

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "code"
  | "rag"
  | "agentic";

export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

/** 1 = frontier, 2 = strong mid-tier, 3 = small / basic. */
export type QualityTier = 1 | 2 | 3;

/** All prices are USD per 1M tokens, taken from the provider's official pricing page. */
export interface ModelPrice {
  id: string;
  provider: ProviderId;
  name: string;
  input: number;
  output: number;
  /** Price of a cached-input read. null = provider lists no cache pricing for this model. */
  cacheRead: number | null;
  /** Price to write a token into the cache (null = no separate write price listed). */
  cacheWrite: number | null;
  /** Fraction of list price paid in batch mode (0.5 = 50% off). null = no batch API. */
  batchMultiplier: number | null;
  /** Default quality tier; task-specific overrides live in tiers.ts. */
  baseTier: QualityTier;
  /** True for the provider's smallest model (used as the routing target). */
  isSmallest: boolean;
}

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** 0–1: share of each request's input that is a repeated prefix (system prompt, shared context). */
  cacheablePrefixShare: number;
  /** 0–1: share of requests that can wait up to 24 hours. */
  batchableShare: number;
}

export type LeverId = "downgrade" | "routing" | "caching" | "batch" | "committed";

export interface LeverResult {
  lever: LeverId;
  /** Monthly cost after this lever has been applied (USD). */
  costAfter: number;
  /** Savings this lever adds on top of the levers before it (USD / month). */
  savings: number;
  note: string;
}

export interface LineResult {
  line: WorkloadLine;
  currentCost: number;
  recommendedModelId: string;
  optimisedCost: number;
  levers: LeverResult[];
  /** Up to three cheapest eligible alternatives, with their plain monthly cost. */
  alternatives: { modelId: string; monthlyCost: number; tier: QualityTier }[];
  reason: string;
}

export interface ReportResult {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  savingsByLever: Record<LeverId, number>;
}
