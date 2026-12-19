"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { encodeWorkload } from "@/lib/share";
import type { WorkloadLine } from "@/lib/types";
import { newLineId } from "@/lib/workload";
import { saveWorkload } from "@/lib/workload-store";

export default function ShareLink({ workload }: { workload: WorkloadLine[] }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/r/${encodeWorkload(workload)}`;
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <input
        readOnly
        aria-label="Share link"
        value={url}
        onFocus={(e) => e.target.select()}
        className="w-full truncate rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
      />
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            // Clipboard blocked: the link is still in the box to copy by hand.
          }
        }}
        className="whitespace-nowrap rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
      >
        {copied ? "Copied ✓" : "Copy link"}
      </button>
    </div>
  );
}

/** On a shared report: copy its workload into your own calculator to edit it. */
export function OpenInCalculator({ workload }: { workload: WorkloadLine[] }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        saveWorkload(workload.map((l) => ({ ...l, id: newLineId() })));
        router.push("/");
      }}
      className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
    >
      Edit these numbers in the calculator
    </button>
  );
}
