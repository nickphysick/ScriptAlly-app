/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v57, Phase 2 (design-refs/comps-v57/comparable-titles-v57.html: `tools()`, `layCards()`) — the
 * library, with NO CONTAINER ROUND IT: the toolbar on the page ("Find a comp", then Show, Group and Sort, all 40 high,
 * radius 10, white with a 1px edge), then each group's heading on the page in the typewriter face with its count, then
 * the grid of cards (at least 300 wide, 14 between, equal height in a row).
 *
 * ⚠️ THE THREE MENUS KEEP EVERY OPTION THEY HAD (lib/compsLibrary46: showOptions, GROUPS46, SORTS46). Grouping, sorting
 *    and filtering are that module's; nothing here decides.
 * ⚠️ THE MENUS ARE THE PAGE'S OWN SELECTS, as v32's and v46's were (no shared menu takes these options).
 */
import React from "react";
import { GROUPS46, SORTS46, showOptions, type Group46, type Group46Out, type Item46, type Show46, type Sort46 } from "../../../lib/compsLibrary46";
import { CompCard57 } from "./CompCard57";
import { I57 } from "./marks57";

export const FIND_PLACEHOLDER57 = "Find a comp";

const Select57: React.FC<{ label: string; probe: string; value: string; onChange: (v: string) => void; children: React.ReactNode }> = ({ label, probe, value, onChange, children }) => (
  <span className="cp57-sel">
    <select aria-label={label} data-cp={probe} value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
    {I57.down}
  </span>
);

/** v61: the dashed tile after the last card (the ref's `.cc.gho`) */
export const ADD_TILE61 = "Add a comp";

export const CompsLibrary57: React.FC<{
  items: readonly Item46[];
  groups: Group46Out[];
  /** how many the filter shows ("Showing x of y" when it is not all) */
  shownCount: number;
  show: Show46;
  group: Group46;
  sort: Sort46;
  find: string;
  findRef: React.Ref<HTMLInputElement>;
  onShow: (s: Show46) => void;
  onGroup: (g: Group46) => void;
  onSort: (s: Sort46) => void;
  onFind: (q: string) => void;
  onClear: () => void;
  onOpen: (key: string) => void;
  /** v61: the dashed "Add a comp" tile after the last card; `null` at the 100 ceiling (no tile) */
  onAdd: (() => void) | null;
}> = (p) => {
  const total = p.items.length;
  const lastGroup = p.groups.reduce((at, g, i) => (g.items.length ? i : at), -1);
  return (
    <section className="cp57-lib" aria-label="Your comparable titles" data-cp="library">
      <div className="cp57-bar" data-cp="toolbar">
        <label className="cp57-fnd">
          {I57.search}
          <input ref={p.findRef} type="text" placeholder={FIND_PLACEHOLDER57} aria-label={FIND_PLACEHOLDER57} autoComplete="off" data-cp="find"
            value={p.find} onChange={(e) => p.onFind(e.target.value)} />
        </label>
        <Select57 label="Show" probe="show" value={p.show} onChange={(v) => p.onShow(v as Show46)}>
          {showOptions(p.items).map((o) => <option key={o.key} value={o.key}>{`${o.label} ${o.n}`}</option>)}
        </Select57>
        <Select57 label="Grouped by" probe="group" value={p.group} onChange={(v) => p.onGroup(v as Group46)}>
          {GROUPS46.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
        </Select57>
        <Select57 label="Sorted by" probe="sort" value={p.sort} onChange={(v) => p.onSort(v as Sort46)}>
          {SORTS46.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </Select57>
        <span className="cp57-bar-c" data-cp="count" aria-live="polite">{p.shownCount === total ? "" : `Showing ${p.shownCount} of ${total}`}</span>
      </div>

      {p.shownCount === 0 ? (
        <p className="cp57-none" data-cp="no-match">Nothing matches. <button type="button" className="ql6-lnk" data-cp="clear" onClick={p.onClear}>Show all</button></p>
      ) : (
        <div className="cp57-groups" data-cp="groups">
          {p.groups.map((g, gi) => (
            <React.Fragment key={g.key}>
              {g.heading
                ? <h3 className="ql6-h cp57-gh" data-cp="group-head" data-group={g.key}>{g.heading}<span data-cp="group-n">{g.items.length}</span></h3>
                : <div className="cp57-gh0" />}
              <div className="cp57-grid" data-cp="tiles" data-group={g.key}>
                {g.items.map((i) => (
                  <CompCard57 key={i.row.key} row={i.row} m={i.m} current={i.current} hideCurrentPill={p.group === "used"} onOpen={() => p.onOpen(i.row.key)} />
                ))}
                {gi === lastGroup && p.onAdd ? (
                  <button type="button" className="cp61-gho" data-cp="add-tile" data-cx-key="add-tile" onClick={p.onAdd}>{I57.plus}<b>{ADD_TILE61}</b></button>
                ) : null}
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
    </section>
  );
};
