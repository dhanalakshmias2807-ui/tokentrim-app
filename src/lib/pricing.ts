import type { ModelPrice } from "./types";

/**
 * Official list prices, USD per 1M tokens, standard tier, short context.
 * Every number here is listed with its source URL and check date in PRICING_SOURCES.md.
 * Checked: 2026-12-16.
 */
export const PRICES_CHECKED_ON = "2026-12-16";

export const MODELS: ModelPrice[] = [
  // ---- OpenAI ----
  { id: "gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", input: 8, output: 40, cacheRead: 0.4, cacheWrite: 10, batchMultiplier: 0.5, baseTier: 1, isSmallest: false },
  { id: "gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, batchMultiplier: 0.5, baseTier: 2, isSmallest: false },
  { id: "gpt-6-luna", provider: "openai", name: "GPT-6 Luna", input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125, batchMultiplier: 0.5, baseTier: 3, isSmallest: true },

  // ---- Anthropic ----
  { id: "claude-fable-5-2", provider: "anthropic", name: "Claude Fable 5.2", input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10, batchMultiplier: 0.5, baseTier: 1, isSmallest: false },
  { id: "claude-opus-5-5", provider: "anthropic", name: "Claude Opus 5.5", input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5, batchMultiplier: 0.5, baseTier: 1, isSmallest: false },
  { id: "claude-sonnet-5-5", provider: "anthropic", name: "Claude Sonnet 5.5", input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, batchMultiplier: 0.5, baseTier: 2, isSmallest: false },
  { id: "claude-haiku-5-5", provider: "anthropic", name: "Claude Haiku 5.5", input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125, batchMultiplier: 0.5, baseTier: 3, isSmallest: true },

  // ---- Google ----
  { id: "gemini-4-carbon", provider: "google", name: "Gemini 4 Carbon", input: 4, output: 20, cacheRead: 0.2, cacheWrite: null, batchMultiplier: 0.5, baseTier: 1, isSmallest: false },
  // Gemini 3.8 Flash price doubles on 2027-01-01 (see PRICING_SOURCES.md).
  { id: "gemini-3.8-flash", provider: "google", name: "Gemini 3.8 Flash", input: 0.75, output: 3.75, cacheRead: 0.075, cacheWrite: null, batchMultiplier: 0.5, baseTier: 2, isSmallest: false },
  { id: "gemini-3.1-flash-lite", provider: "google", name: "Gemini 3.1 Flash-Lite", input: 0.25, output: 1.5, cacheRead: 0.025, cacheWrite: null, batchMultiplier: 0.5, baseTier: 3, isSmallest: true },

  // ---- Mistral ---- (batch = 50% off per Mistral's pricing FAQ)
  { id: "mistral-large-4", provider: "mistral", name: "Mistral Large 4", input: 0.7, output: 2.1, cacheRead: 0.07, cacheWrite: null, batchMultiplier: 0.5, baseTier: 2, isSmallest: false },
  { id: "mistral-small-4", provider: "mistral", name: "Mistral Small 4", input: 0.15, output: 0.6, cacheRead: null, cacheWrite: null, batchMultiplier: 0.5, baseTier: 3, isSmallest: false },
  { id: "ministral-3-3b", provider: "mistral", name: "Ministral 3 (3B)", input: 0.1, output: 0.1, cacheRead: null, cacheWrite: null, batchMultiplier: 0.5, baseTier: 3, isSmallest: true },

  // ---- DeepSeek ---- (peak-hour prices used, to stay conservative; no batch API)
  { id: "deepseek-v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", input: 1.32, output: 3.96, cacheRead: 0.044, cacheWrite: null, batchMultiplier: null, baseTier: 2, isSmallest: false },
  { id: "deepseek-flash", provider: "deepseek", name: "DeepSeek Flash", input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: null, batchMultiplier: null, baseTier: 3, isSmallest: true },

  // ---- Groq (open-weight models) ---- (no cache or batch price on the models page)
  // gpt-oss-120b is tier 3, not 2: its independent benchmark score is far below other tier-2 models (MODEL_TIERS.md).
  { id: "openai/gpt-oss-120b", provider: "groq", name: "gpt-oss-120b on Groq", input: 0.33, output: 0.71, cacheRead: null, cacheWrite: null, batchMultiplier: null, baseTier: 3, isSmallest: false },
  { id: "openai/gpt-oss-20b", provider: "groq", name: "gpt-oss-20b on Groq", input: 0.17, output: 0.36, cacheRead: null, cacheWrite: null, batchMultiplier: null, baseTier: 3, isSmallest: true },
];

export function getModel(id: string): ModelPrice {
  const m = MODELS.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown model: ${id}`);
  return m;
}

export function smallestOf(provider: ModelPrice["provider"]): ModelPrice {
  const m = MODELS.find((x) => x.provider === provider && x.isSmallest);
  if (!m) throw new Error(`No smallest model for ${provider}`);
  return m;
}
