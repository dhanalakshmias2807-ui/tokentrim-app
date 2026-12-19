"use client";

import { useState } from "react";
import type { WorkloadLine } from "@/lib/types";

const input =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

export default function LeadForm({ workload }: { workload: WorkloadLine[] }) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [emailed, setEmailed] = useState(false);

  if (state === "sent") {
    return (
      <p className="text-sm text-emerald-800 dark:text-emerald-300" role="status">
        {emailed
          ? `Thanks! Your report is on its way to ${email}. Meterline's team will be in touch.`
          : `Thanks! We saved your details. Meterline's team will email ${email} soon.`}
      </p>
    );
  }

  return (
    <form
      noValidate
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        try {
          const res = await fetch("/api/leads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, company, role, consent, website, workload }),
          });
          if (res.status === 400) {
            setErrors(((await res.json()) as { errors: Record<string, string> }).errors);
            setState("idle");
            return;
          }
          if (res.status === 429) {
            setErrors({ email: ((await res.json()) as { message: string }).message });
            setState("idle");
            return;
          }
          if (!res.ok) throw new Error(String(res.status));
          setEmailed(((await res.json()) as { emailed?: boolean }).emailed === true);
          setErrors({});
          setState("sent");
        } catch {
          setState("failed");
        }
      }}
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="lead-email" className="text-sm font-medium">Work email</label>
        <input
          id="lead-email"
          type="email"
          autoComplete="email"
          required
          className={input}
          value={email}
          aria-invalid={!!errors.email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {errors.email && <p className="text-xs text-red-700 dark:text-red-400">{errors.email}</p>}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="lead-company" className="text-sm font-medium">Company (optional)</label>
        <input id="lead-company" maxLength={100} autoComplete="organization" className={input} value={company} onChange={(e) => setCompany(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="lead-role" className="text-sm font-medium">Your role (optional)</label>
        <input id="lead-role" maxLength={60} autoComplete="organization-title" className={input} value={role} onChange={(e) => setRole(e.target.value)} />
      </div>
      {/* Honeypot: hidden from people and screen readers; bots tend to fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="lead-website">Website</label>
        <input id="lead-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      <div className="flex flex-col justify-end gap-1">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Email me this report. Meterline may contact me about these savings.</span>
        </label>
        {errors.consent && <p className="text-xs text-red-700 dark:text-red-400">{errors.consent}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={state === "sending"}
          className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {state === "sending" ? "Saving…" : "Send me the report"}
        </button>
        {state === "failed" && (
          <p className="text-sm text-red-700 dark:text-red-400" role="alert">
            Something went wrong saving your details. Please try again in a minute.
          </p>
        )}
      </div>
    </form>
  );
}
