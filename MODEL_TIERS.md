# Model quality tiers

> Draft (Day 2). Tier placements below are based on how each provider positions the model on its
> own pricing/model pages. Benchmark / leaderboard links for every placement are still to be added
> (planned for Day 3), as the brief requires.

Tiers: **1 = frontier**, **2 = strong mid-tier**, **3 = small / basic**.

| Model | Base tier | Source for placement (so far) |
|---|---|---|
| GPT-6.3 Astra | 1 | OpenAI pricing page (top model of the GPT-6 family) |
| GPT-6.2 Sol | 2 | OpenAI pricing page |
| GPT-6 Luna | 3 | OpenAI pricing page (smallest GPT-6 model) |
| Claude Fable 5.2 | 1 | Anthropic pricing page |
| Claude Opus 5.5 | 1 | Anthropic pricing page |
| Claude Sonnet 5.5 | 2 | Anthropic pricing page |
| Claude Haiku 5.5 | 3 | Anthropic pricing page |
| Gemini 4 Carbon | 1 | Google pricing page ("most capable reasoning model") |
| Gemini 3.8 Flash | 2 | Google pricing page ("most intelligent Flash model") |
| Gemini 3.1 Flash-Lite | 3 | Google pricing page |
| Mistral Large 4 | 2 | Mistral pricing page — judgment call, see below |
| Mistral Small 4 | 3 | Mistral pricing page |
| Ministral 3 (3B) | 3 | Mistral pricing page |
| DeepSeek V4 Pro | 2 | DeepSeek pricing page — judgment call |
| DeepSeek Flash | 3 | DeepSeek pricing page |
| gpt-oss-120b (Groq) | 2 | Groq models page — judgment call |
| gpt-oss-20b (Groq) | 3 | Groq models page |

## Task-type rules (in `src/lib/tiers.ts`)

- **Classification and summarisation** are well-defined tasks, so a tier-3 model counts as tier 2 for them.
- **"Must stay frontier"** accepts only tier 1.
- **"Good enough is fine"** accepts tier 1–2.
- **"Cheapest that works"** accepts tier 1–3, **except code and agentic tasks**, which still need tier 2 or better.

## Where judgment was used

- Mistral Large 4, DeepSeek V4 Pro and gpt-oss-120b are the providers' biggest models but are priced
  like mid-tier models; they are placed in tier 2 until benchmark data says otherwise.
