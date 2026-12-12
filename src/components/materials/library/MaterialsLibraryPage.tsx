/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 (11 Dec; design-refs/materials-four-tabs-v1, the Materials tab `layA`; brief 2) — the Materials
 * page, `/materials/library`. The plain Materials header ("Materials", "Everything you send alongside {title}, by type",
 * "+ Add material" opening a short menu of the four add journeys), then four shelves that fold, in this order: Query
 * letters, Comparable titles, Synopses, Supplementary materials.
 *
 * Each shelf is its OLD PAGE in shelf mode (`shelf` prop): QueryLettersPage, ComparableTitlesPage and SynopsesPage draw
 * their own shelf — the count from their own derivation, their cards, their open view in place and their built journeys —
 * so nothing they write or compute is re-implemented here. Supplementary materials is new (SupplementaryShelf).
 *
 * Folding is remembered per writer (todoPrefs.materials.shut). Arriving at `#letters`, `#comps`, `#synopses` or
 * `#supplementary` opens that shelf and scrolls to it; `?new={shelf}` opens that shelf's add journey (the old Synopses
 * page's `?new=1` arrives as `?new=synopses`, lib/materialsLibrary `libraryRedirectFor`).
 * Desktop only: below 768px `/materials/*` is the phone's Materials tab (App.tsx).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useScriptAllyDb } from "../../../lib/db";
import { scopedManuscript } from "../../../lib/manuscriptSummary";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import {
  ADD_MATERIAL, ADD_MENU, HEADER_LINE, NEW_PARAM, PAGE_TITLE, SHELVES, isShelfKey, shelfOfHash, shutShelvesOf, shutWrite, type ShelfKey,
} from "../../../lib/materialsLibrary";
import { PlainPageHeader } from "../../shell/PlainPageHeader";
import { SlimFooter } from "../../shell/SlimFooter";
import { PK65_MARGINS } from "../../packages/v65/pk65Margins";
import { MATERIALS_GROUND, useGroundPort } from "../../shell/materialsGround";
import { QueryLettersPage } from "../../letters/QueryLettersPage";
import { ComparableTitlesPage } from "../../manuscripts/ComparableTitlesPage";
import { SynopsesPage } from "../../synopses/SynopsesPage";
import { SupplementaryShelf } from "./SupplementaryShelf";
import { MI, type ShelfHost } from "./Shelf";
import "./materialsLibrary.css";

const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";

export const MaterialsLibraryPage: React.FC<{
  active: boolean;
  onNavigate?: (tab: string, subPageName?: string, opts?: { manuscriptId?: string }) => void;
}> = ({ active, onNavigate }) => {
  const db = useScriptAllyDb();
  const { manuscripts, currentUser, updateUserPaths, collectionsReady } = db;
  const location = useLocation();
  const navigate = useNavigate();
  const stored = useMemo(() => { try { return localStorage.getItem(ACTIVE_MS_KEY); } catch { return null; } }, [location.key]);
  const ms = useMemo(() => scopedManuscript(manuscripts, stored), [manuscripts, stored]);

  /* ── folding, per writer: the stored list, mirrored locally so a click answers at once ── */
  const storedShut = shutShelvesOf(currentUser);
  const storedKey = [...storedShut].join(",");
  const [shut, setShut] = useState<ReadonlySet<ShelfKey>>(() => storedShut);
  useEffect(() => { setShut(shutShelvesOf(currentUser)); }, [storedKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const writeShut = useCallback((next: ReadonlySet<ShelfKey>) => {
    setShut(next);
    void updateUserPaths(shutWrite(next)).catch(() => { /* the fold still answers on this device for this visit */ });
  }, [updateUserPaths]);
  const toggle = (k: ShelfKey) => { const n = new Set(shut); if (n.has(k)) n.delete(k); else n.add(k); writeShut(n); };
  const reveal = useCallback((k: ShelfKey) => {
    setShut((cur) => {
      if (!cur.has(k)) return cur;
      const n = new Set(cur); n.delete(k);
      void updateUserPaths(shutWrite(n)).catch(() => {});
      return n;
    });
  }, [updateUserPaths]);

  /* ── the add journeys: one counter per shelf ── */
  const [adds, setAdds] = useState<Record<ShelfKey, number>>({ letters: 0, comps: 0, synopses: 0, supplementary: 0 });
  const startAdd = useCallback((k: ShelfKey) => setAdds((a) => ({ ...a, [k]: a[k] + 1 })), []);

  /* ── arriving: a hash opens its shelf and scrolls to it; `?new=` opens that shelf's add journey ──
     Held until the writer's data and stored folding have arrived: on a fresh load the stored list lands after the
     address is read, and would shut the shelf again; the shelves' heights land with the data, and would move it; and
     the list can name another manuscript before the pinned one arrives (the shelves clear a journey when the
     manuscript changes). A change of hash alone keeps the router's key, so the hash is read as well. */
  const rootRef = useRef<HTMLDivElement | null>(null);
  useGroundPort(rootRef);
  const [arrival, setArrival] = useState<{ k: ShelfKey | null; add: ShelfKey | null } | null>(null);
  useEffect(() => {
    if (!active) return;
    const k = shelfOfHash(location.hash);
    const q = new URLSearchParams(location.search);
    const nk = q.get(NEW_PARAM);
    const add = isShelfKey(nk) ? nk : null;
    /* merged, never replaced: taking `?new=` off the address re-runs this with the hash alone, and must not drop the
       journey still waiting for the data */
    if (k || add) setArrival((prev) => ({ k: k ?? prev?.k ?? null, add: add ?? prev?.add ?? null }));
    if (add) {
      q.delete(NEW_PARAM);
      const s = q.toString();
      navigate({ pathname: location.pathname, search: s ? `?${s}` : "", hash: location.hash }, { replace: true, state: location.state });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key, location.hash, active]);
  const userReady = !!currentUser;
  const msSettled = !stored || manuscripts.some((m) => m.id === stored);
  useEffect(() => {
    if (!arrival || !collectionsReady || !userReady || !msSettled) return;
    const { k, add } = arrival;
    setArrival(null);
    if (k) reveal(k);
    if (add) { reveal(add); startAdd(add); }
    const to = k ?? add;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      rootRef.current?.querySelector<HTMLElement>(`[data-msh="shelf"][data-k="${to}"]`)?.scrollIntoView({ block: "start", behavior: "auto" });
    }));
  }, [arrival, collectionsReady, userReady, msSettled, storedKey, reveal, startAdd]);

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

  const host = (k: ShelfKey): ShelfHost => ({ open: !shut.has(k), onToggle: () => toggle(k), addSignal: adds[k], reveal: () => reveal(k), active });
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
      <QueryLettersPage active={active} shelf={host("letters")} />
      <ComparableTitlesPage onNavigate={onNavigate} shelf={host("comps")} />
      <SynopsesPage active={active} shelf={host("synopses")} />
      <SupplementaryShelf shelf={host("supplementary")} />
      {/* Materials margins v1: the slim footer every Materials page shows, last in the page's column (AppFooter until then) */}
      <SlimFooter onNavigate={(t, sub) => onNavigate?.(t, sub)} />
    </div>
  );
};
