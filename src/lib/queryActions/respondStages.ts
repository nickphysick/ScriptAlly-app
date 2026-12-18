/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Record a response v2 (design-refs/record-a-response-v2/record-a-response-v2.html) — THE JOURNEY'S MODEL, beside Log a
 * query's (logStages). One question a screen: Who replied? → What did {First} say? → When did {First} reply? → the reply's
 * own steps → Record. Everything here is pure: the steps a reply takes, the likely replies first, the headline, the
 * track's values, what the save will write, and the two numbers.
 *
 * ⚠️ NO NEW WRITER. `planOfResponse` composes the page's existing plan (lib/qc152Write `planRecord`, and lib/qc1522Write
 *    `planTell`'s own marks) into one batch; `recomputeQuery`'s derivation (`withRecompute`) stays the only thing that sets a status.
 *    The reply time and the nudge are the query's existing `writerExpectedDate` / `nudgeDate` (the send form's own
 *    fields); the extras an agent asked for are the step's own materials (`kind: "other"`, its words in `text`).
 * ⚠️ "SOMETHING ELSE" AS A REPLY IS NOT HERE: no existing record holds a reply that changes nothing (every reply step
 *    sets a status). It is listed under "Not built, needs a ruling" in reports/record-a-response-v2/REPORT.md.
 */
import { DIDNT_SAY } from "../requestVoice";
import { QueryStatus, type Activity, type Query } from "../../types";
import { planRecord, stepTime, withRecompute, type PlanCtx, type StepMaterial, type WritePlan } from "../qc152Write";
import { buildAgentReplyWrites } from "../agentReply";
import { recordedNow } from "../recordedAt";
import { holdsPages, type OtherQ } from "../qc1522Write";
import type { RawActivityDoc } from "../recomputeFields";
import { dayIso } from "./dates";
import { writerExpectedUnknownWrite } from "../expectedDate";
import { MONTHS_SHORT } from "../dates";
import { WEEKDAY } from "./logStages";
import { capFirst, defFromUnit, sampleName, type Sample } from "./sample";
import { STAGE_COLOURS, lightBand, stageOf } from "../stageColours";
import { liveCount } from "../dashBreakdown";
import { isRequest, isResponse } from "../packageMetrics";

import { askedMoreTile, changeAskTile } from "../requestVoice";
import type { StoredRequest } from "../requestPictures";
export const DAY = 86_400_000;

/* ── the replies ───────────────────────────────────────────────────────────────────────────────────────────── */

/** Card replies v1 — `ch` (chased you for it) and `nt` (a note or a question) are the agent-reply entry (lib/agentReply,
 *  kinds `chaser` and `note`): they sit on the card as a note and never move the stage or the task (`to` is null). */
export type RKind = "pr" | "fr" | "rr" | "of" | "no" | "ch" | "nt";
export type RStage = "who" | "reply" | "when" | "asked" | "sent" | "words" | "how" | "next" | "by" | "others" | "details" | "check";
export const KIND: Record<RKind, { t: string; s: string; short: string; stages: readonly RStage[]; to: QueryStatus | null }> = {
  pr: { t: "Asked for a partial", s: "Some pages or chapters", short: "Partial", stages: ["who", "reply", "when", "asked", "sent", "check"], to: QueryStatus.PARTIAL_REQUESTED },
  fr: { t: "Asked for the full manuscript", s: "The whole book", short: "Full", stages: ["who", "reply", "when", "asked", "sent", "check"], to: QueryStatus.FULL_REQUESTED },
  rr: { t: "Asked me to revise and resubmit", s: "Changes first, then another look", short: "R&R", stages: ["who", "reply", "when", "words", "next", "check"], to: QueryStatus.REVISE_RESUBMIT },
  of: { t: "Made an offer", s: "An offer of representation", short: "Offer", stages: ["who", "reply", "when", "by", "others", "check"], to: QueryStatus.OFFER },
  /* Card replies v1 (BAKED 9) — a pass asks how before it can be logged: the "how" step holds the kind, what they pointed
     to, their words and the next-book tick */
  no: { t: "Passed", s: "It closes the query.", short: "Passed", stages: ["who", "reply", "when", "how", "check"], to: QueryStatus.REJECTED },
  ch: { t: "Chased you for it", s: "Sits on the card as a note", short: "Chase", stages: ["who", "reply", "when", "words", "check"], to: null },
  nt: { t: "Sent a note or a question", s: "Sits on the card as a note", short: "Note", stages: ["who", "reply", "when", "words", "check"], to: null },
};
/** the replies that are the agent-reply entry, and its kind for each */
export const NOTE_KIND: Partial<Record<RKind, "chaser" | "note">> = { ch: "chaser", nt: "note" };
export const isNoteKind = (k: RKind | null | undefined): k is "ch" | "nt" => k === "ch" || k === "nt";
export const ALL_KINDS: readonly RKind[] = ["pr", "fr", "rr", "of", "no"];
/** the track before the reply is known */
export const GENERIC: readonly RStage[] = ["who", "reply", "when", "details", "check"];
export const STAGE_LABEL: Record<RStage, string> = {
  who: "Agent", reply: "Reply", when: "When", asked: "Asked for", sent: "Sent", words: "Their words", how: "How", next: "Next", by: "Decide by", others: "Others", details: "Details", check: "Record",
};
/** Card replies v1 — the phone keeps its pass as it was (nothing below 768px changes): their words, then the review */
const PHONE_NO: readonly RStage[] = ["who", "reply", "when", "words", "check"];
export const stagesOf = (k: RKind | null, phone = false): readonly RStage[] => (k === "no" && phone ? PHONE_NO : k ? KIND[k].stages : GENERIC);

