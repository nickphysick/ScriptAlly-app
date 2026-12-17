/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query Centre v152 §2 (design-refs/query-centre-v152/) — THE QUERY CARD AS A CHAT THREAD. Pure derivations only:
 * the thread's messages and the waits between them (§2.3), the tips on a wait (§2.4), the reply box (§2.5), the
 * Agent tab's figures and profile (§2.6) and the Materials tab (§2.7). The card (QcQueryCard149's desktop layout)
 * draws them; nothing here reads the store or writes.
 *
 * ⚠️ WHOSE SIDE IS THE STEP'S, NOT THE COURT'S: the agent's are the requests, the offer, a pass and a holding reply;
 *    the writer's are every send, a nudge and every close the writer made (no response, withdrawn, signed).
 * ⚠️ A STEP'S MATERIALS ARE WHAT WAS RECORDED ON IT (Nick, v152 recon A). An older step carries none, so it shows none —
 *    except Query sent, which shows the query's own record. No chip is derived from a neighbouring step.
 * ⚠️ "THEIR USUAL" IS SAID ONLY WHEN THE AGENT STATES A REPLY TIME (Nick's ruling): their weeks for the query stage,
 *    the house 12 for a partial or a full. Without one, the tip states the days and nothing else.
 */
import { requestRowTitle, askedTailShort } from "./requestVoice";
import { firstStepOf, latestStepOf } from "./stepOf";
import { materialIconKind, type MaterialIconKind } from "./materialIcon";
import { QueryStatus } from "../types";
import { MONTHS_SHORT } from "./dates";
import { STAGE_RESPONSE_WINDOWS } from "./queryAmbient";
import { STATUS_FILL, statusKind } from "./qc1512";
import { STAGE_COLOURS, stageOf, lightBand, statusEdge } from "./stageColours";
import { classifyMaterial } from "./agentMaterials";
import type { QueryState } from "./queryState";
import type { StepMaterial } from "./qc152Write";
import { waitWords } from "./qc1522";
import { replyDateLine, replyHeardWords, replyTitle, type ChaseOf, type ReplyKind } from "./agentReply";

const DAY = 86_400_000;
/** whole CALENDAR days from b to a (local midnights): a wait between two dated steps is the days between the dates, never
 *  the hours rounded — two steps 25 calendar days apart at different times of day must not read 26 */
const midnight = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const days = (a: number, b: number) => Math.round((midnight(a) - midnight(b)) / DAY);
/** "16 May", with the year when it is not the year of `nowMs` */
export function dayLabel(ms: number, nowMs: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}${d.getFullYear() === new Date(nowMs).getFullYear() ? "" : ` ${d.getFullYear()}`}`;
}
const fullDay = (ms: number) => { const d = new Date(ms); return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`; };
const pl = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export type Side = "them" | "me";
/** `icon` (Material icons v1): the stored item's drawing, "full" for the full manuscript's own mark, null for free text */
export interface ThreadChip { label: string; detail: string; icon: MaterialIconKind | "full" | null }
export interface ThreadStepIn {
  key: string;
  activityId?: string;
  status: QueryStatus | null;
  /** a step that is not a status: your nudge, their holding reply, and (v152.1 §2.5) telling other agents about an offer */
  kind: "nudge" | "reply" | "told" | null;
  /** Thread truth lock v1 — a stage step that returns after a different step: its message reads "… again" */
  again?: boolean;
  /** Controls: entry v1 — a `reply` step: its kind, what a chaser chases, its new date and which way the query faced */
  reply?: { kind: ReplyKind; chase: ChaseOf; dateMs: number | null; withYou: boolean; /** the status standing when it came */ stage?: QueryStatus | null } | null;
  ms: number | null;
  chips: ThreadChip[];
  /** Query sent's "by email"; a close's reason; told's "offer deadline 16 Oct" (v152.1 §2.5) */
  via?: string | null;
  /** v152.1 §2.6 — the one line the agent said, when there is one */
  quote?: string | null;
  /** v152.1 §2.5 — told other agents: how many */
  toldCount?: number | null;
  /** Asked again v1 — a request's or an answering send's words, from lib/requestVoice (the request picture). When set it
   *  is the bubble's title, whole: no " again" (a request for more says "more"; a changed request is its first line) */
  voiceTitle?: string | null;
  /** Asked again v1 — "Changed 2 Jul" / "Recorded twice": carried on the line under the bubble (`sub`), ahead of it */
  flag?: string | null;
  /** Asked again v1 — the flag, kept after the card view folds it into `sub` (the phone draws it on its own) */
  flagged?: string | null;
  /** v152.2 §5 — a line under the bubble: "Form rejection · open to more work", "Resubmit by 12 Nov", "Answer by 9 Oct" */
  sub?: string | null;
  /** Card replies v1 — a pass recorded with its kind: "A reply with feedback · Pacing, The voice", drawn above the words */
  lead?: string | null;
  /** Thread edit v1 (BAKED 5) — a request a later request replaced (rule 3, `replacedById`): the desktop card fades it */
  replaced?: boolean;
  /** the step's event key, where the status alone cannot say what it was (a declined offer is Withdrawn) */
  event?: string | null;
  /** Query card thread v1 — the step's own recorded materials as stored (lib/qc152Write storeMats); what lib/sendMatch
   *  compares a send with its request by. Absent or empty when nothing structured is recorded. */
  mats?: readonly StepMaterial[] | null;
}

