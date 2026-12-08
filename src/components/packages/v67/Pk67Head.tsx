/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v67 (8 Dec; design-refs/submission-packages-v67 "v89", "v90", "v91") — THE TITLE ROW AND THE TABS.
 * Replaces v65's header card (ExplainerCard) and "Your packages" with its "{n} live" / "{n} retired" links.
 *
 * The row sits on the page, not in a container: the hawk (HAWK_STANDING_FULL, decorative, flipped in CSS to face the
 * title), the page's one visible h1 "Your packages", then "How it works" (a quiet link) and "+ New package" (the page's one
 * filled button). Under it, Live / Retired as a real tablist on a hairline; Retired only while one is retired.
 *
 * ⚠️ THE PROBES MOVE WITH THE CONTROLS: How it works keeps `data-pk65="how"` (SubmissionPackages returns focus to it on
 *    leaving How it works), + New package keeps `data-pk65="new"` and `data-mph="new"` (the guide and older locks press it).
 * ⚠️ NOTHING HERE STICKS (pk67.css). Only the list does (v65's rule).
 */
import React, { useRef } from "react";
import { HAWK_STANDING_FULL } from "../../../lib/packagesV43";
import { HOW_BUTTON, NEW_BUTTON, YOURS_HEADING } from "../../../lib/packagesV65";
import type { ListView } from "../../../lib/packagesV64";
import { TABS_LABEL, TAB_LABEL, tabKey, tabsShown } from "../../../lib/packagesV67";

/** the small question mark before "How it works" (the reference's `.ph-how svg`) */
const HELP = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" /><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8v.1" />
  </svg>
);

/** the tab's id and its panel's id (prefixed: every workspace page stays mounted) */
export const tabId = (v: ListView): string => `pk67-tab-${v}`;
export const PANEL_ID = "pk67-panel";

export const Pk67Head: React.FC<{
  view: ListView;
  live: number;
  retired: number;
  onView: (v: ListView) => void;
  onHow: () => void;
  onNew: () => void;
}> = ({ view, live, retired, onView, onHow, onNew }) => {
  const tabs = tabsShown(retired);
  const listRef = useRef<HTMLDivElement | null>(null);
  const onKey = (e: React.KeyboardEvent) => {
    const to = tabKey(tabs, view, e.key);
    if (!to) return;
    e.preventDefault();
    onView(to);
    listRef.current?.querySelector<HTMLElement>(`#${tabId(to)}`)?.focus();
  };
  const count: Record<ListView, number> = { live, ret: retired };
  return (
    <>
      <header className="pk67-ph" data-pk67="title-row">
        <img className="pk67-hk" src={HAWK_STANDING_FULL} alt="" data-pk67="hawk" />
        <h1 className="pk67-h1" data-pk67="h1">{YOURS_HEADING}</h1>
        <div className="pk67-pa" data-pk67="actions">
          <button type="button" className="pk67-how" data-pk65="how" onClick={onHow}>{HELP}{HOW_BUTTON}</button>
          <button type="button" className="pk65-mb is-p" data-pk65="new" data-mph="new" onClick={onNew}>{NEW_BUTTON}</button>
        </div>
      </header>
      <div ref={listRef} className="pk67-pt" role="tablist" aria-label={TABS_LABEL} data-pk67="tabs" onKeyDown={onKey}>
        {tabs.map((v) => (
          <button key={v} id={tabId(v)} type="button" role="tab" aria-selected={view === v} aria-controls={PANEL_ID} tabIndex={view === v ? 0 : -1}
            data-pk67="tab" data-k={v} onClick={() => onView(v)}>
            {TAB_LABEL[v]}<span data-pk67="tab-count">{count[v]}</span>
          </button>
        ))}
      </div>
    </>
  );
};
