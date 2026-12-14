/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The single, atomic write path for the Edit Query drawer — the analogue of saveAgentEdits, but where
 * "commit" means ACTIVITY append/edit/delete + recompute, never a flat patch of derived state.
 *
 * The one rule: status / responses / revisionRound / pipeline dates are DERIVED from the activity log
 * by recomputeQuery (the single writer). So this never writes those. It mutates the AUTHORITATIVE
 * per-query `activity` subcollection (what recompute + the reading pane read) inside one writeBatch,
 * lets the global-feed projection follow (best-effort, same-id twin — the projection is cosmetic for
 * the Dashboard), updates the genuinely-stored inputs it's handed (dateSent), then recomputes.
 *
 * Undo is delete-the-record (a `delete` op), never a compensating entry — so the corrected log derives
 * the corrected status. Exact QueryStatus enum strings throughout (in lockstep with emailImportCommit).
 */
import { firstStepOf } from "./stepOf";
import { withReminderStamp } from "./reminderStamp";
import { Firestore, collection, doc, getDocs, writeBatch, updateDoc, deleteDoc, deleteField, Timestamp } from "firebase/firestore";
import { QueryStatus, ActivityType, QueryMaterial } from "../types";
import { recomputeQuery } from "./recomputeQuery";
import { writerExpectedWrite, WRITER_EXPECTED_FIELD, WRITER_EXPECTED_SET_AT_FIELD } from "./expectedDate";
import { recordedNow } from "./recordedAt";
import { getActivityTime } from "./queryDerivation";

export interface QueryEditAppend {
  /** Local temp id (display only); the real subcollection id is minted at commit. */
  tempId: string;
  status: QueryStatus;
  timeMs: number;
  note: string;
}
export interface QueryEditEdit {
  id: string;
  status?: QueryStatus;
  timeMs?: number;
  note?: string;
}
export interface QueryEditOps {
  /**
   * ⚠️ THE PACKAGE TO STAMP AS SENT, IN THIS SAME BATCH (Ruling 2, D1).
   *
   * A query record IS a send in this app — `QueryStatus` has no unsent member — so pointing a query
   * at a package is sending it. The stamp is what freezes that package's contents, and it has to
   * land with the link or it can drift: a stamp without the link locks a package nothing went out
   * with, and a link without the stamp leaves a live-rendered package editable. `batch.update` on
   * both refs is one commit, so neither can happen.
   *
   * ⚠️ THE CALLER DECIDES, BECAUSE THE STAMP IS WRITE-ONCE IN THE RULE. Re-stamping is DENIED, and a
   * denied write fails the WHOLE batch — which would refuse the writer's correction as well. So this
   * is set only for a package that is not already stamped; the caller has the packages in hand and
   * this function does not.
   */
  stampPackageId?: string;
  appends: QueryEditAppend[];
  edits: QueryEditEdit[];
  deletes: string[];
  /** When set, updates the query's stored `dateSent` (the locked root's date). */
  dateSentMs?: number;
  /** Stored, NON-derived query inputs to patch in the same atomic batch. Never status/round/
   *  responses — those stay derived. (responseDeadline is a denormalised snapshot, not log-derived,
   *  so it is editable here, matching the retired inline editor.) */
  queryFields?: {
    sendMethod?: string;
    materialsWanted?: (string | QueryMaterial)[];
    personalisationNotes?: string;
    agentId?: string;
    manuscriptId?: string;
    /* ⚠️ §2 · NAMED FOR THE FIELD IT WRITES. It was `responseDeadline`, so a caller said one thing
       and a different column was written — the ambiguity this section exists to close, restated at
       the seam. The value is the writer's stated date; the stamp is added by the writer below. */
    writerExpectedDate?: string;
    ifNoResponse?: string;
    packageId?: string;
    rejectionType?: string;
    agentComments?: string;
  };
}
export interface QueryEditMeta {
  agentName: string;
  manuscriptId: string;
  manuscriptTitle: string;
}
export type SaveQueryResult = { ok: true } | { ok: false; error: string };

/** The activity FAMILY for a status — the global-feed projection's `activityType`. */
export function activityTypeForStatus(status: QueryStatus): ActivityType {
  if (status === QueryStatus.QUERIED) return ActivityType.QUERY_SENT;
  if (status === QueryStatus.PARTIAL_SENT || status === QueryStatus.FULL_SENT || status === QueryStatus.RESUBMITTED) return ActivityType.MATERIALS_SENT;
  return ActivityType.STATUS_CHANGED;
}

export function hasQueryEdits(ops: QueryEditOps): boolean {
  // ⚠️ A STAMP ALONE IS A REAL EDIT — without it a save carrying only the stamp would short-circuit
  //    at the guard above and the package would never lock.
  if (ops.stampPackageId) return true;
  return ops.appends.length > 0 || ops.edits.length > 0 || ops.deletes.length > 0
    || ops.dateSentMs !== undefined
    || (ops.queryFields !== undefined && Object.keys(ops.queryFields).length > 0);
}

