import { MODELS } from "./pricing";
import type { ModelPrice, QualityRequirement, QualityTier, TaskType } from "./types";

/**
 * Quality tier of a model for a given task. Starts from the model's base tier;
 * simple, well-defined tasks (classification, summarisation) are easier, so a
 * small model is treated as one tier stronger there. Reasoning and sources: MODEL_TIERS.md.
 */
export function tierFor(model: ModelPrice, task: TaskType): QualityTier {
  if ((task === "classification" || task === "summarisation") && model.baseTier === 3) {
    return 2;
  }
  return model.baseTier;
}

/** Highest (numerically largest) tier the user's requirement accepts for this task. */
export function maxAcceptableTier(req: QualityRequirement, task: TaskType): QualityTier {
  if (req === "frontier") return 1;
  if (req === "good_enough") return 2;
  // "cheapest that works": hard multi-step tasks still need at least a mid-tier model.
  return task === "code" || task === "agentic" ? 2 : 3;
}

export function eligibleModels(req: QualityRequirement, task: TaskType): ModelPrice[] {
  const max = maxAcceptableTier(req, task);
  return MODELS.filter((m) => tierFor(m, task) <= max);
}
