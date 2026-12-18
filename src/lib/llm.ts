/**
 * Minimal client for any OpenAI-compatible chat-completions API (Groq, OpenAI,
 * DeepSeek, Mistral, Google's OpenAI-compatible endpoint, Vercel AI Gateway...).
 * Configured with environment variables, so the key never reaches the browser:
 *   LLM_API_KEY   required; without it the plain-English intake is switched off
 *   LLM_BASE_URL  default https://api.groq.com/openai/v1
 *   LLM_MODEL     default openai/gpt-oss-20b (one of the cheapest models in our own price table)
 */
export interface LlmConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

export function llmConfig(): LlmConfig | null {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) return null;
  return {
    apiKey,
    baseUrl: (process.env.LLM_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, ""),
    model: process.env.LLM_MODEL || "openai/gpt-oss-20b",
  };
}

export interface LlmReply {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export class LlmError extends Error {}

export async function chatJson(
  config: LlmConfig,
  system: string,
  user: string,
  { timeoutMs = 20_000, maxTokens = 2_000 } = {},
): Promise<LlmReply> {
  let res: Response;
  try {
    res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0,
        max_completion_tokens: maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new LlmError(`LLM request failed: ${(e as Error).name}`);
  }
  if (!res.ok) throw new LlmError(`LLM returned HTTP ${res.status}`);
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = data.choices?.[0]?.message?.content;
  if (typeof text !== "string") throw new LlmError("LLM reply had no message content");
  return {
    text,
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
  };
}
