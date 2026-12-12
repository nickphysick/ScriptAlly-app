/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query stage source v1 — ONE SOURCE FOR A QUERY'S STAGE AND ITS DATES.
 *
 * A query's stage and its stage dates are the fields `recomputeQuery` derives from the query's own `activity`
 * subcollection (`status`, `partialRequestedDate`, `fullRequestedDate`, `partialSentDate`, `fullSentDate`,
 * `lastStatusChange`). Every surface that dates a request or a send (the To-do desk and its timeline, the list row's
 * day chip, the Overview, the tray, the Query Centre's send journey) reads them HERE, never the top-level
 * `activities` collection. That collection is the feed's projection, and its rows can disagree with the log: a
 * request dated 18 Nov on the feed against 28 Jun in the log drew "Greg asked 18 Nov" on the desk while the card,
 * reading the log, said "With you since 28 Jun".
 *
 * The top-level collection stays for what reads it (the activity feed, streaks, analytics, the duplicate-send guard);
 * it just stops deciding stages or dates.
 */
import { QueryStatus, type Query } from "../types";

/** a stored time of any shape (ISO string, Firestore Timestamp, epoch ms) as epoch ms; null when absent or invalid */
export function stageMs(v: unknown): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "object") {
    const o = v as { toMillis?: () => number; seconds?: number };
    if (typeof o.toMillis === "function") { const t = o.toMillis(); return Number.isFinite(t) ? t : null; }
    if (typeof o.seconds === "number") return o.seconds * 1000;
    return null;
  }
  const t = new Date(v as string).getTime();
  return Number.isFinite(t) ? t : null;
}

type StageFields = Pick<Query, "status" | "partialRequestedDate" | "fullRequestedDate" | "lastStatusChange"> & {
  partialSentDate?: unknown; fullSentDate?: unknown;
};

/**
 * When the agent asked for what the query's CURRENT stage is waiting on: the recomputed request date for a partial or
 * a full; for a revise and resubmit (no stored request date) the time of the step that set the stage, which is
 * `lastStatusChange` while the status is still R&R. null when the query is not at a request, or nothing is recorded.
 */
export function requestAskedAt(q: StageFields): number | null {
  switch (q.status) {
    case QueryStatus.PARTIAL_REQUESTED: return stageMs(q.partialRequestedDate) ?? stageMs(q.lastStatusChange);
    case QueryStatus.FULL_REQUESTED: return stageMs(q.fullRequestedDate) ?? stageMs(q.lastStatusChange);
    case QueryStatus.REVISE_RESUBMIT: return stageMs(q.lastStatusChange);
    default: return null;
  }
}

/** the latest send of pages recorded on the query (a partial or a full), from the recomputed sent dates */
export function lastPagesSent(q: StageFields): { status: QueryStatus; ms: number } | null {
  const p = stageMs(q.partialSentDate), f = stageMs(q.fullSentDate);
  if (p == null && f == null) return null;
  return f != null && (p == null || f >= p) ? { status: QueryStatus.FULL_SENT, ms: f } : { status: QueryStatus.PARTIAL_SENT, ms: p! };
}
