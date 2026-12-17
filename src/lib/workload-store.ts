"use client";

import { useSyncExternalStore } from "react";
import type { WorkloadLine } from "./types";
import { blankLine, sanitizeWorkload } from "./workload";

/** Bump the version if the saved shape ever changes in a breaking way. */
export const STORAGE_KEY = "tokentrim.workload.v1";
const CHANGE_EVENT = "tokentrim:workload-change";

// Cache so getSnapshot returns the same array until the saved text changes
// (useSyncExternalStore requires a stable snapshot).
let cachedRaw: string | null | undefined;
let cachedLines: WorkloadLine[] = [];
// Used when localStorage is unavailable (e.g. some private-browsing modes).
let memoryRaw: string | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryRaw;
  }
}

function getSnapshot(): WorkloadLine[] {
  const raw = readRaw();
  if (raw === cachedRaw) return cachedLines;
  cachedRaw = raw;
  let parsed: WorkloadLine[] = [];
  if (raw) {
    try {
      parsed = sanitizeWorkload(JSON.parse(raw));
    } catch {
      parsed = [];
    }
  }
  cachedLines = parsed.length > 0 ? parsed : [blankLine()];
  return cachedLines;
}

/** On the server nothing is saved yet: null means "still loading". */
function getServerSnapshot(): null {
  return null;
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage); // other tabs
  window.addEventListener(CHANGE_EVENT, onChange); // this tab
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function saveWorkload(lines: WorkloadLine[]): void {
  const raw = JSON.stringify(lines);
  memoryRaw = raw;
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Storage full or blocked: keep working from memory for this visit.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** The saved workload, or null during server render / before the browser has loaded it. */
export function useWorkload(): WorkloadLine[] | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
