/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 (11 Dec; design-refs/materials-four-tabs-v1, the Materials tab `layA`; brief 2) — the Materials
 * page, `/materials/library`. The plain Materials header ("Materials", "Everything you send alongside {title}, by type",
 * "+ Add material" opening a short menu of the four add journeys), then — since Materials tabs v1 (12 Dec;
 * design-refs/materials-overview-v5, the Materials tab's `.mtab` and `layA`) — a tab bar of the four types (Query letters,
 * Comparable titles, Synopses, Supplementary materials; each its icon, its name and its count in a pill) and only the
 * selected type beneath it. The folding shelves, and the stored fold, are gone.
 *
 * Each shelf is its OLD PAGE in shelf mode (`shelf` prop): QueryLettersPage, ComparableTitlesPage and SynopsesPage draw
 * their own shelf — the count from their own derivation, their cards, their open view in place and their built journeys —
 * so nothing they write or compute is re-implemented here. Supplementary materials is new (SupplementaryShelf).
 *
 * ⚠️ THE SELECTED TAB IS THE HASH: `#letters`, `#comps`, `#synopses`, `#supplementary`; no hash is Query letters.
 *    Choosing a tab REPLACES the hash (Back leaves the page). `?new={shelf}` opens that type's tab and its add journey
 *    (the old Synopses page's `?new=1` arrives as `?new=synopses`, lib/materialsLibrary `libraryRedirectFor`); a shelf
 *    that opens something itself (a save, a deep link) asks for its tab through `reveal`.
 * ⚠️ A REAL TABLIST: tablist / tab / tabpanel, roving tabindex, Left / Right (wrapping) and Home / End move and select.
 * Every shelf stays mounted: a panel not selected is `hidden` and draws nothing, and reports its count to its tab
 * (Shelf `ShelfTabsContext`), so each count is still its old page's own derivation.
 * Desktop only: below 768px `/materials/*` is the phone's Materials tab (App.tsx).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useScriptAllyDb } from "../../../lib/db";
import { scopedManuscript } from "../../../lib/manuscriptSummary";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import {
  ADD_MATERIAL, ADD_MENU, DEFAULT_SHELF, HEADER_LINE, NEW_PARAM, PAGE_TITLE, SHELF_NAME, SHELVES, TABS_LABEL, isShelfKey, shelfOfHash,
  shelfPanelId, shelfTabId, shelfTabStep, type ShelfKey,
} from "../../../lib/materialsLibrary";
import { PlainPageHeader } from "../../shell/PlainPageHeader";
import { SlimFooter } from "../../shell/SlimFooter";
import { PK65_MARGINS } from "../../packages/v65/pk65Margins";
import { MATERIALS_GROUND, useGroundPort } from "../../shell/materialsGround";
import { QueryLettersPage } from "../../letters/QueryLettersPage";
import { ComparableTitlesPage } from "../../manuscripts/ComparableTitlesPage";
import { SynopsesPage } from "../../synopses/SynopsesPage";
import { SupplementaryShelf } from "./SupplementaryShelf";
import { MI, ShelfTabsContext, type ShelfHost } from "./Shelf";
import "./materialsLibrary.css";

const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";

export const MaterialsLibraryPage: React.FC<{
  active: boolean;
  onNavigate?: (tab: string, subPageName?: string, opts?: { manuscriptId?: string }) => void;
}> = ({ active, onNavigate }) => {
  const db = useScriptAllyDb();
  const { manuscripts, currentUser, collectionsReady } = db;
  const location = useLocation();
  const navigate = useNavigate();
  const stored = useMemo(() => { try { return localStorage.getItem(ACTIVE_MS_KEY); } catch { return null; } }, [location.key]);
  const ms = useMemo(() => scopedManuscript(manuscripts, stored), [manuscripts, stored]);

  /* ── the tabs: the selected one is the hash (no hash: Query letters); choosing one replaces the hash, so Back leaves
     the page ── */
  const [sel, setSel] = useState<ShelfKey>(() => shelfOfHash(location.hash) ?? DEFAULT_SHELF);
  const here = useRef(location);
  here.current = location;
  const reveal = useCallback((k: ShelfKey) => {
    setSel(k);
    const l = here.current;
    if (shelfOfHash(l.hash) !== k) navigate({ pathname: l.pathname, search: l.search, hash: `#${k}` }, { replace: true, state: l.state });
  }, [navigate]);
  const [counts, setCounts] = useState<Record<ShelfKey, number | null>>({ letters: null, comps: null, synopses: null, supplementary: null });
  const onCount = useCallback((k: ShelfKey, n: number | null) => setCounts((c) => (c[k] === n ? c : { ...c, [k]: n })), []);
  const tabsCtx = useMemo(() => ({ sel, onCount }), [sel, onCount]);
  const tabRefs = useRef<Partial<Record<ShelfKey, HTMLButtonElement | null>>>({});
  const onTabKey = (e: React.KeyboardEvent) => {
    const to = shelfTabStep(sel, e.key);
    if (!to) return;
    e.preventDefault();
    reveal(to);
    tabRefs.current[to]?.focus();
  };

  /* ── the add journeys: one counter per shelf ── */
  const [adds, setAdds] = useState<Record<ShelfKey, number>>({ letters: 0, comps: 0, synopses: 0, supplementary: 0 });
  const startAdd = useCallback((k: ShelfKey) => setAdds((a) => ({ ...a, [k]: a[k] + 1 })), []);

  /* ── arriving: a hash selects its tab at once (no hash: Query letters); `?new=` selects that type's tab and opens its
     add journey, held until the writer's data has arrived (the list can name another manuscript before the pinned one
     arrives, and the shelves clear a journey when the manuscript changes). A change of hash alone keeps the router's
     key, so the hash is read as well. */
  const rootRef = useRef<HTMLDivElement | null>(null);
  useGroundPort(rootRef);
  const [arrival, setArrival] = useState<{ k: ShelfKey | null; add: ShelfKey | null } | null>(null);
  useEffect(() => {
    if (!active) return;
    const k = shelfOfHash(location.hash);
    const q = new URLSearchParams(location.search);
    const nk = q.get(NEW_PARAM);
    const add = isShelfKey(nk) ? nk : null;
    setSel(k ?? add ?? DEFAULT_SHELF);
    /* merged, never replaced: taking `?new=` off the address re-runs this with the hash alone, and must not drop the
       journey still waiting for the data */
    if (k || add) setArrival((prev) => ({ k: k ?? prev?.k ?? null, add: add ?? prev?.add ?? null }));
    if (add) {
      q.delete(NEW_PARAM);
      const s = q.toString();
      /* the tab goes into the hash as the query comes off, so the address still names it */
      navigate({ pathname: location.pathname, search: s ? `?${s}` : "", hash: location.hash || `#${add}` }, { replace: true, state: location.state });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key, location.hash, active]);
  const userReady = !!currentUser;
  const msSettled = !stored || manuscripts.some((m) => m.id === stored);
  useEffect(() => {
    if (!arrival || !collectionsReady || !userReady || !msSettled) return;
    const { add } = arrival;
    setArrival(null);
    if (add) { reveal(add); startAdd(add); }
    /* the tab bar into view if the page was left scrolled past it (every workspace page stays mounted) */
    requestAnimationFrame(() => {
      rootRef.current?.querySelector<HTMLElement>('[data-msh="tabs"]')?.scrollIntoView({ block: "nearest", behavior: "auto" });
    });
  }, [arrival, collectionsReady, userReady, msSettled, reveal, startAdd]);

  /* ── "+ Add material": a short menu of the four add journeys ── */
  const [menu, setMenu] = useState(false);
  const addBtn = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  useEscapeLayer(menu && active, () => { setMenu(false); addBtn.current?.focus(); }, ESC_LEVEL.page);
  useEffect(() => {
    if (!menu) return undefined;
    const off = (e: PointerEvent) => { const t = e.target as Node; if (!menuRef.current?.contains(t) && !addBtn.current?.contains(t)) setMenu(false); };
    document.addEventListener("pointerdown", off);
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    return () => document.removeEventListener("pointerdown", off);
  }, [menu]);
  const onMenuKey = (e: React.KeyboardEvent) => {
    const items = [...(menuRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
  };
  const pick = (k: ShelfKey) => { setMenu(false); reveal(k); startAdd(k); };

  const host = (k: ShelfKey): ShelfHost => ({ addSignal: adds[k], reveal: () => reveal(k), active });
  const loading = !collectionsReady;

  return (
    <div ref={rootRef} className={`msh ql5p ql5s ql6p ql7p ${PK65_MARGINS} ${MATERIALS_GROUND}`} data-msh="page">
      {/* Materials fixes v2 (A1): the plain header shared with Manuscript, at Submission packages' size; the button keeps
          its menu of the four add journeys */}
      <PlainPageHeader title={PAGE_TITLE} line={HEADER_LINE} attrs={{ "data-msh": "header" }}
        button={loading ? null : {
          label: ADD_MATERIAL, onClick: () => setMenu((v) => !v), buttonRef: addBtn,
          attrs: { "data-msh": "add-material", "aria-haspopup": "menu", "aria-expanded": menu },
        }}
        under={menu ? (
          <div ref={menuRef} className="msh-pick" role="menu" aria-label="Add material" data-msh="add-menu" onKeyDown={onMenuKey}>
            {SHELVES.map((k) => (
              <button key={k} type="button" role="menuitem" data-msh="add-item" data-k={k} onClick={() => pick(k)}>{MI[k]}<b>{ADD_MENU[k]}</b></button>
            ))}
          </div>
        ) : null} />
      {/* Materials tabs v1: the ref's `.mtab` — each type's icon, name and count; the selected one ink, a 3px navy rule
          under it and a navy pill. Too narrow for the four, the bar scrolls sideways within itself. */}
      <div className="msh-tabs" role="tablist" aria-label={TABS_LABEL} data-msh="tabs" onKeyDown={onTabKey}>
        {SHELVES.map((k) => (
          <button key={k} ref={(el) => { tabRefs.current[k] = el; }} type="button" role="tab" id={shelfTabId(k)} aria-controls={shelfPanelId(k)}
            aria-selected={sel === k} tabIndex={sel === k ? 0 : -1} data-msh="tab" data-k={k} onClick={() => reveal(k)}>
            {MI[k]}<span className="msh-tab-n">{SHELF_NAME[k]}</span>
            {counts[k] === null ? null : <b data-msh="tab-count">{counts[k]}</b>}
          </button>
        ))}
      </div>
      <ShelfTabsContext.Provider value={tabsCtx}>
        <QueryLettersPage active={active} shelf={host("letters")} />
        <ComparableTitlesPage onNavigate={onNavigate} shelf={host("comps")} />
        <SynopsesPage active={active} shelf={host("synopses")} />
        <SupplementaryShelf shelf={host("supplementary")} />
      </ShelfTabsContext.Provider>
      {/* Materials margins v1: the slim footer every Materials page shows, last in the page's column (AppFooter until then) */}
      <SlimFooter onNavigate={(t, sub) => onNavigate?.(t, sub)} />
    </div>
  );
};
