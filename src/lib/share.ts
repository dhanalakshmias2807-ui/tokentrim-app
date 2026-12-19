import type { QualityRequirement, TaskType, WorkloadLine } from "./types";
import { isValidLine, MAX_LINES, sanitizeWorkload } from "./workload";

/**
 * Shareable report links: /r/<code>, where the code is the workload itself, compressed
 * into the URL. No database row is needed, so a link keeps working forever and nothing
 * personal (no email, no name) is stored. Anyone with the link sees only the workload.
 *
 * Format "1.<base64url(JSON)>", where JSON is one array per line:
 *   [label, modelId, requests, inputTokens, outputTokens, task, quality, cache%, batch%]
 */
export const SHARE_VERSION = "1";
export const MAX_SHARE_CODE_LENGTH = 6000;

type Row = [string, string, number, number, number, TaskType, QualityRequirement, number, number];

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(code: string): string {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeWorkload(lines: WorkloadLine[]): string {
  const rows: Row[] = lines.map((l) => [
    l.label,
    l.modelId,
    l.requestsPerMonth,
    l.avgInputTokens,
    l.avgOutputTokens,
    l.taskType,
    l.quality,
    Math.round(l.cacheablePrefixShare * 100),
    Math.round(l.batchableShare * 100),
  ]);
  return `${SHARE_VERSION}.${toBase64Url(JSON.stringify(rows))}`;
}

/** Returns the workload in a share code, or null if the code is broken or tampered with. */
export function decodeWorkload(code: string): WorkloadLine[] | null {
  if (code.length > MAX_SHARE_CODE_LENGTH) return null;
  const [version, payload] = code.split(".");
  if (version !== SHARE_VERSION || !payload) return null;
  let rows: unknown;
  try {
    rows = JSON.parse(fromBase64Url(payload));
  } catch {
    return null;
  }
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > MAX_LINES) return null;
  const objects = rows.map((r, i) =>
    Array.isArray(r) && r.length === 9
      ? {
          id: `shared-${i}`,
          label: r[0],
          modelId: r[1],
          requestsPerMonth: r[2],
          avgInputTokens: r[3],
          avgOutputTokens: r[4],
          taskType: r[5],
          quality: r[6],
          cacheablePrefixShare: typeof r[7] === "number" ? r[7] / 100 : NaN,
          batchableShare: typeof r[8] === "number" ? r[8] / 100 : NaN,
        }
      : null,
  );
  if (objects.some((o) => o === null)) return null;
  const lines = sanitizeWorkload(objects);
  // sanitizeWorkload repairs unknown ids; for a share link we want an exact match instead.
  const exact = lines.every(
    (l, i) =>
      isValidLine(l) &&
      l.modelId === (rows as unknown[][])[i][1] &&
      l.taskType === (rows as unknown[][])[i][5] &&
      l.quality === (rows as unknown[][])[i][6],
  );
  return exact && lines.length === rows.length ? lines : null;
}
