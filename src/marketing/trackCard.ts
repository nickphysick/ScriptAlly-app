/**
 * Landing track card v1 (ref design-refs/landing-track-card-v1/landing-track-card-v1.html): what the "Every query
 * tracked" card says and draws, as data. The card is today's slide-out query card (v168) playing one query's journey.
 *
 * ⚠️ A STAGE COLOUR IS NEVER WRITTEN HERE. The bands and the agent's bubbles read the app's one table
 * (`src/lib/stageColours.ts`); landingTrackCard.test.ts fails on a stage hex anywhere in src/marketing.
 * ⚠️ AN AGENT IS NAMED, NEVER "SHE" OR "HE": the first name, or "the agent".
 * ⚠️ THE MARKS ARE StatusDot'S DRAWINGS AS THE CARD DRAWS THEM, copied from the ref (the public pages load their own
 * bundle and do not pull in the app's status component). Strings, not JSX: the story redraws the track as it plays.
 */
import { STAGE_COLOURS, lifeColours, quietBackground, statusBand, type LifeColours } from "../lib/stageColours";
import { QueryStatus } from "../types";
import type { MaterialIconKind } from "../lib/materialIcon";

/* ── the marks (the ref's `M`, `AIN`, `AOUT`, `CLOCK`, `ARROW`) ── */
const STAR = "M12.00 3.20A2.55 2.55 0 0 1 16.40 4.38A2.55 2.55 0 0 1 19.62 7.60A2.55 2.55 0 0 1 20.80 12.00A2.55 2.55 0 0 1 19.62 16.40A2.55 2.55 0 0 1 16.40 19.62A2.55 2.55 0 0 1 12.00 20.80A2.55 2.55 0 0 1 7.60 19.62A2.55 2.55 0 0 1 4.38 16.40A2.55 2.55 0 0 1 3.20 12.00A2.55 2.55 0 0 1 4.38 7.60A2.55 2.55 0 0 1 7.60 4.38A2.55 2.55 0 0 1 12.00 3.20Z";
const NIB_OUT = "M12 5.2C14.5 7.9 15.9 10.4 15.9 12.3L13.6 17.4H10.4L8.1 12.3C8.1 10.4 9.5 7.9 12 5.2Z";
const sd = (s: number, inner: string) => `<svg class="mk-qc-sd" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${inner}</svg>`;
const DASH = ' stroke-dasharray="5.5 3.8"';
const ring = (dash?: boolean) => `<circle cx="12" cy="12" r="9"${dash ? DASH : ""}></circle>`;
const HALF = '<path d="M12 12V5.8a6.2 6.2 0 0 1 0 12.4Z" fill="currentColor" stroke="none"></path>';
const DOT = '<circle cx="12" cy="12" r="5.6" fill="currentColor" stroke="none"></circle>';
export const MARK = {
  ring: (s: number) => sd(s, ring()),
  half: (s: number, dash?: boolean) => sd(s, ring(dash) + HALF),
  full: (s: number, dash?: boolean) => sd(s, ring(dash) + DOT),
  star: (s: number) => sd(s, `<path d="${STAR}" stroke-linejoin="round"></path>`),
  /** Query card v169 — the Offer step on the desktop's card: the pen nib's outline (the step is never reached here) */
  nib: (s: number) => sd(s, `<path transform="translate(12 11.3) scale(1.55) translate(-12 -11.3)" d="${NIB_OUT}" stroke-width="1.2" stroke-linejoin="round"></path>`),
  nudge: (s: number) => sd(s, ring() + '<path d="M12 7.2v6" stroke-linecap="round"></path><circle cx="12" cy="16.6" r="1.1" fill="currentColor" stroke="none"></circle>'),
  closed: (s: number) => sd(s, ring() + '<path d="M7.5 12h9" stroke-linecap="round"></path>'),
};
const dirArrow = (d: string) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"></path></svg>`;
/** The List's direction badge: in = the agent has asked, out = you sent it. */
const DIR = { in: dirArrow("M12 4 4 12M4 6V12h6"), out: dirArrow("M4 12 12 4M6 4h6v6") };
const CLOCK = '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="8" cy="8" r="6"></circle><path d="M8 4.6V8l2.3 1.4"></path></svg>';
const ARROW = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5"></path></svg>';

