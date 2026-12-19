import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReportView } from "@/components/Results";
import { OpenInCalculator } from "@/components/ShareLink";
import { analyseWorkload } from "@/lib/engine";
import { decodeWorkload } from "@/lib/share";
import { formatUSD } from "@/lib/workload";

export async function generateMetadata({ params }: PageProps<"/r/[code]">): Promise<Metadata> {
  const { code } = await params;
  const lines = decodeWorkload(code);
  if (!lines) return { title: "Report not found · TokenTrim" };
  const r = analyseWorkload(lines);
  const title = `Save ${formatUSD(r.monthlySavings)}/month on LLM costs · TokenTrim`;
  const description = `From ${formatUSD(r.currentMonthly)} to ${formatUSD(r.optimisedMonthly)} a month with a cheaper model, routing, caching and batching.`;
  return {
    title,
    description,
    // Shared reports are for the people they're sent to, not for search engines.
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Reads the code from the URL, so it renders per request inside <Suspense> (Cache Components). */
async function SharedReport({ params }: { params: PageProps<"/r/[code]">["params"] }) {
  const { code } = await params;
  const lines = decodeWorkload(code);
  if (!lines) notFound();
  return (
    <>
      <div>
        <OpenInCalculator workload={lines} />
      </div>
      <ReportView lines={lines} editable={false} />
    </>
  );
}

export default function SharedReportPage({ params }: PageProps<"/r/[code]">) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-12">
      <header className="flex flex-col gap-3">
        <Link href="/" className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
          TokenTrim
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Shared LLM savings report
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Someone shared this report with you. The numbers are recalculated with today&apos;s prices.
        </p>
      </header>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading report…</p>}>
        <SharedReport params={params} />
      </Suspense>
    </main>
  );
}
