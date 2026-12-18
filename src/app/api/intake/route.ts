import {
  buildIntakeSystemPrompt,
  extractJson,
  INTAKE_MAX_CHARS,
  INTAKE_MIN_CHARS,
  INTAKE_PROMPT_VERSION,
  parseIntakeOutput,
} from "@/lib/intake";
import { chatJson, LlmError, llmConfig } from "@/lib/llm";

/**
 * POST /api/intake  { text: string }
 * 200 { lines, assumptions }                      -> the browser fills the form for review
 * 400 { error: "bad_input", message }             -> text missing / too short / too long
 * 422 { error: "not_llm_usage" | "unparseable" }  -> fall back to the manual form
 * 503 { error: "llm_unavailable" }                -> no API key or provider down: manual form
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

  let reply;
  try {
    reply = await chatJson(config, buildIntakeSystemPrompt(), text.trim());
  } catch (e) {
    console.error(`[intake ${INTAKE_PROMPT_VERSION}]`, e instanceof LlmError ? e.message : e);
    return Response.json({ error: "llm_unavailable" }, { status: 503 });
  }

  let parsed;
  try {
    parsed = parseIntakeOutput(extractJson(reply.text));
  } catch {
    parsed = { ok: false as const, reason: "invalid" as const, problems: ["Reply was not valid JSON."] };
  }
  console.info(
    `[intake ${INTAKE_PROMPT_VERSION}] model=${config.model} in=${reply.inputTokens} out=${reply.outputTokens} ok=${parsed.ok}`,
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
