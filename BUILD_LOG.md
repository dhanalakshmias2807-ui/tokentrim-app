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

## Day 4 — 2026-12-18

**Hours worked:** 3

**Shipped today:**
- Plain-English intake: a text box above the form ("Our support bot uses GPT-6.3 Astra, about 1,500 chats a day…"). A server route (`/api/intake`) sends it to an LLM and the answer fills the form for the user to check, with a list of "things we had to guess" and an Undo button.
- The LLM's JSON is checked strictly (known model ids only, real numbers, shares 0–1). Anything wrong, a missing API key, a timeout or a provider error falls back to the manual form with a clear message.
- Works with any OpenAI-compatible API through `LLM_BASE_URL` / `LLM_MODEL`; default is gpt-oss-20b on Groq, one of the cheapest models in my own price table. The key stays on the server.
- `PROMPTS.md`: the prompt, why each rule is there, and how the output is checked.
- Leads: "Get this report by email" form on the results page (email, company, role, consent, hidden honeypot for bots). The server re-checks the workload and recomputes the savings itself instead of trusting numbers from the browser. Saved in Postgres (Neon) when `DATABASE_URL` is set, in memory during local development.
- `.env.example` listing every setting.
- 17 new tests (35 in total), including the intake route's fallbacks with a fake LLM.

**Learned:**
- An LLM answer should be treated like user input: validate everything, and let it only fill the form, never decide the numbers.
- A hidden "honeypot" field is a simple way to catch spam bots without a CAPTCHA.

**Stuck on:**
- Vitest didn't understand the `@/` import shortcut that Next.js uses, so tests couldn't import the API route. Fixed with a small `vitest.config.mts`.
- I don't have an LLM API key or a database yet, so the live LLM and Postgres paths are only tested with mocks so far.

**Tomorrow:** Email the report, shareable report link with a preview image, rate limits and a daily LLM spend cap, deploy on Vercel.

## Day 5 — 2026-12-19

**Hours worked:** 4

**Shipped today:**
- **Live on Vercel:** https://tokentrim-app.vercel.app, with a free Neon Postgres database (Singapore region) connected through Vercel's Storage tab. Every push to `main` deploys automatically.
- **Shareable report links** (`/r/<code>`): the workload is packed into the link itself, so no database row is needed, the link never expires and no email or name is inside it. Broken or edited links show a 404 instead of wrong numbers. Shared reports are hidden from search engines.
- **Preview images** (Open Graph): pasting a report link into WhatsApp/LinkedIn/Slack shows "Save $X/year" with the before/after monthly cost. The home page has its own preview image too.
- **Report email** through Resend after someone leaves their email. The lead is saved first, so a failed email never loses it. Not switched on yet: it needs a Resend key.
- **Rate limits:** plain-English intake 5 per minute and 30 per day per visitor; email form 5 per 10 minutes.
- **Daily LLM spend cap** (default $1/day): before each AI call the worst-case cost is reserved from today's budget using my own price table, then corrected to the real cost afterwards. When the budget is used up, the box asks people to use the form.
- 7 new tests (42 in total). The production build (`next build`) passes.

**Learned:**
- Next.js 16 with Cache Components wants pages that read the URL to load inside `<Suspense>`, and it doesn't allow random ids (`crypto.randomUUID()`) while a page is prerendered. Both showed up as errors in the dev console, and I fixed them.
- Deploying was mostly clicking: import the GitHub repo, then add the database from the Storage tab. The database secret goes straight into the app's settings, so I never had to copy it.

**Stuck on:**
- Finding the Storage tab: it was further down the project's left menu.
- The rate limit is kept in each server's memory, so on Vercel it is approximate. The spend cap is kept in the database, so the cost limit is reliable.

**Tomorrow:** Write `ARCHITECTURE.md`, `RETRO.md` (my own reflections), `TESTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, and add benchmark sources to `MODEL_TIERS.md`.

## Day 6 — 2026-12-20

**Hours worked:** 3

**Shipped today:**
- `MODEL_TIERS.md`: every model's tier now has an independent benchmark source (checked today), with conflicts and missing data called out.
- **Changed a recommendation because of the evidence:** gpt-oss-120b moved from tier 2 to tier 3 (its Artificial Analysis score is far below other tier-2 models). The example support bot is now told to switch to Mistral Large 4 instead.
- `ARCHITECTURE.md`, `TESTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`.
- `RETRO.md`, including that I built this with an AI coding assistant, and a note in the README.
- `CUSTOMER_CONVERSATIONS.md`: an honest status. Nobody replied to my LinkedIn messages, so it lists who I contacted and what I wanted to learn, with no invented answers.

**Learned:**
- Benchmark websites don't agree with each other, so tiers should be rough bands with sources, not exact rankings.

**Stuck on:**
- Customer interviews: no replies to my LinkedIn invitations, and I ran out of free LinkedIn notes.

**Tomorrow:** Final checks of the live app and every file, then submit the Credex form before 11:59 PM.

## Day 7 — 2026-12-21 (submission day)

**Hours worked:** 2

**Shipped today:**
- Final checks: every required file is at the repo root, all document links work, no secrets are committed, 42 tests pass, and CI is green.
- Checked the live app (https://tokentrim-app.vercel.app): home, results, share links, preview images, the intake fallback and the email form's error checks all work. The live site shows the updated Mistral Large 4 recommendation.
- Found and documented one detail: a broken share link shows the "not found" page but returns HTTP 200, because the report loads in a streamed part of the page.

**Learned:**
- Checking the live site after deploying matters as much as checking on my laptop.

**Stuck on:** —

**Next:** Submit the Credex form today. If I get a next round, practise explaining TokenTrim in my own words.
