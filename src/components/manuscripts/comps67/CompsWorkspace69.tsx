/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v69 (design-refs/comps-v69/comparable-titles-v69.html: `.v8h`, `.v8s`, `.v8t`, `.v8w`), "Materials
 * page layout rules v3" — the frame of the page above its second sections:
 *
 *   CompsHeading69  the page heading on the page background, 30 under the sheet: h1 "Comparable titles" (the typewriter,
 *                   30; the page's one h1), 6 under it the subheading (15, one line from 1100 up), and at the right,
 *                   centred against both, "+ Add a comp" (navy, 38 high, 8 corners). No hawk and no "How it works" here.
 *   CompsTabs69     34 under it "My comparable titles" (serif 600 18), 4 under that the tabs row on a 1px #e7e0d5 hairline:
 *                   v67's four tabs (the same keys, counts and arrow keys), restyled; "How it works" as a quiet muted link
 *                   at the row's right-hand end (v78: it opens comps78/CompsHow78; focus returns to it on close).
 *   Workspace69     46 under it ONE white card: the sand header (96 high; v78: it no longer sticks) with
 *                   "Showing x of y" and Find, Group and Sort; the hawk standing on the header's bottom edge (it belongs
 *                   to the card: it does not stick); the notice as a quiet row when it applies; then the pale pane.
 *
 * ⚠️ NOTHING HERE COUNTS OR FILTERS: the tabs, their counts and x/y are the page's (lib/compsLibrary46 via compsTabs67).
 * v78 day one: the heading's button reads "+ Add your first comp", the tabs row has no tabs, and the card's header
 *   (`zero`) says there are none yet, with no Find, Group or Sort.
 * ⚠️ THE HAWK IS `TITLE_HAWK67`, flipped in CSS; alt "", no pointer events; hidden below 1100.
 */
import React, { useRef } from "react";
import { GROUPS46, SORTS46, type Group46, type Sort46 } from "../../../lib/compsLibrary46";
import { I57 } from "../comps57/marks57";
import { ADD_COMP57 } from "../comps57/compsCopy57";
import { FIND_PLACEHOLDER67, HEAD_H69, HEAD_SUB69, HOW67, LIBRARY_ID67, MY_COMPS69, TABS_LABEL67, TITLE_HAWK67 } from "./compsCopy67";
import type { Tab67 } from "./compsTabs67";
import { EMPTY_HEAD78, EMPTY_LINE78 } from "../comps78/compsCopy78";

const Q = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" /><path d="M9.2 9.2a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.4-2.8 4" /><path d="M12 17.4h.01" />
  </svg>
);

/** v78: `label` is "+ Add your first comp" on day one */
export const CompsHeading69: React.FC<{ onAdd: () => void; label?: string }> = ({ onAdd, label = ADD_COMP57 }) => (
  <header className="cp69-h" data-cp="heading">
    <div className="cp69-h-t">
      <h1 className="cp69-h1" data-cp="title">{HEAD_H69}</h1>
      <p className="cp69-h-s" data-cp="subheading">{HEAD_SUB69}</p>
    </div>
    <button type="button" className="cp69-h-b" data-cp="add" onClick={onAdd}>{label}</button>
  </header>
);

export const CompsTabs69: React.FC<{
  tabs: { key: Tab67; label: string; n: number }[];
  tab: Tab67;
  onTab: (t: Tab67) => void;
  onHow: () => void;
}> = (p) => {
  const listRef = useRef<HTMLDivElement>(null);
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const at = p.tabs.findIndex((t) => t.key === p.tab);
    const to = e.key === "ArrowRight" ? (at + 1) % p.tabs.length : e.key === "ArrowLeft" ? (at - 1 + p.tabs.length) % p.tabs.length
      : e.key === "Home" ? 0 : e.key === "End" ? p.tabs.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    p.onTab(p.tabs[to].key);
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus();
  };
  return (
    <>
      <h2 className="cp69-s" id="cp69-my" data-cp="section-head">{MY_COMPS69}</h2>
      <div className="cp69-t" data-cp="tools">
        {/* v78 day one: no tabs, "How it works" still at the row's end */}
        {p.tabs.length ? <div ref={listRef} className="cp69-t-t" role="tablist" aria-label={TABS_LABEL67} data-cp="tabs" onKeyDown={onKey}>
          {p.tabs.map((t) => {
            const on = t.key === p.tab;
            return (
              <button key={t.key} type="button" role="tab" id={`cp67-tab-${t.key}`} aria-selected={on} aria-controls={LIBRARY_ID67}
                tabIndex={on ? 0 : -1} data-cp="tab" data-k={t.key} onClick={() => p.onTab(t.key)}>
                {t.label}<i data-cp="tab-n">{t.n}</i>
              </button>
            );
          })}
        </div> : <span className="cp69-t-t" data-cp="tabs" data-none="" />}
        <button type="button" className="cp69-how" data-cp="how" aria-haspopup="dialog" onClick={p.onHow}>{Q}{HOW67}</button>
      </div>
    </>
  );
};

const Select69: React.FC<{ label: string; probe: string; value: string; onChange: (v: string) => void; children: React.ReactNode }> = ({ label, probe, value, onChange, children }) => (
  <span className="cp57-sel">
    <select aria-label={label} data-cp={probe} value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
    {I57.down}
  </span>
);

export const Workspace69: React.FC<{
  /** cards on show after the tab and the search */
  shown: number;
  /** every comp for this manuscript */
  total: number;
  find: string;
  findRef: React.Ref<HTMLInputElement>;
  onFind: (q: string) => void;
  group: Group46;
  onGroup: (g: Group46) => void;
  sort: Sort46;
  onSort: (s: Sort46) => void;
  /** the quiet notice row, when one applies */
  notice: React.ReactNode;
  /** v78 day one: the header says there are none yet, with no Find, Group or Sort */
  zero?: boolean;
  children: React.ReactNode;
}> = (p) => (
  <section className="cp69-w" aria-labelledby="cp69-my" data-cp="workspace">
    <img className="cp69-hawk" alt="" src={TITLE_HAWK67} data-cp="hawk" />
    {p.zero ? (
      <div className="cp69-wh cp78-z" data-cp="card-head" data-zero="">
        <div className="cp78-wh0" data-cp="empty-head"><b>{EMPTY_HEAD78}</b><span>{EMPTY_LINE78}</span></div>
      </div>
    ) : <div className="cp69-wh" data-cp="card-head">
      <p className="cp69-wh-1" data-cp="showing">Showing <b data-cp="showing-x">{p.shown}</b> of <b data-cp="showing-y">{p.total}</b></p>
      <div className="cp69-wh-2" data-cp="tools-r">
        <label className="cp57-fnd cp69-fnd">
          {I57.search}
          <input ref={p.findRef} type="text" placeholder={FIND_PLACEHOLDER67} aria-label={FIND_PLACEHOLDER67} autoComplete="off" data-cp="find"
            value={p.find} onChange={(e) => p.onFind(e.target.value)} />
        </label>
        <Select69 label="Grouped by" probe="group" value={p.group} onChange={(v) => p.onGroup(v as Group46)}>
          {GROUPS46.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
        </Select69>
        <Select69 label="Sorted by" probe="sort" value={p.sort} onChange={(v) => p.onSort(v as Sort46)}>
          {SORTS46.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </Select69>
      </div>
    </div>}
    {p.notice}
    <div className="cp69-p" data-cp="pane">{p.children}</div>
  </section>
);
