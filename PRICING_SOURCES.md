# Pricing sources

Every price used by the cost engine (`src/lib/pricing.ts`), with the official page it came from.
All prices are USD per 1M tokens, standard tier, short context, unless noted.

## OpenAI
Source: https://developers.openai.com/api/docs/pricing (redirect target of platform.openai.com/docs/pricing)

- gpt-6.3-astra: input $8.00 / output $40.00 per 1M tokens — checked 2026-12-16
- gpt-6.2-sol: input $2.00 / output $10.00 per 1M tokens — checked 2026-12-16
- gpt-6-luna: input $0.10 / output $0.50 per 1M tokens — checked 2026-12-16
- Prompt caching: cached input $0.40 (astra) / $0.10 (sol) / $0.01 (luna); cache write (30m) $10.00 / $2.50 / $0.125 — checked 2026-12-16
- Batch: 50% of standard input, cached input and output — checked 2026-12-16
- Not modelled: long-context (>272K input) rates, Fast mode, regional processing (+10%).

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing (redirect target of docs.anthropic.com/en/docs/about-claude/pricing)

- claude-fable-5-2 (Claude Fable 5.2): input $8 / output $40 per 1M tokens — checked 2026-12-16
- claude-opus-5-5 (Claude Opus 5.5): input $4 / output $20 per 1M tokens — checked 2026-12-16
- claude-sonnet-5-5 (Claude Sonnet 5.5): input $2 / output $10 per 1M tokens — checked 2026-12-16
- claude-haiku-5-5 (Claude Haiku 5.5, prompts up to 100K tokens): input $0.10 / output $0.50 per 1M tokens — checked 2026-12-16
- Prompt caching: write (5m) $10 / $5 / $2.50 / $0.125, read $0.20 / $0.20 / $0.10 / $0.01 — checked 2026-12-16
- Batch: 50% of input and output — checked 2026-12-16
- Not modelled: Haiku 5.5 >100K-token tier, Fast mode, data residency (1.1x).
- Note: the pricing page lists display names, not API IDs. The IDs above follow Anthropic's naming pattern; to be double-checked on the models overview page.

## Google (Gemini)
Source: https://aistudio.google.com/docs/pricing (redirect target of ai.google.dev/gemini-api/docs/pricing)

- gemini-4-carbon: input $4.00 / output $20.00, context cache $0.20 (implicit only) — checked 2026-12-16
- gemini-3.8-flash: input $0.75 / output $3.75, context cache $0.075 — checked 2026-12-16. **Doubles on 2027-01-01** to $1.50 / $7.50 / $0.15.
- gemini-3.1-flash-lite: input $0.25 (text) / output $1.50, context cache $0.025 — checked 2026-12-16
- Batch: 50% of input and output for all three — checked 2026-12-16
- Not modelled: cache storage per hour, Flex / Priority tiers, Gemini 4 cache-write change on 2027-01-12.

## Mistral
Source: https://docs.mistral.ai/inference/pricing (batch: FAQ on https://mistral.ai/pricing)

- Mistral Large 4: input $0.70 / output $2.10, cached input $0.07 — checked 2026-12-16
- Mistral Small 4: input $0.15 / output $0.60 — checked 2026-12-16
- Ministral 3 (3B): input $0.10 / output $0.10 — checked 2026-12-16
- Batch: "reduces the price by 50%" (general FAQ statement, applied to all three) — checked 2026-12-16

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing

- deepseek-v4-pro: input (cache miss) $1.32 / cache hit $0.044 / output $3.96 (peak) — checked 2026-12-16
- deepseek-flash: input (cache miss) $0.30 / cache hit $0.006 / output $1.20 (peak) — checked 2026-12-16
- We use **peak** prices on purpose (conservative). Off-peak is half.
- No batch API listed, so no batch saving is calculated for DeepSeek.

## Groq (open-weight models)
Source: https://console.groq.com/docs/models

- openai/gpt-oss-120b: input $0.33 / output $0.71 — checked 2026-12-16
- openai/gpt-oss-20b: input $0.17 / output $0.36 — checked 2026-12-16
- Llama 3.3 70B and Llama 3.1 8B are listed as "Contact sales" (no public price), so they are not in the engine.
- Cache and batch prices are on separate Groq docs pages not yet checked, so no caching/batch saving is calculated for Groq yet.
