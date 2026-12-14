/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Single canonical path for recording an agent's response to a query.
 *
 * This module is the ONE place that turns a RecordResponseModal submission into
 * Firestore writes. Every surface that records a response — the Queries page, the
 * Dashboard, the Queries landing page — calls `recordQueryResponse` so behaviour
 * (status fields, timeline activity, Fortnight-in-Focus date fields, undo) can never
 * drift between screens again.
 *
 * It writes to two activity stores intentionally:
 *   - users/{uid}/queries/{queryId}/activity  → the per-query timeline (Queries page); AUTHORITATIVE
 *   - users/{uid}/activities                   → the global feed (Dashboard timeline); a projection
 * (Do NOT also write the singular users/{uid}/activity feed — the dashboard merges and de-dupes on
 * doc id only, so writing both produced two rows for one event. See the secondary-write note below.)
 * Only the per-query write is fatal; the global feed and the agent-preference write
 * are best-effort and never block the undo toast.
 */
import { withReminderStamp } from "./reminderStamp";
import {
  doc,
  collection,
  updateDoc,
  setDoc,
  getDocs,
  deleteDoc,
  deleteField,
  Timestamp,
} from "firebase/firestore";
import { statedQuantity } from "./materials";
import { db, handleFirestoreError, OperationType } from "./firebase";
import { QueryStatus, ActivityType, type EventKey } from "../types";
import { recomputeQuery, monotonicEventTime } from "./recomputeQuery";
import { formatDate } from "./dates";
import { recordedNow } from "./recordedAt";
import { changedStepData, planRequestWrite } from "./requestPicture";
import type { StepMaterial } from "./stepMaterials";

/** Shape of the payload produced by RecordResponseModal.onSave. */
export interface RecordResponseData {
  /** "queried" rolls a query back to Queried (a reversion) — clears response fields, appends no event. */
  responseType: "queried" | "partial" | "full" | "rr" | "offer" | "rejected" | "close";
  materialsType: "Pages" | "Words" | "Chapters" | "Other";
  materialsQuantity: number;
  materialsOtherText: string;
  /** Full Requested — which draft/version of the full the writer is sending (free text). */
  fullVersionSent?: string;
  expectedBy: string;
  sendReminderDate: string;
  /** #4 — when the response actually arrived (defaults today, user-editable). Becomes the
   *  activity's createdAt, from which recomputeQuery derives responseReceivedAt. */
  dateReceived: string;
  /** #2 — Revise & Resubmit: the agent's revision guidance. */
  rrNotes: string;
  feedbackType: "Yes" | "No" | "Form";
  feedbackText: string;
  privateReflection: string;
  rejectionLesson: string;
  requeryPreference: "yes" | "maybe" | "no" | "";
  offerDate: string;
  offerDeadline: string;
  offerNotes: string;
  closingReason:
    | "No response after expected window"
    | "Withdrew my submission"
    | "Agent no longer accepting queries"
    | "Other";
  closingNotes: string;
  /** Query actions v1 (K5) — stamped on both stores' rows when present. Optional: every existing
   *  caller omits it and writes exactly what it wrote before. */
  eventKey?: EventKey;
  /** Query actions v1 (K6) — close as WITHDRAWN whatever the reason token (an agent who stopped
   *  taking queries, an offer declined). Absent for every older caller. */
  closeAs?: "withdrawn";
  /** Query actions v1 (K6) — the stored `closingReason` token, overriding the mapped one. */
  closingToken?: string;
}

export interface RecordResponseDeps {
  userId: string;
  /** The current query document (must include id, status, agentId, manuscriptId, sendMethod and any fields to snapshot for undo). */
  query: any;
  agent: { id?: string; name?: string; agency?: string; requeryPreference?: any; responseTimeWeeks?: number } | null;
  manuscript: { title?: string } | null;
}

export interface RecordResponseResult {
  newStatus: QueryStatus;
  /** Config for the host's undo toast. */
  toastConfig: {
    queryId: string;
    agentName: string;
    manuscriptTitle: string;
    /** Exactly data.responseType — typed on the union so toast titles can't be keyed on
     *  phantom statuses (Tier 3 · Phase 1). */
    responseStyle: RecordResponseData["responseType"];
  };
  /** Reverts every write this call performed. Safe to call once. */
  undo: () => Promise<void>;
}