const THEM = new Set<string>([QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED, QueryStatus.REVISE_RESUBMIT, QueryStatus.OFFER, QueryStatus.REJECTED]);
export function sideOf(s: Pick<ThreadStepIn, "status" | "kind">): Side {
  if (s.kind === "reply") return "them";
  if (s.kind === "nudge" || s.kind === "told") return "me";
  return s.status && THEM.has(s.status) ? "them" : "me";
}
const TITLE: Record<string, string> = {
  [QueryStatus.QUERIED]: "Query sent", [QueryStatus.PARTIAL_REQUESTED]: "Asked for a partial", [QueryStatus.PARTIAL_SENT]: "Sent the partial",
  [QueryStatus.FULL_REQUESTED]: "Asked for the full", [QueryStatus.FULL_SENT]: "Sent the full", [QueryStatus.REVISE_RESUBMIT]: "Asked for a revision (R&R)",
  [QueryStatus.RESUBMITTED]: "Sent the revision", [QueryStatus.OFFER]: "Made an offer", [QueryStatus.REJECTED]: "Passed",
  [QueryStatus.NO_RESPONSE]: "You closed it: no response", [QueryStatus.WITHDRAWN]: "You withdrew it", [QueryStatus.SIGNED]: "Signed",
};
export function stepTitle(s: Pick<ThreadStepIn, "status" | "kind" | "reply"> & { toldCount?: number | null; event?: string | null }, first: string): string {
  if (s.kind === "nudge") return `You nudged ${first}`;
  /* v152.2 §6.1 — "You told 2 agents about the offer" */
  if (s.kind === "told") return s.toldCount ? `You told ${pl(s.toldCount, "agent")} about the offer` : "You told other agents about the offer";
  if (s.kind === "reply") return replyTitle(s.reply?.kind ?? "holding", first, s.reply?.chase ?? null);
  if (s.status === QueryStatus.WITHDRAWN && s.event === "offer_declined") return "You declined the offer";
  if (s.status === QueryStatus.SIGNED) return `You accepted ${first}’s offer`;
  return (s.status && TITLE[s.status]) || "A step";
}
/**
 * To-do list v53 (D9) — THE THREAD READS AS MESSAGES. Each bubble says who did what, in the first person for the writer
 * and by first name for the agent ("the agent" when no first name is saved; never he or she):
 *   Queried · You sent {first} your query        Partial requested · {First} asked for a partial (or what they asked for)
 *   Partial sent · You sent {first} your partial  Full requested · {First} asked for your full manuscript
 *   Full sent · You sent {first} your full manuscript   R&R · {First} asked you to revise and resubmit
 *   Resubmitted · You sent {first} your revision  Offer · {First} offered   Rejected · {First} passed
 *   No response · You closed it: no reply         Withdrawn · You withdrew your query (an offer declined: You turned down
 *   {first}'s offer)   Signed · You accepted {first}'s offer   a nudge · You nudged {first}
 *   a holding reply · {First} sent a holding reply   told · You told {n} agents about the offer
 * `stepTitle` (the composer's and the step editor's headings) is unchanged.
 */
