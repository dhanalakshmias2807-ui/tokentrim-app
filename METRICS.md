# Metrics

## North-star metric

**Qualified leads per week:** people who leave their email **and** whose current LLM bill is at
least **$1,000/month** (`leads.current_monthly >= 1000`).

Why this one: Meterline earns money only from teams big enough to buy committed capacity. Counting
all emails would reward the wrong thing.

## Funnel

| Step | Metric | How it's measured today |
|---|---|---|
| Visit | Unique visitors to `/` | Not yet. Next step: turn on Vercel Web Analytics |
| Start | Visitors who add a complete use case | Not yet (would need a client event) |
| Report | Visits to `/results` | Vercel Analytics (once on) |
| Lead | Rows in `leads` | ✅ Postgres (query below) |
| Qualified lead | Leads with `current_monthly >= 1000` | ✅ Postgres |
| Share | Visits to `/r/<code>` and preview-image requests | Vercel logs / Analytics |

## Health and guardrail metrics

| Metric | Why | Where |
|---|---|---|
| **Intake success rate** (`ok=true` share of `[intake]` log lines) | Shows whether the prompt works on real inputs | ✅ Server logs: every call logs model, tokens, cost and `ok` |
| **Intake fallback rate** (422 + 503 responses) | Too many means people are pushed to the form | ✅ Server logs |
| **LLM spend per day** | Must stay under the cap | ✅ `llm_spend` table |
| **Rate-limited requests** (429) | A spike means abuse or a limit that's too strict | Vercel logs |
| **Lead save failures** (503 from `/api/leads`) | Lost leads are lost money | ✅ Server logs (`[leads] save failed`) |
| **"Already efficient" share of reports** | If high, the tool may not be reaching people who overspend | Not yet |

## Useful queries (Neon SQL editor)

```sql
-- Leads and qualified leads per week
SELECT date_trunc('week', created_at) AS week,
       count(*) AS leads,
       count(*) FILTER (WHERE current_monthly >= 1000) AS qualified
FROM leads GROUP BY 1 ORDER BY 1 DESC;

-- Biggest opportunities first (for Meterline's follow-up)
SELECT created_at, email, company, current_monthly, monthly_savings
FROM leads ORDER BY current_monthly DESC LIMIT 20;

-- LLM spend per day against the cap
SELECT day, usd FROM llm_spend ORDER BY day DESC LIMIT 14;
```

## Targets for the first month (guesses to check against reality)

- 40 leads, of which 10 are qualified.
- Intake success rate above 80% on real descriptions.
- LLM spend: never hit the $1/day cap without a matching jump in leads.

## Not measured yet (honest)

There are no analytics events yet: no visitor counts or funnel steps before "lead". Adding Vercel
Web Analytics plus two custom events ("report viewed", "share link copied") would fill the gaps
without adding cookies.
