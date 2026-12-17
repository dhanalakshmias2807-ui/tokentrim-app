"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MODELS } from "@/lib/pricing";
import type { ProviderId, QualityRequirement, TaskType, WorkloadLine } from "@/lib/types";
import {
  blankLine,
  exampleWorkload,
  isValidLine,
  MAX_LINES,
  QUALITY_LABELS,
  TASK_LABELS,
  validateLine,
  type LineErrors,
} from "@/lib/workload";
import { saveWorkload, useWorkload } from "@/lib/workload-store";

const PROVIDER_NAMES: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 " +
  "focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 " +
  "dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";

function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-red-700 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>
      ) : null}
    </div>
  );
}

/** Whole-number input that shows an empty box (not "0") for zero. */
function NumberInput({
  id,
  value,
  onChange,
  invalid,
  placeholder,
  max,
}: {
  id: string;
  value: number;
  onChange: (n: number) => void;
  invalid: boolean;
  placeholder: string;
  max?: number;
}) {
  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={0}
      max={max}
      step={1}
      className={inputClass}
      aria-invalid={invalid}
      placeholder={placeholder}
      value={value === 0 || !Number.isFinite(value) ? "" : value}
      onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
    />
  );
}

function LineEditor({
  line,
  index,
  errors,
  canRemove,
  onChange,
  onRemove,
}: {
  line: WorkloadLine;
  index: number;
  errors: LineErrors;
  canRemove: boolean;
  onChange: (patch: Partial<WorkloadLine>) => void;
  onRemove: () => void;
}) {
  const id = (f: string) => `${line.id}-${f}`;
  const providers = Object.keys(PROVIDER_NAMES) as ProviderId[];
  return (
    <fieldset className="relative rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <legend className="float-left mb-4 w-full pr-20 text-base font-semibold text-zinc-900 dark:text-zinc-100">
        Use case {index + 1}
        {line.label ? `: ${line.label}` : ""}
      </legend>
      {canRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute right-5 top-5 text-sm text-zinc-500 underline-offset-2 hover:text-red-700 hover:underline dark:text-zinc-400"
        >
          Remove
        </button>
      )}

      <div className="clear-both grid gap-4 sm:grid-cols-2">
        <Field label="Name" hint="Optional, e.g. “Support bot”" htmlFor={id("label")} error={errors.label}>
          <input
            id={id("label")}
            className={inputClass}
            maxLength={60}
            value={line.label}
            placeholder="Support bot"
            onChange={(e) => onChange({ label: e.target.value })}
          />
        </Field>

        <Field label="Model you use today" htmlFor={id("model")} error={errors.modelId}>
          <select
            id={id("model")}
            className={inputClass}
            value={line.modelId}
            onChange={(e) => onChange({ modelId: e.target.value })}
          >
            {providers.map((p) => (
              <optgroup key={p} label={PROVIDER_NAMES[p]}>
                {MODELS.filter((m) => m.provider === p).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (${m.input} in / ${m.output} out per 1M)
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>

        <Field label="What it does" htmlFor={id("task")}>
          <select
            id={id("task")}
            className={inputClass}
            value={line.taskType}
            onChange={(e) => onChange({ taskType: e.target.value as TaskType })}
          >
            {Object.entries(TASK_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Quality you need" htmlFor={id("quality")}>
          <select
            id={id("quality")}
            className={inputClass}
            value={line.quality}
            onChange={(e) => onChange({ quality: e.target.value as QualityRequirement })}
          >
            {Object.entries(QUALITY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Requests per month"
          hint="Check your provider's usage dashboard."
          htmlFor={id("req")}
          error={errors.requestsPerMonth}
        >
          <NumberInput
            id={id("req")}
            value={line.requestsPerMonth}
            invalid={!!errors.requestsPerMonth}
            placeholder="40000"
            onChange={(n) => onChange({ requestsPerMonth: n })}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Avg. input tokens"
            hint="Per request"
            htmlFor={id("in")}
            error={errors.avgInputTokens}
          >
            <NumberInput
              id={id("in")}
              value={line.avgInputTokens}
              invalid={!!errors.avgInputTokens}
              placeholder="2000"
              onChange={(n) => onChange({ avgInputTokens: n })}
            />
          </Field>
          <Field
            label="Avg. output tokens"
            hint="Per request"
            htmlFor={id("out")}
            error={errors.avgOutputTokens}
          >
            <NumberInput
              id={id("out")}
              value={line.avgOutputTokens}
              invalid={!!errors.avgOutputTokens}
              placeholder="300"
              onChange={(n) => onChange({ avgOutputTokens: n })}
            />
          </Field>
        </div>

        <Field
          label="Repeated prompt prefix (%)"
          hint="Share of each input that is the same every time (system prompt, shared docs)."
          htmlFor={id("cache")}
          error={errors.cacheablePrefixShare}
        >
          <NumberInput
            id={id("cache")}
            max={100}
            value={Math.round(line.cacheablePrefixShare * 100)}
            invalid={!!errors.cacheablePrefixShare}
            placeholder="0"
            onChange={(n) => onChange({ cacheablePrefixShare: n / 100 })}
          />
        </Field>

        <Field
          label="Can wait 24 hours (%)"
          hint="Share of requests that don't need an instant answer."
          htmlFor={id("batch")}
          error={errors.batchableShare}
        >
          <NumberInput
            id={id("batch")}
            max={100}
            value={Math.round(line.batchableShare * 100)}
            invalid={!!errors.batchableShare}
            placeholder="0"
            onChange={(n) => onChange({ batchableShare: n / 100 })}
          />
        </Field>
      </div>
    </fieldset>
  );
}

export default function WorkloadForm() {
  const router = useRouter();
  const lines = useWorkload();
  const [showErrors, setShowErrors] = useState(false);

  if (lines === null) {
    return <p className="text-sm text-zinc-500">Loading your saved workload…</p>;
  }

  const update = (id: string, patch: Partial<WorkloadLine>) =>
    saveWorkload(lines.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const allValid = lines.every(isValidLine);

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!allValid) {
          setShowErrors(true);
          return;
        }
        router.push("/results");
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Add one use case per model you call. Your answers are saved in this browser only.
        </p>
        <div className="flex gap-3 text-sm">
          <button
            type="button"
            className="text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-400"
            onClick={() => {
              setShowErrors(false);
              saveWorkload(exampleWorkload());
            }}
          >
            Load example
          </button>
          <button
            type="button"
            className="text-zinc-500 underline-offset-2 hover:underline dark:text-zinc-400"
            onClick={() => {
              setShowErrors(false);
              saveWorkload([blankLine()]);
            }}
          >
            Start over
          </button>
        </div>
      </div>

      {lines.map((line, i) => (
        <LineEditor
          key={line.id}
          line={line}
          index={i}
          errors={showErrors ? validateLine(line) : {}}
          canRemove={lines.length > 1}
          onChange={(patch) => update(line.id, patch)}
          onRemove={() => saveWorkload(lines.filter((l) => l.id !== line.id))}
        />
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={lines.length >= MAX_LINES}
          onClick={() => saveWorkload([...lines, blankLine()])}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
        >
          + Add another use case
        </button>
        <button
          type="submit"
          className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          See my savings →
        </button>
        {showErrors && !allValid && (
          <p className="text-sm text-red-700 dark:text-red-400" role="alert">
            Please fix the highlighted fields.
          </p>
        )}
      </div>
    </form>
  );
}
