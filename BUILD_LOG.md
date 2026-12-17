# Build log

## Day 1 — 2026-12-15

**Hours worked:** 0

**Shipped today:** Nothing. The assignment arrived on Internshala today; I was busy finishing other internship applications and did not start.

**Learned:** —

**Stuck on:** —

**Tomorrow:** Read the brief properly, set up the project and start the cost engine.

## Day 2 — 2026-12-16

**Hours worked:** 2

**Shipped today:**
- Installed Node.js and created the Next.js + TypeScript + Tailwind project (named it **TokenTrim**).
- Read the official pricing pages of OpenAI, Anthropic, Google, Mistral, DeepSeek and Groq, and put every price in `src/lib/pricing.ts` and `PRICING_SOURCES.md`.
- First version of the cost engine (`src/lib/engine.ts`): model downgrade → routing → caching → batch → committed capacity, applied in that order so savings are never counted twice.
- 9 unit tests with Vitest (all passing), and a GitHub Actions CI workflow (lint, type-check, tests).
- Draft `MODEL_TIERS.md`.

**Learned:**
- Prices change a lot: third-party "pricing" blogs disagreed with each other, so I only trusted the official pages. Gemini 3.8 Flash doubles in price on 1 Jan 2027.
- Some providers have no public price for some models (Groq lists Llama as "Contact sales"), so I used gpt-oss on Groq as the open-weight option instead.
- DeepSeek has peak and off-peak prices; I chose peak to stay conservative.

**Stuck on:**
- One of my own tests was wrong: I assumed GPT-6 Luna was the cheapest model, but Ministral 3 (3B) is cheaper. The engine was right; I fixed the test.
- `npm install vitest` failed because of an `@types/node` version conflict; fixed by upgrading `@types/node` to v24.

**Tomorrow:** Workload input form (multiple lines, saved across reloads) and the first version of the results page. Start contacting people for the customer conversations.

## Day 3 — 2026-12-17

**Hours worked:** 3

**Shipped today:**
- Workload input form on the home page: one card per use case (model, task, quality needed, requests per month, average input/output tokens, % repeated prompt prefix, % that can wait 24h). Add, remove, "Load example" and "Start over".
- The form is saved in the browser (localStorage), so a reload or closing the tab does not lose it. Saved data is cleaned on load, so an old or broken save cannot crash the page.
- Field checks with clear messages (whole numbers, sensible upper limits, 0–100%).
- Results page (`/results`): four headline numbers (today, with TokenTrim, monthly and yearly saving), a bar chart of savings per lever (with a table view), and for every use case: today vs recommended model, step-by-step lever savings, and the top 3 cheapest models that meet the quality bar.
- Honest "you're already efficient" message when model choice, routing, caching and batching together would save less than 10% of the bill.
- 9 new tests (18 in total), all passing.

**Learned:**
- Reading localStorage during the first render causes a mismatch between the server and browser HTML; React's `useSyncExternalStore` solves this by showing "Loading…" on the server and the saved data in the browser.
- The 20% Meterline discount always applies, so I measure "already efficient" without it. Otherwise no workload could ever count as efficient.

**Stuck on:**
- Lever notes said "Cache the repeated prompt prefix" even when the saving was $0 (some models have no cache price). Changed the notes to explain why there is no saving.

**Tomorrow:** Plain-English intake with an LLM (server route, schema validation, fallback to this form), `PROMPTS.md`, and a database for leads.
