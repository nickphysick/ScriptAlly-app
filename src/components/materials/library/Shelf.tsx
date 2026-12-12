/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 (11 Dec; design-refs/materials-four-tabs-v1, the Materials tab's `layA`) — the shelf's parts,
 * shared by the four shelves:
 *   · `Shelf` — since Materials tabs v1 (12 Dec; the ref's `.shelf.tabd`), ONE TAB'S PANEL: no heading, count or fold
 *     (the tab carries the name and the count). It reports its count to the page's tab bar through `ShelfTabsContext`
 *     and draws its body only while its tab is selected: the line saying what the type is for (with anything the shelf
 *     adds beside it, such as Comparable titles' "How it works"), then the shelf's own cards. Every shelf stays mounted
 *     (a panel not selected is `hidden` and empty), so each keeps its own state and its add journey can open from any tab;
 *   · `ShelfGrid` and `ShelfCard` — the cards, in a grid that fills by 290px minimum (`.grid`, `.vr`); the selected card
 *     is navy. Materials fixes v2 (A4, design-refs/materials-four-tabs-v5): the shelf's add is no longer in its heading
 *     but the grid's last card, a dashed ghost card the height of its row (`ShelfGhost`); an empty shelf shows it alone.
 *     It opens the journey the heading's button opened, so MATERIALS_ALL_OPEN governs it exactly as before;
 *   · `ShelfOpen` — the open item, in place, full width beneath the grid, with its close button. What it holds is the
 *     page's own open view, built and unchanged.
 */
import React, { createContext, useContext, useEffect } from "react";
import { CLOSE, SHELF_ADD, SHELF_WHAT, shelfPanelId, shelfTabId, type ShelfKey } from "../../../lib/materialsLibrary";
import "./materialsLibrary.css";

/** What a shelf is handed by the page: its add journey's trigger, and whether the page is the one showing. */
export interface ShelfHost {
  /** bumped to open the shelf's add journey (the header's menu, `?new=`) */
  addSignal: number;
  /** a shelf that opens something by itself (a deep link, a save) asks for its tab */
  reveal: () => void;
  active: boolean;
}

/** The page's tab bar, as a shelf sees it: which tab is selected, and where to report the shelf's count. With no
 *  provider (a shelf drawn alone) the shelf shows. */
export const ShelfTabsContext = createContext<{ sel: ShelfKey; onCount: (k: ShelfKey, n: number | null) => void } | null>(null);

const sv = (d: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
/** the reference's icons (`I`) */
export const MI = {
  letters: sv(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 7 9-7" /></>),
  synopses: sv(<><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h7M9 16h5" /></>),
  comps: sv(<><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" /><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7.5h6" /></>),
  tv: sv(<><rect x="3" y="7" width="18" height="12" rx="2" /><path d="m8 3 4 4 4-4" /></>),
  supplementary: sv(<><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M12.5 11v6M9.5 14h6" /></>),
  pkg: sv(<><path d="M3 8 12 3l9 5v8l-9 5-9-5z" /><path d="m3 8 9 5 9-5M12 13v8" /></>),
  plus: sv(<path d="M12 5v14M5 12h14" />),
  x: sv(<path d="m6 6 12 12M18 6 6 18" />),
  check: sv(<path d="m5 12.5 4.5 4.5L19 7" />),
  clip: sv(<path d="M20 11.5 12 19a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7.5-7" />),
} as const;

export const Shelf: React.FC<{
  k: ShelfKey;
  /** null while loading */
  count: number | null;
  /** beside the line saying what the type is for (Comparable titles' "How it works") */
  headExtra?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ k, count, headExtra, children }) => {
  const tabs = useContext(ShelfTabsContext);
  const sel = tabs ? tabs.sel === k : true;
  const report = tabs?.onCount;
  useEffect(() => { report?.(k, count); }, [report, k, count]);
  return (
    <section className="msh-shelf" id={shelfPanelId(k)} role="tabpanel" aria-labelledby={shelfTabId(k)} hidden={!sel}
      data-msh="shelf" data-k={k} data-sel={sel ? "1" : "0"}>
      {sel ? (
        <div className="msh-body" data-msh="body">
          <div className="msh-what">
            <p className="msh-sh-p" data-msh="what">{SHELF_WHAT[k]}</p>
            {headExtra}
          </div>
          {children}
        </div>
      ) : null}
    </section>
  );
};

/** The ghost add card (A4): last in the grid, the row's height, a dashed edge, a plus in a circle, the shelf's add words. */
export const ShelfGhost: React.FC<{ k: ShelfKey; onAdd: () => void }> = ({ k, onAdd }) => (
  <button type="button" className="msh-ghost" data-msh="add" data-k={k} onClick={onAdd}>
    <span className="msh-ghost-c" aria-hidden="true">{MI.plus}</span>
    <span className="msh-ghost-l">{SHELF_ADD[k]}</span>
  </button>
);

/** The grid; `add` puts the ghost card last (null while loading, or where the shelf cannot add). */
export const ShelfGrid: React.FC<{ label: string; children?: React.ReactNode; add?: { k: ShelfKey; onAdd: () => void } | null }> = ({ label, children, add }) => (
  <div className="msh-grid" role="group" aria-label={label} data-msh="grid">
    {children}
    {add ? <ShelfGhost k={add.k} onAdd={add.onAdd} /> : null}
  </div>
);

export const ShelfCard: React.FC<{
  k: ShelfKey;
  id: string;
  icon: React.ReactNode;
  /** a comp's cover, drawn in place of the icon's disc */
  cover?: React.ReactNode;
  name: string;
  inUse?: boolean;
  sub: string;
  bar?: React.ReactNode;
  extra: string;
  selected: boolean;
  onSelect: () => void;
}> = ({ k, id, icon, cover, name, inUse, sub, bar, extra, selected, onSelect }) => (
  <button type="button" className="msh-vr" aria-pressed={selected} data-msh="card" data-k={k} data-id={id} onClick={onSelect}>
    {cover ?? <span className="msh-li" aria-hidden="true">{icon}</span>}
    <span className="msh-vr-n"><span data-msh="card-name">{name}</span>{inUse ? <span className="msh-use" data-msh="in-use">In use</span> : null}</span>
    <span className="msh-vr-s" data-msh="card-sub">{sub}</span>
    {bar}
    <span className="msh-vr-x" data-msh="card-extra">{extra}</span>
  </button>
);

/** the results bar on a letter card (`seg`): full, partial, waiting, closed — or the dashed rule when nothing has gone */
export const ShelfBar: React.FC<{ g: { full: number; partial: number; waiting: number; closed: number } }> = ({ g }) => {
  const t = g.full + g.partial + g.waiting + g.closed;
  if (!t) return <span className="msh-seg none" aria-hidden="true" data-msh="card-bar" data-n="0" />;
  return (
    <span className="msh-seg" aria-hidden="true" data-msh="card-bar" data-n={t}>
      {([["f", g.full], ["p", g.partial], ["q", g.waiting], ["c", g.closed]] as const).map(([c, n]) => (n ? <i key={c} className={c} style={{ flex: n }} /> : null))}
    </span>
  );
};

export const ShelfOpen: React.FC<{ k: ShelfKey; id: string; name: string; onClose: () => void; children: React.ReactNode }> = ({ k, id, name, onClose, children }) => (
  <div className="msh-open" data-msh="open" data-k={k} data-id={id}>
    <div className="msh-open-bar">
      <button type="button" className="msh-x" data-msh="close" aria-label={`${CLOSE} ${name}`} onClick={onClose}>{MI.x}<span>{CLOSE}</span></button>
    </div>
    {children}
  </div>
);

/** a quiet link at the shelf's foot (Retired letters) or in its heading (How it works) */
export const ShelfLink: React.FC<{ probe: string; expanded?: boolean; onClick: () => void; children: React.ReactNode }> = ({ probe, expanded, onClick, children }) => (
  <button type="button" className="msh-lnk" data-msh={probe} aria-expanded={expanded} onClick={onClick}>{children}</button>
);