/**
 * THE LIKELY REPLIES FIRST, by where the query stands: Queried → partial, full, passed; Partial sent → full, passed,
 * revise; Full sent (or a revision sent) → offer, revise, passed; with the writer already → passed. The rest sit behind
 * "Another kind of reply". A status with no likely list (an offer, a closed query) shows every reply.
 */
export function likelyKinds(status: QueryStatus | string): RKind[] {
  switch (status) {
    case QueryStatus.QUERIED: return ["pr", "fr", "no"];
    /* Asked again v1.2 (baked): the full manuscript stays first, "{A} asked for more" is second */
    case QueryStatus.PARTIAL_SENT: return ["fr", "pr", "no", "rr"];
    case QueryStatus.FULL_SENT: case QueryStatus.RESUBMITTED: return ["of", "rr", "no"];
    case QueryStatus.PARTIAL_REQUESTED: case QueryStatus.FULL_REQUESTED: case QueryStatus.REVISE_RESUBMIT: return ["no"];
    default: return [...ALL_KINDS];
  }
}
/**
 * Asked again v1 — the request tiles, worded by what the query holds (its stored fields, through lib/requestPictures
 * `openRequestOf`). The save is `planRecord`, which already records a request after a send as a request for more and a
 * second request while one is open as a change of it (lib/requestPicture `planRequestWrite`); these are its words.
 *   a request open        → that request's tile is "Change what {A} asked for", and is offered first
 *   a send, nothing open  → the partial tile is "Asked for more" (never "Asked for a partial" once something has gone)
 */
export const SENT_STAGES: ReadonlySet<string> = new Set([QueryStatus.PARTIAL_SENT, QueryStatus.FULL_SENT, QueryStatus.RESUBMITTED]);
export function replyKindWords(k: RKind, status: QueryStatus | string, open: Pick<StoredRequest, "status"> | null, first: string): { t: string; s: string } {
  if (open && (k === "pr" || k === "fr") && KIND[k].to === open.status) return changeAskTile(first);
  if (!open && k === "pr" && SENT_STAGES.has(String(status))) return askedMoreTile(first);
  return { t: KIND[k].t, s: KIND[k].s };
}
/** the likely tiles, with an open request's change tile first (it sits behind "Another kind of reply" otherwise) */
export function likelyKindsFor(status: QueryStatus | string, open: Pick<StoredRequest, "status"> | null): RKind[] {
  const l = likelyKinds(status);
  const ch = open ? (["pr", "fr"] as const).find((k) => KIND[k].to === open.status) : undefined;
  return ch && !l.includes(ch) ? [ch, ...l] : l;
}
export const otherKinds = (status: QueryStatus | string): RKind[] => { const l = likelyKinds(status); return ALL_KINDS.filter((k) => !l.includes(k)); };

/**
 * Card replies v1 (BAKED 3) — WHILE A REQUEST IS OPEN AND NOTHING HAS GONE, the first screen offers, in this order: the
 * full manuscript instead (only when the open request is not a full), a change to what they want, a chase, a note, a
 * pass. The rest stay behind "Another kind of reply" as built (`ALL_KINDS` less these). A revision asked for (R&R) has no
 * materials to change or replace, so it offers the chase, the note and the pass. While waiting on the agent the list is
 * `likelyKindsFor`, unchanged (BAKED 4).
 *   full instead     `fr` while a partial is open: Asked again v1 rule 3 (a different kind replaces the open request)
 *   changed          the open request's own kind: rule 2 (a change to the open request, saved in place — Nick, 16 Dec)
 */
export function openRequestKinds(open: Pick<StoredRequest, "status"> | null): RKind[] | null {
  if (!open) return null;
  if (open.status === QueryStatus.PARTIAL_REQUESTED) return ["fr", "pr", "ch", "nt", "no"];
  if (open.status === QueryStatus.FULL_REQUESTED) return ["fr", "ch", "nt", "no"];
  if (open.status === QueryStatus.REVISE_RESUBMIT) return ["ch", "nt", "no"];
  return null;
}
/** the words of each tile while a request is open (the ref's), else the journey's own (`replyKindWords`) */
export function openKindWords(k: RKind, open: Pick<StoredRequest, "status">, first: string, ask: AskFacts | null = null): { t: string; s: string } {
  const what = open.status === QueryStatus.FULL_REQUESTED ? "full manuscript" : open.status === QueryStatus.REVISE_RESUBMIT ? "revision" : "partial";
  /* Reply first screen v1 (BAKED 4) — with the open request in front of it, each line says what the reply does to it */
  if ((k === "pr" || k === "fr") && KIND[k].to === open.status) return { t: "Changed what they want", s: ask?.mats.length ? `At the moment: ${joinAnd(ask.mats)}` : `You say what ${first} is asking for now` };
  if (k === "fr") return { t: "Asked for the full manuscript instead", s: ask ? `Replaces “${ask.taskTitle}” on your list` : `Replaces the ${what} on your list` };
  if (k === "ch" && ask && daysSince(ask.askedMs, ask.nowMs) >= 2) return { t: KIND.ch.t, s: `It’s been ${daysSince(ask.askedMs, ask.nowMs)} days since ${first} asked` };
  if (k === "no") return { t: "Passed", s: "Closes the query, once you’ve said how" };
  return { t: KIND[k].t, s: KIND[k].s };
}

