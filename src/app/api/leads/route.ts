import { buildReportEmail, sendEmail } from "@/lib/email";
import { analyseWorkload } from "@/lib/engine";
import { getLeadStore, LeadStoreUnavailable } from "@/lib/lead-store";
import { checkLead } from "@/lib/leads";
import { clientIp, createRateLimiter, tooManyRequests } from "@/lib/rate-limit";
import { encodeWorkload } from "@/lib/share";

// Per visitor IP: 5 submissions per 10 minutes.
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 });

/**
 * POST /api/leads  { email, company?, role?, consent: true, website: "" (honeypot), workload }
 * 201 { id, emailed }  |  400 { errors }  |  429 rate limited  |  503 { error: "storage_unavailable" }
 */
export async function POST(request: Request) {
  const limit = limiter.check(clientIp(request));
  if (!limit.ok) return tooManyRequests(limit.retryAfterSec);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ errors: { form: "Invalid request." } }, { status: 400 });
  }
  const checked = checkLead(body);
  if (!checked.ok) {
    // Pretend success to bots that filled the honeypot, so they don't learn to avoid it.
    if (checked.errors.website) return Response.json({ id: null, emailed: false }, { status: 201 });
    return Response.json({ errors: checked.errors }, { status: 400 });
  }

  let id: string;
  try {
    ({ id } = await getLeadStore().save(checked.lead));
  } catch (e) {
    console.error("[leads] save failed:", e instanceof LeadStoreUnavailable ? e.message : e);
    return Response.json({ error: "storage_unavailable" }, { status: 503 });
  }

  // The lead is safe in the database; a failed email must not lose it.
  const shareUrl = `${new URL(request.url).origin}/r/${encodeWorkload(checked.lead.workload)}`;
  const emailed = await sendEmail(
    checked.lead.email,
    buildReportEmail(analyseWorkload(checked.lead.workload), shareUrl),
  );
  return Response.json({ id, emailed }, { status: 201 });
}