const capFirst = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
export function msgTitle(s: Pick<ThreadStepIn, "status" | "kind" | "reply" | "again"> & { toldCount?: number | null; voiceTitle?: string | null; event?: string | null }, first: string): string {
  if (s.voiceTitle) return s.voiceTitle;
  const said = msgTitleOnce(s, first);
  return s.again && s.status && !s.kind ? `${said} again` : said;
}
function msgTitleOnce(s: Pick<ThreadStepIn, "status" | "kind" | "reply"> & { toldCount?: number | null; event?: string | null }, first: string): string {
  const F = capFirst(first);
  if (s.kind === "nudge") return `You nudged ${first}`;
  if (s.kind === "told") return s.toldCount ? `You told ${pl(s.toldCount, "agent")} about the offer` : "You told other agents about the offer";
  if (s.kind === "reply") return replyTitle(s.reply?.kind ?? "holding", F, s.reply?.chase ?? null);
  switch (s.status) {
    case QueryStatus.QUERIED: return `You sent ${first} your query`;
    case QueryStatus.PARTIAL_REQUESTED: return requestRowTitle({ kind: "partial", more: false }, F);
    case QueryStatus.PARTIAL_SENT: return `You sent ${first} your partial`;
    case QueryStatus.FULL_REQUESTED: return requestRowTitle({ kind: "full", more: false }, F);
    case QueryStatus.FULL_SENT: return `You sent ${first} your full manuscript`;
    case QueryStatus.REVISE_RESUBMIT: return requestRowTitle({ kind: "rr", more: false }, F);
    case QueryStatus.RESUBMITTED: return `You sent ${first} your revision`;
    case QueryStatus.OFFER: return `${F} offered`;
    case QueryStatus.REJECTED: return `${F} passed`;
    case QueryStatus.NO_RESPONSE: return "You closed it: no reply";
    case QueryStatus.WITHDRAWN: return s.event === "offer_declined" ? `You turned down ${first}’s offer` : "You withdrew your query";
    case QueryStatus.SIGNED: return `You accepted ${first}’s offer`;
    default: return "A step";
  }
}
/** a bubble's corner stamp: "2 Apr", with the year only when it is not this year's (v158; the v53 day pill is gone) */
export const stampOf = (ms: number, nowMs: number): string => dayLabel(ms, nowMs);
/** v53 (D9): how a writer's step went, read off the step's own method words ("by email", "by online form", "by post") */
export function viaKind(via: string | null | undefined): "email" | "form" | "post" | null {
  const v = (via ?? "").toLowerCase();
  return /email/.test(v) ? "email" : /form|querymanager/.test(v) ? "form" : /post/.test(v) ? "post" : null;
}

/**
 * v152.1 §2.2 — THE COLOUR RULE, like a messaging app: your bubbles are paper, always; the agent's are tinted by WHAT THE
 * REPLY WAS, the status pills' family, with a 1px inset edge. The glyphs inside are colourless; there is no navy in the
 * thread. A holding reply is the agent's but is not a reply in the table: white with the agent hairline (Nick — grey means
 * passed), its own glyph and its quoted note.
 */
export const MY_PAPER = "#f6f3ee";
/** Plumage colours v1 — an agent's reply takes the band of the STATUS that reply set (asked for a partial → the Partial
 *  requested band; asked for the full → Full requested; R&R → Full sent; an offer → the pale navy; a pass →
 *  closed), with its stage's Edge. No outline on a bubble. Every value is read from lib/stageColours; no stage hex here. */
export const agentTint = (status: QueryStatus | string): { fill: string; edge: string } => {
  return { fill: lightBand(status), edge: statusEdge(status) };
};
/** a holding reply: white, the agent hairline */
export const HOLDING_TINT = { fill: "#ffffff", edge: "#e3dbd0" };
export function tintOf(s: Pick<ThreadStepIn, "status" | "kind">): { fill: string; edge: string } | null {
  if (sideOf(s) === "me") return null;
  return s.kind === "reply" ? HOLDING_TINT : agentTint(s.status ?? QueryStatus.REJECTED);
}
/** a pass and your closes are drawn in grey ink (#8a8076); every other glyph in ink */
export const greyGlyph = (s: Pick<ThreadStepIn, "status" | "kind">): boolean =>
  !s.kind && (s.status === QueryStatus.REJECTED || s.status === QueryStatus.NO_RESPONSE || s.status === QueryStatus.WITHDRAWN);

/** the 34px disc's fill: the status's cap colour; Query sent and a nudge (and a holding reply) have none */
export function discFill(s: Pick<ThreadStepIn, "status" | "kind">): string {
  if (s.kind || !s.status || s.status === QueryStatus.QUERIED) return "transparent";
  return STATUS_FILL[statusKind(s.status)];
}

/** v152.1 §2.1 — the thread holds only things that happened: a message per step and the wait between each two */
export type ThreadItem =
  /** v152.2 §2.2 — "44 days later" / "1 day later" / "Same day", on the side of the next message */
  | { t: "wait"; key: string; label: string; tip: string | null; side: Side }
  | { t: "msg"; key: string; activityId?: string; side: Side; status: QueryStatus | null; kind: "nudge" | "reply" | "told" | null; title: string;
      /** "No date" when the step has none (§2.7) */
      date: string; dated: boolean; chips: ThreadChip[]; via: string | null;
      /** v53 (D9): the bubble's corner stamp ("2 Apr"), and its local midnight for the day pills; null when undated */
      stamp: string | null; dayMs: number | null;
      /** the agent's bubble tint (§2.2); null on your side */
      tint: { fill: string; edge: string } | null; grey: boolean;
      /** v152.2 §5 a line under the bubble */
      sub: string | null;
      /** Asked again v1 — the step's flag ("Changed 18 Nov", "Recorded twice", "Sent again. First sent …"); the desktop
       *  draws it in `sub`, and the phone, whose bubble shows the materials in place of `sub`, draws it on its own */
      flag?: string | null;
      /** Card replies v1 — a pass's kind and points, above its words */
      lead?: string | null;
      /** Thread edit v1 (BAKED 5) — a partial a full replaced: faded on the desktop card, full strength on hover */
      replaced?: boolean;
      /** §2.6 the agent's one quoted line */
      quote: string | null;
      /** §2.4 a nudge quotes the query it follows up, and counts itself from the 2nd */
      follows: string | null; nth: string | null };