/** Reply first screen v1 — what the first screen knows of an open, unsent request (components/queries/centre/RfsOpenAsk) */
export interface AskFacts { mats: readonly string[]; askedMs: number; taskTitle: string; nowMs: number }
/** "a", "a and b", "a, b and c" */
export const joinAnd = (xs: readonly string[]): string => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** BAKED 3 — the line under the request bubble, in three parts (the middle one in the stronger weight, or none) */
export function askedAgo(askedMs: number, nowMs: number, first: string): [string, string | null, string] {
  const n = daysSince(askedMs, nowMs);
  if (n <= 0) return [`${first} asked today, and you haven’t sent it yet.`, null, ""];
  if (n === 1) return ["That was yesterday, and you haven’t sent it yet.", null, ""];
  return ["That was ", `${n} days ago`, ", and you haven’t sent it yet."];
}

/* ── a pass, and how (Card replies v1, BAKED 9 to 11) ─────────────────────────────────────────────────────── */

/**
 * THE APP'S OWN PASS KINDS (Step 0 e): the stored triad `rejectionFeedbackType` form / standard / detailed, entered as the
 * record's `feedbackType` Form / No / Yes (lib/recordResponse `planResponse`), and the step's own `feedbackType` after it.
 * Nick, 16 Dec: those three, worded as the ref words them.
 */
export type PassHow = "form" | "standard" | "detailed";
export const PASS_HOW: readonly PassHow[] = ["form", "standard", "detailed"];
export const passHowWords = (k: PassHow, first: string): { t: string; s: string; label: string } =>
  k === "form" ? { t: "A form reply", s: "A standard no, nothing about your book", label: "Form reply" }
  : k === "standard" ? { t: "A personal reply", s: "Written to you, without notes on the book", label: "Personal reply" }
  : { t: "A reply with feedback", s: `${first} said what didn’t work`, label: "Reply with feedback" };
/** the record's entry for each (lib/recordResponse maps Yes → detailed, No → standard, anything else → form) */
export const PASS_FEEDBACK: Record<PassHow, "Form" | "No" | "Yes"> = { form: "Form", standard: "No", detailed: "Yes" };
/** what a reply with feedback can point to (the ref's list) */
export const PASS_POINTS = ["Not right for their list", "The opening", "The voice", "Pacing", "The premise", "Too close to a client’s book", "The market"] as const;
/** the step's new key: what they pointed to, always a list on a pass that said how (empty unless it had feedback) */
export const PASS_POINTS_FIELD = "passPoints" as const;

/** Card replies v1 (BAKED 10, 11) — how the card draws a pass recorded with its kind: the kind and the points as one line
 *  above the words, and "Would like to see your next book" under them. Null for a pass stored before (no `passPoints`
 *  list), which keeps its old line; nothing is back-filled. */
export function passBubble(e: Record<string, unknown>): { lead: string; sub: string | null } | null {
  if (!Array.isArray(e.passPoints)) return null;
  const how: PassHow = e.feedbackType === "Yes" || e.feedbackType === "detailed" ? "detailed"
    : e.feedbackType === "No" || e.feedbackType === "standard" ? "standard" : "form";
  const pts = (e.passPoints as unknown[]).filter((x): x is string => typeof x === "string" && !!x.trim());
  const kind = PASS_BUBBLE_KIND[how];
  return { lead: pts.length ? `${kind} · ${pts.join(", ")}` : kind, sub: how !== "form" && e.openToMore === true ? "Would like to see your next book" : null };
}
const PASS_BUBBLE_KIND: Record<PassHow, string> = { form: "A form reply", standard: "A personal reply", detailed: "A reply with feedback" };
/** a pass is ready to log once it says how (BAKED 9) */
export const passReady = (how: PassHow | null | undefined): boolean => !!how && PASS_HOW.includes(how);

/* ── the answers ───────────────────────────────────────────────────────────────────────────────────────────── */

export interface RespAnswers {
  kind: RKind;
  /** the reply's day (local midnight) */
  when: number;
  /* asked for (partial / full) */
  /** Asked again v1 · Part 3 rule 2 — `none` is "didn't say": exclusive of every other pick, and it saves no material */
  ask: { sample: boolean; full: boolean; syn: boolean; other: boolean; none?: boolean };
  extras: readonly string[];
  otherTx: string;
  samp: Sample;
  /** Asked again v1.2 — a request for more entered through "How much more" (QcHowMuchMore, lib/howMuchMore): what the
   *  step saves and how the review lists it. Absent everywhere else (a first request, the phone). */
  more?: { mats: readonly StepMaterial[]; list: readonly string[] } | null;
  /* sent */
  sentQ: "yes" | "no" | null;
  sentMs: number;
  /** what went: the sample or full, the synopsis (a named one's id), the extras ticked */
  went: { main: boolean; syn: boolean; x: readonly string[] } | null;
  wsamp: Sample | null;
  synName: string | null;
  verId: string | null;
  sendBy: number | null;
  expectBy: number | null;
  nudgeOn: number | null;
  /* their words, revise, offer */
  words: string;
  rrNext: "yes" | "unsure" | "close" | null;
  rrBy: number | null;
  ofBy: number | null;
  others: "task" | "no" | null;
  /* Card replies v1 — a pass: its kind, what they pointed to (with feedback only), and "would like to see your next book"
     (never on a form reply). Absent on every other reply. */
  how?: PassHow | null;
  points?: readonly string[];
  nextBook?: boolean;
}

