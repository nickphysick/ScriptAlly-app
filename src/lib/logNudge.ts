/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure payload builder for the Nudge flow — kept out of db.tsx so it's unit-testable in isolation.
 *
 * Smallest-blast-radius design (see BUILD 2 brief / earlier recon):
 *  - The nudge is a NON-status activity (no resultingStatus) → recomputeQuery ignores it, so
 *    status / dates / revisionRound / hasAgentResponded are untouched and it never counts as a
 *    response.
 *  - We set nudgeDate (the existing "next nudge" field, also the timeline follow-up date source)
 *    and lastNudgeSentDate (bookkeeping for future repeat-nudge handling). We do NOT touch
 *    responseDeadline or status.
 *  - The nudge_overdue task is hidden-and-resurfaced via a DismissedTask whose resurfaceDate is
 *    the chosen check-back date (dismissType "custom date"). The Tasks filter already keys on
 *    resurfaceDate, so the task leaves now and returns on the check-back date.
 *
 * The optional note rides in `details` (appended after the follow-up line): the Firestore
 * activities rule's update allowlist is a fixed set (activityType/description/date/details/
 * resultingStatus), so a dedicated `note` field would be silently denied — `details` is the
 * safe home, and the timeline renders it beneath the node.
 */
import { Activity, ActivityType, Query, Agent } from "../types";
import { formatDate } from "./dates";

const DESC_MAX = 512; // firestore.rules isValidActivity: description size limit
const DETAILS_MAX = 4096; // firestore.rules isValidActivity: details size limit

export interface NudgeInput {
  /** The chosen check-back date (ISO or date string). Normalised to ISO here. */
  /** ⚠️ ABSENT MEANS "DON'T ASK AGAIN" — an answer, not a missing input. See `NudgeWrites`. */
  checkBackDate?: string;
  /** Optional note the writer kept on record. */
  note?: string;
  /** When the nudge was actually SENT (full ISO — already noon-normalised by the journey layer's
   *  journeyEventISO). Defaults to `now`. Backdates the EVENT (both activity twins +
   *  lastNudgeSentDate); the dismissal bookkeeping stays at write time. */
  eventDate?: string;
}

/**
 * ONE SHAPE: a nudge's dismissal always carries the day the task comes back. ⚠️ To-do nudge or close v1 (Nick, 2 Dec) —
 * the "permanent" member is gone: a nudge logged with no check-back date used to mute the nudge reminder for ever
 * (`MUTED_UNTIL`), a record nobody could see or undo. It is now a DATED HOLD (`nudgeHoldISO`).
 */
export type NudgeDismissalWrite = {
  taskType: "nudge_overdue";
  relatedRecordId: string;
  dismissedDate: string;
  resurfaceDate: string;
  dismissType: "custom date";
};

/** the hold when the agent has no saved reply time */
export const NUDGE_HOLD_WEEKS = 6;
/**
 * No check-back date: the nudge reminder comes back after the agent's saved reply time, counted from the day the nudge
 * went, or six weeks where none is saved.
 */
export function nudgeHoldISO(agent: Pick<Agent, "responseTimeWeeks"> | null | undefined, eventISO: string): string {
  const w = typeof agent?.responseTimeWeeks === "number" && agent.responseTimeWeeks > 0 ? agent.responseTimeWeeks : NUDGE_HOLD_WEEKS;
  return new Date(new Date(eventISO).getTime() + w * 7 * 86_400_000).toISOString();
}

export interface NudgeWrites {
  /** AUTHORITATIVE row for the per-query subcollection (users/{uid}/queries/{qid}/activity) — what
   *  the Tracking timeline reads. `type` is deliberately NOT a QueryStatus enum member, so
   *  recomputeQuery's normalisation ignores it (non-status by construction). */
  nested: { type: typeof NUDGE_NESTED_TYPE; createdAt: string; note: string; queryId: string; agentName: string; reminderDate?: string };
  /** The global-feed PROJECTION twin (users/{uid}/activities) — what the dashboard timeline reads.
   *  Derived from the same build as `nested`; the caller writes both under ONE shared id (the
   *  saveQueryEdits same-id-twin convention), never as an independent parallel write. */
  activity: Omit<Activity, "id" | "userId">;
  /**
   * The ONLY query fields touched — never status or responseDeadline.
   *
   * ⚠️ `nudgeDate` IS ABSENT WHERE THE WRITER DECLINED A CHECK-IN, and absent rather than a
   * far-future stand-in. "Don't ask again" is an answer about the ASKING, not a date the writer
   * chose — writing one would put a fabricated day on the query, which is the fault this whole
   * round keeps closing. `lastNudgeSentDate` is always written: the nudge did happen.
   */
  queryUpdates: { nudgeDate?: string; lastNudgeSentDate: string };
  /** The hide-and-resurface dismissal (id/userId added by the caller). */
  dismissal: NudgeDismissalWrite;
}

/** The nested row's `type` — the Tracking timeline keys its nudge node on this exact string. */
export const NUDGE_NESTED_TYPE = "Nudge sent" as const;

