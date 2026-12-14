/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do list v55 (design-refs/todo-list-v55/todo-tray-head-v2.html) — THE TRAY'S HEAD IS ONE LINE (D1): the tabs
 * "To do {n}", "Snoozed" and "Done" on the left, three icon buttons on the right (search, filter and group, collapse).
 * v54's segmented tabs, the breakdown bar under them, the search box and the separate filter and group buttons are gone:
 * the page header's ring and "What needs doing" legend already give the breakdown.
 *
 * Search (D2) turns the line into one field; the group menu (D3; To-do denser list v1: the Group icon) hangs under its icon; a filter on shows a
 * rust dot on that icon and a line under the head (D4, drawn by the workspace). Nothing here holds state of its own
 * except where focus goes: the workspace owns the tab, the query, the filters, the grouping and the collapse.
 */
import React, { useEffect, useRef } from "react";
import { type WsGrouping } from "../../../lib/todoWs";
import { TRAY_GROUP_HINT } from "../../../lib/todoTrayHead55";

const SVG_SEARCH = <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></svg>;
export const SVG_COLLAPSE = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6l-6 6 6 6M19 6l-6 6 6 6" /></svg>;
export const SVG_EXPAND = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6l6 6-6 6M5 6l6 6-6 6" /></svg>;

export type TrayTab = "todo" | "snoozed" | "done";

export function WsTrayHead55(p: {
  tab: TrayTab; onTab: (t: TrayTab) => void; /** null while the tasks load (To-do load v1): the tab shows no count */ todo: number | null;
  /** Tasks overview v1 · Part C: the Done tab's count (the Done tab's rows); null while the tasks load */
  done: number | null;
  searching: boolean; q: string; onQ: (q: string) => void; onOpenSearch: () => void; onCloseSearch: () => void;
  /** To-do holding state v1.1: absent while nothing is open (the list is unfolded and there is nothing to make room for) */
  onCollapse?: () => void;
  /** To-do denser list v1: the Group icon (WsGroupIcon), between search and the fold arrow; To do tab only */
  group?: React.ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (p.searching) input.current?.focus(); }, [p.searching]);
  return (
    <div className="tws55-head" data-tws55="head" data-search={p.searching ? "" : undefined}>
      {p.searching ? (
        <label className="tws55-sfield" data-tws55="search">
          {SVG_SEARCH}
          <input ref={input} value={p.q} placeholder="Search tasks, agents or agencies" aria-label="Search tasks, agents or agencies"
            onChange={(e) => p.onQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); p.onCloseSearch(); } }} />
          <button type="button" data-tws55="search-close" aria-label="Close search" title="Close search" onClick={(e) => { e.preventDefault(); p.onCloseSearch(); }}>✕</button>
        </label>
      ) : (
        <>
          <div className="tws55-tabs" role="group" aria-label="Show">
            <button type="button" className="tws55-tab" data-tws55-tab="todo" aria-pressed={p.tab === "todo"} onClick={() => p.onTab("todo")}>
              To do{p.todo === null ? null : <sup data-tws="todo-count">{p.todo}</sup>}
            </button>
            <button type="button" className="tws55-tab" data-tws55-tab="snoozed" aria-pressed={p.tab === "snoozed"} onClick={() => p.onTab("snoozed")}>Snoozed</button>
            <button type="button" className="tws55-tab" data-tws55-tab="done" aria-pressed={p.tab === "done"} onClick={() => p.onTab("done")}>
              Done{p.done === null ? null : <sup data-tws="done-count">{p.done}</sup>}
            </button>
          </div>
          <span className="tws55-icons">
            <button type="button" className="tws55-ic" data-tws55="search-btn" aria-label="Search (/)" title="Search (/)" onClick={p.onOpenSearch}>{SVG_SEARCH}</button>
            {p.group}
            {p.onCollapse ? <button type="button" className="tws55-ic" data-tws="collapse" aria-label="Collapse the list" title="Collapse the list" onClick={p.onCollapse}>{SVG_COLLAPSE}</button> : null}
          </span>
        </>
      )}
    </div>
  );
}

/**
 * To-do denser list v1 (design-refs/todo-denser-list-v1) — GROUP IS AN ICON IN THE TABS ROW, after search and before the
 * fold arrow, the search icon's size and style (two stacked rounded bars: the app had no grouping icon). It replaces Tasks
 * overview v1's "Group: {current}" row under the tabs. It opens the built Group by menu, unchanged, hung under the icon;
 * its name and tooltip say the current choice ("Group: Category").
 */
const SVG_GROUP = <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="4" rx="1.3" /><rect x="2.5" y="9.5" width="11" height="4" rx="1.3" /></svg>;
export function WsGroupIcon(p: {
  open: boolean; onOpen: (open: boolean) => void;
  grouping: WsGrouping; onGroup: (g: WsGrouping) => void; groupings: readonly { id: WsGrouping; label: string }[];
  /** the Group button, which the tags panel opens from */
  btnRef?: React.Ref<HTMLButtonElement>;
  /** the menu's foot: tag management's only way in */
  extra?: React.ReactNode;
}) {
  const wrap = useRef<HTMLSpanElement>(null);
  /* the menu closes on a click outside it (and outside its own button, which toggles it) */
  useEffect(() => {
    if (!p.open) return;
    const on = (e: PointerEvent) => {
      const w = wrap.current;
      if (w && !w.contains(e.target as Node)) p.onOpen(false);
    };
    document.addEventListener("pointerdown", on, true);
    return () => document.removeEventListener("pointerdown", on, true);
  }, [p.open, p.onOpen]);
  const name = `Group: ${p.groupings.find((g) => g.id === p.grouping)?.label ?? ""}`;
  return (
    <span className="tws-gic" ref={wrap}>
      <button type="button" ref={p.btnRef} className="tws55-ic" data-tws="group-ic" aria-label={name} title={name} aria-haspopup="dialog"
        aria-expanded={p.open} data-open={p.open ? "" : undefined} onClick={() => p.onOpen(!p.open)}>{SVG_GROUP}</button>
      {p.open ? (
        <div className="tws55-menu" data-tws55="menu" role="dialog" aria-label="Group by">
          <h4>Group by</h4>
          <div role="radiogroup" aria-label="Group by">
            {p.groupings.map((g) => (
              <button key={g.id} type="button" className="tws55-opt" data-tws55-group={g.id} role="radio" aria-checked={p.grouping === g.id} onClick={() => p.onGroup(g.id)}>
                <i aria-hidden="true" /><span>{g.label}<small>{TRAY_GROUP_HINT[g.id]}</small></span>
              </button>
            ))}
          </div>
          {p.extra ? <><hr />{p.extra}</> : null}
        </div>
      ) : null}
    </span>
  );
}
