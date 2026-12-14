/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169 (design-refs/query-card-v169/) — what the eye-catching card SAYS, pure: which bubble is the agent's
 * latest reply, how long the wait has run, who has the query and since when, what each tab counts, and the soft shade a
 * tab draws a status in. The card (QcCard152 and its tabs) draws it; nothing here writes.
 */
import { requestRowTitle } from "./requestVoice";
import { firstStepOf } from "./stepOf";
import { QueryStatus } from "../types";
import { STAGE_COLOURS, lifeColours, lightBand, stageOf, type Stage } from "./stageColours";
import { formatDate } from "./dates";
import { slipDir, type SlipDir } from "./qc153";
import { dayLabel, heardWhat, sideOf, type MatGroup, type ThreadItem, type ThreadStepIn } from "./qcThread152";

/** Query card thread v1 (design-refs/query-card-thread-v1) — FOCUS, NOT A SLIP. The newest full step in the thread, on
 *  either side, is in focus (`now`; `nudge` when that step is a nudge, which quotes its query); every earlier full step
 *  is `past`. The agent's latest reply keeps its own role when it is an offer (`offer`) or a pass (`pass`): those two keep
 *  their v169 designs and are never in focus. A holding reply (kind "reply") is a note between steps: it has no role and
 *  never changes which step is in focus. */
export type Role169 = "now" | "nudge" | "past" | "offer" | "pass" | null;

type Msg169 = Extract<ThreadItem, { t: "msg" }>;
/** Each message's treatment. Pure: the order of `items` is the thread's (byEventOrder, via buildThread). */
export function roles169(items: readonly ThreadItem[]): Map<string, Role169> {
  const out = new Map<string, Role169>();
  const full = items.filter((x): x is Msg169 => x.t === "msg" && x.kind !== "reply");
  const replies = full.filter((x) => x.side === "them" && !x.kind && !!x.status);
  const lastReply = replies[replies.length - 1] ?? null;
  const newest = full[full.length - 1] ?? null;
  for (const m of full) {
    if (m === lastReply && m.status === QueryStatus.OFFER) out.set(m.key, "offer");
    else if (m === lastReply && m.status === QueryStatus.REJECTED) out.set(m.key, "pass");
    else if (m === newest) out.set(m.key, m.kind === "nudge" ? "nudge" : "now");
    else out.set(m.key, "past");
  }
  return out;
}
/** in focus: tilted, larger, lifted (offer and pass never are) */
export const inFocus169 = (r: Role169): boolean => r === "now" || r === "nudge";

/** The shade the tabs, the discs and the small marks draw a status in: its band, but never an Offer's navy — that is the
 *  pale navy (the Offer's tint). Requested and sent keep their own shades. */
export const softBand = lightBand;
/** the mark's ink on that shade: navy on the Offer's, ink on every other */
export const softInk = (status: QueryStatus | string): string => (stageOf(status) === "offer" ? "#2a3a52" : "#1c130f");
export const softOf = (stage: Stage): string => (stage === "offer" ? STAGE_COLOURS.offer.tint : STAGE_COLOURS[stage].bandRequested);

/** a stage's soft tint and its edge, set on what draws in them: the agent's thread bubble (thread v1), the Materials tab's
 *  pending request and a Notes quote */
export const slipVars = (status: QueryStatus | string): Record<string, string> => {
  const c = STAGE_COLOURS[stageOf(status)];
  return { "--sb": c.tint, "--sx": c.edge };
};

/** Thread lifecycle v2 (L3) — a step's live and settled colours (lib/stageColours lifeColours) as the custom properties the thread's CSS reads (`--lt`, `--lk`, `--li`, `--lr`, `--le`, `--lp`) */
export const lifeVars = (status: QueryStatus | string | null, side: "me" | "them", kind: string | null): Record<string, string> => {
  const c = lifeColours(status, side, kind);
  return { "--lt": c.tile, "--lk": c.block, "--li": c.inside, "--lr": c.rest, "--le": c.edge, ...(c.path ? { "--lp": c.path } : {}) };
};