/**
 * QUERY REAL DATES v1 — the Queried history entry moves with `dateSent`.
 *
 * The drawer, the Query Centre's "Date sent" popover and the phone editor all change the stored send date
 * through here, and none of them moved the log's Queried entry — so the Tracking card, the derived dates and
 * every later step's clamp kept the old day while "First queried" showed the new one. When the send date
 * moves to another day, the earliest Queried entry moves to local noon of that day (the Tracking card's own
 * convention, `planFix`), never later than now, and never at or after the query's next entry (ordering IS the
 * status). Null when nothing moves: no new send date, no Queried entry, the entry already on that day, or an
 * edit in the same save already places it.
 */
export function sentEntryMove(
  log: readonly { id: string; data: Record<string, unknown> }[],
  ops: Pick<QueryEditOps, "dateSentMs" | "edits" | "deletes">,
  nowMs: number,
): { id: string; timeMs: number } | null {
  if (ops.dateSentMs === undefined || !Number.isFinite(ops.dateSentMs)) return null;
  const live = log.filter((x) => !ops.deletes.includes(x.id)).map((x) => {
    const e = ops.edits.find((ed) => ed.id === x.id);
    return { id: x.id, status: e?.status ?? x.data.resultingStatus ?? x.data.type, t: e?.timeMs ?? getActivityTime(x.data.createdAt), edited: e?.timeMs !== undefined };
  });
  const sent = firstStepOf([...live].sort((a, b) => a.t - b.t), (x) => x.status === QueryStatus.QUERIED);
  if (!sent || sent.edited) return null;
  const day = new Date(ops.dateSentMs);
  if (new Date(sent.t).toDateString() === day.toDateString()) return null;
  day.setHours(12, 0, 0, 0);
  const next = Math.min(Infinity, ...live.filter((x) => x.id !== sent.id).map((x) => x.t));
  const timeMs = Math.min(day.getTime(), nowMs, next - 1);
  return timeMs === sent.t ? null : { id: sent.id, timeMs };
}

/**
 * Apply the staged ops atomically, then recompute. The subcollection writes (+ dateSent, + new
 * global-feed rows for appends) ride in ONE writeBatch; the best-effort same-id global twin
 * patches/deletes for existing rungs run after (a missing twin must never fail the correction —
 * recompute reads only the subcollection). Returns a typed result; never throws to the caller.
 */
