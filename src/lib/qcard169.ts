/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169 (design-refs/query-card-v169/) — what the eye-catching card SAYS, pure: which bubble is the agent's
 * latest reply, how long the wait has run, who has the query and since when, what each tab counts, and the soft shade a
 * tab draws a status in. The card (QcCard152 and its tabs) draws it; nothing here writes.
 */
import { QueryStatus } from "../types";
import { STAGE_COLOURS, STAGE_TRACKING, lightBand, stageOf, type Stage } from "./stageColours";
import { slipDir, type SlipDir } from "./qc153";
import { dayLabel, heardWhat, sideOf, type MatGroup, type ThreadItem, type ThreadStepIn } from "./qcThread152";

/** `slip` the agent's latest reply (airmail), `offer` / `pass` the same place for those two, `old` an earlier reply,
 *  `big` the writer's own query before any reply */
export type Role169 = "slip" | "offer" | "pass" | "old" | "big" | null;

/** Each message's treatment. A holding reply (kind "reply") moves nothing and keeps its own note. */
export function roles169(items: readonly ThreadItem[]): Map<string, Role169> {
  const out = new Map<string, Role169>();
  const replies = items.filter((x): x is Extract<ThreadItem, { t: "msg" }> => x.t === "msg" && x.side === "them" && !x.kind && !!x.status);
  const last = replies[replies.length - 1] ?? null;
  for (const m of replies) out.set(m.key, m !== last ? "old" : m.status === QueryStatus.OFFER ? "offer" : m.status === QueryStatus.REJECTED ? "pass" : "slip");
  if (!last) {
    const q = items.find((x): x is Extract<ThreadItem, { t: "msg" }> => x.t === "msg" && x.side === "me" && x.status === QueryStatus.QUERIED && !x.kind);
    if (q) out.set(q.key, "big");
  }
  return out;
}

/** The shade the tabs, the discs and the small marks draw a status in: its band, but never an Offer's navy — that is the
 *  pale navy (the Offer's tint). Requested and sent keep their own shades. */
export const softBand = lightBand;
/** the mark's ink on that shade: navy on the Offer's, ink on every other */
export const softInk = (status: QueryStatus | string): string => (stageOf(status) === "offer" ? "#2a3a52" : "#1c130f");
export const softOf = (stage: Stage): string => (stage === "offer" ? STAGE_COLOURS.offer.tint : STAGE_COLOURS[stage].bandRequested);

/** the airmail slip's own colours, set on the bubble: the tint inside, the stripe, the postmark's ink */
export const slipVars = (status: QueryStatus | string): Record<string, string> => {
  const c = STAGE_COLOURS[stageOf(status)];
  return { "--sb": c.tint, "--sx": c.edge, "--pmc": STAGE_TRACKING[stageOf(status)].postmark };
};

/** how far the wait has run, 0–1, or null when nothing says when a reply is due */
export function waitShare(sentMs: number | null, replyMs: number | null, nowMs: number): number | null {
  if (sentMs == null || replyMs == null || replyMs <= sentMs) return null;
  return Math.max(0, Math.min(1, (nowMs - sentMs) / (replyMs - sentMs)));
}

/** "With you since 28 Jun" / "With the agent since 2 Nov" / "Closed 14 Jul" (Signed: "Signed 4 Dec"). No date recorded
 *  anywhere: the court alone. */
export function sinceLine(status: QueryStatus | string, steps: readonly ThreadStepIn[], closedMs: number | null, nowMs: number): string {
  const day = (ms: number | null) => (ms != null ? dayLabel(ms, nowMs) : null);
  const dir: SlipDir = slipDir(status);
  const of = steps.filter((s) => !s.kind && s.status === status && s.ms != null).map((s) => s.ms!);
  const at = of.length ? Math.max(...of) : null;
  if (status === QueryStatus.SIGNED) { const d = day(at ?? closedMs); return d ? `Signed ${d}` : "Signed"; }
  if (dir === "end") { const d = day(closedMs ?? at); return d ? `Closed ${d}` : "Closed"; }
  const side = dir === "in" ? "them" : "me";
  const any = steps.filter((s) => !s.kind && s.ms != null && sideOf(s) === side).map((s) => s.ms!);
  const d = day(at ?? (any.length ? Math.max(...any) : null));
  const who = dir === "in" ? "With you" : "With the agent";
  return d ? `${who} since ${d}` : who;
}

/** "Day 28": the row's own day while it is open; a closed query's is how long it lasted */
export function dayWord(dayN: number | null, sentMs: number | null, closedMs: number | null, closed: boolean): string | null {
  if (!closed) return dayN != null ? `Day ${dayN}` : null;
  if (sentMs == null || closedMs == null) return null;
  const mid = (x: number) => new Date(x).setHours(0, 0, 0, 0);
  return `Day ${Math.max(0, Math.round((mid(closedMs) - mid(sentMs)) / 86_400_000))}`;
}

/** every item sent or asked for so far */
export const materialCount = (groups: readonly MatGroup[]): number => groups.reduce((n, g) => n + g.items.length, 0);

/** the status the query was at when a note was written: the last dated step on or before it. A note is stored at a time
 *  and a step at a time, so the same day compares by the clock; before every step it is the query's own. */
export function statusAt(steps: readonly ThreadStepIn[], ms: number | null): QueryStatus {
  let best: ThreadStepIn | null = null;
  if (ms != null) for (const s of steps) {
    if (s.kind || !s.status || s.ms == null || s.ms > ms) continue;
    if (!best || s.ms >= best.ms!) best = s;
  }
  return best?.status ?? QueryStatus.QUERIED;
}

/** the postmark's lines: "21" / "Nov" (and the year when it is not this one) */
export const postmark = (stamp: string): string[] => stamp.split(" ");

/** the sent or received marker on a mark: in, out, or none (it ended) */
export const markerOf = (status: QueryStatus | string): "in" | "out" | null => { const d = slipDir(status); return d === "end" ? null : d; };

/** the agent's latest dated reply of any kind (the one "Last heard" is dated by), with what it was */
const lastReply = (steps: readonly ThreadStepIn[]): ThreadStepIn | null =>
  steps.filter((s) => s.ms != null && sideOf(s) === "them").reduce<ThreadStepIn | null>((a, s) => (a && a.ms! > s.ms! ? a : s), null);
export const heard169 = (steps: readonly ThreadStepIn[]): { status: QueryStatus | null } | null => {
  const s = lastReply(steps);
  return s ? { status: s.kind === "reply" ? null : s.status } : null;
};
/** what it was, in the card's own words where they are fuller than the shared ones */
export const heardWords169 = (steps: readonly ThreadStepIn[]): string | null => {
  const s = lastReply(steps);
  if (!s) return null;
  if (!s.kind && s.status === QueryStatus.FULL_REQUESTED) return "asked for your full manuscript";
  if (!s.kind && s.status === QueryStatus.OFFER) return "offered to represent you";
  return heardWhat(s);
};

/** "Greg offered to represent you" — under "Congratulations!", the one place the app voices a view on news */
export const offerLine169 = (first: string): string => `${first.charAt(0).toUpperCase()}${first.slice(1)} offered to represent you`;