/** how far the wait has run, 0–1, or null when nothing says when a reply is due */
export function waitShare(sentMs: number | null, replyMs: number | null, nowMs: number): number | null {
  if (sentMs == null || replyMs == null || replyMs <= sentMs) return null;
  return Math.max(0, Math.min(1, (nowMs - sentMs) / (replyMs - sentMs)));
}

/** "With you since 28 Jun" / "With the agent since 2 Nov" / "Closed 14 Jul" (Signed: "Signed 4 Dec"). No date recorded
 *  anywhere: the court alone. */
export function sinceLine(status: QueryStatus | string, steps: readonly ThreadStepIn[], closedMs: number | null, nowMs: number, stageAtMs: number | null = null): string {
  const day = (ms: number | null) => (ms != null ? dayLabel(ms, nowMs) : null);
  const dir: SlipDir = slipDir(status);
  const of = steps.filter((s) => !s.kind && s.status === status && s.ms != null).map((s) => s.ms!);
  /* Query stage source v1 — the stage's own time first: the query's recomputed `lastStatusChange` (the step that set the
     stage, which the desk and the list read too); the thread's steps only where the query has none. The thread keeps the
     EARLIEST of repeated steps, so three Full Sent steps said "since 21 Aug" while the derived send was 23 Aug. */
  const at = stageAtMs ?? (of.length ? Math.max(...of) : null);
  if (status === QueryStatus.SIGNED) { const d = day(at ?? closedMs); return d ? `Signed ${d}` : "Signed"; }
  if (dir === "end") { const d = day(closedMs ?? at); return d ? `Closed ${d}` : "Closed"; }
  const side = dir === "in" ? "them" : "me";
  const any = steps.filter((s) => !s.kind && s.ms != null && sideOf(s) === side).map((s) => s.ms!);
  const d = day(at ?? (any.length ? Math.max(...any) : null));
  const who = dir === "in" ? "With you" : "With the agent";
  return d ? `${who} since ${d}` : who;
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

/** Query card thread v1 — the full date a step's corner date gives on hover: "Thursday 25 June 2026" */
export const fullDay = (ms: number): string => formatDate(ms, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(",", "");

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
  if (!s.kind && s.status === QueryStatus.FULL_REQUESTED) return requestRowTitle({ kind: "full", more: false }, "").trimStart();
  if (!s.kind && s.status === QueryStatus.OFFER) return "offered to represent you";
  return heardWhat(s);
};

/** "Greg offered to represent you" — under "Congratulations!", the one place the app voices a view on news */
export const offerLine169 = (first: string): string => `${first.charAt(0).toUpperCase()}${first.slice(1)} offered to represent you`;

/** v169.1 — what the lifted nudge quotes: "Query letter, synopsis, first 3 chapters" (what was sent with the query; null when
 *  nothing is recorded) and the query's own date (null when it has none) */
export function quoteOfQuery(items: readonly ThreadItem[]): { went: string | null; date: string | null } {
  const q = firstStepOf(items, (x): x is Extract<ThreadItem, { t: "msg" }> => x.t === "msg" && x.status === QueryStatus.QUERIED && !x.kind) as Extract<ThreadItem, { t: "msg" }> | undefined;
  const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  const labels = (q?.chips ?? []).map((c) => c.label.trim()).filter(Boolean);
  return { went: labels.length ? labels.map((l, i) => (i ? low(l) : l)).join(", ") : null, date: q?.stamp ?? null };
}

/** v169.1 — gone quiet's footer: "No reply since {date}", the last nudge's, or the day of the last thing sent (the query,
 *  when nothing else has gone); and whether there has been a nudge since */
export function quietFoot169(steps: readonly ThreadStepIn[], nudgeMs: number | null, nowMs: number): { sub: string; nudged: boolean } {
  const sent = steps.filter((s) => s.ms != null && !s.kind && s.status && sideOf(s) === "me").map((s) => s.ms!);
  const last = sent.length ? Math.max(...sent) : null;
  const nudged = nudgeMs != null && (last == null || nudgeMs >= last);
  const at = nudged ? nudgeMs : last;
  return { sub: at != null ? `No reply since ${dayLabel(at, nowMs)}` : "No reply yet", nudged };
}