/** the status the query lands on */
export function newStatus(a: Pick<RespAnswers, "kind" | "sentQ" | "rrNext">): QueryStatus | null {
  switch (a.kind) {
    case "pr": return a.sentQ === "yes" ? QueryStatus.PARTIAL_SENT : QueryStatus.PARTIAL_REQUESTED;
    case "fr": return a.sentQ === "yes" ? QueryStatus.FULL_SENT : QueryStatus.FULL_REQUESTED;
    case "rr": return a.rrNext === "close" ? QueryStatus.WITHDRAWN : QueryStatus.REVISE_RESUBMIT;
    case "of": return QueryStatus.OFFER;
    case "no": return QueryStatus.REJECTED;
    /* the agent-reply entry moves no status */
    case "ch": case "nt": return null;
    default: { const unhandled: never = a.kind; return unhandled; }
  }
}

/** the sample's name as the design words it: "First 50 pages", "10 chapters from chapter 4" */
export const sampleWords = (s: Sample): string => capFirst(sampleName(s));
export const EXTRAS = ["Author bio", "Series outline", "Comp titles", "Chapter outline"] as const;

/** what was asked for, as the review's tiles and the "what was asked" card list it */
export function askedList(a: Pick<RespAnswers, "kind" | "ask" | "extras" | "otherTx" | "samp" | "more">): string[] {
  if (a.more) return a.more.list.length ? [...a.more.list] : [DIDNT_SAY];
  if (a.ask.none) return [DIDNT_SAY];
  const l: string[] = [];
  if (a.kind === "pr" && a.ask.sample) l.push(sampleWords(a.samp));
  if (a.kind === "fr" && a.ask.full) l.push("Full manuscript");
  if (a.ask.syn) l.push("Synopsis");
  /* the typed words are a note (rule 5), never listed as what was asked for */
  if (a.ask.other) for (const x of a.extras) l.push(x);
  return l;
}
/** the extras asked for (the chips ticked, and the words typed) */
export const extrasAsked = (a: Pick<RespAnswers, "ask" | "extras" | "otherTx">): string[] =>
  a.ask.other && !a.ask.none ? [...a.extras, ...(a.otherTx.trim() ? [a.otherTx.trim()] : [])] : [];
/** what went, as the review lists it */
export function wentList(a: Pick<RespAnswers, "kind" | "went" | "wsamp" | "synName">): string[] {
  const w = a.went;
  if (!w) return [];
  const l: string[] = [];
  if (w.main) l.push(a.kind === "fr" ? "Full manuscript" : a.wsamp ? sampleWords(a.wsamp) : "A sample");
  if (w.syn) l.push(a.synName || "Synopsis");
  for (const x of w.x) l.push(x);
  return l;
}

/* ── the materials on the steps (the step's own `materials`, lib/qc152Write StepMaterial) ─────────────────────── */

const unitOf = (s: Sample): "chapters" | "pages" | "words" => (s.unit === "pages" ? "pages" : s.unit === "words" ? "words" : "chapters");
/** v1.2 (ruling 16 Dec) — a section further in keeps where it starts on the step (the query's v54 shape); a sample from the
 *  opening writes neither key, so it is the record it always was */
const fromOf = (s: Sample): Pick<StepMaterial, "from" | "fromUnit"> => (s.sect && s.from > 1 ? { from: s.from, fromUnit: s.fu ?? defFromUnit(s.unit) } : {});
/** Thread edit v1 — a sample, as a step stores it (the same shape askedMaterials writes) */
export const sampleMaterial = (s: Sample): StepMaterial => ({ kind: "sample", unit: unitOf(s), n: s.amt, ...fromOf(s) });
/** …and back, for the sample control: a stored sample with no amount opens empty */
export function sampleOfMaterial(m: StepMaterial): Sample {
  const from = typeof m.from === "number" && m.from > 1 ? m.from : 1;
  return { unit: m.unit === "pages" || m.unit === "words" ? m.unit : "chapters", amt: typeof m.n === "number" && m.n > 0 ? m.n : 0, from, sect: from > 1, fu: m.fromUnit ?? null };
}
export function askedMaterials(a: RespAnswers): StepMaterial[] {
  /* "didn't say" saves none; the typed words still go, as text the writer's check keeps as the reply's note */
  if (a.ask.none) return a.otherTx.trim() ? [{ kind: "other", text: a.otherTx.trim().slice(0, 80) }] : [];
  const m: StepMaterial[] = [];
  if (a.more) return a.more.mats.map((x) => ({ ...x }));
  if (a.kind === "pr" && a.ask.sample) m.push({ kind: "sample", unit: unitOf(a.samp), n: a.samp.amt, ...fromOf(a.samp) });
  if (a.kind === "fr" && a.ask.full) m.push({ kind: "full" });
  if (a.ask.syn) m.push({ kind: "synopsis" });
  /* a picked chip is a material (its words as `name`, and as `text` for every reader that words an "other"); the typed
     words are text, which the write check keeps as the reply's note (rule 5) */
  if (a.ask.other) for (const x of a.extras) m.push({ kind: "other", name: x.slice(0, 80), text: x.slice(0, 80) });
  if (a.ask.other && a.otherTx.trim()) m.push({ kind: "other", text: a.otherTx.trim().slice(0, 80) });
  return m;
}
export function wentMaterials(a: RespAnswers): StepMaterial[] {
  const w = a.went;
  if (!w) return [];
  const m: StepMaterial[] = [];
  if (w.main) m.push(a.kind === "fr" ? { kind: "full", versionId: a.verId } : { kind: "sample", unit: unitOf(a.wsamp ?? a.samp), n: (a.wsamp ?? a.samp).amt, ...fromOf(a.wsamp ?? a.samp), versionId: a.verId });
  if (w.syn) m.push({ kind: "synopsis", name: a.synName });
  for (const x of w.x) m.push({ kind: "other", text: x.slice(0, 80) });
  return m;
}

