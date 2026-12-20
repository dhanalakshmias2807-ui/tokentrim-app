# Unit economics

TokenTrim itself is free, so the question is: **what does one lead cost, and is it worth it to Meterline?**

> All funnel numbers below are **assumptions** for planning, not measurements. Costs come from the
> app's own price table and settings. Hosting prices should be re-checked on the providers' pricing
> pages before relying on them.

## Cost of running TokenTrim

### Per plain-English intake call (the only part that costs money per use)

| Item | Estimate |
|---|---|
| System prompt | ~2,700 characters ≈ 700–900 tokens |
| User's description | up to 2,000 characters ≈ 500 tokens (usually much less) |
| Model's answer (JSON + reasoning) | ~300–800 tokens |
| Model | gpt-oss-20b on Groq: $0.17 in / $0.36 out per 1M tokens |
| **Cost per call** | about (1,400 × $0.17 + 800 × $0.36) / 1M ≈ **$0.0005** (one twentieth of a cent) |

The **daily spend cap** (default **$1/day**) allows roughly **2,000 intake calls a day** before the
box switches off and people use the free form instead. The form itself costs nothing per use: all
the math runs in the browser.

### Fixed monthly costs

| Item | Now | At commercial launch |
|---|---|---|
| Vercel hosting | Hobby plan, $0 (non-commercial use only) | Pro plan (paid per team member; check vercel.com/pricing) |
| Neon Postgres | Free plan | Free plan is enough for thousands of leads |
| Resend email | Free tier (not switched on yet) | Free tier, then paid once volume needs it |
| LLM | ≤ $1/day cap → **≤ $30/month** | Same cap, raised only if leads justify it |

## Cost per lead (example)

Assumed funnel for **1,000 visitors a month**:

| Step | Assumed rate | People |
|---|---|---|
| Visitors | | 1,000 |
| Finish a report | 40% | 400 |
| Use the plain-English box | 50% of those | 200 calls → **$0.10** of LLM |
| Leave their email (lead) | 10% of reports | **40 leads** |

With about $20–30/month of fixed costs at launch, that's roughly **$0.50–$1 per lead**. Even at
10× fewer leads, it stays under **$10 per lead**, which is cheap for B2B software.

## Value of a lead to Meterline

Assumptions:
- A typical lead spends **$5,000/month** on LLM APIs (the ideal customer range is $1k–$50k).
- **5%** of leads sign a committed-capacity deal.
- Meterline keeps a **gross margin of 10%** on the spend that flows through it (unknown: a guess to
  show the math).

Value per lead ≈ 5% × ($5,000 × 12 months × 10%) = **$300 per lead per year**.

So even with very rough numbers, value per lead (~$300) is far above the cost per lead (~$1–$10).
**The real risk is not cost but volume and lead quality**, which is why [METRICS.md](METRICS.md)
tracks leads with big bills, not just the number of leads.

## What would change these numbers

- If most visitors use the plain-English box and the cap is raised, LLM cost grows. It's still about
  $0.50 per 1,000 calls.
- If abuse grows, the rate limits and the spend cap already protect the bill. The worst case is a
  day with the AI box switched off.
- The biggest unknowns are the conversion rate from lead to deal, and Meterline's margin. Both need
  real data.
