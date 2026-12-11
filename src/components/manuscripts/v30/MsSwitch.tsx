/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v30 (11 Dec; design-refs/materials-four-tabs-v1, the Manuscript tab's `.segc.mseg`) — THE SWITCH under the
 * navy header: "The book" (/manuscripts) and "Versions" (/manuscripts/versions), the live versions' count in a chip.
 *
 * ⚠️ IT IS A NEW PART, PORTED FROM THE REFERENCE. The brief names the Dashboard chart card's segmented control, but no
 *    Dashboard switch is shared: each is page-local and drawn on navy (f1 `.df1-qtg`, v58 `.d58-seg`), so nothing could
 *    be reused without restyling another page. Sizes and colours are the ref's `.segc` (msv30.css).
 * ⚠️ EACH VIEW IS AN ADDRESS: a press navigates, and the page (v12/ManuscriptPage) picks the view from the route. The
 *    header and this switch sit in the same place in the tree on both views, so neither remounts on a switch.
 * ⚠️ THE VERSIONS PRO GATE IS HERE NOW, exactly as the Versions tab carried it: the "PRO" tag shows only to an account
 *    without Versions (the page's own `locked`, so the dev review aid `sa.dev.versionsFree` shows it too). The segment
 *    is never disabled: pressing it opens the Versions view, which shows its lock card, as the tab did.
 */
import React from "react";
import "./msv30.css";

export type MsView = "book" | "versions";
export const MS_VIEW_PATH: Readonly<Record<MsView, string>> = { book: "/manuscripts", versions: "/manuscripts/versions" };
export const MS_SWITCH = { label: "Part of the page", book: "The book", versions: "Versions", pro: "PRO" } as const;

/** the ref's `I.syn` and `I.ver` (24-box, 1.8 stroke) */
const BOOK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h7M9 16h5" /></svg>
);
const VER = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 3h8l4 4v14H7z" /><path d="M15 3v4h4" /></svg>
);

export const MsSwitch: React.FC<{
  view: MsView;
  /** live versions on the manuscript; no chip at 0 */
  versions: number;
  /** the account has no Versions: the segment carries the Pro tag */
  locked: boolean;
  onView: (v: MsView) => void;
}> = ({ view, versions, locked, onView }) => (
  <div className="ms30-seg" role="group" aria-label={MS_SWITCH.label} data-ms30="switch">
    <button type="button" aria-pressed={view === "book"} data-ms30="seg" data-v="book" onClick={() => { if (view !== "book") onView("book"); }}>
      {BOOK}{MS_SWITCH.book}
    </button>
    <button type="button" aria-pressed={view === "versions"} data-ms30="seg" data-v="versions" data-locked={locked ? "true" : "false"}
      onClick={() => { if (view !== "versions") onView("versions"); }}>
      {VER}{MS_SWITCH.versions}
      {versions > 0 ? <b data-ms30="seg-n">{versions}</b> : null}
      {locked ? <span className="ms30-pro" data-ms30="pro" aria-label="Pro">{MS_SWITCH.pro}</span> : null}
    </button>
  </div>
);
