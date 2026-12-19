import { neon } from "@neondatabase/serverless";
import { MODELS } from "./pricing";

/**
 * Daily cap on what the plain-English intake may spend on LLM calls.
 * Cost is estimated from the token counts the provider returns and our own price table.
 * Before each call we reserve the worst case; if that would pass the cap, the intake
 * switches off for the rest of the day (UTC) and people use the manual form.
 */
export const DEFAULT_DAILY_BUDGET_USD = 1;

/** Used if LLM_MODEL is not in our price table: deliberately expensive, so the cap stays safe. */
const UNKNOWN_MODEL_PRICE = { input: 10, output: 40 };

export function dailyBudgetUsd(): number {
  const raw = process.env.LLM_DAILY_BUDGET_USD;
  if (!raw) return DEFAULT_DAILY_BUDGET_USD;
  const v = Number(raw);
  return Number.isFinite(v) && v >= 0 ? v : DEFAULT_DAILY_BUDGET_USD;
}

export function estimateCostUsd(modelId: string, inputTokens: number, outputTokens: number): number {
  const p = MODELS.find((m) => m.id === modelId) ?? UNKNOWN_MODEL_PRICE;
  return (inputTokens * p.input + outputTokens * p.output) / 1_000_000;
}

/** Rough token count before we have the real one: about 3 characters per token (rounded up, to be safe). */
export function roughTokens(text: string): number {
  return Math.ceil(text.length / 3);
}

export function todayUtc(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export interface SpendStore {
  spentToday(): Promise<number>;
  add(usd: number): Promise<void>;
}

export function memorySpendStore(clock: () => Date = () => new Date()): SpendStore {
  const byDay = new Map<string, number>();
  return {
    async spentToday() {
      return byDay.get(todayUtc(clock())) ?? 0;
    },
    async add(usd) {
      const d = todayUtc(clock());
      byDay.set(d, (byDay.get(d) ?? 0) + usd);
    },
  };
}

function postgresSpendStore(url: string): SpendStore {
  const sql = neon(url);
  let ready: Promise<unknown> | null = null;
  const init = () =>
    (ready ??= sql
      .query("CREATE TABLE IF NOT EXISTS llm_spend (day date PRIMARY KEY, usd numeric(12,6) NOT NULL DEFAULT 0)")
      .catch((e) => {
        ready = null;
        throw e;
      }));
  return {
    async spentToday() {
      await init();
      const rows = await sql`SELECT usd FROM llm_spend WHERE day = ${todayUtc()}::date`;
      return rows.length ? Number(rows[0].usd) : 0;
    },
    async add(usd) {
      await init();
      await sql`
        INSERT INTO llm_spend (day, usd) VALUES (${todayUtc()}::date, ${usd})
        ON CONFLICT (day) DO UPDATE SET usd = llm_spend.usd + EXCLUDED.usd`;
    },
  };
}

let store: SpendStore | null = null;

export function getSpendStore(): SpendStore {
  store ??= process.env.DATABASE_URL ? postgresSpendStore(process.env.DATABASE_URL) : memorySpendStore();
  return store;
}

/**
 * Reserves the worst-case cost of one call if it fits in today's budget.
 * Reserving before the call (and correcting afterwards with `settle`) means two calls
 * at the same moment can't both squeeze under the cap using the same remaining money.
 */
export async function reserve(
  spend: SpendStore,
  worstCaseUsd: number,
  budgetUsd: number,
): Promise<null | { settle(actualUsd: number): Promise<void> }> {
  if ((await spend.spentToday()) + worstCaseUsd > budgetUsd) return null;
  await spend.add(worstCaseUsd);
  return { settle: (actualUsd) => spend.add(actualUsd - worstCaseUsd) };
}