/* ── the stages ── */
export type TrackStage = "queried" | "partialRequested" | "partialSent" | "quiet" | "nudged" | "fullRequested" | "passed";
export interface TrackStageDef { word: string; band: string; dir: "in" | "out" | null; at: number; mark: string }
/** Each stage as the band shows it: its word, its colour (the table's), its badge, and its mark's place on the track. */
export const TRACK_STAGES: Record<TrackStage, TrackStageDef> = {
  queried: { word: "Queried", band: statusBand(QueryStatus.QUERIED), dir: "out", at: 0, mark: MARK.ring(22) },
  partialRequested: { word: "Partial requested", band: statusBand(QueryStatus.PARTIAL_REQUESTED), dir: "in", at: 1, mark: MARK.half(22, true) },
  partialSent: { word: "Partial sent", band: statusBand(QueryStatus.PARTIAL_SENT), dir: "out", at: 1, mark: MARK.half(22) },
  quiet: { word: "Gone quiet", band: quietBackground(QueryStatus.PARTIAL_SENT), dir: null, at: 1, mark: MARK.half(22) },
  nudged: { word: "Partial sent", band: statusBand(QueryStatus.PARTIAL_SENT), dir: "out", at: 1, mark: MARK.half(22) },
  fullRequested: { word: "Full requested", band: statusBand(QueryStatus.FULL_REQUESTED), dir: "in", at: 2, mark: MARK.full(22, true) },
  passed: { word: "Passed", band: STAGE_COLOURS.closed.band, dir: null, at: 1, mark: MARK.closed(22) },
};
/** The status word; gone quiet, three typewriter z's rise off it. */
export const wordHtml = (stage: TrackStage): string =>
  TRACK_STAGES[stage].word + (stage === "quiet" ? '<span class="mk-qc-zz"><b>z</b><b>z</b><b>z</b></span>' : "");
/** The track: the current mark large with its badge, what lies ahead faded. `cap` (Query card v169, the desktop's card) makes the current
 *  mark a white capsule holding the stage's word. A closed query's track stops at its bar. */
export const trackHtml = (stage: TrackStage, cap = false): string => {
  const s = TRACK_STAGES[stage];
  const marks = stage === "passed" ? [MARK.ring(13), ""] : [MARK.ring(13), MARK.half(13), MARK.full(13), cap ? MARK.nib(13) : MARK.star(13)];
  const badge = s.dir ? `<span class="mk-qc-dir" data-dir="${s.dir}">${DIR[s.dir]}</span>` : "";
  return marks.map((m, i) =>
    (i ? `<i class="mk-qc-l${i > s.at ? " mk-fut" : ""}"></i>` : "") +
    `<span class="mk-qc-n${i === s.at ? " mk-cur" : i > s.at ? " mk-fut" : ""}">${i === s.at ? s.mark + (cap ? `<b class="mk-qc-cw">${wordHtml(stage)}</b>` : "") + badge : m}</span>`).join("");
};
/** Query card v169 — a message's marker (thread v1: the agent's, on their seal beside the bubble) */
export const msgMarker = (m: TrackMessage): string => `<span class="mk-qc-dir" data-dir="${m.side === "me" ? "out" : "in"}">${DIR[m.side === "me" ? "out" : "in"]}</span>`;

/* ── the footer ── */
export interface TrackFoot { icon: string; title: string; line: string; button: string; primary: boolean }
export const footHtml = (f: TrackFoot): string =>
  `<span class="mk-qc-rf"><span class="mk-qc-fc">${f.icon}</span><span class="mk-qc-rft"><b>${f.title}</b><span>${f.line}</span></span></span>` +
  `<span class="mk-qc-rbtn${f.primary ? " mk-nv" : " mk-gh"}" data-hc="btn">${f.button}${f.primary ? ARROW : ""}</span>`;
export const TRACK_FOOT: Record<Exclude<TrackStage, "passed">, TrackFoot> = {
  queried: { icon: CLOCK, title: "Waiting on Eleanor", line: "Reply expected by 25 Jun", button: "Record a response", primary: false },
  partialRequested: { icon: MARK.half(16, true), title: "Eleanor asked for a partial", line: "Send it, then log it here", button: "Mark partial sent", primary: true },
  partialSent: { icon: CLOCK, title: "Waiting on Eleanor", line: "Reply expected by 30 Jun", button: "Record a response", primary: false },
  quiet: { icon: MARK.nudge(16), title: "Eleanor should’ve replied last week", line: "A nudge is worth sending", button: "Nudge Eleanor", primary: true },
  nudged: { icon: CLOCK, title: "Waiting on Eleanor", line: "Nudged today. We’ll remind you in 2 weeks", button: "Record a response", primary: false },
  fullRequested: { icon: MARK.full(16, true), title: "Eleanor asked for your full", line: "Send it, then log it here", button: "Mark full sent", primary: true },
};

