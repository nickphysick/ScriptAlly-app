/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v67, Phase 2 (design-refs/comps-v67: `.tl`) — THE TOOLS ROW, 10 under the title row, on a 1px
 * hairline (#e3dcd0) the width of the content. Left: the tabs (comps67/compsTabs67), 44 high, 26 apart, each with its
 * count in a chip; the selected one has a 2.5px navy underline sitting on the hairline. Right: "Find a comp" (190 wide),
 * the Group menu and the Sort menu, 36 high, every option they had (lib/compsLibrary46 GROUPS46, SORTS46).
 * When the tools do not fit on the tabs' line they take a line of their own 12 under the hairline, left-aligned; the tabs
 * keep the hairline. That is decided on the row's own width (a container query, comps67.css), never the viewport.
 *
 * ⚠️ TABS, PROPERLY: a tablist; each tab `role="tab"` with `aria-selected` and `aria-controls` the library; one Tab stop
 *    (the selected tab), Left / Right / Home / End move to a tab and choose it.
 * ⚠️ NO INTRO, HEADING OR HELP TEXT ON THIS ROW (v57's "Showing x of y" went with the Show menu).
 */
import React, { useRef } from "react";
import { GROUPS46, SORTS46, type Group46, type Sort46 } from "../../../lib/compsLibrary46";
import { I57 } from "../comps57/marks57";
import { FIND_PLACEHOLDER67, LIBRARY_ID67, TABS_LABEL67 } from "./compsCopy67";
import type { Tab67 } from "./compsTabs67";

const Select67: React.FC<{ label: string; probe: string; value: string; onChange: (v: string) => void; children: React.ReactNode }> = ({ label, probe, value, onChange, children }) => (
  <span className="cp57-sel">
    <select aria-label={label} data-cp={probe} value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
    {I57.down}
  </span>
);

export const CompsTools67: React.FC<{
  tabs: { key: Tab67; label: string; n: number }[];
  tab: Tab67;
  onTab: (t: Tab67) => void;
  find: string;
  findRef: React.Ref<HTMLInputElement>;
  onFind: (q: string) => void;
  group: Group46;
  onGroup: (g: Group46) => void;
  sort: Sort46;
  onSort: (s: Sort46) => void;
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
    <div className="cp67-tl" data-cp="tools">
      <div className="cp67-tl-in">
        <div ref={listRef} className="cp67-tl-t" role="tablist" aria-label={TABS_LABEL67} data-cp="tabs" onKeyDown={onKey}>
          {p.tabs.map((t) => {
            const on = t.key === p.tab;
            return (
              <button key={t.key} type="button" role="tab" id={`cp67-tab-${t.key}`} aria-selected={on} aria-controls={LIBRARY_ID67}
                tabIndex={on ? 0 : -1} data-cp="tab" data-k={t.key} onClick={() => p.onTab(t.key)}>
                {t.label}<i data-cp="tab-n">{t.n}</i>
              </button>
            );
          })}
        </div>
        <div className="cp67-tl-r" data-cp="tools-r">
          <label className="cp57-fnd cp67-fnd">
            {I57.search}
            <input ref={p.findRef} type="text" placeholder={FIND_PLACEHOLDER67} aria-label={FIND_PLACEHOLDER67} autoComplete="off" data-cp="find"
              value={p.find} onChange={(e) => p.onFind(e.target.value)} />
          </label>
          <Select67 label="Grouped by" probe="group" value={p.group} onChange={(v) => p.onGroup(v as Group46)}>
            {GROUPS46.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
          </Select67>
          <Select67 label="Sorted by" probe="sort" value={p.sort} onChange={(v) => p.onSort(v as Sort46)}>
            {SORTS46.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </Select67>
        </div>
      </div>
    </div>
  );
};
