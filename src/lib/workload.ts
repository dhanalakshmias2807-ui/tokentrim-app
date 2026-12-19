import { MODELS } from "./pricing";
import type { QualityRequirement, TaskType, WorkloadLine } from "./types";

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat / support",
  classification: "Classification / tagging",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "Q&A over documents (RAG)",
  agentic: "Agent / multi-step tool use",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Best available (frontier)",
  good_enough: "Good enough (strong mid-tier)",
  cheapest: "Cheapest that works",
};

const TASKS = Object.keys(TASK_LABELS) as TaskType[];
const QUALITIES = Object.keys(QUALITY_LABELS) as QualityRequirement[];

/** Upper limits so a typo (an extra zero or five) cannot produce absurd numbers. */
export const LIMITS = {
  requestsPerMonth: 1_000_000_000,
  avgInputTokens: 2_000_000,
  avgOutputTokens: 200_000,
} as const;

export const MAX_LINES = 20;

export function newLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `l-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Defaults for a new line (without an id, so it can be used on the server too). */
const LINE_DEFAULTS: Omit<WorkloadLine, "id"> = {
  label: "",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 0,
  avgInputTokens: 0,
  avgOutputTokens: 0,
  taskType: "chat",
  quality: "good_enough",
  cacheablePrefixShare: 0,
  batchableShare: 0,
};

export function blankLine(): WorkloadLine {
  return { id: newLineId(), ...LINE_DEFAULTS };
}

/** A made-up example workload, clearly labelled as an example in the UI. */
export function exampleWorkload(): WorkloadLine[] {
  return [
    {
      id: newLineId(),
      label: "Customer support bot",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 300,
      taskType: "chat",
      quality: "good_enough",
      cacheablePrefixShare: 0.6,
      batchableShare: 0,
    },
    {
      id: newLineId(),
      label: "Ticket tagging",
      modelId: "claude-sonnet-5-5",
      requestsPerMonth: 120_000,
      avgInputTokens: 800,
      avgOutputTokens: 20,
      taskType: "classification",
      quality: "cheapest",
      cacheablePrefixShare: 0.5,
      batchableShare: 0.8,
    },
  ];
}

export type LineErrors = Partial<Record<keyof WorkloadLine, string>>;

/** Returns a message per invalid field; an empty object means the line is valid. */
export function validateLine(line: WorkloadLine): LineErrors {
  const e: LineErrors = {};
  if (!MODELS.some((m) => m.id === line.modelId)) e.modelId = "Pick a model from the list.";
  const whole = (n: number, min: number, max: number) =>
    Number.isInteger(n) && n >= min && n <= max;
  if (!whole(line.requestsPerMonth, 1, LIMITS.requestsPerMonth))
    e.requestsPerMonth = `Enter a whole number from 1 to ${LIMITS.requestsPerMonth.toLocaleString("en-US")}.`;
  if (!whole(line.avgInputTokens, 1, LIMITS.avgInputTokens))
    e.avgInputTokens = `Enter a whole number from 1 to ${LIMITS.avgInputTokens.toLocaleString("en-US")}.`;
  if (!whole(line.avgOutputTokens, 0, LIMITS.avgOutputTokens))
    e.avgOutputTokens = `Enter a whole number from 0 to ${LIMITS.avgOutputTokens.toLocaleString("en-US")}.`;
  const share = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1;
  if (!share(line.cacheablePrefixShare)) e.cacheablePrefixShare = "Enter 0 to 100%.";
  if (!share(line.batchableShare)) e.batchableShare = "Enter 0 to 100%.";
  if (line.label.length > 60) e.label = "Keep the name under 60 characters.";
  return e;
}

export function isValidLine(line: WorkloadLine): boolean {
  return Object.keys(validateLine(line)).length === 0;
}

function num(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

/**
 * Turns whatever was saved in the browser (possibly from an older version of the app,
 * or edited by hand) into well-typed lines. Unknown models, tasks or quality levels
 * fall back to defaults instead of crashing the page.
 */
export function sanitizeWorkload(raw: unknown): WorkloadLine[] {
  if (!Array.isArray(raw)) return [];
  const out: WorkloadLine[] = [];
  for (const item of raw.slice(0, MAX_LINES)) {
    if (typeof item !== "object" || item === null) continue;
    const r = item as Record<string, unknown>;
    const d = LINE_DEFAULTS;
    out.push({
      // Only make a new id when one is missing (random ids can't be used during server rendering).
      id: typeof r.id === "string" && r.id ? r.id : newLineId(),
      label: typeof r.label === "string" ? r.label.slice(0, 60) : "",
      modelId:
        typeof r.modelId === "string" && MODELS.some((m) => m.id === r.modelId)
          ? r.modelId
          : d.modelId,
      requestsPerMonth: num(r.requestsPerMonth, 0),
      avgInputTokens: num(r.avgInputTokens, 0),
      avgOutputTokens: num(r.avgOutputTokens, 0),
      taskType: TASKS.includes(r.taskType as TaskType) ? (r.taskType as TaskType) : d.taskType,
      quality: QUALITIES.includes(r.quality as QualityRequirement)
        ? (r.quality as QualityRequirement)
        : d.quality,
      cacheablePrefixShare: Math.min(1, Math.max(0, num(r.cacheablePrefixShare, 0))),
      batchableShare: Math.min(1, Math.max(0, num(r.batchableShare, 0))),
    });
  }
  return out;
}

export function formatUSD(n: number): string {
  const abs = Math.abs(n);
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: abs >= 1000 ? 0 : 2,
    maximumFractionDigits: abs >= 1000 ? 0 : 2,
  });
}