/* ── the story ── */
export interface TrackMessage {
  side: "me" | "them"; glyph: string; title: string; date: string; quote?: string;
  /** `kind` is the app's icon for the material; the full manuscript has none (`materialIconKind`). */
  chips: readonly { kind: MaterialIconKind | null; text: string }[];
  /** The agent's bubble: the status's requested shade, and the stage's edge. The writer's stay paper. */
  tint?: { fill: string; edge: string };
  /** Thread lifecycle v2 (L3, the desk card): the colours the step is drawn in live and settled — the app's own
   *  lib/qcard169 `lifeColours`, with the landing's paper */
  life: LifeColours;
}
/** One beat: the day it lands on, the stage it moves to, and (unless the query only went quiet) its message. */
export interface TrackBeat { day: number; stage: Exclude<TrackStage, "passed">; later?: string; press?: boolean; msg?: TrackMessage }
const requested = (s: "partial" | "full") => ({ fill: STAGE_COLOURS[s].bandRequested, edge: STAGE_COLOURS[s].edge });
/** the landing's paper, for your live step (the app's is --sp-cream) */
export const LANDING_PAPER = "var(--mk-cream)";
/** a step's live and settled colours, as the app's card draws them (a nudge reads as Queried, as the app's card does) */
const life = (st: QueryStatus, side: "me" | "them", kind: "nudge" | null = null) => lifeColours(st, side, kind, LANDING_PAPER);
export const TRACK_STORY: readonly TrackBeat[] = [
  { day: 1, stage: "queried", msg: { side: "me", glyph: MARK.ring(22), title: "You sent Eleanor your query", date: "2 Apr",
    chips: [{ kind: "letter", text: "Query letter" }, { kind: "synopsis", text: "Synopsis" }, { kind: "pages", text: "First 10 pages" }], life: life(QueryStatus.QUERIED, "me") } },
  { day: 37, stage: "partialRequested", later: "36 days later", msg: { side: "them", glyph: MARK.half(22, true), title: "Eleanor asked for a partial", date: "8 May",
    chips: [{ kind: "chapters", text: "First 3 chapters" }], tint: requested("partial"), life: life(QueryStatus.PARTIAL_REQUESTED, "them") } },
  { day: 39, stage: "partialSent", later: "2 days later", press: true, msg: { side: "me", glyph: MARK.half(22), title: "You sent Eleanor the partial", date: "10 May",
    chips: [{ kind: "chapters", text: "First 3 chapters" }], life: life(QueryStatus.PARTIAL_SENT, "me") } },
  { day: 97, stage: "quiet" },
  { day: 97, stage: "nudged", later: "58 days later", press: true, msg: { side: "me", glyph: MARK.nudge(22), title: "You nudged Eleanor", date: "7 Jul", chips: [], life: life(QueryStatus.QUERIED, "me", "nudge") } },
  { day: 110, stage: "fullRequested", later: "13 days later", msg: { side: "them", glyph: MARK.full(22, true), title: "Eleanor asked for your full manuscript", date: "20 Jul",
    quote: "“Loved the first three chapters. Please send the rest when you can.”", chips: [{ kind: null, text: "Full manuscript" }], tint: requested("full"), life: life(QueryStatus.FULL_REQUESTED, "them") } },
];
/** Query card thread v1 (the app's lib/sendMatch, by the card's own words): a message of yours that sends what the agent's
 *  most recent message before it asked for, the same items and nothing else, carries "Matches what they asked for".
 *  The story's messages, by index among those with a message. */
export const TRACK_MATCHES: ReadonlySet<number> = (() => {
  const ms = TRACK_STORY.flatMap((b) => (b.msg ? [b.msg] : []));
  const key = (m: TrackMessage) => m.chips.map((c) => c.text).sort().join("|");
  const out = new Set<number>();
  let ask: TrackMessage | null = null;
  ms.forEach((m, i) => { if (m.side === "them") ask = m; else if (ask && m.chips.length && key(m) === key(ask)) out.add(i); });
  return out;
})();
/** Thread edit v1 (BAKED 4, the app's QcCard152 STAMP_FROM) — the desktop card stamps "{n} days later" only from 14 days;
 *  a shorter wait keeps its row in the markup (the story counts its rows) but the desk pile does not draw it. */
export const LATER_FROM = 14;
export const laterShort = (later: string): boolean => (parseInt(later, 10) || 0) < LATER_FROM;
/** Where the story ends, and so what the markup draws with no script. */
export const TRACK_END = TRACK_STORY[TRACK_STORY.length - 1];

export const TRACK_BOOK = { title: "The Taloned Mr Ripley", facts: ["Adult", "Literary fiction", "94,000 words"] } as const;
export const TRACK_TABS = ["Tracking", "Agent", "Materials", "Notes"] as const;
export const TRACK_AGENT = { ini: "EW", name: "Eleanor Whitfield", agency: "Greenfield Literary" } as const;
/** The two behind: the same card, still. */
export const TRACK_BACKS: readonly { key: "back1" | "back2"; ini: string; name: string; agency: string; stage: TrackStage; day: number; foot: TrackFoot }[] = [
  { key: "back1", ini: "AK", name: "Amira Khan", agency: "Northlight Agency", stage: "queried", day: 12,
    foot: { icon: CLOCK, title: "Waiting on Amira", line: "Reply expected by 9 Jan", button: "Record a response", primary: false } },
  { key: "back2", ini: "TR", name: "Tessa Rowe", agency: "Marlowe & Finch", stage: "passed", day: 64,
    foot: { icon: MARK.closed(16), title: "Tessa passed", line: "Closed on 12 Nov", button: "Reopen", primary: false } },
];
