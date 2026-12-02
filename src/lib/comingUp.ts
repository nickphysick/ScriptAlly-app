/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD "COMING UP" v1 (28 Nov; ref design-refs/dashboard-coming-up-v6.html) — the model behind the middle column's
 * second card: a slice of Birds-eye, 14 days back to 42 ahead, at most five rows. DASHBOARD "WITH YOU" + "EXPECTED BACK"
 * v1 (29 Nov; ref design-refs/dashboard-with-you-expected-back-v4.html) gives the card one job: it is Expected back.
 *
 * ⚠️ THE ROWS ARE BIRDS-EYE'S OWN (`bwRowsFromQc` over the Query Centre's rows) and the bar is drawn by Birds-eye's
 * rules (`rowSegs`), so the card and the Queries page can never disagree about a date.
 *
 *   which    ONLY a query waiting on the agent, from its send until 14 days past its reply-by date (v1.1: `pastGrace`,
 *            lib/taskPrecedence — the instant To-do raises its nudge, so it is never in neither card), and up to 42 days
 *            ahead. Never a send-by (a requested partial or full), an offer, a closed query, a query with no date — and
 *            never a query With you holds (`withYou` ids: its nudges, closes and the rest). One job per card.
 *   order    soonest date first (so a date already passed leads), then the name; five rows at most. The head counts
 *            every match.
 *   words    Expected back v2 (ref dashboard-expected-back-v2): every row is a reply, so no "Reply due" — the caption gives
 *            the window (`ebCap`): "Tomorrow", "Next N days" to 13, "Next N weeks" after (weeks rounded UP, so it always
 *            holds: 18 days is "Next 3 weeks"), "Today"; past the date "Was due yesterday" / "Was due N days ago", the bar
 *            hatched past the date with the "!" (Birds-eye's `rowSegs`). No word that scolds a date (CLAUDE.md copy).
 */
import { QueryStatus } from "../types";
import { bwRowsFromQc, dateOf, dm, type BwRow } from "./birdsWorld";
import { stageWord, weekdayDay } from "./deskBirds";
import { dayMonth } from "./dates";
import { spanDays } from "./phoneV5";
import type { QcRow } from "./qcSummary";
import { pastGrace } from "./taskPrecedence";

/** the window, in days from today */
export const CU_BACK = 14, CU_AHEAD = 42;
export const CU_MAX = 5;
/* the slice's geometry (the ref's caption layout) */
export const CU_RULER = 22, CU_ROW = 52, CU_BAR = 16, CU_BAR_TOP = 30, CU_CAP_GAP = 8, CU_CAP_H = 16;
/** the row is 52px (v1: 50), matched to With you's rows (ref v4 "Row rhythm: Matched"); the bar 22px above its foot.
    The caption's top in the row: 21px above the bar's (ref `y - 21`) */
export const CU_CAP_TOP = CU_BAR_TOP - 21;
export const CU_NAME_MIN = 168, CU_NAME_SHARE = 0.31;
/** the ruler: no label within this of the Today pill (the prompt's 52; the ref's 50 between labels) */
export const CU_PILL_CLEAR = 52, CU_LABEL_GAP = 50, CU_EDGE = 20;

export interface CuItem {
  r: BwRow;
  /** the reply-by date, in days from today (`r.due`) */
  d: number;
  /** the caption (`ebCap`): the muted lead-in, then the part in 600 ink */
  cap: EbCap;
  /** the tooltip's two lines */
  tip: [string, string];
  /** Expected back v2 — the agent's reply policy, for the tooltip's last line (`ebPolicyOf`) */
  pol: EbPolicy;
}

const isOffer = (s: string) => s === QueryStatus.OFFER || s === QueryStatus.SIGNED;

/** the timing, as With you's empty panel says it ("Next reply expected: Name, in 6 days"): "today", "tomorrow",
 *  "in 6 days", "in 3 weeks"; past the date "yesterday", "6 days ago". Expected back's own rows say `ebCap`. */
export function cuWhen(d: number): string {
  if (d < 0) return d === -1 ? "yesterday" : `${spanDays(-d)} ago`;
  return d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${spanDays(d)}`;
}
/** Expected back v2 — a row's caption: [the lead-in in body colour, the part in 600 ink]. A window, not a promise:
 *  "Tomorrow", "Next 6 days", "Next 3 weeks" (weeks round up, so 14 days is "Next 2 weeks" and 18 is "Next 3 weeks"),
 *  "Today"; a date passed (still inside its 14 days) "Was due yesterday" / "Was due 6 days ago". */
export type EbCap = [string, string];
export function ebCap(d: number): EbCap {
  if (d < 0) return ["Was due ", d === -1 ? "yesterday" : `${-d} days ago`];
  if (d === 0) return ["", "Today"];
  if (d === 1) return ["", "Tomorrow"];
  return d <= 13 ? ["Next ", `${d} days`] : ["Next ", `${Math.ceil(d / 7)} weeks`];
}
export const ebCapText = (c: EbCap): string => c[0] + c[1];

/** is this row Expected back's? (before the cap) — the agent's move, until 14 days past its reply-by date (the nudge's
 *  own edge, `pastGrace`) and up to 42 days ahead */
export function cuEligible(r: BwRow, withYou: ReadonlySet<string>, nowMs: number): boolean {
  if (r.closed || r.you || r.sendBy || r.due == null || r.dueMs == null || !r.ev.length || isOffer(r.status)) return false;
  if (withYou.has(r.id)) return false;
  return !pastGrace(r.dueMs, nowMs) && r.due >= -CU_BACK && r.due <= CU_AHEAD;
}

export function cuTip(r: BwRow, nowMs: number): [string, string] {
  const d = r.due as number, last = r.ev[r.ev.length - 1];
  return [`${r.name}${r.agency ? `, ${r.agency}` : ""}`, `${stageWord(r.status)} ${dm(last.d, nowMs)} · reply by ${weekdayDay(d, nowMs)}`];
}

/**
 * Expected back v2 — THE AGENT'S REPLY POLICY, from the one field the app keeps it in: `Agent.noResponseMeansNo`
 * (absent = not stated; true = no reply means a pass; false = they reply either way), with the query's own answer
 * (`Query.nrmnOverride`, the drawer's) first — the same precedence the To-do task reads (db.tsx), so the tooltip and the
 * task never disagree. Three forms, nothing else: "no" (No reply means no), "all" (Replies to everyone), "un" (not
 * recorded — absent, or anything that is not a boolean).
 */
export type EbPolicy = "no" | "all" | "un";
export function ebPolicyOf(q: { nrmnOverride?: unknown } | null | undefined, a: { noResponseMeansNo?: unknown } | null | undefined): EbPolicy {
  const v = typeof q?.nrmnOverride === "boolean" ? q.nrmnOverride : a?.noResponseMeansNo;
  return v === true ? "no" : v === false ? "all" : "un";
}
/** the tooltip's policy line: its title, and a sub-line (13px muted) or "" for none */
export function ebPolicyLine(p: EbPolicy, d: number, nowMs: number): { title: string; sub: string } {
  switch (p) {
    case "no": return { title: "No reply means no", sub: `If nothing comes by ${weekdayDay(d, nowMs)}, treat it as a pass.` };
    case "all": return { title: "Replies to everyone", sub: "If nothing comes, a nudge is worth sending." };
    case "un": return { title: "Reply policy not recorded", sub: "" };
    default: { const unhandled: never = p; return unhandled; }
  }
}
/** the policy's round icon: ✕ on navy, ✓ on pale, ? on pale */
export const EB_POLICY_ICON: Record<EbPolicy, string> = { no: "✕", all: "✓", un: "?" };

export interface ExpectedBack {
  /** the rows shown: five at most, soonest first */
  items: CuItem[];
  /** every query matching the rule (the head's "See all N →") */
  total: number;
}

/** Expected back, from the Query Centre's rows (`buildQcRows`); `withYou` is every query id With you holds */
export function expectedBack(
  qcRows: readonly QcRow[], nowMs: number, withYou: ReadonlySet<string>,
  /* v2 — the writer's agents, for each row's reply policy (`ebPolicyOf`); left out, every row reads "not recorded" */
  agents: readonly { id: string; noResponseMeansNo?: unknown }[] = [],
): ExpectedBack {
  const byQ = new Map(qcRows.map((r) => [r.id, r.query]));
  const byA = new Map(agents.map((a) => [a.id, a]));
  const all = bwRowsFromQc(qcRows, [], nowMs)
    .filter((r) => cuEligible(r, withYou, nowMs))
    .sort((a, b) => (a.due as number) - (b.due as number) || a.name.localeCompare(b.name, "en-GB") || a.id.localeCompare(b.id));
  const items = all.slice(0, CU_MAX).map((r): CuItem => ({ r, d: r.due as number, cap: ebCap(r.due as number), tip: cuTip(r, nowMs),
    pol: ebPolicyOf(byQ.get(r.id), byA.get(byQ.get(r.id)?.agentId ?? "")) }));
  return { items, total: all.length };
}

/* ── the slice's scale ── */
export interface CuScale { W: number; NW: number; TW: number; PPD: number; X: (d: number) => number; tx: number; c0: number; D0: number }
/** W: the card body's inner width. The name column is max(168, 31% of it); the track takes the rest. */
export function cuScale(W: number): CuScale {
  const NW = Math.round(Math.max(CU_NAME_MIN, W * CU_NAME_SHARE)), TW = Math.max(0, W - NW), PPD = TW / (CU_AHEAD + CU_BACK);
  const X = (d: number) => (Math.max(-CU_BACK, Math.min(CU_AHEAD, d)) + CU_BACK) * PPD;
  return { W, NW, TW, PPD, X, tx: X(0), c0: X(0) + CU_CAP_GAP, D0: -CU_BACK };
}
/** the empty state's ruler (ref v4): the whole body's width, a week back to six weeks ahead, no name column */
export const CU_EMPTY_BACK = 7;
export function cuEmptyScale(W: number): CuScale {
  const PPD = W / (CU_AHEAD + CU_EMPTY_BACK);
  const X = (d: number) => (Math.max(-CU_EMPTY_BACK, Math.min(CU_AHEAD, d)) + CU_EMPTY_BACK) * PPD;
  return { W, NW: 0, TW: W, PPD, X, tx: X(0), c0: X(0) + CU_CAP_GAP, D0: -CU_EMPTY_BACK };
}

/* ── the ruler: a tick on each Monday; the first label in a month is "d Mon" (600), the rest the day ── */
export interface CuTick { x: number; d: number }
export interface CuLabel { x: number; d: number; text: string; month: boolean }
export function cuRuler(s: CuScale, nowMs: number): { ticks: CuTick[]; labels: CuLabel[]; pill: number } {
  const ticks: CuTick[] = [], labels: CuLabel[] = [];
  let seen = false, lastX = -99;
  for (let d = s.D0; d <= CU_AHEAD; d++) {
    const t = dateOf(d, nowMs);
    if (t.getDay() !== 1) continue;
    const x = s.X(d);
    ticks.push({ x, d });
    if (Math.abs(x - s.tx) < CU_PILL_CLEAR || x < CU_EDGE || x > s.TW - CU_EDGE || x - lastX < CU_LABEL_GAP) continue;
    const month = !seen || t.getDate() <= 7;
    seen = true; lastX = x;
    labels.push({ x, d, text: month ? dayMonth(t) : String(t.getDate()), month });
  }
  return { ticks, labels, pill: Math.max(24, Math.min(s.TW - 24, s.tx)) };
}

/** the day under a pointer at x px along the track */
export const cuDayAt = (s: CuScale, x: number): number => Math.round(x / (s.PPD || 1) - CU_BACK);

/* ── the card's words ── */
export const CU_TITLE = "Expected back";
export const CU_EMPTY_HEAD = "No replies expected in the next six weeks.";
export const CU_EMPTY_LINE = "Reply dates show here once a query has one. Two weeks past its date, a query moves to With you.";
export const CU_EMPTY_LINK = "Log a query";
/** Dashboard first days v1, Phase 2: before the first query on this manuscript */
export const CU_PRE_HEAD = "No replies to wait for yet.";
export const CU_PRE_LINE = "Once you've logged a query, we'll show here when you can expect to hear back from each agent.";
/** the footnote (ref v4, Info icon "Footnote"): the "i" and one sentence. v1.1: no "N more" line (the head's
    "See all N →" opens Birds-eye) */
export const EB_FOOT = "No reply two weeks after its date? It moves to With you.";
/** the info popover (v1.1 wording). ⚠️ The ref's last sentence ("Log a nudge and it comes back here.") is not said:
    logging a nudge sets no new reply-by date (saveNudgeSent; expectedFor), so the query would not come back. */
export const EB_INFO_LABEL = "How Expected back works";
export const EB_INFO_HEAD = "Replies you're waiting on, soonest first.";
export const EB_INFO_TEXT = "Two weeks after a reply date passes, the query moves to With you so you can nudge or close it.";
/** the Queries page, opened on Birds-eye (`readBirdsEyeOpen`: `?view=calendar`) */
export const CU_BIRDS_SEARCH = "?view=calendar";