/* ── the plan: the existing writers, composed into one batch ──────────────────────────────────────────────── */

const iso = (ms: number | null): string => (ms != null ? dayIso(new Date(ms)) : "");
/** the nested log after a plan: what the next plan's derivation must see */
function logAfter(existing: readonly RawActivityDoc[], plan: WritePlan): RawActivityDoc[] {
  const prefix = `queries/${plan.queryId}/activity/`;
  const add = plan.set.filter((s) => s.path.startsWith(prefix)).map((s) => ({ id: s.path.slice(prefix.length), data: s.data }));
  return [...existing, ...add];
}
function feedAfter(feed: readonly RawActivityDoc[], plan: WritePlan): RawActivityDoc[] {
  const add = plan.set.filter((s) => s.path.startsWith("activities/")).map((s) => ({ id: s.path.slice("activities/".length), data: s.data }));
  return [...feed, ...add];
}

/**
 * Every write the answers make, in order, for ONE `commitMany` (one snapshot, one batch, one Undo):
 *   1. the reply: its step (with what was asked for, their words, a send-by / resubmit-by / answer-by date);
 *   2. "it's gone": the send's step (what went, the version, the named synopsis), then the reply time and the nudge on the
 *      query (`writerExpectedDate` + `writerExpectedSetAt`, `nudgeDate`), each cleared when not wanted;
 *   3. revise and resubmit, "No, close the query": the close (as withdrawn — closed by you);
 *   4. an offer, "Put it on my to-do list": the offer step flagged as it is made, every other open query marked to tell.
 * Each later plan's derivation reads the log the earlier ones leave, so the last one's derived fields are the truth.
 */
