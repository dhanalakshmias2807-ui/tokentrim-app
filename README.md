# TokenTrim

**TokenTrim** is a free tool that tells engineering teams how much they could save on their LLM API bill.
You describe your workload (which model, how many requests, how long the prompts are) and it shows which
cheaper models would meet your quality needs, which pricing levers you're missing (caching, batch, routing),
and your total monthly and annual savings. Built as a take-home assignment for the fictional company Meterline.

**Live app:** https://tokentrim-app.vercel.app

Built in 6 days (15–21 Dec 2026). Day-by-day notes: [BUILD_LOG.md](BUILD_LOG.md).
Built with the help of an AI coding assistant (Claude Code); see [RETRO.md](RETRO.md) for how.

## Documents

| File | What's in it |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the app works: cost engine, data, API routes, trade-offs |
| [DEVLOG.md](DEVLOG.md) | Technical log: decisions and problems, day by day |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Every price, with its official source and check date |
| [MODEL_TIERS.md](MODEL_TIERS.md) | Quality tier of every model, with benchmark links |
| [PROMPTS.md](PROMPTS.md) | The one LLM prompt (plain-English intake) and how its output is checked |
| [TESTS.md](TESTS.md) | The 42 automated tests and what was checked by hand |
| [GTM.md](GTM.md) | Who it's for and how it would reach them |
| [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) | Cost per use, cost per lead, value of a lead |
| [LANDING_COPY.md](LANDING_COPY.md) | Landing page text |
| [METRICS.md](METRICS.md) | North-star metric, funnel, guardrails, SQL queries |
| [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) | Customer research |
| [RETRO.md](RETRO.md) | My reflections on the week |

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests (Vitest)
npm run typecheck
npm run lint
```

Environment variables: all optional for local development; see [.env.example](.env.example).
The live app uses a Neon Postgres database (`DATABASE_URL`, set by Vercel's Neon integration).

## Project files

- `src/lib/pricing.ts`: official model prices ([PRICING_SOURCES.md](PRICING_SOURCES.md))
- `src/lib/tiers.ts`: quality tiers per task type ([MODEL_TIERS.md](MODEL_TIERS.md))
- `src/lib/engine.ts`: the deterministic cost engine (no AI in the math)
