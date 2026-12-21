# Architecture

TokenTrim is one Next.js 16 app (App Router, TypeScript, Tailwind) deployed on Vercel, with a
Neon Postgres database. Live: https://tokentrim-app.vercel.app

```
Browser                                   Vercel (Next.js server)                 Outside services
──────────────────────────────────        ──────────────────────────────          ────────────────
/  (form + plain-English box)             POST /api/intake ──► LLM (Groq, OpenAI-compatible)
   │  workload saved in localStorage         │  rate limit · spend cap ──► Neon: llm_spend
   │                                         └─ strict JSON check
   ▼
/results  ── analyseWorkload() runs        POST /api/leads ──► Neon: leads
   │         in the browser                  │  re-validates, recomputes savings
   │  share link /r/<code>                   └─► Resend (report email, optional)
   ▼
/r/<code> ── server-rendered report       /r/<code>/opengraph-image (PNG preview)
```

## The main idea: the numbers never come from an LLM

All savings are computed by plain TypeScript functions with unit tests
([`src/lib/engine.ts`](src/lib/engine.ts)), from official list prices
([`src/lib/pricing.ts`](src/lib/pricing.ts), sources in [PRICING_SOURCES.md](PRICING_SOURCES.md)).
The only LLM in the app turns a plain-English description into form fields, and the user
checks those before seeing any result ([PROMPTS.md](PROMPTS.md)).

## Cost engine: levers in a fixed order

For each workload line, `analyseLine()` applies five levers **one after the other**. Each lever
works on what is left after the ones before it, so savings are never counted twice and always add
up exactly to the total (there is a test for this):

1. **Cheaper model:** the cheapest model whose quality tier meets the user's bar ([MODEL_TIERS.md](MODEL_TIERS.md)).
2. **Routing:** if we kept a bigger model, send a share of "easy" requests to the same provider's
   smallest model. Assumed easy share by task: classification 60%, summarisation 40%, chat/RAG 30%,
   code 10%, agentic 0%. **This is an assumption, not a measurement.** The UI says so.
3. **Prompt caching:** the repeated prefix is billed at the cache-read price, with a 90% hit rate
   (misses pay the cache-write or input price). It never makes a line more expensive.
4. **Batch API:** the share of requests that can wait 24h pays the provider's batch rate (usually 50%).
5. **Meterline committed discount:** a flat 20% off what is left (assumption from the brief).

"Already efficient" means levers 1–4 save **less than 10%** of the bill. Lever 5 is left out,
because it always applies and would make every workload look inefficient.

## Data and state

| What | Where | Why |
|---|---|---|
| Workload being edited | Browser `localStorage` (`tokentrim.workload.v1`), read with `useSyncExternalStore` | Survives reloads, needs no account, and avoids hydration mismatches. Old or broken saves are cleaned by `sanitizeWorkload()` |
| Shared report | **Inside the URL** (`/r/1.<base64url JSON>`) | No database row, links never expire, and no personal data is inside. Decoding is strict: unknown models or bad numbers show the "not found" page (with `noindex`; the HTTP status is 200 because the report part streams in after the headers are sent) |
| Leads | Postgres table `leads` (Neon) | Email, optional company/role, the workload, and the savings **recomputed on the server** |
| LLM spend per day | Postgres table `llm_spend` | Shared by all server instances, so the cap holds |
| Rate-limit counters | Server memory | Simple. See the trade-offs below |

Tables are created automatically on first use (`CREATE TABLE IF NOT EXISTS`), so setting
`DATABASE_URL` is the only database setup. Without `DATABASE_URL`, development keeps leads in memory,
and production **refuses** to save them (HTTP 503) instead of losing them silently.

## API routes

| Route | Does | Protection |
|---|---|---|
| `POST /api/intake` | Plain English → workload lines via LLM | 15–2,000 characters; 5/min and 30/day per IP; daily $ cap (default $1, `LLM_DAILY_BUDGET_USD`); 20s timeout; strict output check; every failure → "use the form" |
| `POST /api/leads` | Saves a lead, emails the report | 5 per 10 min per IP; hidden honeypot field; consent checkbox required; email failure never loses the lead |

### Daily LLM spend cap

Before each call, the route **reserves** the worst-case cost (prompt length ÷ 3 as tokens, plus
2,000 output tokens, priced from our own price table) from today's budget. After the call, it corrects
the reservation to the real cost from the provider's token counts. Reserving first means two calls at
the same moment can't both use the same remaining money. Unknown models are priced at $10/$40 per 1M
tokens, so a configuration mistake makes the cap stricter, not looser.

## Pages

- `/`: static page with two client components: `IntakeBox` and `WorkloadForm`.
- `/results`: client component. Reads the saved workload and renders `ReportView`, plus share and email forms.
- `/r/[code]`: the static header is prerendered, and the report streams in inside `<Suspense>`
  (required by Next.js 16 Cache Components, because the page reads its URL). `noindex`.
- `opengraph-image.tsx` (site-wide and per report): 1200×630 PNG made with `next/og`.

## Configuration

Every setting is listed in [`.env.example`](.env.example). On Vercel, `DATABASE_URL` is set by the
Neon integration. `LLM_API_KEY` and `RESEND_API_KEY` are optional: without them the features switch
off politely and the rest of the app works.

## Trade-offs and what I'd change at scale

- **Rate limits live in memory.** Each Vercel instance counts on its own, so the real limit can be
  a few times higher under load. The money-related limit (the spend cap) is in Postgres. Next step:
  move counters to Postgres or a Redis service.
- **Share links contain the workload.** That's great for privacy and simplicity, but the links are
  long (~330 characters for two lines). If short links matter, store reports in a `reports` table
  with a random id.
- **Prices are hard-coded** with a "checked on" date. At scale, a scheduled job should re-check the
  pricing pages and alert when something changes (Gemini 3.8 Flash doubles on 1 Jan 2027).
- **One quality tier per model.** Real quality depends on the task; per-task benchmark scores would
  make recommendations safer.
- **Vercel Hobby plan** is for non-commercial use. A real Meterline launch would need Vercel Pro.
