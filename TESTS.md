# Tests

**42 automated tests** (Vitest), run on every push by GitHub Actions
([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): lint → type-check → tests.

```bash
npm test            # all tests, ~2 seconds
npm run typecheck   # next typegen && tsc --noEmit
npm run lint
```

## What is tested, and why

### Cost engine ([`src/lib/engine.test.ts`](src/lib/engine.test.ts), 9 tests)
The numbers are the product, so they get the most careful tests.
- Monthly cost matches a **hand calculation** from list prices (40,000 × (2,000 × $8 + 300 × $40) / 1M = $1,120).
- Never recommends a model **below the quality bar**.
- Keeps the current model when it's **already the cheapest** eligible one.
- **No double counting:** lever savings add up exactly to the total.
- Zero caching saving when nothing is cacheable; zero batch saving on a provider without a batch API.
- The committed discount is applied **last**, on what remains.
- No routing when already on the smallest model.
- Workload totals and the yearly figure (×12).

### Workload form and saved data ([`src/lib/workload.test.ts`](src/lib/workload.test.ts), 9 tests)
- Validation: empty lines rejected; fractions, negatives and shares outside 0–100% rejected; 0 output tokens allowed.
- `sanitizeWorkload`: non-arrays → empty; unknown models/tasks/quality → defaults; shares clamped; JSON round-trip unchanged.
- "Already efficient": true when only the committed discount is left, false for the example workload.
- Chart bars add up to the total saving.

### Plain-English intake ([`src/lib/intake.test.ts`](src/lib/intake.test.ts), 13 tests)
- The prompt lists **every model id** the parser accepts (so they can't drift apart).
- Parser: accepts a valid answer; **rejects** unknown model ids, numbers sent as strings, fractional
  requests, shares above 1, and empty or missing lines; reports "not about LLM usage" separately.
- `extractJson` handles markdown fences and throws on plain text.
- **Route fallbacks with a fake LLM** (`fetch` is mocked, no real API calls): no key → 503;
  text too short → 400 **without calling the LLM**; schema failure → 422; provider error (429) → 503; valid → 200.

### Leads ([`src/lib/leads.test.ts`](src/lib/leads.test.ts), 4 tests)
- Valid lead: email normalised, and savings **recomputed on the server** even when the request contains tampered numbers.
- Bad email, missing consent and empty workload are all reported.
- Honeypot field catches bots.
- In-memory store saves and returns an id.

### Limits, share links, email ([`src/lib/limits-share-email.test.ts`](src/lib/limits-share-email.test.ts), 7 tests)
- Rate limiter: allows up to the limit, blocks the next call, separate per IP, resets after the window.
- Spend cap: prices from our own table (unknown models priced high); refuses a call that would pass
  the budget; corrects the reservation after the call; **resets at the new UTC day** (fake clock).
- Intake route returns `budget_exhausted` **without calling the LLM** when the budget is $0.
- Share links round-trip (including Hindi text and emoji); broken, tampered and wrong-version codes are rejected.
- Report email **escapes HTML** in user-typed names (no `<script>` injection) and includes the link.

## Checked by hand (not automated)

Done in the browser on 17–19 Dec, desktop and mobile width:
- The form survives a page reload; "Load example", "Start over", add/remove lines.
- Error messages appear only after clicking "See my savings".
- Results page, the lever chart and its table view, and the "already efficient" message.
- Plain-English box with no API key → polite fallback message.
- Email form: errors, then success (a test lead saved in the live Neon database on 19 Dec).
- Share link opens on the live site; preview image renders (1200×630 PNG).
- No console errors.

## Not tested yet (honest list)

- The **real LLM** (no API key set up yet): only tested with a fake LLM.
- **Real email delivery** through Resend (no key yet).
- The Postgres code paths in automated tests (they need a database). Checked once by hand on the live site.
- No end-to-end browser tests (e.g. Playwright). These would be the next step.