/** Human-readable check-back date for the timeline `details` line. */
export const formatCheckBack = (dateISO: string): string =>
  formatDate(new Date(dateISO), { day: "numeric", month: "short", year: "numeric" });

/**
 * Build every write a "Log nudge" produces, as plain data. Side-effect-free and clock-injected
 * (`now`) so it's deterministic to test.
 */
export const buildNudgeWrites = (
  query: Query,
  agent: Agent | null | undefined,
  input: NudgeInput,
  now: Date
): NudgeWrites => {
  const agentName = agent?.name || "agent";
  const agency = agent?.agency || "agency";
  /* ⚠️ `null` IS "DON'T ASK AGAIN", AND IT IS AN ANSWER. A nudge resets the clock, so the flow asks
     for the new clock — and one of its honest answers is that there should not be one. */
  const checkBackISO = input.checkBackDate ? new Date(input.checkBackDate).toISOString() : null;
  const nowISO = now.toISOString();
  const eventISO = input.eventDate ? new Date(input.eventDate).toISOString() : nowISO;
  const note = input.note?.trim();

  // Description MUST begin "Nudge sent to {agent} at {agency}" — the timeline keys its clock glyph
  // and "Nudge sent" pill off the word "nudge" in the description.
  let description = `Nudge sent to ${agentName} at ${agency}`;
  if (description.length > DESC_MAX) description = description.slice(0, DESC_MAX);

  /* To-do desks v1 · ruling 4 (Nick, 2 Dec) — with no check-back date the note says when the task comes back (the dated
     hold, `nudgeHoldISO`): it was "you asked not to be reminded", which stopped being true when the mute became a hold */
  let details = checkBackISO
    ? `Follow-up reminder set for ${formatCheckBack(checkBackISO)}`
    : `Comes back on ${formatDate(new Date(nudgeHoldISO(agent, eventISO)), { day: "numeric", month: "short" })}`;
  if (note) details += ` · "${note}"`;
  if (details.length > DETAILS_MAX) details = details.slice(0, DETAILS_MAX);

  return {
    // ONE build feeds BOTH stores: `nested` is the authoritative row, `activity` its projection twin.
    nested: {
      type: NUDGE_NESTED_TYPE, // non-enum → recomputeQuery ignores it (never status-bearing)
      createdAt: eventISO,
      note: details, // the follow-up line (+ optional writer note) renders beneath the node
      queryId: query.id,
      agentName,
      // Structured reminder date ON the authoritative activity → the query's nudgeDate snapshot can be
      // faithfully re-derived from the remaining nudges when one is deleted (the delete-desync fix).
      ...(checkBackISO ? { reminderDate: checkBackISO } : {}),
    },
    activity: {
      queryId: query.id,
      manuscriptId: query.manuscriptId,
      activityType: ActivityType.NUDGE_SENT,
      description,
      date: eventISO,
      details,
      // deliberately NO resultingStatus — non-status event
    },
    queryUpdates: { ...(checkBackISO ? { nudgeDate: checkBackISO } : {}), lastNudgeSentDate: eventISO },
    /* a check-back date is the day it comes back; none is a dated hold (nudgeHoldISO), never a mute */
    dismissal: {
      taskType: "nudge_overdue",
      relatedRecordId: query.id,
      dismissedDate: nowISO,
      resurfaceDate: checkBackISO ?? nudgeHoldISO(agent, eventISO),
      dismissType: "custom date",
    },
  };
};

/** A per-query nudge activity as read back from the authoritative store (the fields reconcile needs). */
export interface StoredNudge { createdAt?: unknown; reminderDate?: unknown; note?: unknown }

/**
 * Re-derive the query's nudge snapshot (nudgeDate + lastNudgeSentDate) from the REMAINING nudge
 * activities after one is deleted. Pure + clock-free so the delete-desync fix is unit-testable.
 *
 *  - No nudges left → both fields CLEAR (null) so the query behaves as never-nudged (drops grace).
 *  - Nudges remain → the LATEST (by createdAt) supplies lastNudgeSentDate = its createdAt, and
 *    nudgeDate = its reminderDate (legacy rows without a structured reminderDate → nudgeDate clears,
 *    since we can't faithfully recover a text-only reminder; the delete still drops that nudge).
 */
export function reconcileNudge(remaining: StoredNudge[]): { nudgeDate: string | null; lastNudgeSentDate: string | null; hasNudges: boolean } {
  const asMs = (v: unknown) => (typeof v === "string" ? new Date(v).getTime() : NaN);
  const nudges = (remaining || [])
    .map((n) => ({ createdAt: typeof n.createdAt === "string" ? n.createdAt : null, reminderDate: typeof n.reminderDate === "string" ? n.reminderDate : null, t: asMs(n.createdAt) }))
    .filter((n) => n.createdAt != null && Number.isFinite(n.t))
    .sort((a, b) => b.t - a.t);
  if (!nudges.length) return { nudgeDate: null, lastNudgeSentDate: null, hasNudges: false };
  const latest = nudges[0];
  return { nudgeDate: latest.reminderDate, lastNudgeSentDate: latest.createdAt, hasNudges: true };
}