export interface ThreadCtx {
  first: string;
  nowMs: number;
  state: QueryState;
  /** the stamped reply date (a nudge's window after a nudge) */
  replyMs: number | null;
  /** the agent's stated reply time, weeks; null when not stated */
  agentWeeks: number | null;
  /** Thread edit v1 (BAKED 4, supersedes thread v1.1 C2's "Same day" row) — the desktop card asks for a row between two
   *  steps only when this many days or more passed ("{n} days later"); between any others, only the thread's even gap.
   *  Unset everywhere else (the agent card's History, the phone sheet), where v53 D9 stands: a row for any gap of a day
   *  or more, none for the same day. */
  stampFrom?: number;
}

/** what the step before is called in a tip */
function prevPhrase(p: ThreadStepIn, first: string, forThem: boolean): string {
  if (p.kind === "nudge") return "your nudge";
  switch (p.status) {
    case QueryStatus.QUERIED: return forThem ? "your query" : "the query";
    case QueryStatus.PARTIAL_SENT: return "your partial";
    case QueryStatus.FULL_SENT: return "the full";
    case QueryStatus.RESUBMITTED: return "the revision";
    default: return sideOf(p) === "them" ? `${first} asked` : "your last step";
  }
}
/** the agent's usual for a reply to `prev`, in weeks, or null (said only when they state a reply time) */
export function usualWeeks(prev: ThreadStepIn, agentWeeks: number | null): number | null {
  if (agentWeeks == null) return null;
  if (prev.status === QueryStatus.PARTIAL_SENT) return STAGE_RESPONSE_WINDOWS.partial;
  if (prev.status === QueryStatus.FULL_SENT || prev.status === QueryStatus.RESUBMITTED) return STAGE_RESPONSE_WINDOWS.full;
  if (prev.status === QueryStatus.QUERIED || prev.kind === "nudge") return agentWeeks;
  return null;
}
/** §2.4 — a wait's tip, in facts */
export function waitTip(prev: ThreadStepIn, next: ThreadStepIn, n: number, c: Pick<ThreadCtx, "first" | "agentWeeks">): string {
  /* v152.2 §1.7 — never "0 days": the same day says so */
  const d = n === 0 ? "the same day" : pl(n, "day");
  if (sideOf(next) === "them") {
    const u = usualWeeks(prev, c.agentWeeks);
    const head = `${c.first} replied ${d} after ${prevPhrase(prev, c.first, true)}.`;
    if (u == null) return head;
    const cmp = n < u * 7 - 4 ? "quicker than usual" : n > u * 7 + 4 ? "longer than usual" : "about the same as usual";
    return `${head} Their usual is about ${pl(u, "week")}, so this was ${cmp}.`;
  }
  const what = next.kind === "nudge" ? `nudged ${c.first}`
    : next.status === QueryStatus.PARTIAL_SENT ? "sent the partial"
    : next.status === QueryStatus.FULL_SENT ? "sent the full"
    : next.status === QueryStatus.RESUBMITTED ? "sent the revision"
    : next.status === QueryStatus.NO_RESPONSE ? "closed it"
    : next.status === QueryStatus.WITHDRAWN ? "withdrew it"
    : next.status === QueryStatus.SIGNED ? "signed"
    : "took the next step";
  return `You ${what} ${d} after ${prevPhrase(prev, c.first, false)}.`;
}

const ORD = ["", "", "2nd", "3rd"];
const ordinal = (n: number) => ORD[n] ?? `${n}th`;
/** v152.1 §2.1 — the thread: each step and the wait between each two, from your Query sent to the last thing that
 *  happened. No "Day 1", no "today", no ending bubble: where it stands is the footer's (§3). */
/** a status's place in the pipeline, for placing a step that carries no date */
const STAGE_RANK: Partial<Record<string, number>> = {
  [QueryStatus.QUERIED]: 0, [QueryStatus.PARTIAL_REQUESTED]: 1, [QueryStatus.PARTIAL_SENT]: 2, [QueryStatus.FULL_REQUESTED]: 3,
  [QueryStatus.FULL_SENT]: 4, [QueryStatus.REVISE_RESUBMIT]: 5, [QueryStatus.RESUBMITTED]: 6, [QueryStatus.OFFER]: 7,
  [QueryStatus.REJECTED]: 8, [QueryStatus.NO_RESPONSE]: 8, [QueryStatus.WITHDRAWN]: 8, [QueryStatus.SIGNED]: 9,
};
/**
 * The steps in the order they happened (v152.1 §2.7): the dated ones by date, and each UNDATED step in its place in the
 * pipeline — before the first dated step further along — with "—" either side. An imported step with no date carries no
 * ordering key at all, so the stage is the only thing that can place it; v152 put it at the end of the thread, as
 * though it were the latest thing that happened. An undated step with no status (a nudge) goes last.
 */
