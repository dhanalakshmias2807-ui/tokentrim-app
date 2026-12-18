import { getLeadStore, LeadStoreUnavailable } from "@/lib/lead-store";
import { checkLead } from "@/lib/leads";

/**
 * POST /api/leads  { email, company?, role?, consent: true, website: "" (honeypot), workload }
 * 201 { id }  |  400 { errors }  |  503 { error: "storage_unavailable" }
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ errors: { form: "Invalid request." } }, { status: 400 });
  }
  const checked = checkLead(body);
  if (!checked.ok) {
    // Pretend success to bots that filled the honeypot, so they don't learn to avoid it.
    if (checked.errors.website) return Response.json({ id: null }, { status: 201 });
    return Response.json({ errors: checked.errors }, { status: 400 });
  }
  try {
    const { id } = await getLeadStore().save(checked.lead);
    return Response.json({ id }, { status: 201 });
  } catch (e) {
    console.error("[leads] save failed:", e instanceof LeadStoreUnavailable ? e.message : e);
    return Response.json({ error: "storage_unavailable" }, { status: 503 });
  }
}
