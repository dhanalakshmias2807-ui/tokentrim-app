import { ImageResponse } from "next/og";
import { analyseWorkload } from "@/lib/engine";
import { savingsPercent } from "@/lib/report";
import { decodeWorkload } from "@/lib/share";
import { formatUSD } from "@/lib/workload";

export const alt = "TokenTrim LLM savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Preview image shown when a report link is pasted into Slack, WhatsApp, LinkedIn, etc. */
export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const lines = decodeWorkload(code);
  const r = lines ? analyseWorkload(lines) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0a0a0a",
          color: "#ededed",
          fontSize: 32,
        }}
      >
        <div style={{ display: "flex", color: "#34d399", fontSize: 30, fontWeight: 700, letterSpacing: 2 }}>
          TOKENTRIM · LLM SAVINGS REPORT
        </div>
        {r ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", fontSize: 96, fontWeight: 700, color: "#ffffff" }}>
              Save {formatUSD(r.annualSavings)}/year
            </div>
            <div style={{ display: "flex", fontSize: 40, color: "#a1a1aa" }}>
              {formatUSD(r.currentMonthly)}/month → {formatUSD(r.optimisedMonthly)}/month (
              {Math.round(savingsPercent(r))}% less)
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", fontSize: 72, fontWeight: 700 }}>
            How much could you save on your LLM bill?
          </div>
        )}
        <div style={{ display: "flex", fontSize: 28, color: "#a1a1aa" }}>
          {r
            ? `${lines!.length} use case${lines!.length > 1 ? "s" : ""} · official list prices · cheaper model, routing, caching, batch`
            : "Official list prices across six providers"}
        </div>
      </div>
    ),
    size,
  );
}
