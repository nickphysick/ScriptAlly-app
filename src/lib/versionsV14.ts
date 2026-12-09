/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v14 (8 Dec; design-refs/versions-v14, "Materials page layout rules v3") — the page's new words, word for word
 * from Nick's brief, and the pure rules the new parts draw with. Every figure still comes from lib/versionsV2
 * (`versionFacts`, through versionsV6 `factsCounts`); batches are lib/versionsV11 `batchesOf` (the 6-day rule) and
 * "Most asked for more" is lib/versionsV11 `mostAskedForMore`. None of those changes.
 *
 * ⚠️ THE VERDICT CHIP: Packages v68 (the shared chip) is NOT on this line, and Packages v67's verdict (lib/packagesV62
 *    `verdictOf`) has five rules, not the brief's four. So this is the brief's four-rule chip, built for Versions, on
 *    Packages' own thresholds (VERDICT_MIN_REPLIES, WORKING_SHARE, `isWorking`): no second set of numbers. When v68
 *    lands, Versions should call its function instead.
 */
import { VERDICT_MIN_REPLIES, isWorking } from "./packagesV62";
import { plural, type MonthCol } from "./versionsV11";

export const V14 = {
  title: "Versions",
  sub: "Keep every version of your manuscript, see which went where and how each one did",
  newVersion: "+ New version",
  mine: "My versions",
  live: "Live",
  archived: "Archived",
  how: "How it works",
  connect: "Show how they connect",
  plain: "Show as a plain list",
  pick: "Pick them",
  newCard: "New version",
  whereStarted: "Where you started",
  notSent: "Not sent yet",
  edit: "Edit",
  newFrom: "New version from this",
  newFromShort: "New from this",
  archive: "Archive",
  use: "Use for new queries",
  bringBack: "Bring back",
  whatChanged: "What changed",
  startedFrom: "Started from",
  addChange: "+ Add a change",
  originalNote: "This is the manuscript before any changes. Every other version starts from it.",
  samples: "Samples sent",
  cameBack: "What came back",
  askedForMore: "asked for more",
  most: "Most asked for more",
  goneWith: "Queries it’s gone with",
  agent: "Agent",
  status: "Status",
  sent: "Sent",
  perf: "Version performance",
  perfCols: ["Version", "Sent", "Replied", "Asked for more", "What came back", "So far"] as const,
  batches: "Batch tracking",
  thisMonth: "This month",
  words: "words",
} as const;

/* ══ lines ═════════════════════════════════════════════════════════════════════════════════════════════════════════ */
/** "{n} queries have no version recorded" / "1 query has no version recorded" */
export const unrecordedLine = (n: number): string => (n === 1 ? "1 query has no version recorded" : `${n} queries have no version recorded`);
/** "{n} changes from {parent}" ("1 change from …") */
export const changesFromLine = (n: number, parent: string): string => `${plural(n, "change", "changes")} from ${parent}`;
/** "{x} of {y} asked for more" */
export const ofAsked = (x: number, y: number): string => `${x} of ${y} asked for more`;
/** "Version {n} · {words} words · saved {date}" (no word count: "Version {n} · saved {date}") */
export const metaLine = (n: number, words: string | null, saved: string): string =>
  words ? `Version ${n} · ${words} words · saved ${saved}` : `Version ${n} · saved ${saved}`;
/** "{r} replied, {k} still to reply" */
export const repliedLine = (r: number, k: number): string => `${r} replied, ${k} still to reply`;
/** "Not sent yet. Pick {name} when you log a query and it shows up here." */
export const notSentLine = (name: string): string => `Not sent yet. Pick ${name} when you log a query and it shows up here.`;
/** "{n} agents" */
export const agentsLine = (n: number): string => plural(n, "agent", "agents");
/** "See all {n} in the Query Centre" */
export const seeAllLine = (n: number): string => `See all ${n} in the Query Centre`;
/** Version performance's row line: "Version {n} · {n} changes from {parent}" or "Version 1 · where you started" */
export const perfVersionLine = (n: number, changes: number, parent: string | null): string =>
  parent ? `Version ${n} · ${changesFromLine(changes, parent)}` : `Version ${n} · where you started`;