export function planOfResponse(c: PlanCtx & { feed: RawActivityDoc[] }, a: RespAnswers, others: readonly OtherQ[]): WritePlan[] {
  const plans: WritePlan[] = [];
  let existing = [...c.existing];
  let feed = [...c.feed];
  const push = (p: WritePlan) => { plans.push(p); existing = logAfter(existing, p); feed = feedAfter(feed, p); };

  /* Card replies v1 (BAKED 8) — a chase or a note is the agent-reply entry, its two documents exactly as its own writer
     builds them (lib/agentReply `buildAgentReplyWrites`, db `recordAgentReply`), in this batch: no status, no recompute */
  const nk = NOTE_KIND[a.kind];
  if (nk) { push(planAgentReply(c, nk, a.when, a.words, existing)); return plans; }
  /* BAKED 7 — a sample is never saved without an amount, on any route of this journey (the screens stop it first) */
  const unsized = [...askedMaterials(a), ...(a.sentQ === "yes" ? wentMaterials(a) : [])].some((m) => m.kind === "sample" && !(typeof m.n === "number" && m.n >= 1));
  if (unsized) throw new Error("A sample is saved with an amount (Card replies v1, BAKED 7)");
  /* BAKED 9 — a pass says how before it saves. `how` absent is the phone's pass, unchanged (its words decide form or not) */
  const legacyPass = a.kind === "no" && a.how === undefined;
  if (a.kind === "no" && !legacyPass && !passReady(a.how)) throw new Error("A pass is logged once it says how (Card replies v1, BAKED 9)");
  const kind = a.kind === "pr" ? "partial_req" : a.kind === "fr" ? "full_req" : a.kind === "rr" ? "rr_req" : a.kind === "of" ? "offer" : "pass";
  const how = a.how ?? "form";
  const resp = a.kind === "pr" || a.kind === "fr" ? (a.sentQ === "no" && a.sendBy != null ? { expectedBy: iso(a.sendBy) } : {})
    : a.kind === "rr" ? (a.rrNext === "yes" && a.rrBy != null ? { expectedBy: iso(a.rrBy) } : {})
    : a.kind === "of" ? { offerDeadline: iso(a.ofBy) }
    : legacyPass ? { feedbackType: a.words.trim() ? "Yes" : "Form" }
    /* the kind the writer chose (BAKED 9); feedback's words are the query's feedback text, as the app's own picker kept them */
    : { feedbackType: PASS_FEEDBACK[how], ...(how === "detailed" && a.words.trim() ? { feedbackText: a.words.trim() } : {}) };
  /* a pass's own step fields: what they pointed to (always a list once it said how) and the next book (never on a form) */
  const passStep = a.kind === "no" && !legacyPass ? { [PASS_POINTS_FIELD]: how === "detailed" ? [...(a.points ?? [])].slice(0, PASS_POINTS.length) : [], ...(how !== "form" && a.nextBook ? { openToMore: true } : {}) } : {};
  /* an offer whose telling goes on the to-do list carries the flag from the start (`tellLater`, the step's own field): the
     step is created in this batch, and a create cannot be followed by an update of it in the same batch */
  const tell = a.kind === "of" && a.others === "task" && others.length > 0;
  const reply = planRecord({ ...c, existing }, kind, a.when, askedMaterials(a), { replyNote: a.words, resp: resp as never, step: { ...passStep, ...(tell ? { tellLater: true } : {}) } });
  /* a partial's own request fields (the drawer's `saveResponse` writes these): the synopsis asked for, and a section */
  if (a.kind === "pr" && a.more) {
    /* v1.2 — a request for more: the synopsis asked for, and where the range starts (only past the opening) */
    const q = c.q;
    const s = a.more.mats.find((m) => m.kind === "sample");
    reply.query.requestSynopsis = a.more.mats.some((m) => m.kind === "synopsis");
    if (s && typeof s.from === "number" && s.from > 1) { reply.query.requestFrom = s.from; reply.query.requestFromUnit = s.fromUnit ?? defFromUnit(s.unit ?? "chapters"); }
    else { if (q.requestFrom != null) reply.query.requestFrom = undefined; if (q.requestFromUnit) reply.query.requestFromUnit = undefined; }
  } else if (a.kind === "pr") {
    const q = c.q;
    reply.query.requestSynopsis = a.ask.syn;
    if (a.ask.sample && a.samp.sect) { reply.query.requestFrom = a.samp.from; reply.query.requestFromUnit = a.samp.fu ?? (a.samp.unit === "pages" ? "page" : "chapter"); }
    else { if (q.requestFrom != null) reply.query.requestFrom = undefined; if (q.requestFromUnit) reply.query.requestFromUnit = undefined; }
  }
  push(reply);

  if ((a.kind === "pr" || a.kind === "fr") && a.sentQ === "yes") {
    const sent = planRecord({ ...c, existing }, a.kind === "pr" ? "partial_sent" : "full_sent", a.sentMs, wentMaterials(a));
    if (a.expectBy != null) { sent.query.writerExpectedDate = iso(a.expectBy); sent.query.writerExpectedSetAt = new Date(c.nowMs).toISOString(); }
    /* v2.1.1 — Unknown is the writer's statement: the stamp with no date, so the card shows "No date yet" rather than
       falling back to the house window (lib/expectedDate `writerExpectedUnknownWrite`) */
    else Object.assign(sent.query, writerExpectedUnknownWrite(new Date(c.nowMs)));
    sent.query.nudgeDate = a.nudgeOn != null ? iso(a.nudgeOn) : undefined;
    push(sent);
  }
  if (a.kind === "rr" && a.rrNext === "close") {
    push(planRecord({ ...c, existing }, "withdrawn", a.when, [], { withdraw: { token: "withdrew", event: "withdrawn" } }));
  }
  /* the other open queries, marked to tell (lib/qc1522Write `planTell`'s own marks, `offerTold: false`): the To-do's
     "tell the others" card reads them, and completes itself when none is left */
  if (tell) {
    push({ queryId: c.q.id, set: [], del: [], query: {}, update: others.filter((o) => !o.told).map((o) => ({ path: `queries/${o.id}`, data: { offerRefQueryId: c.q.id, offerTold: false } })) });
  }
  return plans;
}

/**
 * Card replies v1 (BAKED 8) — THE AGENT-REPLY ENTRY AS A PLAN: the nested row and its feed twin under one id, exactly as
 * `buildAgentReplyWrites` builds them for db `recordAgentReply` (type "Agent reply" / "Agent Reply", `replyKind`, the
 * words as `replyNote`, deliberately no `resultingStatus`). Dated the day they replied, after everything already logged
 * (`stepTime`), so the thread keeps its order. It sets no query field: it moves no stage and no task.
 */
export function planAgentReply(c: PlanCtx, kind: "chaser" | "note", dayMs: number, words: string, existing: readonly RawActivityDoc[] = c.existing): WritePlan {
  const id = `act-${Math.random().toString(36).slice(2, 11)}`;
  const tMs = stepTime(dayMs, existing);
  const w = buildAgentReplyWrites(c.q, c.agent, { kind, on: new Date(tMs).toISOString(), words: words.trim() || null });
  return {
    queryId: c.q.id,
    set: [
      { path: `queries/${c.q.id}/activity/${id}`, data: w.nested },
      { path: `activities/${id}`, data: { ...w.activity, id, userId: c.uid, ...recordedNow() } },
    ],
    del: [], query: {},
  };
}

/** the query as it will be after the plans (their patches, in order; an undefined clears a field) */
export function queryAfter(q: Query, plans: readonly WritePlan[]): Query {
  const out: Record<string, unknown> = { ...q };
  for (const p of plans) {
    if (p.queryId !== q.id) continue;
    for (const [k, v] of Object.entries(p.query)) { if (v === undefined) delete out[k]; else out[k] = v; }
  }
  return out as unknown as Query;
}
/** the feed rows the plans add for this query, as the list's row derivation reads them */
export const feedRowsOf = (plans: readonly WritePlan[]): Activity[] =>
  plans.flatMap((p) => p.set.filter((s) => s.path.startsWith("activities/")).map((s) => s.data as unknown as Activity));

