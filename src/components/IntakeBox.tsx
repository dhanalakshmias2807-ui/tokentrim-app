"use client";

import { useState } from "react";
import { INTAKE_MAX_CHARS, INTAKE_MIN_CHARS } from "@/lib/intake";
import type { WorkloadLine } from "@/lib/types";
import { sanitizeWorkload } from "@/lib/workload";
import { saveWorkload, useWorkload } from "@/lib/workload-store";

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; assumptions: string[]; previous: WorkloadLine[] }
  | { kind: "error"; message: string };

const FALLBACK = "Please fill in the form below instead. It gives exactly the same result.";

const ERRORS: Record<string, string> = {
  llm_unavailable: `Plain-English input isn't available right now. ${FALLBACK}`,
  not_llm_usage: `That doesn't look like a description of LLM API usage. ${FALLBACK}`,
  unparseable: `We couldn't turn that into numbers we trust. ${FALLBACK}`,
  budget_exhausted: `Plain-English input has reached its daily limit. ${FALLBACK}`,
};

export default function IntakeBox() {
  const lines = useWorkload();
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function submit() {
    if (!lines) return;
    setStatus({ kind: "loading" });
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json()) as {
        lines?: unknown;
        assumptions?: string[];
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setStatus({ kind: "error", message: data.message ?? ERRORS[data.error ?? ""] ?? ERRORS.unparseable });
        return;
      }
      const parsed = sanitizeWorkload(data.lines);
      if (parsed.length === 0) {
        setStatus({ kind: "error", message: ERRORS.unparseable });
        return;
      }
      saveWorkload(parsed);
      setStatus({ kind: "done", assumptions: data.assumptions ?? [], previous: lines });
    } catch {
      setStatus({ kind: "error", message: ERRORS.llm_unavailable });
    }
  }

  const tooShort = text.trim().length < INTAKE_MIN_CHARS;

  return (
    <section className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 dark:border-emerald-900 dark:bg-emerald-950/40">
      <label htmlFor="intake" className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
        Describe your usage in plain English (optional)
      </label>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        For example: “Our support bot uses GPT-6.3 Astra, about 1,500 chats a day, each with a
        2,000-token system prompt and a short answer. We also tag 4,000 tickets a day with Claude
        Sonnet 5.5; tagging can wait overnight.”
      </p>
      <textarea
        id="intake"
        rows={4}
        maxLength={INTAKE_MAX_CHARS}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="mt-3 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={tooShort || status.kind === "loading" || !lines}
          onClick={submit}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {status.kind === "loading" ? "Reading…" : "Fill the form for me"}
        </button>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {text.length}/{INTAKE_MAX_CHARS} · sent to an AI model to read; don&apos;t include secrets.
        </span>
      </div>

      <div aria-live="polite">
        {status.kind === "error" && (
          <p className="mt-3 text-sm text-amber-800 dark:text-amber-300">{status.message}</p>
        )}
        {status.kind === "done" && (
          <div className="mt-3 text-sm text-zinc-800 dark:text-zinc-200">
            <p className="font-medium">
              Done. The form below is filled in. Please check every number before you continue.
            </p>
            {status.assumptions.length > 0 && (
              <>
                <p className="mt-2">Things we had to guess:</p>
                <ul className="ml-5 list-disc">
                  {status.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </>
            )}
            <button
              type="button"
              className="mt-2 text-zinc-600 underline dark:text-zinc-400"
              onClick={() => {
                saveWorkload(status.previous);
                setStatus({ kind: "idle" });
              }}
            >
              Undo and restore my previous form
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
