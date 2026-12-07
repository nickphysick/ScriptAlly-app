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
