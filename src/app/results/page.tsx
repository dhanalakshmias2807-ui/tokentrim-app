import type { Metadata } from "next";
import Link from "next/link";
import Results from "@/components/Results";

export const metadata: Metadata = {
  title: "Your savings report · TokenTrim",
};

export default function ResultsPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-12">
      <header className="flex flex-col gap-2">
        <Link href="/" className="text-sm text-emerald-700 hover:underline dark:text-emerald-400">
          ← Edit workload
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Your savings report
        </h1>
      </header>
      <Results />
    </main>
  );
}