export function orderSteps(steps: readonly ThreadStepIn[]): ThreadStepIn[] {
  const out = steps.filter((x) => x.ms != null).sort((a, b) => a.ms! - b.ms!);
  for (const u of steps.filter((x) => x.ms == null)) {
    const r = u.status && !u.kind ? STAGE_RANK[u.status] : undefined;
    const i = r == null ? -1 : out.findIndex((x) => !!x.status && !x.kind && (STAGE_RANK[x.status] ?? -1) > r);
    out.splice(i >= 0 ? i : out.length, 0, u);
  }
  return out;
}
export function buildThread(steps: readonly ThreadStepIn[], c: ThreadCtx): ThreadItem[] {
  const S = orderSteps(steps);
  const out: ThreadItem[] = [];
  const q0 = firstStepOf(S, (x) => x.status === QueryStatus.QUERIED && !x.kind) ?? null;
  let nudges = 0;
  S.forEach((s, i) => {
    if (i) {
      const p = S[i - 1];
      /* v152.2 §2.2 — one italic line on the next message's side; none when either neighbour has no date.
         v53 (D9): none for the same day either ("Same day" is dropped; the day pill says it). Thread edit v1 (BAKED 4):
         the desktop card draws one only at `stampFrom` days or more */
      if (p.ms != null && s.ms != null && days(s.ms, p.ms) >= Math.max(1, c.stampFrom ?? 1)) {
        const n = Math.max(0, days(s.ms, p.ms));
        out.push({ t: "wait", key: `w-${s.key}`, label: waitWords(n), tip: waitTip(p, s, n, c), side: sideOf(s) });
      }
    }
    if (s.kind === "nudge") nudges += 1;
    out.push({
      t: "msg", key: s.key, activityId: s.activityId, side: sideOf(s), status: s.status, kind: s.kind,
      title: msgTitle(s, c.first),
      /* Controls: entry v1 — the note's date line ("Send by Fri 4 Dec" / "Reply expected by 15 Jan"), when it gave one */
      sub: s.kind === "reply" ? replyDateLine(s.reply?.dateMs ?? null, !!s.reply?.withYou) : s.sub ?? null, date: s.ms != null ? dayLabel(s.ms, c.nowMs) : "Not dated", dated: s.ms != null,
      stamp: s.ms != null ? stampOf(s.ms, c.nowMs) : null, dayMs: s.ms != null ? midnight(s.ms) : null,
      chips: s.chips, via: s.via ?? null, tint: tintOf(s), grey: greyGlyph(s), ...(s.flagged ? { flag: s.flagged } : {}), ...(s.lead ? { lead: s.lead } : {}), ...(s.replaced ? { replaced: true } : {}),
      quote: sideOf(s) === "them" && (s.quote ?? "").trim() ? s.quote!.trim() : null,
      follows: s.kind === "nudge" ? (q0?.ms != null ? `Query sent · ${dayLabel(q0.ms, c.nowMs)}` : "Query sent") : null,
      nth: s.kind === "nudge" && nudges >= 2 ? `${ordinal(nudges)} nudge` : null,
    });
  });
  return out;
}

/* ── §2.5 the reply box ─────────────────────────────────────────────────────────────────────────────────────── */

export type ReplyAct = "offer" | "sent" | "nudge" | "resp" | "close" | "reopen" | "tell";
/**
 * v152.1 §3 — THE FOOTER IS THE ONLY PLACE THAT SAYS WHERE THE QUERY STANDS: an icon (the stage's glyph on its tint, the
 * reply-time ring, a clock, or the closed grey glyph), two lines, and the action. Its button opens the record form and
 * never writes (as v152's reply box).
 */
export type FootIcon =
  /* the disc behind the mark is the card's stage Band, drawn by CSS from the card's own --band (Stage colours v1) */
  | { k: "stage"; status: QueryStatus }
  | { k: "ring"; p: number }
  | { k: "clock" }
  | { k: "grey"; status: QueryStatus };
