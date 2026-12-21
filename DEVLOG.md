# Dev log

A technical log of the decisions I made and the problems I hit, day by day. It is taken from the commit history and from [BUILD_LOG.md](BUILD_LOG.md), which records my hours and what I learned. I built TokenTrim with the help of an AI coding assistant (Claude Code); see [RETRO.md](RETRO.md).

## 15 Dec: Day 1

No code yet. The assignment arrived and I did not start.

## 16 Dec: Day 2 (project setup and cost engine)

Commits: `981c460`, `c1cbf9c`, `f3a2706`

**Decisions**
- **Stack:** Next.js (App Router) with TypeScript and Tailwind, which gives one codebase for the pages and the API routes, and deploys to Vercel for free. Tests use Vitest, and CI runs on GitHub Actions (lint → type-check → tests).
- **Prices are data, not logic.** Every model price lives in `src/lib/pricing.ts` with an official source in `PRICING_SOURCES.md`. I did not use third-party pricing blogs.
- **Fixed lever order:** model downgrade → routing → caching → batch → committed capacity. Each lever works on the bill left by the one before it, so savings are never counted twice.
- **DeepSeek:** used peak prices, to stay conservative.

**Problems**
- `npm install vitest` failed with an `@types/node` version conflict. Fixed by upgrading `@types/node`.
- One test assumed the wrong model was the cheapest. The engine was right, so I fixed the test.
- CI type-check failed because Next.js route types did not exist yet. Fixed by running `next typegen` before `tsc` (`f3a2706`).

## 17 Dec: Day 3 (form and results page)

Commits: `8f911cb`, `cc6371e`

**Decisions**
- **Workload saved in `localStorage`,** read through React's `useSyncExternalStore` so the server render and the browser render match (no hydration errors).
- **Validation in one place** (`src/lib/workload.ts`), shared by the form and later by the API and share links.
- **"Already efficient" rule:** if levers 1–4 save under 10% of the bill, the results page says so, instead of pushing small savings.
- **Chart:** one-colour bar chart of savings per lever, with a table view for accessibility.

**Problems**
- Vitest could not resolve the `@/` import alias. Fixed with an alias in `vitest.config.mts`.

## 18 Dec: Day 4 (plain-English intake and leads)

Commits: `55f4335`, `06d7f50`

**Decisions**
- **The LLM only fills the form; it never does the maths.** `/api/intake` asks an OpenAI-compatible model (Groq by default) for strict JSON, and `parseIntakeOutput` rejects anything outside the schema. The cost engine still computes every number. The prompt is versioned in `PROMPTS.md`.
- **Fallback with no API key:** the API returns `llm_unavailable` and the page tells the user to use the form.
- **Leads:** stored in Neon Postgres (in memory during local development). The server re-validates the workload and recomputes the savings instead of trusting the browser. A hidden honeypot field catches bots.

**Problems**
- The `server-only` package was not installed, so I removed that import.
- Lint warnings for unused variables in a test; fixed with a small helper.

## 19 Dec: Day 5 (sharing, email, limits, deploy)

Commits: `6d91a02`, `9490539`, `3c37659`

**Decisions**
- **Share links hold the workload inside the URL** (`/r/1.<base64url JSON>`), so there is no database row and no personal data, and links never expire. Decoding is strict. Shared pages are `noindex`.
- **Open Graph preview images** with `next/og`, for the home page and every shared report.
- **Rate limits:** intake allows 5 per minute and 30 per day per IP; leads allow 5 per 10 minutes.
- **Spend cap:** each LLM call reserves its worst-case cost first, then settles the real cost, against a daily budget ($1 by default) stored in Postgres.
- **Email:** the report is sent through Resend. All user text is HTML-escaped.
- **Deployed** to Vercel, with Neon Postgres connected through the Vercel integration.

**Problems**
- Next.js refused to prerender `/r/[code]` because `crypto.randomUUID()` ran during prerendering. Fixed by giving decoded lines fixed defaults instead of new random ids.
- "Runtime data during prerendering": `params` was read outside `<Suspense>`. Fixed by moving the report into an async component inside `<Suspense>`.

## 20 Dec: Day 6 (documents and benchmark check)

Commits: `b916723`, `5d12da6`, `55fb300`, `6584717`

**Decisions**
- **Checked the model tiers against public benchmarks** (sources in `MODEL_TIERS.md`) and moved `gpt-oss-120b` from tier 2 to tier 3.
- Wrote ARCHITECTURE, TESTS (42 tests), GTM, UNIT_ECONOMICS, LANDING_COPY, METRICS and RETRO.
- **CUSTOMER_CONVERSATIONS.md is honest:** I contacted 3 people and nobody replied, so it lists who I contacted and what I wanted to learn, with no made-up quotes.

**Problems**
- Benchmark sites disagree with each other, so tiers are a judgement call; the sources are listed so anyone can check them.

## 21 Dec: Day 7 (final checks)

Commits: `7bdfbd0`, `6cf9b51`, and this file

**Checks:** every required file is at the repo root; links work; no secrets are committed; 42 tests pass; CI is green. On the live site I checked the pages, share links, preview images, the intake fallback and the lead form errors.

**Found:** a broken share link shows the "not found" page but returns HTTP 200, because that part of the page streams in after the headers are sent. It still has `noindex`. I documented this in ARCHITECTURE.md (`7bdfbd0`) instead of changing code on deadline day.

## Still not done

- The LLM intake and the report email are switched off on the live site, because the Groq and Resend API keys are not set.
- No real customer conversations yet.