const STATUS_MAP: Record<string, QueryStatus> = {
  queried: QueryStatus.QUERIED,
  partialRequested: QueryStatus.PARTIAL_REQUESTED,
  fullRequested: QueryStatus.FULL_REQUESTED,
  reviseAndResubmit: QueryStatus.REVISE_RESUBMIT,
  offer: QueryStatus.OFFER,
  rejected: QueryStatus.REJECTED,
  noResponse: QueryStatus.NO_RESPONSE,
};

const getTimestamp = (val: string) => {
  if (!val || val.trim() === "") return undefined;
  return Timestamp.fromDate(new Date(val));
};

/**
 * Normalises a snapshot value (which may be a live Timestamp, a JSON-cloned
 * {seconds,nanoseconds} plain object, or an ISO string) back into something
 * Firestore can store. Returns undefined when there's nothing to restore.
 */
const convertToTimestampOrDate = (val: any) => {
  if (!val) return undefined;
  if (typeof val === "object") {
    if (typeof val.seconds === "number") {
      return new Timestamp(val.seconds, val.nanoseconds || 0);
    }
    if (typeof val._seconds === "number") {
      return new Timestamp(val._seconds, val._nanoseconds || 0);
    }
  }
  if (typeof val === "string") {
    return Timestamp.fromDate(new Date(val));
  }
  return val;
};

/**
 * Query Centre v139 — THE RESPONSE, PLANNED WITHOUT I/O. Everything `recordQueryResponse` decides before it writes: the
 * new status, the query's response-detail fields (`undefined` = cleared) and the timeline entry (without its time). The
 * real write and the practice query's in-memory stand-in both start here, so the two cannot come to disagree about
 * what a response means.
 */
export interface ResponsePlan {
  newStatus: QueryStatus;
  /** the response-detail fields; `undefined` means the field is cleared */
  details: Record<string, unknown>;
  /** the per-query timeline entry, without `createdAt` */
  activityBase: Record<string, unknown>;
  /** false for a reversion to Queried, which writes no entry */
  appendsActivity: boolean;
  /** the time the entry wants, before it is made monotonic with the log */
  desiredMillis: number;
}