export interface ReplyBox {
  icon: FootIcon; lead: string; sub: string; late: boolean; button: string; tone: "navy" | "outline"; act: ReplyAct;
  /** §3 the offer's second action, "Tell other agents", while no told step exists */
  second: { label: string; act: ReplyAct } | null;
}
export interface ReplyCtx {
  state: QueryState;
  status: QueryStatus | string;
  first: string;
  nowMs: number;
  /** the offer's deadline, or the send-by date (writer's turn) */
  dueMs: number | null;
  /** the stamped reply date (after a nudge: the nudge plus the quiet window) */
  replyMs: number | null;
  /** the day it closed */
  closedMs: number | null;
  /** the thread's steps: whether you nudged, when the agent asked, a told step, how far it got */
  steps?: readonly ThreadStepIn[];
  /** the quiet window, weeks (the ring's "Quiet after N weeks") */
  quietWeeks?: number;
  /** a close's reason ("an offer elsewhere") */
  reason?: string | null;
  /** you nudged, by the states' own rule (lib/queryState nudgeMsOf: `lastNudgeSentDate`, else `nudgeDate`) — a nudge need
   *  not be a step on the log, so the steps alone cannot say */
  nudged?: boolean;
}
function leftWords(dueMs: number | null, nowMs: number): { sub: string; late: boolean } {
  if (dueMs == null) return { sub: "No date set", late: false };
  const n = days(dueMs, nowMs);
  if (n < 0) return { sub: `${pl(-n, "day")} past expected`, late: true };
  if (n === 0) return { sub: `Due today · ${dayLabel(dueMs, nowMs)}`, late: false };
  return { sub: `${pl(n, "day")} left · by ${dayLabel(dueMs, nowMs)}`, late: false };
}
const FURTHEST: [QueryStatus, string][] = [
  [QueryStatus.RESUBMITTED, "the revision"], [QueryStatus.FULL_SENT, "the full"], [QueryStatus.FULL_REQUESTED, "the full request"],
  [QueryStatus.PARTIAL_SENT, "the partial"], [QueryStatus.PARTIAL_REQUESTED, "the partial request"],
];
export function replyBox(c: ReplyCtx): ReplyBox {
  const f = c.first;
  const S = orderSteps(c.steps ?? []);
  const lastOf = (st: QueryStatus) => latestStepOf(S, (x) => x.status === st && !x.kind) ?? null;
  const told = latestStepOf(S, (x) => x.kind === "told") ?? null;
  const base = { late: false, second: null };
  switch (c.state) {
    case "offer": {
      const w = leftWords(c.dueMs, c.nowMs);
      const by = c.dueMs != null ? ` · answer by ${dayLabel(c.dueMs, c.nowMs)}` : "";
      const sub = told ? `You told ${told.toldCount ? pl(told.toldCount, "other", "others") : "others"}${told.via ? ` · ${told.via.replace(/^offer deadline/, "deadline")}` : ""}`
        : w.late ? w.sub : `${w.sub.replace(/ · by .*$/, "")}${by}`;
      return { ...base, icon: { k: "stage", status: QueryStatus.OFFER }, lead: `${f} made an offer`, sub, late: !told && w.late,
        button: "Answer the offer", tone: "navy", act: "offer", second: told ? null : { label: "Tell other agents", act: "tell" } };
    }
    case "materials": {
      if (c.status === QueryStatus.REVISE_RESUBMIT) {
        const rr = lastOf(QueryStatus.REVISE_RESUBMIT);
        return { ...base, icon: { k: "stage", status: QueryStatus.REVISE_RESUBMIT }, lead: "Revise and resubmit",
          sub: rr?.ms != null ? `${f} asked on ${dayLabel(rr.ms, c.nowMs)}` : `${f} asked for a revision`, button: "Mark revision sent", tone: "navy", act: "sent" };
      }
      const full = c.status === QueryStatus.FULL_REQUESTED;
      const st = full ? QueryStatus.FULL_REQUESTED : QueryStatus.PARTIAL_REQUESTED;
      const w = leftWords(c.dueMs, c.nowMs);
      return { ...base, icon: { k: "stage", status: st }, lead: `Send the ${full ? "full" : "partial"}`, sub: w.sub, late: w.late,
        button: `Mark ${full ? "full" : "partial"} sent`, tone: "navy", act: "sent" };
    }
    case "nudge": {
      const ago = c.replyMs != null ? Math.max(0, days(c.nowMs, c.replyMs)) : null;
      return { ...base, icon: { k: "clock" }, lead: `No reply from ${f} yet`,
        sub: c.replyMs != null ? `Reply was due ${dayLabel(c.replyMs, c.nowMs)} · ${pl(ago!, "day")} ago` : "Reply is past expected", late: true, button: "Nudge", tone: "outline", act: "nudge" };
    }
    case "agent": {
      const nudged = c.nudged ?? S.some((x) => x.kind === "nudge" && x.ms != null && x.ms >= (Math.max(...S.filter((y) => !y.kind && y.ms != null).map((y) => y.ms!), 0)));
      const anchor = [...S].reverse().find((x) => x.ms != null && x.kind !== "told")?.ms ?? null;
      const p = anchor != null && c.replyMs != null && c.replyMs > anchor ? Math.max(0, Math.min(1, (c.nowMs - anchor) / (c.replyMs - anchor))) : 0;
      const left = c.replyMs != null ? Math.max(0, days(c.replyMs, c.nowMs)) : null;
      const sub = nudged && c.replyMs != null ? `Quiet after ${pl(c.quietWeeks ?? 4, "week")} · ${pl(left!, "day")} to go`
        : c.replyMs != null ? `Reply expected by ${dayLabel(c.replyMs, c.nowMs)}` : "No reply date";
      return { ...base, icon: { k: "ring", p }, lead: `Waiting on ${f}`, sub, button: "Record a response", tone: "outline", act: "resp" };
    }
    case "quiet":
      return { ...base, icon: { k: "clock" }, lead: `No reply from ${f}`,
        sub: `${c.replyMs != null ? `Quiet since ${dayLabel(c.replyMs, c.nowMs)}` : "No reply yet"} · close it, or keep waiting`, button: "Close it", tone: "outline", act: "close" };
    default: {
      const st = (c.status as QueryStatus) ?? QueryStatus.REJECTED;
      const on = c.closedMs != null ? dayLabel(c.closedMs, c.nowMs) : null;
      if (st === QueryStatus.WITHDRAWN) {
        return { ...base, icon: { k: "grey", status: st }, lead: "You withdrew", sub: [on, c.reason].filter(Boolean).join(" · ") || "Withdrawn", button: "Reopen", tone: "outline", act: "reopen" };
      }
      if (st === QueryStatus.NO_RESPONSE) {
        return { ...base, icon: { k: "grey", status: st }, lead: "Closed: no response", sub: on ? `On ${on}${c.reason ? ` · ${c.reason}` : ""}` : "Closed", button: "Reopen", tone: "outline", act: "reopen" };
      }
      const after = FURTHEST.find(([x]) => S.some((y) => y.status === x && !y.kind))?.[1] ?? "the query";
      return { ...base, icon: { k: "grey", status: QueryStatus.REJECTED }, lead: `${f} passed`, sub: on ? `On ${on} · after ${after}` : `After ${after}`, button: "Reopen", tone: "outline", act: "reopen" };
    }
  }
}

