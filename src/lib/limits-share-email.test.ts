import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as intakePOST } from "@/app/api/intake/route";
import { buildReportEmail } from "./email";
import { analyseWorkload } from "./engine";
import { createRateLimiter } from "./rate-limit";
import { decodeWorkload, encodeWorkload } from "./share";
import { estimateCostUsd, memorySpendStore, reserve } from "./spend";
import { exampleWorkload } from "./workload";

describe("rate limiter", () => {
  it("allows up to the limit, blocks the next call, then allows again after the window", () => {
    const rl = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(rl.check("ip", 0).ok).toBe(true);
    expect(rl.check("ip", 100).ok).toBe(true);
    const blocked = rl.check("ip", 200);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBe(1);
    expect(rl.check("other-ip", 200).ok).toBe(true);
    expect(rl.check("ip", 1001).ok).toBe(true);
  });
});

describe("daily LLM spend cap", () => {
  it("prices calls from our own price table, and unknown models expensively", () => {
    // gpt-oss-20b: $0.17 in / $0.36 out per 1M
    expect(estimateCostUsd("openai/gpt-oss-20b", 1_000_000, 1_000_000)).toBeCloseTo(0.53, 6);
    expect(estimateCostUsd("some-new-model", 1_000_000, 0)).toBe(10);
  });

  it("refuses a call that would pass the budget and corrects the reservation afterwards", async () => {
    let now = new Date("2026-12-19T10:00:00Z");
    const store = memorySpendStore(() => now);
    const first = await reserve(store, 0.6, 1);
    expect(first).not.toBeNull();
    expect(await reserve(store, 0.6, 1)).toBeNull(); // 0.6 reserved + 0.6 > 1
    await first!.settle(0.1); // the real call was cheaper
    expect(await store.spentToday()).toBeCloseTo(0.1, 9);
    expect(await reserve(store, 0.6, 1)).not.toBeNull();
    now = new Date("2026-12-20T00:00:01Z"); // new UTC day: budget resets
    expect(await store.spentToday()).toBe(0);
  });

  it("intake route returns budget_exhausted without calling the LLM when the budget is 0", async () => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_DAILY_BUDGET_USD", "0");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const res = await intakePOST(
      new Request("http://localhost/api/intake", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.9" },
        body: JSON.stringify({ text: "We send 1,000 chats a day to GPT-6.3 Astra." }),
      }),
    );
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: string }).error).toBe("budget_exhausted");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
});

describe("share links", () => {
  it("round-trips a workload, including non-English labels", () => {
    const lines = exampleWorkload();
    lines[0].label = "सपोर्ट bot ✓";
    const back = decodeWorkload(encodeWorkload(lines))!;
    expect(back).not.toBeNull();
    const noId = (l: (typeof lines)[number]) => ({ ...l, id: "" });
    expect(back.map(noId)).toEqual(lines.map(noId));
  });

  it("rejects broken, tampered and unknown-version codes", () => {
    const good = encodeWorkload(exampleWorkload());
    expect(decodeWorkload("garbage")).toBeNull();
    expect(decodeWorkload(good.replace(/^1\./, "9."))).toBeNull();
    expect(decodeWorkload(good.slice(0, -6))).toBeNull();
    const tampered = `1.${btoa(JSON.stringify([["x", "made-up-model", 1, 1, 1, "chat", "good_enough", 0, 0]]))}`;
    expect(decodeWorkload(tampered)).toBeNull();
  });
});

describe("report email", () => {
  it("escapes HTML in user-supplied labels and includes the share link", () => {
    const lines = exampleWorkload();
    lines[0].label = '<script>alert("x")</script>';
    const msg = buildReportEmail(analyseWorkload(lines), "https://example.com/r/1.abc");
    expect(msg.html).not.toContain("<script>");
    expect(msg.html).toContain("&lt;script&gt;");
    expect(msg.text).toContain("https://example.com/r/1.abc");
  });
});
