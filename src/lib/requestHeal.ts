/**
 * Asked again v1 — THE ONE-TIME REQUEST HEAL (ruling 14 Dec).
 *
 * The list surfaces read a query's open request off its stored fields (lib/requestPictures), and the derivation now
 * keeps a changed request on its first date (queryDerivation derivePipelineDates, rule 2). A query saved before that —
 * or before `recomputeQuery` existed — can carry a stale request date or stage until its next save. So, once per
 * account per HEAL_VERSION, after sign-in and after the first screen is ready:
 *
 *  - each OPEN query's history is read ONCE (a get, never a listener),
 *  - the same recompute runs over it (recomputeFields computeRecomputedFields — the single writer's own derivation),
 *  - and only where a stored field differs is it written: the ten fields `recomputeQuery` already writes, which the
 *    rules already allow. Nothing else is touched.
 *
 * It is silent and batched: every patch is collected first and committed together (one redraw, not one per query).
 * The marker — `workspacePrefs.requestHeal` on the user's own document (a map the user-document rules already
 * allowlist) — is set only when every read and write has succeeded, so a heal that fails part-way runs again on the
 * next load. With the marker set, a load reads no histories and writes nothing.
 */
import { computeRecomputedFields, type RawActivityDoc, type RecomputedFields } from "./recomputeFields";
import { QueryStatus } from "../types";

export const HEAL_VERSION = 1;
/** the marker's path on the user document (a dotted update into the allowlisted `workspacePrefs` map) */
export const HEAL_MARKER_PATH = "workspacePrefs.requestHeal";
export const healMarkerOf = (user: { workspacePrefs?: unknown } | null | undefined): unknown =>
  (user?.workspacePrefs as { requestHeal?: unknown } | undefined)?.requestHeal;

/** the fields the heal may write: exactly what recomputeQuery writes */
export const HEALED_FIELDS: readonly (keyof RecomputedFields)[] = [
  "status", "partialRequestedDate", "partialSentDate", "fullRequestedDate", "fullSentDate",
  "revisionRound", "hasAgentResponded", "responseReceivedAt", "rejectedDate", "lastStatusChange",
];

const CLOSED = new Set<string>([QueryStatus.REJECTED, QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE, QueryStatus.SIGNED]);
export const healReads = (q: { status?: unknown }): boolean => !CLOSED.has(String(q.status ?? ""));

const msOf = (v: unknown): number | null => {
  if (typeof v === "string") { const t = Date.parse(v); return Number.isFinite(t) ? t : null; }
  if (v && typeof v === "object" && "toMillis" in v) return (v as { toMillis(): number }).toMillis();
  return null;
};
const blank = (v: unknown) => v === undefined || v === null || v === "";
function same(have: unknown, want: unknown): boolean {
  if (blank(have) && blank(want)) return true;
  if (blank(have) !== blank(want)) return false;
  if (typeof want === "string" && msOf(want) != null && msOf(have) != null) return msOf(want) === msOf(have);
  return have === want;
}

/* a field left unset reads as its default everywhere (`revisionRound ?? 1`, an unset `hasAgentResponded` is false): the
   same value, so the heal does not write it in */
const DEFAULTS: Partial<Record<keyof RecomputedFields, unknown>> = { revisionRound: 1, hasAgentResponded: false };

/** the stored fields that differ from the recompute: `null` = clear the field. Null when nothing differs. */
export function healPatch(stored: Record<string, unknown>, f: RecomputedFields): Record<string, unknown> | null {
  const patch: Record<string, unknown> = {};
  for (const k of HEALED_FIELDS) {
    const have = blank(stored[k]) && k in DEFAULTS ? DEFAULTS[k] : stored[k];
    if (!same(have, f[k])) patch[k] = f[k] ?? null;
  }
  return Object.keys(patch).length ? patch : null;
}

export interface HealDeps {
  /** the account's queries as stored */
  queries: readonly ({ id: string; status?: unknown } & Record<string, unknown>)[];
  /** one get of a query's history */
  readThread: (queryId: string) => Promise<RawActivityDoc[]>;
  /** commit every patch (null values clear the field) */
  commit: (patches: readonly { id: string; patch: Record<string, unknown> }[]) => Promise<void>;
  /** set the marker */
  mark: () => Promise<void>;
}
export interface HealResult { ran: boolean; read: number; wrote: number }

/** Run the heal once. Throws (and leaves the marker unset) when any read or write fails. */
export async function runRequestHeal(marker: unknown, deps: HealDeps, chunk = 20): Promise<HealResult> {
  if (marker === HEAL_VERSION) return { ran: false, read: 0, wrote: 0 };
  const open = deps.queries.filter(healReads);
  const patches: { id: string; patch: Record<string, unknown> }[] = [];
  for (let i = 0; i < open.length; i += chunk) {
    const part = open.slice(i, i + chunk);
    const threads = await Promise.all(part.map((q) => deps.readThread(q.id)));
    part.forEach((q, j) => {
      /* an empty history has nothing to say: leave the query as stored (recomputeQuery would reset it to Queried) */
      if (!threads[j].length) return;
      const p = healPatch(q, computeRecomputedFields(threads[j]));
      if (p) patches.push({ id: q.id, patch: p });
    });
  }
  if (patches.length) await deps.commit(patches);
  await deps.mark();
  return { ran: true, read: open.length, wrote: patches.length };
}
