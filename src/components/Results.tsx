"use client";

import Link from "next/link";
import { analyseWorkload } from "@/lib/engine";
import { getModel, PRICES_CHECKED_ON } from "@/lib/pricing";
import { engineeringSavings, isAlreadyEfficient, LEVER_LABELS, savingsPercent } from "@/lib/report";
import type { LineResult, WorkloadLine } from "@/lib/types";
import { formatUSD, isValidLine, QUALITY_LABELS, TASK_LABELS } from "@/lib/workload";
import { useWorkload } from "@/lib/workload-store";
import LeadForm from "./LeadForm";
import LeverChart from "./LeverChart";
import ShareLink from "./ShareLink";

const TIER_NAMES = { 1: "Tier 1 · frontier", 2: "Tier 2 · mid", 3: "Tier 3 · small" } as const;

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <p className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">{value}</p>
      {sub && <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{sub}</p>}
    </div>
  );
}

function LineCard({ r, index }: { r: LineResult; index: number }) {
  const current = getModel(r.line.modelId);
  const recommended = getModel(r.recommendedModelId);
  const saved = r.currentCost - r.optimisedCost;
  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          {r.line.label || `Use case ${index + 1}`}
        </h3>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {TASK_LABELS[r.line.taskType]} · {QUALITY_LABELS[r.line.quality]} ·{" "}
          {r.line.requestsPerMonth.toLocaleString("en-US")} requests/month
        </p>
      </header>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Today</p>
          <p className="font-medium text-zinc-900 dark:text-zinc-100">{current.name}</p>
          <p className="tabular-nums text-zinc-700 dark:text-zinc-300">{formatUSD(r.currentCost)}/mo</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Recommended</p>
          <p className="font-medium text-zinc-900 dark:text-zinc-100">{recommended.name}</p>
          <p className="tabular-nums text-zinc-700 dark:text-zinc-300">{formatUSD(r.optimisedCost)}/mo with all levers</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">You save</p>
          <p className="text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatUSD(saved)}/mo
          </p>
        </div>
      </div>

      <p className="mt-3 text-sm text-zinc-700 dark:text-zinc-300">{r.reason}</p>

      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <div>
          <h4 className="mb-2 text-sm font-semibold text-zinc-800 dark:text-zinc-200">Step by step</h4>
          <ol className="flex flex-col gap-1 text-sm">
            {r.levers.map((l) => (
              <li key={l.lever} className="flex justify-between gap-3">
                <span className="text-zinc-700 dark:text-zinc-300">
                  {LEVER_LABELS[l.lever]}
                  <span className="block text-xs text-zinc-500 dark:text-zinc-400">{l.note}</span>
                </span>
                <span className="whitespace-nowrap tabular-nums text-zinc-900 dark:text-zinc-100">
                  −{formatUSD(l.savings)}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h4 className="mb-2 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            Top 3 cheapest models that meet your quality bar
          </h4>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs text-zinc-500 dark:text-zinc-400">
                <th className="py-1 font-normal">Model</th>
                <th className="py-1 font-normal">Quality</th>
                <th className="py-1 text-right font-normal">List price / mo</th>
              </tr>
            </thead>
            <tbody>
              {r.alternatives.map((a) => (
                <tr key={a.modelId} className="border-t border-zinc-100 dark:border-zinc-900">
                  <td className="py-1 text-zinc-900 dark:text-zinc-100">
                    {getModel(a.modelId).name}
                    {a.modelId === r.line.modelId && (
                      <span className="ml-1 text-xs text-zinc-500">(current)</span>
                    )}
                  </td>
                  <td className="py-1 text-zinc-600 dark:text-zinc-400">{TIER_NAMES[a.tier]}</td>
                  <td className="py-1 text-right tabular-nums">{formatUSD(a.monthlyCost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            List price before caching, batch and discounts.
          </p>
        </div>
      </div>
    </article>
  );
}

/**
 * The full report for a workload. Has no browser-only hooks, so it is also rendered on
 * the server for shared links (/r/<code>). `children` are extra sections (share, email).
 */
export function ReportView({
  lines,
  editable,
  children,
}: {
  lines: WorkloadLine[];
  editable: boolean;
  children?: React.ReactNode;
}) {
  const report = analyseWorkload(lines);
  const efficient = isAlreadyEfficient(report);

  return (
    <div className="flex flex-col gap-8">
      {efficient ? (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950">
          <h2 className="text-lg font-semibold text-emerald-900 dark:text-emerald-100">
            ✓ Good news: this setup is already spending efficiently
          </h2>
          <p className="mt-2 text-sm text-emerald-900 dark:text-emerald-200">
            Model choice, routing, caching and batching would only save{" "}
            {formatUSD(engineeringSavings(report))}/month (
            {Math.round((engineeringSavings(report) / report.currentMonthly) * 100)}% of the bill).
            We won&apos;t pretend otherwise. The main saving left is Meterline&apos;s committed-capacity
            discount, shown below.
          </p>
        </section>
      ) : null}

      <section aria-labelledby="headline">
        <h2 id="headline" className="sr-only">Summary</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Paid today" value={`${formatUSD(report.currentMonthly)}`} sub="per month, list price" />
          <Stat label="With TokenTrim" value={`${formatUSD(report.optimisedMonthly)}`} sub="per month" />
          <Stat
            label="Monthly saving"
            value={formatUSD(report.monthlySavings)}
            sub={`${Math.round(savingsPercent(report))}% less`}
          />
          <Stat label="Yearly saving" value={formatUSD(report.annualSavings)} sub="if usage stays the same" />
        </div>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-2 text-lg font-semibold text-zinc-900 dark:text-zinc-50">Where the savings come from</h2>
        <LeverChart savingsByLever={report.savingsByLever} total={report.monthlySavings} />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Use case by use case</h2>
        {report.lines.map((r, i) => (
          <LineCard key={r.line.id} r={r} index={i} />
        ))}
      </section>

      {children}

      <footer className="text-xs text-zinc-500 dark:text-zinc-400">
        Prices are official list prices checked on {PRICES_CHECKED_ON}. The committed discount is an
        assumed flat 20% from Meterline. Routing assumes a share of requests are easy enough for the
        provider&apos;s smallest model; test this on your own traffic before switching.{" "}
        {editable ? (
          <Link href="/" className="underline">Edit workload</Link>
        ) : (
          <Link href="/" className="underline">Check your own LLM bill</Link>
        )}
      </footer>
    </div>
  );
}

export default function Results() {
  const lines = useWorkload();

  if (lines === null) {
    return <p className="text-sm text-zinc-500">Loading your results…</p>;
  }

  const valid = lines.filter(isValidLine);
  if (valid.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <p className="text-zinc-800 dark:text-zinc-200">
          There is no complete workload to analyse yet.
        </p>
        <Link href="/" className="mt-3 inline-block font-medium text-emerald-700 hover:underline dark:text-emerald-400">
          ← Describe your workload
        </Link>
      </div>
    );
  }

  const skipped = lines.length - valid.length;

  return (
    <div className="flex flex-col gap-8">
      {skipped > 0 && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          {skipped} incomplete use case{skipped > 1 ? "s were" : " was"} left out.{" "}
          <Link href="/" className="underline">Fix it</Link>
        </p>
      )}
      <ReportView lines={valid} editable>
        <section className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Share this report</h2>
          <p className="mb-3 mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Anyone with the link sees these numbers (no email or name is included).
          </p>
          <ShareLink workload={valid} />
        </section>

        <section className="relative rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Get this report by email</h2>
          <p className="mb-4 mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            We&apos;ll send you a copy, and Meterline can help you apply these savings.
          </p>
          <LeadForm workload={valid} />
        </section>
      </ReportView>
    </div>
  );
}