/* ── §2.6 the Agent tab ─────────────────────────────────────────────────────────────────────────────────────── */

type Mat = { kind: "letter" | "synopsis" | "sample" | "full" | "other"; unit?: "chapters" | "pages" | "words"; n?: number; text?: string };
/** a material label, read for comparing what was asked with what went */
export function readMat(label: string): Mat {
  const v = label.trim();
  const l = v.toLowerCase();
  if (/full manuscript|revised manuscript/.test(l)) return { kind: "full" };
  if (/letter/.test(l)) return { kind: "letter" };
  if (/synopsis/.test(l)) return { kind: "synopsis" };
  const c = classifyMaterial(v);
  if (c.unit) return { kind: "sample", unit: c.unit.toLowerCase() as Mat["unit"], n: c.count ? Number(c.count) : undefined };
  let m: RegExpMatchArray | null;
  if ((m = l.match(/(?:first\s+)?([\d,]+)\s+(pages?|chapters?|words?)/))) {
    const u = m[2].startsWith("page") ? "pages" : m[2].startsWith("chapter") ? "chapters" : "words";
    return { kind: "sample", unit: u, n: Number(m[1].replace(/,/g, "")) };
  }
  if (/opening sample|sample/.test(l)) return { kind: "sample" };
  return { kind: "other", text: l };
}
/** does what went cover what was asked? 10 pages covers a request for 5; a different unit cannot be compared, so it covers */
export function covers(sent: string, ask: string): boolean {
  const s = readMat(sent), a = readMat(ask);
  if (s.kind !== a.kind) return false;
  if (a.kind === "other") return s.text === a.text;
  if (a.kind !== "sample") return true;
  if (a.n == null || s.n == null || a.unit !== s.unit) return true;
  return s.n >= a.n;
}
/** `icon`: the agent's stored material string's drawing (Material icons v1); null for Full manuscript and free text */
export interface AskChip { label: string; sent: boolean; icon: MaterialIconKind | null }
export function askChips(asks: readonly string[], sent: readonly string[]): { chips: AskChip[]; missing: string[] } {
  const chips = asks.map((a) => ({ label: a, sent: sent.some((s) => covers(s, a)), icon: materialIconKind(a) }));
  return { chips, missing: chips.filter((c) => !c.sent).map((c) => c.label) };
}

/* ── §2.7 the Materials tab ─────────────────────────────────────────────────────────────────────────────────── */