/** the other open queries on the same book an offer can tell (the composer's own rule) */
export function othersFor(q: Query, all: readonly Query[], isLive: (x: Query) => boolean): OtherQ[] {
  return all.filter((x) => x.id !== q.id && x.manuscriptId === q.manuscriptId && isLive(x) && x.status !== QueryStatus.OFFER)
    .map((x) => ({ id: x.id, told: x.offerRefQueryId === q.id && x.offerTold === true, offerReply: x.offerReply ?? null, holdsPages: holdsPages(x.status) }));
}

/* ── the two numbers ─────────────────────────────────────────────────────────────────────────────────────── */

export interface RespCounts {
  /** the first number: requests (lib/packageMetrics `isRequest`), offers, or the Dashboard's active count (`liveCount`) */
  lead: { k: "requests" | "offer" | "active"; label: string; n: number; d: number };
  /** replies in: lib/packageMetrics `isResponse` — each query counts once, however many replies it has had */
  replies: { n: number; d: number };
}
/**
 * ⚠️ NOT A NEW COUNT: each figure is an existing function's, over this book's queries as they are and with this query as the
 *    save leaves it. A query already counted (a second request, a second reply) changes nothing, and then no badge shows.
 */
export function respCounts(book: readonly Query[], before: Query, after: Query, kind: RKind): RespCounts {
  const withIt = book.map((x) => (x.id === before.id ? after : x));
  const was = book.some((x) => x.id === before.id) ? book : [...book, before];
  const now = book.some((x) => x.id === before.id) ? withIt : [...book, after];
  const cnt = (l: readonly Query[], f: (x: Query) => boolean) => l.filter(f).length;
  const offer = (x: Query) => x.status === QueryStatus.OFFER || x.status === QueryStatus.SIGNED;
  const lead = kind === "of"
    ? { k: "offer" as const, label: cnt(now, offer) === 1 ? "offer" : "offers", n: cnt(now, offer), d: cnt(now, offer) - cnt(was, offer) }
    : kind === "pr" || kind === "fr"
      ? { k: "requests" as const, label: "requests so far", n: cnt(now, isRequest), d: cnt(now, isRequest) - cnt(was, isRequest) }
      : { k: "active" as const, label: "active queries", n: liveCount(now), d: liveCount(now) - liveCount(was) };
  return { lead, replies: { n: cnt(now, isResponse), d: cnt(now, isResponse) - cnt(was, isResponse) } };
}

/* ── the head, the track, the colour ─────────────────────────────────────────────────────────────────────── */

/** the headline, by where the writer is (the design's `head()`); line two in the head's blush */
export function headline(o: { kind: RKind | null; first: string; recorded: boolean; sitting: number; picked: boolean; requests: number | null; activeLeft: number | null; offers: number | null; rrNext: RespAnswers["rrNext"]; sentQ?: RespAnswers["sentQ"];
  /** Reply first screen v1 (BAKED 2) — the agent's saved first name, when the query has an open, unsent request */
  again?: string | null }): [string, string] {
  const { kind: k, first: f } = o;
  if (o.recorded) {
    /* v2.1 — once what was asked for has gone, the head is about the send (the card beneath says Partial / Full sent) */
    const sent = o.sentQ === "yes";
    if (k === "pr" || k === "fr") return [`Recorded. ${k === "pr" ? (sent ? "Partial sent!" : "A partial request!") : (sent ? "Full sent!" : "A full request!")}`, o.requests != null ? `That’s ${o.requests} ${o.requests === 1 ? "request" : "requests"} so far.` : "Let’s keep going."];
    if (k === "of") return ["Recorded. An offer!", o.offers === 1 ? "Your first. Enjoy it." : "Enjoy it."];
    if (k === "rr") return ["Recorded.", o.rrNext === "close" ? "The query is closed." : `${f} wants another look.`];
    if (k === "no") return ["Recorded.", o.activeLeft != null ? `${o.activeLeft} ${o.activeLeft === 1 ? "query" : "queries"} still out.` : "On to the next."];
    return ["Recorded.", "Nothing else changes."];
  }
  if (o.sitting && !o.picked) return [`That’s ${o.sitting} recorded.`, "Who else replied?"];
  const a = k === "pr" ? "A partial request. Great work!" : k === "fr" ? "A full request. Great work!" : k === "of" ? "An offer. Congratulations!"
    : k === "rr" ? "A revise and resubmit." : k === "no" ? "A pass this time." : o.again ? `${o.again}’s been in touch again.` : "You’ve heard back.";
  return [a, "Let’s record the details."];
}

/**
 * THE FORM'S COLOUR (the design's TONE: disc, wash, mark), from the app's stage colour table (lib/stageColours): the
 * query's own status once it is picked, then the status the reply moves it to. Disc: the status band (the requested shade
 * while pages are asked for); wash: the stage's tint; mark: the stage's rim.
 */
export function toneOf(status: QueryStatus | string | null): { disc: string; wash: string; mark: string } | null {
  if (!status) return null;
  const st = STAGE_COLOURS[stageOf(status)];
  const requestedShade = stageOf(status) === "partial" || stageOf(status) === "full" ? st.bandRequested : lightBand(status);
  return { disc: requestedShade, wash: st.tint, mark: st.rim };
}
/** the status the form takes its colour from: the query's, until a reply is picked; a revision reads as full */
export function toneStatus(qStatus: QueryStatus | string | null, kind: RKind | null, rrNext: RespAnswers["rrNext"]): QueryStatus | string | null {
  if (!qStatus) return null;
  if (!kind) return qStatus;
  if (kind === "rr") return rrNext === "close" ? QueryStatus.WITHDRAWN : QueryStatus.REVISE_RESUBMIT;
  return KIND[kind].to ?? qStatus;
}

