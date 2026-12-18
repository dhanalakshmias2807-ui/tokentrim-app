import IntakeBox from "@/components/IntakeBox";
import WorkloadForm from "@/components/WorkloadForm";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-5 py-12">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
          TokenTrim
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50">
          Find out how much you could save on your LLM bill
        </h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          Tell us which models you call and how often. We compare official list prices across six
          providers and show what a cheaper model, routing, caching and batching would save, without
          dropping below the quality you need.
        </p>
      </header>
      <IntakeBox />
      <WorkloadForm />
    </main>
  );
}
