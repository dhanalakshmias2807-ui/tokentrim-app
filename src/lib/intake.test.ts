import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/intake/route";
import { buildIntakeSystemPrompt, extractJson, parseIntakeOutput } from "./intake";
import { MODELS } from "./pricing";

const goodLine = {
  label: "Support bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 45000,
  avgInputTokens: 2000,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good_enough",
  cacheablePrefixShare: 0.8,
  batchableShare: 0,
};

describe("buildIntakeSystemPrompt", () => {
  it("lists every model id the parser accepts", () => {
    const prompt = buildIntakeSystemPrompt();
    for (const m of MODELS) expect(prompt).toContain(m.id);
  });
});

describe("parseIntakeOutput", () => {
  it("accepts a well-formed answer and gives each line a fresh id", () => {
    const r = parseIntakeOutput({ lines: [goodLine], assumptions: ["Guessed 300 output tokens."] });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.lines[0].modelId).toBe("gpt-6.3-astra");
      expect(r.lines[0].id).toBeTruthy();
      expect(r.assumptions).toEqual(["Guessed 300 output tokens."]);
    }
  });

  it("rejects unknown model ids instead of guessing", () => {
    const r = parseIntakeOutput({ lines: [{ ...goodLine, modelId: "gpt-4o" }] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems.join(" ")).toContain("gpt-4o");
  });

  it("rejects numbers sent as strings, fractions of requests and shares above 1", () => {
    for (const bad of [
      { requestsPerMonth: "45000" },
      { requestsPerMonth: 10.5 },
      { cacheablePrefixShare: 80 },
    ]) {
      expect(parseIntakeOutput({ lines: [{ ...goodLine, ...bad }] }).ok).toBe(false);
    }
  });

  it("reports text that is not about LLM usage separately", () => {
    const r = parseIntakeOutput({ lines: [], notAboutLlmUsage: true });
    expect(r).toEqual({ ok: false, reason: "not_llm_usage", problems: [] });
  });

  it("rejects an empty or missing lines array", () => {
    expect(parseIntakeOutput({ lines: [] }).ok).toBe(false);
    expect(parseIntakeOutput({}).ok).toBe(false);
    expect(parseIntakeOutput("lines").ok).toBe(false);
  });
});

describe("extractJson", () => {
  it("reads JSON wrapped in a markdown fence", () => {
    expect(extractJson('```json\n{"a": 1}\n```')).toEqual({ a: 1 });
  });
  it("throws when there is no JSON object", () => {
    expect(() => extractJson("Sorry, I can't help with that.")).toThrow();
  });
});

describe("POST /api/intake (fallbacks)", () => {
  const req = (body: unknown) =>
    new Request("http://localhost/api/intake", { method: "POST", body: JSON.stringify(body) });
  const text = "Our support bot uses GPT-6.3 Astra for about 1,500 chats a day.";

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns 503 so the user can use the form when no API key is configured", async () => {
    vi.stubEnv("LLM_API_KEY", "");
    const res = await POST(req({ text }));
    expect(res.status).toBe(503);
  });

  it("rejects text that is too short before calling the LLM", async () => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const res = await POST(req({ text: "hi" }));
    expect(res.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  const llmReplying = (content: string) =>
    vi.fn(async () =>
      Response.json({ choices: [{ message: { content } }], usage: { prompt_tokens: 900, completion_tokens: 120 } }),
    );

  it("returns 422 when the LLM answers with something that fails the schema", async () => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubGlobal("fetch", llmReplying(JSON.stringify({ lines: [{ ...goodLine, modelId: "made-up" }] })));
    const res = await POST(req({ text }));
    expect(res.status).toBe(422);
  });

  it("returns the checked lines when the LLM answer is valid", async () => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubGlobal("fetch", llmReplying(JSON.stringify({ lines: [goodLine], assumptions: [] })));
    const res = await POST(req({ text }));
    expect(res.status).toBe(200);
    const data = (await res.json()) as { lines: { modelId: string }[] };
    expect(data.lines[0].modelId).toBe("gpt-6.3-astra");
  });

  it("returns 503 when the LLM provider errors", async () => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("rate limited", { status: 429 })));
    const res = await POST(req({ text }));
    expect(res.status).toBe(503);
  });
});