/**
 * v158 §4 — THE MATERIALS TAB, BY WHAT EACH THING WENT WITH: one group per stage that has anything (With the query, With
 * the partial, With the full; a resubmission after R&R is With the resubmission, in the full stage), in the order they
 * happened. A request not yet answered is its own group, `pending`, with the heading it will have once sent; once the
 * writer logs it as sent, the request and what was sent are ONE group (the send takes the request's place). The tab
 * knows what v152's materialsTab knew; only the setting-out changed.
 */
export type MatKind = "query" | "partial" | "full" | "resub";
export interface MatGroup {
  key: string;
  kind: MatKind;
  heading: string;
  /** the status whose mark the group's disc draws (and whose stage colours it): the send's, or the request's while pending */
  status: QueryStatus;
  /** "28 Sep, by email", "21 Oct, asked 19 Oct", "asked 19 Oct" (pending), "No date" */
  when: string;
  items: ThreadChip[];
  pending: boolean;
  /** the send's step, for "Edit what went"; null while pending */
  activityId: string | null;
  /** the query's group shows the package (when not on Free and one is set) */
  pkg: boolean;
}
const KIND_OF: Partial<Record<string, MatKind>> = {
  [QueryStatus.QUERIED]: "query",
  [QueryStatus.PARTIAL_REQUESTED]: "partial", [QueryStatus.PARTIAL_SENT]: "partial",
  [QueryStatus.FULL_REQUESTED]: "full", [QueryStatus.FULL_SENT]: "full",
  [QueryStatus.REVISE_RESUBMIT]: "resub", [QueryStatus.RESUBMITTED]: "resub",
};
export const MAT_HEADING: Record<MatKind, string> = { query: "With the query", partial: "With the partial", full: "With the full", resub: "With the resubmission" };
const SENDS = new Set<string>([QueryStatus.QUERIED, QueryStatus.PARTIAL_SENT, QueryStatus.FULL_SENT, QueryStatus.RESUBMITTED]);
const REQUESTS = new Set<string>([QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED, QueryStatus.REVISE_RESUBMIT]);
/** "by email", "through QueryManager" read off the step's method words; anything else is not a method */
const viaWords = (via: string | null | undefined): string | null => (via && /^(by|through) /i.test(via.trim()) ? via.trim() : null);
export function materialGroups(steps: readonly ThreadStepIn[], c: { nowMs: number }): MatGroup[] {
  const S = [...steps].sort((a, b) => (a.ms ?? Infinity) - (b.ms ?? Infinity));
  const out: MatGroup[] = [];
  for (const s of S) {
    if (!s.status || s.kind) continue;
    const kind = KIND_OF[s.status];
    if (!kind) continue;
    if (REQUESTS.has(s.status)) {
      out.push({ key: s.key, kind, heading: MAT_HEADING[kind], status: s.status, when: s.ms != null ? `asked ${dayLabel(s.ms, c.nowMs)}` : "asked",
        items: s.chips, pending: true, activityId: null, pkg: false });
      continue;
    }
    if (!SENDS.has(s.status)) continue;
    const at = out.findIndex((g) => g.pending && g.kind === kind);
    const asked = at >= 0 ? S.find((x) => x.key === out[at].key)?.ms ?? null : null;
    const day = s.ms != null ? dayLabel(s.ms, c.nowMs) : "No date";
    const via = viaWords(s.via);
    const when = asked != null ? `${day}, asked ${dayLabel(asked, c.nowMs)}` : via ? `${day}, ${via}` : day;
    const g: MatGroup = { key: s.key, kind, heading: MAT_HEADING[kind], status: s.status, when, items: s.chips, pending: false,
      activityId: s.activityId ?? null, pkg: s.status === QueryStatus.QUERIED };
    if (at >= 0) out[at] = g; else out.push(g);
  }
  return out;
}
/** a request block's date words: "8 days late" / "by 15 Oct" */
export const requestLate = (dueMs: number | null, nowMs: number) => leftWords(dueMs, nowMs);

/**
 * Controls: entry v1 (Nick's ruling 5) — Last heard's line on the Agent tab: what the latest reply from the agent WAS,
 * of any kind ("chased the full", "a holding reply", "a note", "asked for the full", "passed"). Null on your side.
 */
const HEARD: Partial<Record<string, string>> = {
  [QueryStatus.PARTIAL_REQUESTED]: askedTailShort(null, "partial").trimStart(), [QueryStatus.FULL_REQUESTED]: askedTailShort(null, "full").trimStart(),
  [QueryStatus.REVISE_RESUBMIT]: "asked for a revision", [QueryStatus.OFFER]: "made an offer", [QueryStatus.REJECTED]: "passed",
};
export function heardWhat(s: Pick<ThreadStepIn, "status" | "kind" | "reply">): string | null {
  if (sideOf(s) !== "them") return null;
  if (s.kind === "reply") return replyHeardWords(s.reply?.kind ?? "holding", s.reply?.chase ?? null);
  return (s.status && HEARD[s.status]) || null;
}
