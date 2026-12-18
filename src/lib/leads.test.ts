import { describe, expect, it } from "vitest";
import { analyseWorkload } from "./engine";
import { memoryLeadStore } from "./lead-store";
import { checkLead } from "./leads";
import { exampleWorkload } from "./workload";

const valid = () => ({
  email: "  Priya@Example.COM ",
  company: "Acme",
  role: "",
  consent: true,
  website: "",
  workload: exampleWorkload(),
});

describe("checkLead", () => {
  it("accepts a valid lead, normalises the email and recomputes the numbers on the server", () => {
    const input = { ...valid(), currentMonthly: 1, monthlySavings: 999_999 }; // tampered numbers
    const r = checkLead(input);
    expect(r.ok).toBe(true);
    if (r.ok) {
      const expected = analyseWorkload(input.workload);
      expect(r.lead.email).toBe("priya@example.com");
      expect(r.lead.role).toBeNull();
      expect(r.lead.currentMonthly).toBeCloseTo(expected.currentMonthly, 2);
      expect(r.lead.monthlySavings).toBeCloseTo(expected.monthlySavings, 2);
    }
  });

  it("rejects a bad email, missing consent and an empty workload", () => {
    const r = checkLead({ ...valid(), email: "not-an-email", consent: false, workload: [] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["consent", "email", "workload"]);
  });

  it("flags bots that fill the hidden honeypot field", () => {
    const r = checkLead({ ...valid(), website: "http://spam.example" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.website).toBeDefined();
  });
});

describe("memoryLeadStore", () => {
  it("saves leads and returns an id", async () => {
    const store = memoryLeadStore();
    const r = checkLead(valid());
    if (!r.ok) throw new Error("fixture should be valid");
    const { id } = await store.save(r.lead);
    expect(id).toBeTruthy();
    expect(store.leads).toHaveLength(1);
  });
});