export function planResponse(
  deps: Pick<RecordResponseDeps, "query" | "agent" | "manuscript">,
  data: RecordResponseData
): ResponsePlan {
  const { query, agent, manuscript } = deps;
  const queryId = query.id;
  // 1. Map the modal payload to status + per-status fields.
  let selectedResponseType = "";
  let materialsRequestedType: string | undefined;
  let materialsRequestedQuantity: any = undefined;
  let expectedSendDate: any = undefined;
  let sendReminderDate: any = undefined;
  let rrNotes: string | undefined;

  let rejectionFeedbackType: string | undefined;
  let rejectionFeedbackText: string | undefined;
  let rejectionReflection: string | undefined;
  let rejectionLesson: string | undefined;
  let rejectedFromStatus: QueryStatus | undefined;

  let offerDate: any = undefined;
  let offerResponseDeadline: any = undefined;
  let offerNotes: string | undefined;

  let closingReason: string | undefined;
  let closingNotes: string | undefined;

  let fullVersionSent: string | undefined;

  if (data.responseType === "queried") {
    // Reversion to Queried — clears every response field (all locals stay undefined → deleteField()).
    selectedResponseType = "queried";
  } else if (data.responseType === "partial") {
    selectedResponseType = "partialRequested";

    materialsRequestedType = data.materialsType.toLowerCase();
    materialsRequestedQuantity =
      data.materialsType === "Other" ? data.materialsOtherText?.trim() : String(data.materialsQuantity ?? "").trim();

    expectedSendDate = getTimestamp(data.expectedBy);
    sendReminderDate = getTimestamp(data.sendReminderDate);
  } else if (data.responseType === "full") {
    // Full has no page count — it records which draft/version of the full is going out.
    selectedResponseType = "fullRequested";

    if (data.fullVersionSent && data.fullVersionSent.trim() !== "") {
      fullVersionSent = data.fullVersionSent.trim();
    }

    expectedSendDate = getTimestamp(data.expectedBy);
    sendReminderDate = getTimestamp(data.sendReminderDate);
  } else if (data.responseType === "rr") {
    // Revise & Resubmit captures the agent's revision guidance + a self-reminder to resubmit —
    // not a page count, so it writes none of the materialsRequested*/expectedSendDate fields.
    selectedResponseType = "reviseAndResubmit";
    if (data.rrNotes && data.rrNotes.trim() !== "") rrNotes = data.rrNotes.trim();
    sendReminderDate = getTimestamp(data.sendReminderDate);
  } else if (data.responseType === "rejected") {
    selectedResponseType = "rejected";
    if (data.feedbackType === "Yes") rejectionFeedbackType = "detailed";
    else if (data.feedbackType === "No") rejectionFeedbackType = "standard";
    else rejectionFeedbackType = "form";

    if (data.feedbackType === "Yes" && data.feedbackText && data.feedbackText.trim() !== "") {
      rejectionFeedbackText = data.feedbackText;
    }
    if (data.privateReflection && data.privateReflection.trim() !== "") {
      rejectionReflection = data.privateReflection;
    }
    if (data.rejectionLesson && data.rejectionLesson.trim() !== "") {
      rejectionLesson = data.rejectionLesson;
    }
    if (query.status && query.status !== QueryStatus.QUERIED) {
      rejectedFromStatus = query.status;
    }
  } else if (data.responseType === "offer") {
    selectedResponseType = "offer";
    offerDate = getTimestamp(data.offerDate) || Timestamp.now();
    offerResponseDeadline = getTimestamp(data.offerDeadline);
    if (data.offerNotes && data.offerNotes.trim() !== "") {
      offerNotes = data.offerNotes;
    }
  } else if (data.responseType === "close") {
    selectedResponseType = "noResponse";
    if (data.closingReason === "No response after expected window") closingReason = "noResponseAfterWindow";
    else if (data.closingReason === "Withdrew my submission") closingReason = "withdrew";
    else if (data.closingReason === "Agent no longer accepting queries") closingReason = "agentClosedSubmissions";
    else closingReason = "other";
    if (data.closingNotes && data.closingNotes.trim() !== "") {
      closingNotes = data.closingNotes;
    }
  }

  if (data.responseType === "close" && data.closingToken) closingReason = data.closingToken;
  let newStatus = STATUS_MAP[selectedResponseType];
  if (selectedResponseType === "noResponse" && (closingReason === "withdrew" || data.closeAs === "withdrawn")) {
    newStatus = QueryStatus.WITHDRAWN;
  }
  if (!newStatus) {
    throw new Error(`Unknown response type: ${selectedResponseType}`);
  }

  // 2. Build the query document update — the response DETAILS only. `status` and the pipeline
  //    stage dates are no longer written here: they are derived from the activity log by
  //    recomputeQuery (the single writer) after the log is updated below.
  // Response DETAILS only. Every audit/date field is DERIVED by recomputeQuery from the
  // activity log — lastStatusChange (the latest rung), responseReceivedAt (the earliest
  // incoming rung), rejectedDate (the closing rejection) — so no stamp is written here and
  // the record/close paths cannot disagree (Tier 1 · Phase 2 + Tier 3 · Phase 4). The
  // user-editable dateReceived reaches the derivation via the activity's createdAt (step 4).
  const updates: Record<string, unknown> = {};

  updates.materialsRequestedType = materialsRequestedType;
  updates.materialsRequestedQuantity = materialsRequestedQuantity;
  updates.fullVersionSent = fullVersionSent;
  updates.expectedSendDate = expectedSendDate;
  updates.sendReminderDate = sendReminderDate;

  updates.rrNotes = rrNotes;

  updates.rejectionFeedbackType = rejectionFeedbackType;
  updates.rejectionFeedbackText = rejectionFeedbackText;
  updates.rejectionReflection = rejectionReflection;
  updates.rejectionLesson = rejectionLesson;
  updates.rejectedFromStatus = rejectedFromStatus;

  updates.offerDate = offerDate;
  updates.offerResponseDeadline = offerResponseDeadline;
  updates.offerNotes = offerNotes;

  updates.closingReason = closingReason;
  updates.closingNotes = closingNotes;

  // 4. Human-readable timeline note.
  const activityNote = buildActivityNote(newStatus, {
    sendMethod: query.sendMethod,
    materialsRequestedType,
    materialsRequestedQuantity,
    rejectionFeedbackType,
    rejectedFromStatus,
  });

  const desiredMillis = (getTimestamp(data.dateReceived) || Timestamp.now()).toMillis();
  const activityPayload: Record<string, any> = {
    type: newStatus,
    // The status this event produced — what recomputeQuery derives from. Exact enum member.
    resultingStatus: newStatus,
    note: activityNote,
    queryId,
    agentName: agent?.name || "The agent",
    manuscriptTitle: manuscript?.title || "",
    ...(data.eventKey ? { eventKey: data.eventKey } : {}),
  };
  if (newStatus === QueryStatus.PARTIAL_REQUESTED || newStatus === QueryStatus.FULL_REQUESTED) {
    if (materialsRequestedType) activityPayload.materialsType = materialsRequestedType;
    if (materialsRequestedQuantity) activityPayload.materialsQuantity = String(materialsRequestedQuantity);
  }
  if (newStatus === QueryStatus.FULL_REQUESTED && fullVersionSent) {
    activityPayload.fullVersionSent = fullVersionSent;
  }
  if (newStatus === QueryStatus.REJECTED && rejectionFeedbackType) {
    activityPayload.feedbackType = rejectionFeedbackType;
  }

  const appendsActivity = data.responseType !== "queried";
  return { newStatus, details: updates, activityBase: activityPayload, appendsActivity, desiredMillis };
}

