# Model quality tiers

Tiers: **1 = frontier**, **2 = strong mid-tier**, **3 = small / basic**. The tier decides which
models TokenTrim may recommend for a given quality requirement (see the rules below). Code:
[`src/lib/tiers.ts`](src/lib/tiers.ts); base tiers live in [`src/lib/pricing.ts`](src/lib/pricing.ts).

## How the tiers were chosen

1. Start from how each provider positions the model (flagship / mid / small) on its own pricing page.
2. Check that against independent benchmark aggregators (checked **2026-12-20**).
3. When the evidence disagrees with the provider's positioning, the benchmark wins (see gpt-oss-120b).

**Caveat:** the aggregators disagree with each other. Artificial Analysis changed its Intelligence
Index version during 2026 (v4.3.x → v5), and scores also depend on the reasoning setting (Low / High /
Max). So I use the numbers only as **coarse bands**, never as a precise ranking, and I quote the version
or setting next to each number where the source gives one.

## Tier table with sources

| Model | Tier | Evidence (checked 2026-12-20) |
|---|---|---|
| GPT-6.3 Astra | 1 | Top 3 on every leaderboard I checked: #1 on [LLMBenchmark](https://llmbenchmark.ai/) (91.1), #1 on [BenchLM](https://benchlm.ai/) BenchAlign v6.0 (95), #2 on [BenchLeader](https://www.benchleader.com/leaderboard) (82.9) |
| Claude Fable 5.2 | 1 | #1 on [BenchLeader](https://www.benchleader.com/leaderboard) (86.3), #2 on [LLMBenchmark](https://llmbenchmark.ai/) and [BenchLM](https://benchlm.ai/) |
| Gemini 4 Carbon | 1 | #4 on [LLMBenchmark](https://llmbenchmark.ai/) (87.0) |
| Claude Opus 5.5 | 1 | #5 on [LLMBenchmark](https://llmbenchmark.ai/) (86.0) |
| Claude Sonnet 5.5 | 2 | Artificial Analysis: 36 (Low) / 47 (High) / 55 (Max); [comparison pages](https://artificialanalysis.ai/models/comparisons/claude-sonnet-5-5-high-vs-gemini-3-8-flash) |
| Gemini 3.8 Flash | 2 | Artificial Analysis: 33 (Low) / 41 (High); [comparison page](https://artificialanalysis.ai/models/comparisons/claude-sonnet-5-5-low-vs-gemini-3-8-flash-low) |
| GPT-6.2 Sol | 2 | **No independent listing found** under this name. Kept at tier 2 from OpenAI's own positioning (middle of the GPT-6 family). Needs checking. |
| DeepSeek V4 Pro | 2 | Artificial Analysis: 52 (Max), second among open-weights reasoning models ([article](https://artificialanalysis.ai/articles/deepseek-is-back-among-the-leading-open-weights-models-with-v4-pro-and-v4-flash)) |
| Mistral Large 4 | 2 | **Conflicting:** 24 (High) on the [Artificial Analysis model page](https://artificialanalysis.ai/models/mistral-large-4), but 38 for the Preview on index v4.3.2 per [Tom's Hardware](https://www.tomshardware.com/tech-industry/artificial-intelligence/independent-tests-rank-mistrals-new-trillion-parameter-large-4-the-best-ai-model-outside-the-u-s-and-china-but-chinese-open-weights-still-overcome-europes-best-efforts). Kept at tier 2, but it's the weakest tier-2 model |
| Claude Haiku 5.5 | 3 | Artificial Analysis Intelligence Index v5: ~36.5 (as reported by [benchmarklist.com](https://benchmarklist.com/benchmarks/artificial_analysis_intelligence_index/)) |
| GPT-6 Luna | 3 | Artificial Analysis Intelligence Index v5: 27.9 (same source) |
| Gemini 3.1 Flash-Lite | 3 | [Artificial Analysis model page](https://artificialanalysis.ai/models/gemini-3-1-flash-lite) (low score; Google's cheapest model) |
| **gpt-oss-120b (Groq)** | **3** (was 2) | Artificial Analysis index v4.3.2: **12** (High) ([comparison page](https://artificialanalysis.ai/models/comparisons/gpt-oss-120b-vs-mistral-large)). That is far below every tier-2 model, so I **moved it to tier 3** on Day 6 |
| gpt-oss-20b (Groq) | 3 | Smaller sibling of gpt-oss-120b ([Artificial Analysis analysis](https://artificialanalysis.ai/articles/analysis-openai-gpt-oss-models)) |
| Mistral Small 4 | 3 | Mistral's small model; no independent score found |
| Ministral 3 (3B) | 3 | 3B parameters; **no independent score found**. Tier 3 is the lowest tier, so this is the safe choice |

### What changed on Day 6

gpt-oss-120b moved from tier 2 to tier 3. Before, the example "support bot" (GPT-6.3 Astra,
quality "good enough") was told to switch to gpt-oss-120b. Now it is told to switch to
**Mistral Large 4**. Total savings for the example barely changed ($1,307 → $1,299 a month), but
the recommendation is now backed by evidence.

## Task-type rules (in `src/lib/tiers.ts`)

- **Classification and summarisation** are well-defined tasks, so a tier-3 model counts as tier 2 for them.
- **"Best available (frontier)"** accepts only tier 1.
- **"Good enough"** accepts tiers 1–2.
- **"Cheapest that works"** accepts tiers 1–3, **except code and agentic tasks**, which still need tier 2 or better.

## Known weaknesses

- One number per model hides a lot: a model can be great at code and weak at long documents. A
  per-task tier (using coding / RAG / agentic sub-scores) would be the next improvement.
- Two models (GPT-6.2 Sol, Ministral 3) have no independent score yet.
- Aggregator sites disagree. Before relying on this for real money, test the recommended model on
  your own prompts.
