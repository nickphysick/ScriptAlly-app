/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v31 (12 Dec; design-refs/materials-four-tabs-v5 `.mtab`) — THE TAB BAR under the plain header, in place of
 * v30's segmented control (MsSwitch, deleted in the same commit): "The book" (/manuscripts) and "Versions" with its
 * live count (/manuscripts/versions), full width on a 1px hairline. The selected tab is ink with a 3px navy underline
 * and a navy count badge; the other is muted.
 *
 * ⚠️ A REAL TABLIST: role="tablist", each tab role="tab" with aria-selected, roving tabindex; Left/Right (and Home/End)
 *    move between the tabs and open the one they land on (each view is an address, so a move navigates), and focus
 *    follows it.
 * ⚠️ THE VERSIONS PRO GATE MOVED HERE UNCHANGED from the segment: the "PRO" tag shows only to an account without
 *    Versions (the page's own `locked`, so the dev review aid `sa.dev.versionsFree` shows it too). The tab is never
 *    disabled: choosing it opens the Versions view, which shows its lock card, as the segment did.
 */
import React, { useEffect, useRef } from "react";
import "./msv31.css";

export type MsView = "book" | "versions";
export const MS_VIEW_PATH: Readonly<Record<MsView, string>> = { book: "/manuscripts", versions: "/manuscripts/versions" };
export const MS_TABS = { label: "Part of the page", book: "The book", versions: "Versions", pro: "PRO" } as const;
const ORDER: readonly MsView[] = ["book", "versions"];
/** the tab's id and the panel's (prefixed: every workspace page stays mounted) */
export const msTabId = (v: MsView): string => `ms31-tab-${v}`;
export const MS_PANEL_ID = "ms31-panel";

/** the ref's `I.syn` and `I.ver` (24-box, 1.8 stroke) */
const BOOK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h7M9 16h5" /></svg>
);
const VER = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 3h8l4 4v14H7z" /><path d="M15 3v4h4" /></svg>
);

export const MsTabs: React.FC<{
  view: MsView;
  /** live versions on the manuscript; no badge at 0 */
  versions: number;
  /** the account has no Versions: the tab carries the Pro tag */
  locked: boolean;
  onView: (v: MsView) => void;
}> = ({ view, versions, locked, onView }) => {
  const refs = useRef<Record<MsView, HTMLButtonElement | null>>({ book: null, versions: null });
  /* a keyboard move navigates; focus goes to the tab it landed on once the route has re-rendered */
  const moved = useRef<MsView | null>(null);
  useEffect(() => {
    if (moved.current && moved.current === view) { refs.current[view]?.focus(); moved.current = null; }
  }, [view]);
  const onKey = (e: React.KeyboardEvent) => {
    const i = ORDER.indexOf(view);
    const to = e.key === "ArrowRight" ? ORDER[(i + 1) % ORDER.length] : e.key === "ArrowLeft" ? ORDER[(i + ORDER.length - 1) % ORDER.length]
      : e.key === "Home" ? ORDER[0] : e.key === "End" ? ORDER[ORDER.length - 1] : null;
    if (!to) return;
    e.preventDefault();
    if (to === view) { refs.current[to]?.focus(); return; }
    moved.current = to;
    refs.current[to]?.focus();
    onView(to);
  };
  return (
    <div className="ms31-tabs" role="tablist" aria-label={MS_TABS.label} data-ms31="tabs" onKeyDown={onKey}>
      {ORDER.map((v) => (
        <button key={v} ref={(el) => { refs.current[v] = el; }} type="button" role="tab" id={msTabId(v)} aria-selected={view === v}
          aria-controls={MS_PANEL_ID} tabIndex={view === v ? 0 : -1} data-ms31="tab" data-v={v}
          data-locked={v === "versions" ? (locked ? "true" : "false") : undefined}
          onClick={() => { if (view !== v) onView(v); }}>
          {v === "book" ? BOOK : VER}
          <span className="ms31-tl">{v === "book" ? MS_TABS.book : MS_TABS.versions}</span>
          {v === "versions" && versions > 0 ? <b data-ms31="tab-n">{versions}</b> : null}
          {v === "versions" && locked ? <span className="ms31-pro" data-ms31="pro" aria-label="Pro">{MS_TABS.pro}</span> : null}
        </button>
      ))}
    </div>
  );
};