/**
 * Performs the canonical writes for recording a response and returns an `undo`
 * closure plus the toast config. Throws only if the PRIMARY write (the status
 * update + per-query timeline entry) fails — in that case nothing is left
 * half-applied and the caller should surface the error.
 */
export async function recordQueryResponse(
  deps: RecordResponseDeps,
  data: RecordResponseData
): Promise<RecordResponseResult> {
  const { userId, query, agent, manuscript } = deps;
  const queryId = query.id;
  const queryRef = doc(db, "users", userId, "queries", queryId);

  const plan = planResponse({ query, agent, manuscript }, data);
  const { newStatus, appendsActivity } = plan;
  // 2. The query document update — the response DETAILS only (see `planResponse`); a cleared field is deleted.
  const updates: Record<string, any> = Object.fromEntries(
    Object.entries(plan.details).map(([k, v]) => [k, v === undefined ? deleteField() : v])
  );

  // 3. Snapshot the query for undo, and reserve the activity doc references up front
  //    so undo can delete exactly what we wrote.
  const preSnapshot = JSON.parse(JSON.stringify(query));
  const activityDocRef = doc(collection(db, `users/${userId}/queries/${queryId}/activity`));

  // Concrete event time rather than serverTimestamp() (an unresolved server timestamp would
  // sort as time-0 in the immediate recompute), clamped monotonic with the existing log so a
  // date-only "received" date can't sort before a same-day earlier entry.
  const eventTime = Timestamp.fromMillis(await monotonicEventTime(userId, queryId, plan.desiredMillis));

  const activityPayload: any = { ...plan.activityBase, createdAt: eventTime };

  /* Asked again v1 · Part 3 rule 5 — THE CHECK EVERY WRITE PATH MAKES (lib/requestPicture planRequestWrite), here as in
     qc152Write planRecord. "Other" text names no material: it is kept as the reply's note, and neither the step nor the
     query stores it as what was asked for. A request of a kind already open changes that request's own step in place:
     no second step, no feed line. */
  if (appendsActivity && (newStatus === QueryStatus.PARTIAL_REQUESTED || newStatus === QueryStatus.FULL_REQUESTED || newStatus === QueryStatus.REVISE_RESUBMIT)) {
    const logSnap = await getDocs(collection(db, `users/${userId}/queries/${queryId}/activity`));
    const log = logSnap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> }));
    const other = data.responseType === "partial" && data.materialsType === "Other" ? (data.materialsOtherText ?? "").trim() : "";
    const n = Number(activityPayload.materialsQuantity);
    const unit = String(activityPayload.materialsType ?? "") as StepMaterial["unit"];
    const mats: StepMaterial[] = !other && (unit === "pages" || unit === "chapters" || unit === "words") && Number.isInteger(n) && n > 0
      ? [{ kind: "sample", unit, n }] : [];
    /* the check READS the stage this response leads to; nothing here writes one (queryStatusWriters.test.ts) */
    const status = newStatus;
    const w = planRequestWrite(log, { status, materials: mats, askedFor: other || undefined });
    if (other) {
      delete activityPayload.materialsType;
      delete activityPayload.materialsQuantity;
      updates.materialsRequestedType = deleteField();
      updates.materialsRequestedQuantity = deleteField();
    }
    if (w?.note) activityPayload.replyNote = w.note;
    const prev = w?.mode === "change" ? log.find((x) => x.id === w.stepId) : undefined;
    if (w?.mode === "change" && prev) {
      const stepRef = doc(db, `users/${userId}/queries/${queryId}/activity/${w.stepId}`);
      const changed = changedStepData(prev.data, { mats: w.mats.length ? w.mats : [], note: w.note }, eventTime.toMillis());
      try {
        await updateDoc(queryRef, withReminderStamp(updates as Record<string, unknown>, preSnapshot as unknown as Record<string, unknown>));
        await setDoc(stepRef, changed);
        await recomputeQuery(userId, queryId);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${userId}/queries/${queryId}`);
        throw err;
      }
      const undoChange = async () => {
        await Promise.all([
          updateDoc(queryRef, {
            materialsRequestedType: preSnapshot.materialsRequestedType ?? deleteField(),
            materialsRequestedQuantity: preSnapshot.materialsRequestedQuantity ?? deleteField(),
            expectedSendDate: convertToTimestampOrDate(preSnapshot.expectedSendDate) ?? deleteField(),
            sendReminderDate: convertToTimestampOrDate(preSnapshot.sendReminderDate) ?? deleteField(),
            fullVersionSent: preSnapshot.fullVersionSent ?? deleteField(),
            rrNotes: preSnapshot.rrNotes ?? deleteField(),
          }),
          setDoc(stepRef, prev.data),
        ]);
        await recomputeQuery(userId, queryId);
      };
      return {
        newStatus,
        toastConfig: { queryId, agentName: agent?.name || "The agent", manuscriptTitle: manuscript?.title || "", responseStyle: data.responseType },
        undo: undoChange,
      };
    }
  }

  // A reversion to Queried removes the later response rather than recording a new event —
  // it writes no per-query or global timeline entry (the caller pre-deletes the advanced ones).

  // 5. PRIMARY write — must succeed. Response details + (for real responses) the per-query
  //    timeline entry, then the recompute that derives status/dates/flags from the updated log.
  try {
    await updateDoc(queryRef, withReminderStamp(updates as Record<string, unknown>, preSnapshot as unknown as Record<string, unknown>));
    if (appendsActivity) await setDoc(activityDocRef, activityPayload);
    await recomputeQuery(userId, queryId);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/queries/${queryId}`);
    throw err;
  }

  // 6. SECONDARY write — best-effort. Failures here must never block undo.
  //
  // The global `activities` collection is the ONE store the dashboard feed (mergedActivities)
  // and the slide-in panel timeline both read. We write the event here exactly once. We must NOT
  // also write the top-level `users/{uid}/activity` feed — the dashboard merges both collections
  // and de-dupes only on document id, so writing both produced two rows for one event.
  const legacyActivityRef = doc(collection(db, `users/${userId}/activities`));
  let legacyWritten = false;
  if (appendsActivity) {
    try {
      const { description, details } = buildLegacyActivity(newStatus, agent);
      await setDoc(legacyActivityRef, {
        id: legacyActivityRef.id,
        userId,
        queryId,
        manuscriptId: query.manuscriptId || "",
        activityType: ActivityType.STATUS_CHANGED,
        description,
        /* Feed live v1: the REAL day — the reply's own event time, as its log entry carries it (and as the Query Centre's
           composer and updateQueryStatus already write it). When it was logged is `recordedAt`, below. */
        date: eventTime.toDate().toISOString(),
        details,
        resultingStatus: newStatus,
        ...(data.eventKey ? { eventKey: data.eventKey } : {}),
        /* fix-delete-entry: this row and its log entry have different ids, so the row names its entry — which is
           what lets "It never happened" take both. (A create is not allowlisted by field; an update is.) */
        logEntryId: activityDocRef.id,
        /* Feed live v1: a recorded response is the writer's act (LIVE) */
        ...recordedNow(),
      });
      legacyWritten = true;
    } catch (err) {
      console.error("Legacy activity write failed (non-fatal):", err);
      legacyWritten = false;
    }
  }

  let agentRequeryUndo: { agentId: string; previous: any } | null = null;
  if (data.responseType === "rejected" && data.requeryPreference && agent?.id) {
    try {
      agentRequeryUndo = { agentId: agent.id, previous: agent.requeryPreference ?? null };
      await updateDoc(doc(db, `users/${userId}/agents/${agent.id}`), {
        requeryPreference: data.requeryPreference,
      });
    } catch (err) {
      console.error("Agent requery-preference write failed (non-fatal):", err);
      agentRequeryUndo = null;
    }
  }

  // 7. Build the undo closure that reverts exactly what was written. Status and the pipeline
  //    dates are NOT restored here — undo deletes the activity entries this call created and
  //    recomputes, so the derived fields follow the restored log.
  const undo = async () => {
    const revertData = {
      // lastStatusChange and responseReceivedAt are deliberately not restored here — they are
      // derived, and the recompute below self-corrects them once the activity this call
      // created has been deleted.
      materialsRequestedType: preSnapshot.materialsRequestedType ?? deleteField(),
      materialsRequestedQuantity: preSnapshot.materialsRequestedQuantity ?? deleteField(),
      fullVersionSent: preSnapshot.fullVersionSent ?? deleteField(),
      expectedSendDate: convertToTimestampOrDate(preSnapshot.expectedSendDate) ?? deleteField(),
      sendReminderDate: convertToTimestampOrDate(preSnapshot.sendReminderDate) ?? deleteField(),
      rrNotes: preSnapshot.rrNotes ?? deleteField(),
      rejectionFeedbackType: preSnapshot.rejectionFeedbackType ?? deleteField(),
      rejectionFeedbackText: preSnapshot.rejectionFeedbackText ?? deleteField(),
      rejectionReflection: preSnapshot.rejectionReflection ?? deleteField(),
      rejectionLesson: preSnapshot.rejectionLesson ?? deleteField(),
      rejectedFromStatus: preSnapshot.rejectedFromStatus ?? deleteField(),
      offerDate: convertToTimestampOrDate(preSnapshot.offerDate) ?? deleteField(),
      offerResponseDeadline: convertToTimestampOrDate(preSnapshot.offerResponseDeadline) ?? deleteField(),
      offerNotes: preSnapshot.offerNotes ?? deleteField(),
      closingReason: preSnapshot.closingReason ?? deleteField(),
      closingNotes: preSnapshot.closingNotes ?? deleteField(),
    };

    await Promise.all([
      updateDoc(queryRef, revertData),
      appendsActivity ? deleteDoc(activityDocRef) : Promise.resolve(),
      legacyWritten ? deleteDoc(legacyActivityRef) : Promise.resolve(),
      agentRequeryUndo
        ? updateDoc(doc(db, `users/${userId}/agents/${agentRequeryUndo.agentId}`), {
            requeryPreference: agentRequeryUndo.previous ?? deleteField(),
          })
        : Promise.resolve(),
    ]);
    // The log is back to its pre-action shape — derive status/dates/flags from it.
    await recomputeQuery(userId, queryId);
  };

  return {
    newStatus,
    toastConfig: {
      queryId,
      agentName: agent?.name || "The agent",
      manuscriptTitle: manuscript?.title || "",
      responseStyle: data.responseType,
    },
    undo,
  };
}

