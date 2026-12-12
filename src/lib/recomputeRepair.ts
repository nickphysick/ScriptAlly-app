/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query stage source v1 · Part C — THE REPAIR'S PLAN, PURE. Given a query document as stored and its own `activity` log,
 * what `recomputeQuery` would write, and whether that differs from what is stored. The one-off script
 * (tests/e2e/recomputeAccount.mts) reads an account, prints these plans on a dry run and writes them on a real one; it is
 * idempotent because a query already at its derived values plans "same".
 *
 * ⚠️ A QUERY WITH NO STATUS-BEARING STEP IN ITS LOG IS LEFT ALONE ("no-history"). Deriving over an empty log answers
 * Queried with no dates, which would flatten a query whose stage was only ever stored (an old record, a fixture written
 * without a log). There is nothing to derive from, so the repair does not pretend to.
 */
import { computeRecomputedFields, type RawActivityDoc, type RecomputedFields } from "./recomputeFields";
import { normalizeResultingStatus } from "./queryDerivation";

export const REPAIR_FIELDS = ["status", "partialRequestedDate", "partialSentDate", "fullRequestedDate", "fullSentDate", "revisionRound",
  "hasAgentResponded", "responseReceivedAt", "rejectedDate", "lastStatusChange"] as const satisfies readonly (keyof RecomputedFields)[];
const DATED = new Set<string>(["partialRequestedDate", "partialSentDate", "fullRequestedDate", "fullSentDate", "responseReceivedAt", "rejectedDate", "lastStatusChange"]);

export interface FieldChange { field: (typeof REPAIR_FIELDS)[number]; from: unknown; to: unknown }
export type RepairPlan =
  | { kind: "no-history" }
  | { kind: "same"; derived: RecomputedFields }
  | { kind: "change"; derived: RecomputedFields; changes: FieldChange[]; /** null deletes the field */ patch: Record<string, unknown> };

const ms = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  if (typeof v === "object") { const o = v as { toMillis?: () => number; seconds?: number }; return typeof o.toMillis === "function" ? o.toMillis() : typeof o.seconds === "number" ? o.seconds * 1000 : null; }
  const t = new Date(v as string).getTime();
  return Number.isFinite(t) ? t : null;
};
/** a stored value and a derived one say the same thing: dates by their instant, the rest exactly; absent equals absent */
const same = (field: string, a: unknown, b: unknown): boolean => {
  if (DATED.has(field)) return ms(a) === ms(b);
  if ((a ?? null) === null && (b ?? null) === null) return true;
  if (field === "revisionRound") return Number(a ?? 0) === Number(b ?? 0);
  if (field === "hasAgentResponded") return Boolean(a) === Boolean(b);
  return a === b;
};

export function planQueryRepair(stored: Record<string, unknown>, log: readonly RawActivityDoc[]): RepairPlan {
  const bearing = log.filter((d) => (normalizeResultingStatus(d.data.resultingStatus) ?? normalizeResultingStatus(d.data.type)) !== null);
  if (!bearing.length) return { kind: "no-history" };
  const derived = computeRecomputedFields([...log]);
  const changes: FieldChange[] = [];
  const patch: Record<string, unknown> = {};
  for (const f of REPAIR_FIELDS) {
    const to = derived[f];
    if (same(f, stored[f], to)) continue;
    changes.push({ field: f, from: stored[f] ?? null, to: to ?? null });
    patch[f] = to ?? null;
  }
  return changes.length ? { kind: "change", derived, changes, patch } : { kind: "same", derived };
}
