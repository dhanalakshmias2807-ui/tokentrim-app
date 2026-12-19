import {
  buildIntakeSystemPrompt,
  extractJson,
  INTAKE_MAX_CHARS,
  INTAKE_MIN_CHARS,
  INTAKE_PROMPT_VERSION,
  parseIntakeOutput,
} from "@/lib/intake";
import { chatJson, LlmError, llmConfig } from "@/lib/llm";
import { clientIp, createRateLimiter, tooManyRequests } from "@/lib/rate-limit";
import { dailyBudgetUsd, estimateCostUsd, getSpendStore, reserve, roughTokens } from "@/lib/spend";

const MAX_OUTPUT_TOKENS = 2_000;

// Per visitor IP: 5 calls a minute and 30 a day.
const perMinute = createRateLimiter({ limit: 5, windowMs: 60_000 });
const perDay = createRateLimiter({ limit: 30, windowMs: 24 * 60 * 60_000 });

/**
 * POST /api/intake  { text: string }
 * 200 { lines, assumptions }                      -> the browser fills the form for review
 * 400 { error: "bad_input", message }             -> text missing / too short / too long
 * 422 { error: "not_llm_usage" | "unparseable" }  -> fall back to the manual form
 * 429 { error: "rate_limited", message }          -> too many requests from this visitor
 * 503 { error: "llm_unavailable" | "budget_exhausted" } -> manual form
 */
export async function POST(request: Request) {
  let text: unknown;
  try {
    ({ text } = (await request.json()) as { text?: unknown });
  } catch {
    return Response.json({ error: "bad_input", message: "Send JSON: { \"text\": \"...\" }" }, { status: 400 });
  }
  if (typeof text !== "string" || text.trim().length < INTAKE_MIN_CHARS) {
    return Response.json(
      { error: "bad_input", message: `Describe your usage in at least ${INTAKE_MIN_CHARS} characters.` },
      { status: 400 },
    );
  }
  if (text.length > INTAKE_MAX_CHARS) {
    return Response.json(
      { error: "bad_input", message: `Please keep it under ${INTAKE_MAX_CHARS} characters.` },
      { status: 400 },
    );
  }

  const config = llmConfig();
  if (!config) return Response.json({ error: "llm_unavailable" }, { status: 503 });

  const ip = clientIp(request);
  for (const limiter of [perMinute, perDay]) {
    const r = limiter.check(ip);
    if (!r.ok) return tooManyRequests(r.retryAfterSec);
  }

  const system = buildIntakeSystemPrompt();
  const worstCase = estimateCostUsd(config.model, roughTokens(system + text), MAX_OUTPUT_TOKENS);
  const spend = getSpendStore();
  let reservation;
  try {
    reservation = await reserve(spend, worstCase, dailyBudgetUsd());
  } catch (e) {
    console.error(`[intake ${INTAKE_PROMPT_VERSION}] spend store failed:`, e);
    return Response.json({ error: "llm_unavailable" }, { status: 503 });
  }
  if (!reservation) {
    console.warn(`[intake ${INTAKE_PROMPT_VERSION}] daily LLM budget reached`);
    return Response.json({ error: "budget_exhausted" }, { status: 503 });
  }

  let reply;
  try {
    reply = await chatJson(config, system, text.trim(), { maxTokens: MAX_OUTPUT_TOKENS });
  } catch (e) {
    await reservation.settle(0).catch(() => {});
    console.error(`[intake ${INTAKE_PROMPT_VERSION}]`, e instanceof LlmError ? e.message : e);
    return Response.json({ error: "llm_unavailable" }, { status: 503 });
  }
  const cost = estimateCostUsd(config.model, reply.inputTokens, reply.outputTokens);
  await reservation.settle(cost).catch((e) => console.error("[intake] settle failed:", e));

  let parsed;
  try {
    parsed = parseIntakeOutput(extractJson(reply.text));
  } catch {
    parsed = { ok: false as const, reason: "invalid" as const, problems: ["Reply was not valid JSON."] };
  }
  console.info(
    `[intake ${INTAKE_PROMPT_VERSION}] model=${config.model} in=${reply.inputTokens} out=${reply.outputTokens} cost=$${cost.toFixed(5)} ok=${parsed.ok}`,
  );

  if (!parsed.ok) {
    if (parsed.reason === "not_llm_usage") {
      return Response.json({ error: "not_llm_usage" }, { status: 422 });
    }
    console.warn(`[intake ${INTAKE_PROMPT_VERSION}] rejected:`, parsed.problems.slice(0, 5));
    return Response.json({ error: "unparseable" }, { status: 422 });
  }
  return Response.json({ lines: parsed.lines, assumptions: parsed.assumptions });
}