/**
 * Builds the description/details for the legacy global `activities` doc, mirroring the strings
 * the old updateQueryStatus produced so the slide-in panel's timeline renders them correctly.
 */
export function buildLegacyActivity(
  newStatus: QueryStatus,
  agent: { name?: string; agency?: string; responseTimeWeeks?: number } | null
): { description: string; details: string } {
  const name = agent?.name || "The agent";
  const agency = agent?.agency || "agency";

  const respondBy = () => {
    const weeks = agent?.responseTimeWeeks ?? 6;
    const d = new Date();
    d.setDate(d.getDate() + weeks * 7);
    return `Respond by ${formatDate(d, { day: "numeric", month: "short", year: "numeric" })}`;
  };

  switch (newStatus) {
    case QueryStatus.PARTIAL_REQUESTED:
      return { description: `${name} at ${agency} requested a partial manuscript`, details: respondBy() };
    case QueryStatus.FULL_REQUESTED:
      return { description: `${name} at ${agency} requested a full manuscript`, details: respondBy() };
    case QueryStatus.REVISE_RESUBMIT:
      return { description: `Revise & Resubmit request received from ${name} at ${agency}`, details: respondBy() };
    case QueryStatus.OFFER:
      return {
        description: `Congratulations! You've received an offer of representation from ${name} at ${agency}!`,
        details: respondBy(),
      };
    case QueryStatus.REJECTED:
      return { description: `Rejection received from ${name} at ${agency}`, details: "" };
    case QueryStatus.WITHDRAWN:
      return { description: `Query to ${name} at ${agency} withdrawn`, details: "" };
    case QueryStatus.NO_RESPONSE:
      return { description: `Query to ${name} at ${agency} closed — no response`, details: "" };
    default:
      return { description: `Status updated to ${newStatus}`, details: "" };
  }
}

