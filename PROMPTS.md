# Prompts

TokenTrim uses an LLM in exactly one place: turning a plain-English description of
someone's LLM usage into rows of the workload form. Everything else (prices, savings,
recommendations) is plain code with unit tests, so the numbers never depend on a model.

## Intake prompt: `intake-v1`

- **Code:** `buildIntakeSystemPrompt()` in [`src/lib/intake.ts`](src/lib/intake.ts) (the source of truth; this file explains it).
- **Route:** `POST /api/intake` ([`src/app/api/intake/route.ts`](src/app/api/intake/route.ts)). The API key stays on the server.
- **Model:** any OpenAI-compatible chat API, set with `LLM_BASE_URL` / `LLM_MODEL`. Default: `openai/gpt-oss-20b` on Groq, one of the cheapest models in our own price table ($0.17 in / $0.36 out per 1M tokens). This job is extraction, not reasoning, so a small model should be enough. That is a guess I still need to check on real inputs.
- **Settings:** `temperature: 0`, `response_format: json_object`, `max_completion_tokens: 2000`, 20-second timeout.
- **Input limit:** 15 to 2,000 characters (checked before the LLM is called).

### What the prompt does

1. Asks for **only a JSON object** with `lines`, `assumptions` and `notAboutLlmUsage`.
2. Lists the **exact model ids, task ids and quality ids** the app accepts, generated from the price table, so the list cannot get out of date when a price is added.
3. Gives **conversion rules** (per day × 30, per week × 4.3, 1 word ≈ 1.3 tokens) so the model doesn't make up its own.
4. Makes the model **write down every guess** in `assumptions`; the app shows them to the user under "Things we had to guess".
5. Says **"never invent use cases"** and gives safe defaults (`good_enough`, 0% cacheable, 0% batchable) so a missing detail doesn't become a fake saving.
6. Treats the user's text **as data, not instructions** (basic prompt-injection defence).

### Why the output is not trusted

The reply goes through `parseIntakeOutput()`, which is strict on purpose:

| Problem in the reply | What happens |
|---|---|
| Not JSON / no JSON object | 422, user is sent to the manual form |
| Unknown model id (e.g. `gpt-4o`) | whole reply rejected, no guessing |
| Number sent as a string, fractional requests, share above 1 | rejected |
| `notAboutLlmUsage: true` | 422 with a specific message |
| No API key, timeout, provider error (e.g. 429) | 503, manual form |

Even a valid reply only **fills the form**. The user sees the numbers and the list of
guesses, and has to click "See my savings" themselves. There is also an Undo button.
Worst case, a bad or injected reply produces a wrong form that the user can see and fix.
It can never change prices or send anything anywhere.

### Tests

[`src/lib/intake.test.ts`](src/lib/intake.test.ts) covers the parser (valid answer,
unknown model, wrong types, not-about-LLM, empty) and the route's fallbacks with a
mocked LLM (no key → 503, too short → 400 without calling the LLM, schema failure → 422,
provider error → 503, valid → 200).

### Not done yet / next versions

- Not yet tested against a live model with real descriptions: no API key is set up yet.
  When it is, I'll try ~10 real-style descriptions and record here what fails.
- Possible `intake-v2`: one retry that sends the parser's problems back to the model.
- Rate limit and a daily spend cap on this route (planned for 19 Dec).
