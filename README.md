# TokenTrim

**TokenTrim** is a free tool that tells engineering teams how much they could save on their LLM API bill.
You describe your workload (which model, how many requests, how long the prompts are) and it shows which
cheaper models would meet your quality needs, which pricing levers you're missing (caching, batch, routing),
and your total monthly and annual savings. Built as a take-home assignment for the fictional company Meterline.

**Live app:** https://tokentrim-app.vercel.app

> 🚧 Work in progress (6-day build, 15–21 Dec 2026). See [BUILD_LOG.md](BUILD_LOG.md).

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