/* ── dates ─────────────────────────────────────────────────────────────────────────────────────────────── */

/* the app's one month table (lib/dates) and Log a query's weekday names */
const MON = MONTHS_SHORT;
const WD = WEEKDAY;
export const sod = (ms: number): number => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export const addDaysMs = (ms: number, n: number): number => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };
export const dm = (ms: number): string => { const d = new Date(ms); return `${d.getDate()} ${MON[d.getMonth()]}`; };
export const wdm = (ms: number): string => `${WD[new Date(ms).getDay()]} ${dm(ms)}`;
export const w3dm = (ms: number): string => `${WD[new Date(ms).getDay()].slice(0, 3)} ${dm(ms)}`;
export const daysSince = (ms: number, nowMs: number): number => Math.max(0, Math.round((sod(nowMs) - sod(ms)) / DAY));
export const whenWord = (ms: number, nowMs: number): string => (sod(ms) === sod(nowMs) ? "Today" : sod(ms) === addDaysMs(nowMs, -1) ? "Yesterday" : dm(ms));
export const plural = (n: number, w: string): string => `${n} ${w}${n === 1 ? "" : "s"}`;

/** what goes on the to-do list because of this reply: [the task, its day] (the design's `taskLine`) */
export function taskLine(a: RespAnswers, first: string): [string, string] | null {
  const noun = a.kind === "fr" ? "your full" : "your partial";
  if ((a.kind === "pr" || a.kind === "fr") && a.sentQ === "no") return [`Send ${noun} to ${first}`, a.sendBy != null ? w3dm(a.sendBy) : "No date"];
  if ((a.kind === "pr" || a.kind === "fr") && a.sentQ === "yes") return a.nudgeOn != null ? [`Nudge ${first} if there’s no reply`, w3dm(a.nudgeOn)] : null;
  if (a.kind === "rr" && a.rrNext === "yes") return [`Revise and resubmit to ${first}`, a.rrBy != null ? w3dm(a.rrBy) : "No date"];
  if (a.kind === "of") return [`Answer ${first}’s offer`, a.ofBy != null ? w3dm(a.ofBy) : "No date"];
  return null;
}

/**
 * Record a response v2.1 — THE RECORDED SCREEN'S WORDS, from what was saved (design-refs/record-a-response-v2-1,
 * `recordedHtml`). PURE, so every kind and branch is locked against the status the card beneath shows (`newStatus`).
 *   slot  the illustration slot's label
 *   big   the big line
 *   line  the sentence beneath: [before, bold, after] (bold is null when nothing is bold)
 * ⚠️ NO SENTENCE NARRATES THE STATUS CHANGE ("It went today, so the query is now partial sent" is gone): the card beneath
 *    already shows it. A request that has gone talks about the send; one not yet sent is unchanged.
 */
export interface RecordedCopy { slot: string; big: string; line: [string, string | null, string] }
export function recordedCopy(a: RespAnswers, first: string, o: { othersN: number; activeLeft: number | null }): RecordedCopy {
  const f = first, k = a.kind, t = taskLine(a, f);
  if (k === "pr" || k === "fr") {
    const noun = k === "pr" ? "partial" : "full";
    if (a.sentQ === "yes") {
      const line: RecordedCopy["line"] = t ? ["We’ll remind you to nudge on ", t[1], "."]
        : a.expectBy != null ? ["A reply is expected by ", w3dm(a.expectBy), "."] : ["There’s no reply date yet.", null, ""];
      return { slot: `celebration · ${noun} sent`, big: `Your ${noun} is with ${f}.`, line };
    }
    return {
      slot: `celebration · ${noun} request`, big: k === "pr" ? `${f} wants to read more.` : `${f} wants the whole book.`,
      line: a.sendBy != null && t ? [`Sending your ${noun} is on your to-do list for `, t[1], "."] : [`Sending your ${noun} is on your to-do list.`, null, ""],
    };
  }
  if (k === "of") {
    const tell = a.others === "task" ? ` So is telling the other ${plural(o.othersN, "agent")}.` : "";
    return { slot: "celebration · offer", big: `${f} has made an offer.`,
      line: a.ofBy != null && t ? ["Answering it is on your to-do list for ", t[1], `.${tell}`] : [`Answering it is on your to-do list.${tell}`, null, ""] };
  }
  const left = o.activeLeft;
  if (isNoteKind(k)) return { slot: "the mentor · a note", big: `${f}’s reply is on the card.`, line: ["The stage and your to-do list stay as they are.", null, ""] };
  if (k === "rr") {
    const line: RecordedCopy["line"] = a.rrNext === "yes" ? (a.rrBy != null && t ? ["Resubmitting is on your to-do list for ", t[1], "."] : ["Resubmitting is on your to-do list.", null, ""])
      : a.rrNext === "close" ? [`The query is closed.${left != null ? ` ${left} ${left === 1 ? "is" : "are"} still out.` : ""}`, null, ""]
      : ["The query stays open, with you.", null, ""];
    return { slot: "the mentor · revise and resubmit", big: `${f} asked for changes.`, line };
  }
  return { slot: "the mentor · a pass", big: `${f} passed.`,
    line: [`The query is closed and in your Rejection collection.${left != null ? ` ${left} ${left === 1 ? "query is" : "queries are"} still with agents.` : ""}`, null, ""] };
}