export async function commitQueryEdits(
  db: Firestore,
  userId: string,
  queryId: string,
  ops: QueryEditOps,
  meta: QueryEditMeta,
): Promise<SaveQueryResult> {
  if (!userId) return { ok: false, error: "Not signed in." };
  if (!hasQueryEdits(ops)) return { ok: true };

  const actCol = collection(db, "users", userId, "queries", queryId, "activity");
  const feedCol = collection(db, "users", userId, "activities");
  const queryRef = doc(db, "users", userId, "queries", queryId);

  // Best-effort global-twin work, run after the authoritative batch commits.
  const twinEdits: { id: string; patch: Record<string, unknown> }[] = [];
  const twinDeletes: string[] = [];

  try {
    const batch = writeBatch(db);

    // Appends → authoritative subcollection rung + a same-id global-feed projection row.
    for (const a of ops.appends) {
      const ref = doc(actCol);
      batch.set(ref, {
        type: a.status,
        resultingStatus: a.status,
        createdAt: Timestamp.fromMillis(a.timeMs),
        note: a.note,
        queryId,
        agentName: meta.agentName,
        manuscriptTitle: meta.manuscriptTitle,
      });
      batch.set(doc(feedCol, ref.id), {
        id: ref.id,
        userId,
        queryId,
        manuscriptId: meta.manuscriptId,
        activityType: activityTypeForStatus(a.status),
        description: a.note,
        date: new Date(a.timeMs).toISOString(),
        details: "",
        resultingStatus: a.status,
        /* Feed live v1: a correction that ADDS an event is logged now (LIVE); an edit to an existing one never restamps */
        ...recordedNow(),
      });
    }

    // Edits → patch the authoritative subcollection doc; queue the same-id global twin.
    for (const e of ops.edits) {
      const sub: Record<string, unknown> = {};
      const twin: Record<string, unknown> = {};
      if (e.status !== undefined) {
        sub.type = e.status; sub.resultingStatus = e.status;
        twin.resultingStatus = e.status; twin.activityType = activityTypeForStatus(e.status);
      }
      if (e.timeMs !== undefined) {
        sub.createdAt = Timestamp.fromMillis(e.timeMs);
        // A user-supplied date is real — clear the import-time "date needed" flag so recompute
        // surfaces this stage's date (dateProvisional is an existing field, within the allowlist).
        sub.dateProvisional = false;
        twin.date = new Date(e.timeMs).toISOString();
      }
      if (e.note !== undefined) { sub.note = e.note; twin.description = e.note; }
      if (Object.keys(sub).length > 0) batch.update(doc(actCol, e.id), sub);
      if (Object.keys(twin).length > 0) twinEdits.push({ id: e.id, patch: twin });
    }

    // Deletes (undo-by-deletion) → remove the authoritative rung; queue the global twin delete.
    for (const id of ops.deletes) {
      batch.delete(doc(actCol, id));
      twinDeletes.push(id);
    }

    // Stored inputs — the send date (root), plus the Prompt-4 query fields (method / materials /
    // personalisation / reassignment). All non-derived; recompute still owns status/dates/round.
    const queryPatch: Record<string, unknown> = {};
    if (ops.dateSentMs !== undefined) {
      queryPatch.dateSent = new Date(ops.dateSentMs).toISOString();
      /* Query real dates v1: the Queried entry (and its same-id feed twin) moves with it, in this batch */
      const log = (await getDocs(actCol)).docs.map((d) => ({ id: d.id, data: d.data() }));
      const mv = sentEntryMove(log, ops, Date.now());
      if (mv) {
        batch.update(doc(actCol, mv.id), { createdAt: Timestamp.fromMillis(mv.timeMs) });
        twinEdits.push({ id: mv.id, patch: { date: new Date(mv.timeMs).toISOString() } });
      }
    }
    if (ops.queryFields) {
      const f = ops.queryFields;
      if (f.sendMethod !== undefined) queryPatch.sendMethod = f.sendMethod;
      if (f.materialsWanted !== undefined) queryPatch.materialsWanted = f.materialsWanted;
      if (f.personalisationNotes !== undefined) queryPatch.personalisationNotes = f.personalisationNotes;
      if (f.agentId !== undefined) queryPatch.agentId = f.agentId;
      if (f.manuscriptId !== undefined) queryPatch.manuscriptId = f.manuscriptId;
      /* ⚠️ §2 · THE WRITER'S FIELD. Same reasoning as mark-sent: the drawer's "expected response"
         input is the writer stating a date, so it goes where writer-stated dates go, stamped. An
         empty string means "clear it", which clears BOTH columns — a stamp surviving its date would
         time a statement that no longer exists. */
      if (f.writerExpectedDate !== undefined) {
        Object.assign(queryPatch, f.writerExpectedDate
          ? writerExpectedWrite(f.writerExpectedDate)
          : { [WRITER_EXPECTED_FIELD]: deleteField(), [WRITER_EXPECTED_SET_AT_FIELD]: deleteField() });
      }
      if (f.ifNoResponse !== undefined) queryPatch.ifNoResponse = f.ifNoResponse;
      if (f.packageId !== undefined) queryPatch.packageId = f.packageId;
      if (f.rejectionType !== undefined) queryPatch.rejectionType = f.rejectionType;
      if (f.agentComments !== undefined) queryPatch.agentComments = f.agentComments;
    }
    /* null prior: this patch never names the reminder (the fields above), so the stamp is never written from here */
    if (Object.keys(queryPatch).length > 0) batch.update(queryRef, withReminderStamp(queryPatch as Record<string, unknown>, null));

    /**
     * ⚠️ THE STAMP RIDES THE SAME COMMIT AS THE LINK. This is the whole of D1: the two writes are
     * one act, so there is no window in which a package is locked with nothing sent, or a send
     * renders a package that can still change under it.
     *
     * ⚠️ AND IT IS THE ONLY WRITE HERE THAT LEAVES THE QUERY'S OWN DOCUMENTS. Everything else in
     * this batch is the query, its activity rung and its feed twin; this touches the package. It is
     * still the same atomic unit, which is exactly why it belongs here rather than in a follow-up
     * write the caller would have to remember.
     */
    if (ops.stampPackageId) {
      batch.update(doc(db, "users", userId, "packages", ops.stampPackageId), {
        firstSentAt: new Date().toISOString(),
      });
    }

    await batch.commit();

    // Best-effort projection upkeep (never fails the correction — recompute ignores this store).
    for (const t of twinEdits) {
      try { await updateDoc(doc(feedCol, t.id), t.patch); } catch { /* no same-id twin — cosmetic */ }
    }
    for (const id of twinDeletes) {
      try { await deleteDoc(doc(feedCol, id)); } catch { /* no same-id twin — cosmetic */ }
    }

    // Single writer of derived state.
    await recomputeQuery(userId, queryId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn’t save the query." };
  }
}

/**
 * A package's lock stamp — the moment it went on query and froze. Exported so the Query Centre's batched writer (v152 §4.5,
 * a draft package picked on "Query sent") puts the same stamp in its own batch without becoming a third writer of it:
 * the stamp is still made here and nowhere else but `markPackageSent` (packageLock.test.ts, Ruling 2).
 */
export function packageLockStamp(): { firstSentAt: string } {
  return { firstSentAt: new Date().toISOString() };
}