function buildActivityNote(
  newStatus: QueryStatus,
  ctx: {
    sendMethod?: string;
    materialsRequestedType?: string;
    materialsRequestedQuantity?: any;
    rejectionFeedbackType?: string;
    rejectedFromStatus?: QueryStatus;
  }
): string {
  switch (newStatus) {
    case QueryStatus.QUERIED:
      return `Query sent via ${ctx.sendMethod || "Email"}`;
    case QueryStatus.PARTIAL_REQUESTED:
      /* ⚠️ `statedQuantity`, NOT TRUTHINESS. The quantity arrives as a STRING (see the write above:
         `String(data.materialsQuantity ?? "").trim()`), so `"0"` is truthy and this rendered
         `Partial manuscript requested — 0 pages` — a placeholder stating itself as a fact. Where
         there is no count the clause does not render and the sentence ends. */
      return statedQuantity(ctx.materialsRequestedQuantity)
        ? `Partial manuscript requested — ${ctx.materialsRequestedQuantity} ${ctx.materialsRequestedType || "pages"}`
        : "Partial manuscript requested";
    case QueryStatus.PARTIAL_SENT:
      return "Partial manuscript sent";
    case QueryStatus.FULL_REQUESTED:
      return statedQuantity(ctx.materialsRequestedQuantity)
        ? `Full manuscript requested — ${ctx.materialsRequestedQuantity} ${ctx.materialsRequestedType || "pages"}`
        : "Full manuscript requested";
    case QueryStatus.FULL_SENT:
      return "Full manuscript sent";
    case QueryStatus.REVISE_RESUBMIT:
      return "Revise & resubmit requested";
    case QueryStatus.OFFER:
      return "Offer of representation received";
    case QueryStatus.REJECTED: {
      let feedbackStr = "";
      if (ctx.rejectionFeedbackType === "detailed") feedbackStr = " — detailed feedback recorded";
      else if (ctx.rejectionFeedbackType === "standard") feedbackStr = " — standard rejection";
      else if (ctx.rejectionFeedbackType === "form") feedbackStr = " — form rejection";

      let rejectedPrefix = "Query rejected";
      if (ctx.rejectedFromStatus === QueryStatus.FULL_REQUESTED || ctx.rejectedFromStatus === QueryStatus.FULL_SENT) {
        rejectedPrefix = "Full manuscript declined";
      } else if (
        ctx.rejectedFromStatus === QueryStatus.PARTIAL_REQUESTED ||
        ctx.rejectedFromStatus === QueryStatus.PARTIAL_SENT
      ) {
        rejectedPrefix = "Partial declined";
      } else if (ctx.rejectedFromStatus === QueryStatus.REVISE_RESUBMIT) {
        rejectedPrefix = "R&R declined";
      }
      return `${rejectedPrefix}${feedbackStr}`;
    }
    case QueryStatus.WITHDRAWN:
      return "Query withdrawn";
    case QueryStatus.NO_RESPONSE:
      return "Query closed — no response";
    default:
      return "";
  }
}