/** "{T} queries sent with a version, {M} asked for more" */
export const perfLine = (sent: number, more: number): string => `${plural(sent, "query", "queries")} sent with a version, ${more} asked for more`;
/** "{B} batches sent, {W} still have replies to come" / "1 still has …" / "…, all replied to" */
export const batchTrackingLine = (batches: number, waiting: number): string =>
  `${plural(batches, "batch", "batches")} sent, ${waiting === 0 ? "all replied to" : waiting === 1 ? "1 still has replies to come" : `${waiting} still have replies to come`}`;
/** a row's second line: "{n} queries in {b} batches" */
export const rowBatchesLine = (n: number, b: number): string => `${plural(n, "query", "queries")} in ${plural(b, "batch", "batches")}`;
/** "{k} still to reply" */
export const stillLine = (k: number): string => `${k} still to reply`;
/** a block's "{k} asked for more" / "{k} to reply" */
export const blockMore = (k: number): string => `${k} asked for more`;
export const blockWait = (k: number): string => `${k} to reply`;
/** the batch panel's heading and line */
export const panelHead = (n: number, dates: string, name: string): string => `${plural(n, "query", "queries")} sent ${dates} with ${name}`;
export const panelLine = (r: number, m: number, k: number): string => `${r} replied · ${m} asked for more · ${k} still to reply`;
export const seeResultsLine = (name: string): string => `See all of ${name}’s results`;

/* ══ the verdict chip (brief §6) ═══════════════════════════════════════════════════════════════════════════════════ */
export type VerdictKey = "early" | "working" | "some" | "not";
export interface Verdict14 { key: VerdictKey; label: string }
export const VERDICT_LABEL: Record<VerdictKey, string> = {
  early: "Too early to say", working: "This is working", some: "Some interest", not: "Not landing yet",
};
/** Null when nothing has gone out. Fewer than four replies: too early; asked ÷ replied at least a half: working; any
 *  asked: some interest; otherwise: not landing yet. */
export function verdictOf14(c: { sent: number; replied: number; more: number }): Verdict14 | null {
  if (!c.sent) return null;
  const key: VerdictKey = c.replied < VERDICT_MIN_REPLIES ? "early"
    : isWorking({ asked: c.more, replied: c.replied }) ? "working"
      : c.more > 0 ? "some" : "not";
  return { key, label: VERDICT_LABEL[key] };
}

/* ══ Version performance's order (brief §7) ════════════════════════════════════════════════════════════════════════ */
export type PerfSort = "sent" | "replied" | "more";
export interface PerfFigures { n: number; sent: number; replied: number; more: number }
/** Largest first; "Asked for more" by share, unsent last; ties by more sent, then lower number. */
export function perfOrder<T>(rows: readonly T[], k: PerfSort, fig: (x: T) => PerfFigures): T[] {
  const key = (f: PerfFigures): number => (k === "sent" ? f.sent : k === "replied" ? f.replied : f.sent ? f.more / f.sent : -1);
  return [...rows].sort((a, b) => {
    const fa = fig(a), fb = fig(b);
    return key(fb) - key(fa) || fb.sent - fa.sent || fa.n - fb.n;
  });
}

/* ══ Batch tracking's columns (brief §8) ═══════════════════════════════════════════════════════════════════════════ */
export interface Col14 { key: number; to: number; label: string; quiet: boolean; now: boolean }
/**
 * A month with no version saved and no batch sent is quiet (a narrow column); a run of quiet months is one column
 * labelled with its first and last ("Aug–Sep"). The current month is never quiet.
 */
export function batchColumns(months: readonly MonthCol[], active: ReadonlySet<number>, nowKey: number): Col14[] {
  const out: Col14[] = [];
  for (const m of months) {
    const quiet = !active.has(m.key) && m.key !== nowKey;
    const last = out[out.length - 1];
    if (quiet && last?.quiet) {
      last.to = m.key;
      last.label = `${last.label.split("–")[0]}–${m.label}`;
    } else out.push({ key: m.key, to: m.key, label: m.label, quiet, now: m.key === nowKey });
  }
  return out;
}
