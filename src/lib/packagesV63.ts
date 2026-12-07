/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 (7 Dec; design-refs/submission-packages-v63) — the page's new words and orders, pure and
 * unit-locked. Every count, verdict and threshold is still lib/packagesV62's; this file only adds what the v63 layout
 * says around them.
 *
 * ⚠️ EVERY "x of y" ON THIS PAGE IS ASKED ÷ SENT (v63's baked decision), with "asked" as v62's `askedOf`.
 * ⚠️ NO PERCENTAGES: every figure is a count.
 */
import { isFinished, needsOf } from "./packagesV62";
import type { SubmissionPackage } from "../types";

/* ══ the header ══ */
export const PAGE_TITLE = "Submission packages";

/**
 * The line under the title. `live` counts packages that are not retired; `out` counts those out with queries (at
 * least one query logged with it).
 */
export function packagesHeaderLine(live: number, out: number, ms: string): string {
  if (live <= 0) return `No packages yet for ${ms}`;
  if (live === 1) return `1 package for ${ms}, ${out ? "out with queries" : "not out with queries yet"}`;
  return `${live} packages for ${ms}, ${out ? `${out} of them out with queries` : "none of them out with queries yet"}`;
}

/* ══ the explainer card (remembered as Query letters' is, lib/explainerCard) ══ */
export const EXPLAINER_CARD = "packages";
export const EXPLAINER_HEADING = "Send the same things together? Save them as a package.";
export const EXPLAINER_LINE = "Pick the package when you log a query, and this page shows what came back for each one.";

/* ══ the list ══ */
type Pieces = Pick<SubmissionPackage, "queryLetterVersionId" | "bookVersionId">;

/** "{asked} of {sent} asked for more" */
export const askedOfSent = (asked: number, sent: number): string => `${asked} of ${sent} asked for more`;

/** A tile's one line: what it still needs, or ready, or its figure. */
export function tileLine(p: Pieces, sent: number, asked: number): string {
  if (!isFinished(p)) return needsOf(p) ?? "";
  if (!sent) return "Ready, not sent yet";
  return askedOfSent(asked, sent);
}

/** "{n} retired package(s)" */
export const retiredLink = (n: number): string => `${n} retired package${n === 1 ? "" : "s"}`;

/* ══ the open package: "What's in it" ══ */
/** "A", "A and B", "A, B and C" */
export const andList = (xs: readonly string[]): string =>
  xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

/** "Mentions {comps}", or null when the letter names none (the line is left out). */
export const mentionsLine = (comps: readonly string[]): string | null => (comps.length ? `Mentions ${andList(comps)}` : null);

/** "Version {n} · {words} words", the words left out when the version has no count. */
export const versionLine = (n: number | null, words: number | null): string =>
  [n ? `Version ${n}` : "", words && words > 0 ? `${words.toLocaleString("en-GB")} words` : ""].filter(Boolean).join(" · ");

export const NOTHING_EXTRA_SENT = "Nothing extra. This package is the letter and the sample.";
export const NOTHING_EXTRA_YET = "Nothing extra yet. Add a synopsis or anything else an agent might ask for.";
export const NO_LETTER = "Choose a query letter";
export const NO_LETTER_LINE = "It can’t go out without one";

/** "Copied from {name}, where {asked} of {sent} asked for more. Then you changed:" — the tail only when the parent went out. */
export function copiedFromLine(name: string, asked: number, sent: number, changed: boolean): string {
  const where = sent ? `, where ${askedOfSent(asked, sent)}` : "";
  return `Copied from ${name}${where}. ${changed ? "Then you changed:" : "Nothing changed yet."}`;
}
/** "Made from scratch on {date}." — "Made from scratch." when there is no date. */
export const scratchLine = (date: string): string => (date ? `Made from scratch on ${date}.` : "Made from scratch.");

export const LOCK_SENT = "It’s gone out, so what’s in it stays as it was sent.";
export const LOCK_COPY = "Make a copy to try something different";
export const LOCK_OPEN = "Nothing’s gone out with it yet, so you can still change what’s in it.";

/* ══ the open package: "Results" ══ */
export const NOT_SENT = "Not sent yet";
export const NOT_READY = "Not ready to send yet";
export const NOT_SENT_HINT = "Pick this package when you log a query. This is where you’ll see how many replied and how many asked for more.";
export const NOT_READY_HINT = "Choose a query letter for it first. Then pick it when you log a query, and its replies will show here.";

/** "{n} agents, {k} still to reply" or "…, all replied" */
export const goneWithLine = (sent: number, waiting: number): string =>
  `${sent} ${sent === 1 ? "agent" : "agents"}, ${waiting ? `${waiting} still to reply` : "all replied"}`;

/* ══ "All your packages, side by side": the column chart ══ */
export const CHART_HEADING = "All your packages, side by side";
export type ChartSort = "sent" | "replied" | "best";
/** the three sorts, in the control's order; the first is the default (the choice is not remembered) */
export const CHART_SORTS: readonly { k: ChartSort; label: string }[] = [
  { k: "sent", label: "Most sent" },
  { k: "replied", label: "Most replied" },
  { k: "best", label: "Most successful" },
];
export interface ChartFigures { sent: number; replied: number; asked: number }

/** −, 0, + as a beats, ties or loses to b on the sort's own figure (best = asked ÷ sent, compared without division) */
function byKey(a: ChartFigures, b: ChartFigures, k: ChartSort): number {
  if (k === "sent") return b.sent - a.sent;
  if (k === "replied") return b.replied - a.replied;
  return b.asked * a.sent - a.asked * b.sent;
}

/**
 * The columns' order. Sent packages first, by the sort's figure, high to low; a tie goes to the one sent more, then to
 * the original order. ⚠️ UNSENT PACKAGES ALWAYS COME LAST, in the original order, whatever the sort.
 */
export function chartOrder<T>(items: readonly T[], k: ChartSort, fig: (x: T) => ChartFigures): T[] {
  const rows = items.map((x, i) => ({ x, i, f: fig(x) }));
  const sent = rows.filter((r) => r.f.sent > 0).sort((a, b) => byKey(a.f, b.f, k) || b.f.sent - a.f.sent || a.i - b.i);
  const unsent = rows.filter((r) => r.f.sent <= 0);
  return [...sent, ...unsent].map((r) => r.x);
}

/** the chart's sand band, left: "{sent} queries sent with a package, {asked} asked for more" */
export function chartBandLine(sent: number, asked: number): string {
  if (!sent) return "No queries have gone out with a package yet";
  return `${sent} ${sent === 1 ? "query" : "queries"} sent with a package, ${asked} asked for more`;
}

/** what a column says it carries: "{letter} · sample from {version}" */
export const chartContents = (letter: string | null, version: string | null): string =>
  `${letter ?? "No letter yet"} · ${version ? `sample from ${version}` : "no sample chosen yet"}`;
/** "If asked: {synopsis, extras}", or null when it carries nothing extra */
export const ifAskedLine = (names: readonly string[]): string | null => (names.length ? `If asked: ${names.join(", ")}` : null);

/** a segment's tooltip, first line: "{Group}: {n} of {sent}" */
export const segmentTip = (group: string, n: number, sent: number): string => `${group}: ${n} of ${sent}`;

/** the axis: a label step from 1, 2, 5, 10, 20, 50… so labels stand at least `minGap` px apart on a plot `h` px tall */
export function axisStep(max: number, h: number, minGap = 20): number {
  const m = Math.max(1, max);
  for (let p = 1; ; p *= 10) for (const s of [1, 2, 5]) if ((h / m) * s * p >= minGap || s * p >= m) return s * p;
}
