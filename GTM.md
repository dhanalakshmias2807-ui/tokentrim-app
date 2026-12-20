# Go-to-market

TokenTrim is a **free tool that brings Meterline qualified leads**: teams who are overspending on LLM
APIs and who could save more with Meterline's committed-capacity discount. People get real value for
free (the report); Meterline gets the email and the size of the bill of people who opted in.

> **Status:** these are plans and assumptions, not results. I haven't run any of these channels yet,
> and I don't have customer interviews to back them up (see [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md)).
> The first job after launch is to test them cheaply.

## Who it's for (ideal customer)

- **Who:** the engineering lead, CTO or founder at a startup or small product team that calls LLM APIs in production.
- **Size of problem:** roughly **$1,000–$50,000 a month** on LLM APIs. Below that, savings are too small
  to care about. Above it, companies usually have a platform team already doing this.
- **Trigger moments:** the first big invoice, a finance team asking "why did this double?", planning
  next year's budget, or a provider price change (Gemini 3.8 Flash doubles on 1 Jan 2027).
- **Why they'd trust it:** official list prices with sources, open benchmark links, no sign-up needed,
  and an honest "you're already efficient" answer when that's true.

## Positioning

> "Find out in 2 minutes how much of your LLM bill you could cut, without dropping below the quality you need."

What's different from a pricing table: TokenTrim looks at **your** workload and applies the levers in
order (cheaper model → routing → caching → batch → committed discount) without double counting.

## Channels (in the order I'd try them)

1. **Shareable reports as the growth loop.** Every report has a link with a preview image
   ("Save $15,689/year"). People share savings with their CTO or finance team, and each share
   brings a new visitor. This is built in already.
2. **Developer communities:** a "Show HN" post, and posts in LLM-developer subreddits and Discord
   servers, as a free calculator, with no sales pitch.
3. **LinkedIn and X posts** about concrete findings, e.g. "Most support bots don't need a frontier
   model: here's the math", with a link to a pre-filled report.
4. **Search pages** for comparisons people already search for ("GPT-6.3 Astra vs Mistral Large 4
   cost"), each with a pre-filled calculator. These are cheap to make from the price table.
5. **Price-change alerts:** when a provider changes prices, write a short post and email past users
   who opted in (e.g. the Gemini 3.8 Flash increase on 1 Jan 2027).
6. **Indian startup communities** (where I can reach people myself): founder WhatsApp/Slack groups
   and college incubators, to get the first real users and feedback.

## From lead to customer

1. The visitor gets a report (no sign-up).
2. They opt in with their email to receive it. Meterline gets the email, company, role, workload and estimated bill.
3. Meterline's team follows up first with the **biggest bills** (sorted in the `leads` table).
4. The offer: committed capacity at the 20% discount the report already shows.

## First 30 days after launch

| Week | Goal |
|---|---|
| 1 | 3–5 real conversations with teams using LLM APIs; watch them use the tool |
| 2 | Fix what confused them; publish one community post |
| 3 | Two comparison pages; one LinkedIn post with a real (anonymised) report |
| 4 | Review [METRICS.md](METRICS.md): which channel brought leads with the biggest bills? Double down on that one |

## Risks

- People may get the report and leave without leaving their email. Possible fix: the email
  could include a monthly price-change alert worth subscribing to.
- Savings depend on assumptions (routing share, cache hit rate). A wrong estimate hurts trust, so
  the report shows the assumptions openly.
- Providers' own tools may add similar calculators.
