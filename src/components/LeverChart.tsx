import { LEVER_LABELS, LEVER_ORDER } from "@/lib/report";
import type { LeverId } from "@/lib/types";
import { formatUSD } from "@/lib/workload";

/**
 * Horizontal bar chart of monthly savings per lever, in the order the engine applies them.
 * One series, so one hue and no legend; every bar is labelled directly with its value,
 * and the same numbers are available as a table for screen readers and printing.
 */
export default function LeverChart({
  savingsByLever,
  total,
}: {
  savingsByLever: Record<LeverId, number>;
  total: number;
}) {
  const max = Math.max(...LEVER_ORDER.map((l) => savingsByLever[l]), 0.01);
  return (
    <figure className="lever-chart">
      <figcaption className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
        Monthly savings by lever, applied top to bottom. Each lever only counts what is
        left after the ones above it, so the bars add up to your total saving.
      </figcaption>
      <ul className="flex flex-col gap-3" aria-hidden="true">
        {LEVER_ORDER.map((lever) => {
          const v = savingsByLever[lever];
          const pct = total > 0 ? Math.round((v / total) * 100) : 0;
          return (
            <li
              key={lever}
              className="group grid grid-cols-[minmax(8rem,13rem)_1fr] items-center gap-3"
              title={`${LEVER_LABELS[lever]}: ${formatUSD(v)}/month (${pct}% of your saving)`}
            >
              <span className="text-sm text-zinc-800 dark:text-zinc-200">{LEVER_LABELS[lever]}</span>
              <span className="flex items-center gap-2">
                <span
                  className="lever-bar h-4 rounded-r group-hover:opacity-80"
                  style={{ width: `${(v / max) * 100}%`, minWidth: v > 0 ? 4 : 0 }}
                />
                <span className="whitespace-nowrap text-sm tabular-nums text-zinc-700 dark:text-zinc-300">
                  {formatUSD(v)}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">Show as a table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800">
              <th className="py-1 font-medium">Lever</th>
              <th className="py-1 text-right font-medium">Savings / month</th>
              <th className="py-1 text-right font-medium">Share</th>
            </tr>
          </thead>
          <tbody>
            {LEVER_ORDER.map((lever) => (
              <tr key={lever} className="border-b border-zinc-100 dark:border-zinc-900">
                <td className="py-1">{LEVER_LABELS[lever]}</td>
                <td className="py-1 text-right tabular-nums">{formatUSD(savingsByLever[lever])}</td>
                <td className="py-1 text-right tabular-nums">
                  {total > 0 ? Math.round((savingsByLever[lever] / total) * 100) : 0}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
