import type { ReportResult } from "./types";
import { getModel } from "./pricing";
import { formatUSD } from "./workload";

/**
 * Report emails, sent through Resend's HTTP API (no SDK needed).
 *   RESEND_API_KEY  without it no email is sent; the lead is still saved
 *   EMAIL_FROM      default "TokenTrim <onboarding@resend.dev>" (Resend's test sender, which
 *                   can only deliver to the Resend account's own address until a domain is verified)
 */
export interface EmailMessage {
  subject: string;
  html: string;
  text: string;
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function buildReportEmail(report: ReportResult, shareUrl: string): EmailMessage {
  const subject = `Your LLM savings report: ${formatUSD(report.monthlySavings)}/month`;
  const rows = report.lines.map((r) => ({
    name: r.line.label || "Use case",
    from: getModel(r.line.modelId).name,
    to: getModel(r.recommendedModelId).name,
    saved: formatUSD(r.currentCost - r.optimisedCost),
  }));

  const text = [
    `You pay today: ${formatUSD(report.currentMonthly)}/month`,
    `With TokenTrim: ${formatUSD(report.optimisedMonthly)}/month`,
    `Yearly saving: ${formatUSD(report.annualSavings)}`,
    "",
    ...rows.map((r) => `- ${r.name}: ${r.from} -> ${r.to}, save ${r.saved}/month`),
    "",
    `Full report: ${shareUrl}`,
    "",
    "Prices are official list prices. The 20% committed discount is Meterline's offer.",
  ].join("\n");

  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#171717;max-width:560px">
<p style="color:#047857;font-weight:bold;letter-spacing:1px">TOKENTRIM</p>
<h1 style="font-size:22px">You could save ${esc(formatUSD(report.annualSavings))} a year</h1>
<p>You pay today: <b>${esc(formatUSD(report.currentMonthly))}/month</b><br>
With TokenTrim: <b>${esc(formatUSD(report.optimisedMonthly))}/month</b></p>
<ul>${rows
    .map((r) => `<li><b>${esc(r.name)}</b>: ${esc(r.from)} → ${esc(r.to)}, save ${esc(r.saved)}/month</li>`)
    .join("")}</ul>
<p><a href="${esc(shareUrl)}" style="background:#047857;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">See the full report</a></p>
<p style="font-size:12px;color:#71717a">Prices are official list prices. The 20% committed discount is Meterline's offer.
You got this email because you asked for your report on TokenTrim.</p>
</body></html>`;

  return { subject, html, text };
}

export async function sendEmail(to: string, msg: EmailMessage): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "TokenTrim <onboarding@resend.dev>",
        to: [to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`[email] Resend returned HTTP ${res.status}`);
    return res.ok;
  } catch (e) {
    console.error("[email] send failed:", (e as Error).name);
    return false;
  }
}
