import { analyseWorkload } from "./engine";
import type { WorkloadLine } from "./types";
import { isValidLine, sanitizeWorkload } from "./workload";

export interface Lead {
  email: string;
  company: string | null;
  role: string | null;
  /** The workload the report was built from (re-checked on the server). */
  workload: WorkloadLine[];
  /** Recomputed on the server; numbers sent by the browser are never trusted. */
  currentMonthly: number;
  monthlySavings: number;
}

export type LeadCheck = { ok: true; lead: Lead } | { ok: false; errors: Record<string, string> };

// Deliberately simple: something@something.tld, no spaces. Real proof is the email arriving.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function optionalText(v: unknown, max: number): string | null | undefined {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v !== "string" || v.trim().length > max) return undefined;
  return v.trim() || null;
}

/** Validates a lead submitted from the results page. */
export function checkLead(input: unknown): LeadCheck {
  const errors: Record<string, string> = {};
  const r = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;

  // Honeypot: a hidden field real people never fill in. Bots usually do.
  if (typeof r.website === "string" && r.website !== "") errors.website = "Spam check failed.";

  const email = typeof r.email === "string" ? r.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 254) errors.email = "Enter a valid email address.";

  const company = optionalText(r.company, 100);
  if (company === undefined) errors.company = "Keep the company name under 100 characters.";
  const role = optionalText(r.role, 60);
  if (role === undefined) errors.role = "Keep the role under 60 characters.";

  if (r.consent !== true) errors.consent = "Please tick the box so we can email you.";

  const workload = sanitizeWorkload(r.workload).filter(isValidLine);
  if (workload.length === 0) errors.workload = "There is no valid workload to attach.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const report = analyseWorkload(workload);
  return {
    ok: true,
    lead: {
      email,
      company: company ?? null,
      role: role ?? null,
      workload,
      currentMonthly: Math.round(report.currentMonthly * 100) / 100,
      monthlySavings: Math.round(report.monthlySavings * 100) / 100,
    },
  };
}
