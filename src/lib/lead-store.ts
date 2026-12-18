import { neon } from "@neondatabase/serverless";
import type { Lead } from "./leads";

/**
 * Where leads are saved.
 * - DATABASE_URL set (production): Postgres (Neon's serverless driver, works on Vercel).
 * - No DATABASE_URL in development/tests: an in-memory list, so the app runs with no setup.
 * - No DATABASE_URL in production: saving fails loudly instead of losing leads silently.
 */
export interface LeadStore {
  save(lead: Lead): Promise<{ id: string }>;
}

export class LeadStoreUnavailable extends Error {}

export const LEADS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS leads (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at       timestamptz NOT NULL DEFAULT now(),
  email            text NOT NULL,
  company          text,
  role             text,
  current_monthly  numeric(12,2) NOT NULL,
  monthly_savings  numeric(12,2) NOT NULL,
  workload         jsonb NOT NULL
)`;

export function memoryLeadStore(): LeadStore & { leads: (Lead & { id: string })[] } {
  const leads: (Lead & { id: string })[] = [];
  return {
    leads,
    async save(lead) {
      const id = crypto.randomUUID();
      leads.push({ ...lead, id });
      return { id };
    },
  };
}

function postgresLeadStore(url: string): LeadStore {
  const sql = neon(url);
  let ready: Promise<unknown> | null = null;
  return {
    async save(lead) {
      // Create the table on first use, so setting DATABASE_URL is the only setup step.
      ready ??= sql.query(LEADS_TABLE_SQL).catch((e) => {
        ready = null;
        throw e;
      });
      await ready;
      const rows = await sql`
        INSERT INTO leads (email, company, role, current_monthly, monthly_savings, workload)
        VALUES (${lead.email}, ${lead.company}, ${lead.role}, ${lead.currentMonthly},
                ${lead.monthlySavings}, ${JSON.stringify(lead.workload)}::jsonb)
        RETURNING id`;
      return { id: String(rows[0].id) };
    },
  };
}

let store: LeadStore | null = null;

export function getLeadStore(): LeadStore {
  if (store) return store;
  const url = process.env.DATABASE_URL;
  if (url) store = postgresLeadStore(url);
  else if (process.env.NODE_ENV !== "production") store = memoryLeadStore();
  else throw new LeadStoreUnavailable("DATABASE_URL is not set");
  return store;
}
