/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v57, Phase 2 (design-refs/comps-v57/comparable-titles-v57.html: `tools()`, `layCards()`) — the
 * library, with NO CONTAINER ROUND IT: the toolbar on the page ("Find a comp", then Show, Group and Sort, all 40 high,
 * radius 10, white with a 1px edge), then each group's heading on the page in the typewriter face with its count, then
 * the grid of cards (at least 300 wide, 14 between, equal height in a row).
 *
 * ⚠️ Grouping, sorting and filtering are lib/compsLibrary46's; nothing here decides.
 *
 * v67: the toolbar left this section for the tools row (comps67/CompsTools67: the Show menu became tabs; Find, Group and
 * Sort moved with their options unchanged). This is the groups and cards only, the tabs' panel.
 *
 * v69: inside the workspace card's pale pane. Group headings serif 600 15 with the count at 13 muted (18 above, 10 below,
 * 4 above the first); the grid minmax(268px, 1fr), 8 apart; nothing found says "No comps match that."; the dashed tile
 * ends the last group only on the All tab with an empty search, never at the ceiling (the page passes `onAdd` or null).
 */
import React from "react";
import { type Group46, type Group46Out } from "../../../lib/compsLibrary46";
import { CompCard57 } from "./CompCard57";
import { I57 } from "./marks57";
import { LIBRARY_ID67, NO_MATCH69 } from "../comps67/compsCopy67";
import type { PanelResults57 } from "./CompPanel57";

/** v61: the dashed tile after the last card (the ref's `.cc.gho`) */
export const ADD_TILE61 = "Add a comp";

const EMPTY69: PanelResults57 = { sent: 0, more: 0, groups: { full: 0, partial: 0, waiting: 0, closed: 0 }, rows: [], letters: 0 };

export const CompsLibrary57: React.FC<{
  groups: Group46Out[];
  /** how many the tab and the search show */
  shownCount: number;
  group: Group46;
  /** the tab the panel belongs to (its `aria-labelledby`) */
  tabId: string;
  /** v69: each comp's results (compResults69), by row key */
  results: Map<string, PanelResults57>;
  onOpen: (key: string) => void;
  /** v61: the dashed "Add a comp" tile after the last card; `null` at the 100 ceiling (no tile) */
  onAdd: (() => void) | null;
}> = (p) => {
  const lastGroup = p.groups.reduce((at, g, i) => (g.items.length ? i : at), -1);
  return (
    <section className="cp57-lib" id={LIBRARY_ID67} role="tabpanel" aria-labelledby={p.tabId} data-cp="library">

      {p.shownCount === 0 ? (
        <p className="cp69-none" data-cp="no-match">{NO_MATCH69}</p>
      ) : (
        <div className="cp57-groups" data-cp="groups">
          {p.groups.map((g, gi) => (
            <React.Fragment key={g.key}>
              {g.heading
                ? <h3 className="cp69-g" data-cp="group-head" data-group={g.key}>{g.heading}<span data-cp="group-n">{g.items.length}</span></h3>
                : null}
              <div className="cp69-grid" data-cp="tiles" data-group={g.key}>
                {g.items.map((i) => (
                  <CompCard57 key={i.row.key} row={i.row} m={i.m} current={i.current} hideCurrentPill={p.group === "used"}
                    results={p.results.get(i.row.key) ?? EMPTY69} onOpen={() => p.onOpen(i.row.key)} />
                ))}
                {gi === lastGroup && p.onAdd ? (
                  <button type="button" className="cp69-kc cp69-gho" data-cp="add-tile" data-cx-key="add-tile" onClick={p.onAdd}>{I57.plus}<b>{ADD_TILE61}</b></button>
                ) : null}
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
    </section>
  );
};
