/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68 (8 Dec; design-refs/submission-packages-v68 `renderNew`: `.z-top`, `.z-h2`, `.z-tabs`) — THE
 * PAGE HEADING, "My packages" AND THE TABS ROW. Replaces v67's Pk67Head (its title row and hawk are gone; the hawk is
 * now on the open package's header, SubmissionPackages.tsx).
 *
 *   h1 "Submission packages" (Special Elite 30px, the page's one visible h1), the line under it, and "+ New package" on
 *   the right, centred against both · h2 "My packages" (as "Package performance") · the Live / Retired tablist exactly
 *   as v67 built it (lib/packagesV67: labels, keys, counts), with "How it works" as a quiet muted link at the row's end.
 *
 * ⚠️ "How it works" is NOT inside the tablist (a tablist holds only tabs): the row holds the tablist and the link.
 * ⚠️ NOTHING HERE STICKS. Only the list and the open package's header do (pk68.css).
 */
import React, { useRef } from "react";
import { PAGE_TITLE } from "../../../lib/packagesV63";
import type { ListView } from "../../../lib/packagesV64";
import { HOW_BUTTON, NEW_BUTTON } from "../../../lib/packagesV65";
import { TABS_LABEL, TAB_LABEL, tabKey, tabsShown } from "../../../lib/packagesV67";
import { MINE_HEADING, PAGE_SUB } from "../../../lib/packagesV68";

/** the small question mark before "How it works" (the reference's `.z-link svg`) */
const HELP = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" /><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8v.1" />
  </svg>
);

/** the tab's id and its panel's id (prefixed: every workspace page stays mounted). v67's values, kept for its probes. */
export const tabId = (v: ListView): string => `pk67-tab-${v}`;
export const PANEL_ID = "pk67-panel";

export const Pk68Head: React.FC<{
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
      <header className="pk68-top" data-pk68="top">
        <h1 className="pk68-h1" data-pk68="h1">{PAGE_TITLE}</h1>
        <p className="pk68-sub" data-pk68="sub">{PAGE_SUB}</p>
        <button type="button" className="pk68-btn is-p is-lg" data-pk65="new" data-mph="new" data-pk68="new" onClick={onNew}>{NEW_BUTTON}</button>
      </header>
      <h2 className="pk68-h2" data-pk68="mine">{MINE_HEADING}</h2>
      <div className="pk68-tr" data-pk68="tabs-row">
        <div ref={listRef} className="pk68-tabs" role="tablist" aria-label={TABS_LABEL} data-pk67="tabs" onKeyDown={onKey}>
          {tabs.map((v) => (
            <button key={v} id={tabId(v)} type="button" role="tab" aria-selected={view === v} aria-controls={PANEL_ID} tabIndex={view === v ? 0 : -1}
              data-pk67="tab" data-k={v} onClick={() => onView(v)}>
              {TAB_LABEL[v]}<span data-pk67="tab-count">{count[v]}</span>
            </button>
          ))}
        </div>
        <button type="button" className="pk68-how" data-pk65="how" data-pk68="how" onClick={onHow}>{HELP}{HOW_BUTTON}</button>
      </div>
    </>
  );
};
