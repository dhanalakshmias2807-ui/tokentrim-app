import type { LeverId, ReportResult } from "./types";

export const LEVER_LABELS: Record<LeverId, string> = {
  downgrade: "Cheaper model",
  routing: "Routing easy requests",
  caching: "Prompt caching",
  batch: "Batch API",
  committed: "Meterline committed discount",
};

export const LEVER_ORDER: LeverId[] = ["downgrade", "routing", "caching", "batch", "committed"];

/**
 * If the engineering levers (everything except Meterline's flat discount) would save
 * less than this share of the bill, we tell the user honestly that their setup is
 * already efficient instead of inventing savings.
 */
export const EFFICIENT_THRESHOLD = 0.1;

/** Savings from the four engineering levers, i.e. excluding the committed discount. */
export function engineeringSavings(report: ReportResult): number {
  return (
    report.savingsByLever.downgrade +
    report.savingsByLever.routing +
    report.savingsByLever.caching +
    report.savingsByLever.batch
  );
}

export function isAlreadyEfficient(report: ReportResult): boolean {
  if (report.currentMonthly <= 0) return false;
  return engineeringSavings(report) / report.currentMonthly < EFFICIENT_THRESHOLD;
}

export function savingsPercent(report: ReportResult): number {
  return report.currentMonthly > 0 ? (report.monthlySavings / report.currentMonthly) * 100 : 0;
}
