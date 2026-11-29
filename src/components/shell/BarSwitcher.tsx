/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The manuscript switcher, in the bar — v2 (ref design-refs/shell/manuscript-switcher-v2.html; the
 * tile, the menu, the keys and the switch feedback are normative, the books and the page body are
 * not).
 *
 * ⚠️ IT SWITCHES EXACTLY AS BEFORE — the caller's `onPick` writes the shared
 * `scriptally_active_manuscript_id` key and re-opens the route. What this adds is the feedback: a
 * "Now showing {title}" toast through the app's own toast, and the active stage page's existing
 * entrance replayed (`STAGE_REPLAY_EVENT`, which `StagePage` answers). Picking the book that is
 * already active only closes the menu.
 *
 * ⚠️ EVERY FACT IS AN EXISTING DERIVATION, NEVER A NEW ONE: the status is the `ManuscriptStatus` value
 * (the app's own label for it — the edit form's select renders the same strings), "with you" is
 * `isWithYou` over the book's live queries (the Query Centre's definition; live = not
 * `isClosedStatus`), the shelved group is `isShelvedPresentation`, and "Querying since" is
 * `queryingSince` (the Manuscripts page's). Only the parts the record has are stated — never "0 words".
 *
 * ⚠️ DISMISSAL IS A `pointerdown` CAPTURE AT THE DOCUMENT plus Escape (which returns focus to the tile)
 * and Tab (which does not trap). `M` opens the menu from anywhere except an editable field or an open
 * modal; its key comes from the shortcuts registry, like every other binding's.
 */
import { menuRows } from "../../lib/menuKeys";
import "./shellMenus.css";
import "./manuscriptTile.css";
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Manuscript, Query } from "../../types";
import { isWithYou } from "../../lib/qcSummary";
import { isClosedStatus } from "../../lib/qcStages";
import { isShelvedPresentation } from "../../lib/manuscriptPage";
import { switcherStanding } from "../../lib/manuscriptStanding";
import { queryingSince } from "../../lib/manuscriptSummary";
import { dayMonth } from "../../lib/dates";
import { SHORTCUTS, matchesShortcut, shortcutBlocked, shortcutLabel } from "../../lib/shortcuts";
import { useOptionalToast } from "../toast/ToastProvider";
import { railTile } from "../../lib/railTile";

/** `StagePage` listens for this and replays its entrance — the existing animation, not a new one. */
export const STAGE_REPLAY_EVENT = "sa:stage-replay";

/** `Thriller · 50,000 words` — only the parts the record has (never "0 words"). */
export function switcherMeta(ms: { genre?: string; wordCount?: number }): string {
  const bits: string[] = [];
  if (ms.genre) bits.push(ms.genre);
  if (ms.wordCount) bits.push(`${ms.wordCount.toLocaleString("en-GB")} words`);
  return bits.join(" · ");
}

/**
 * ⚠️ ADDING A SECOND MANUSCRIPT IS SWITCHED OFF IN THE BETA. The rail tile's hover panel (sidebar layout v1) reads this
 * and ends with "Add a manuscript · coming soon" while it is true. The menu's "Add a manuscript" row is the same
 * condition but is drawn disabled and tagged SOON unconditionally today: switching adding on means flipping this
 * AND enabling that row, in one change.
 */
export const ADD_MANUSCRIPT_SOON = true;

/** The tile's second line: where the book stands — `lib/manuscriptStanding`, shared with the dashboard's eyebrow. */
export { switcherStanding } from "../../lib/manuscriptStanding";

/** The menu row's facts: "Querying since 5 Dec · 26 queries", "3 queries", or "No queries yet". */
export function switcherFacts(msQueries: readonly Pick<Query, "dateSent">[]): string {
  const n = msQueries.length;
  if (n === 0) return "No queries yet";
  const count = `${n} ${n === 1 ? "query" : "queries"}`;
  const since = queryingSince(msQueries);
  return since ? `Querying since ${dayMonth(since)} · ${count}` : count;
}

/**
 * The manuscript's tile (sidebar layout v1, the "With a label" pick): a cream title-page tile with the book's initials
 * and a 1px rule near its foot — 30px on the rail, 36px in the full sidebar. Initials always: an uploaded cover is not
 * drawn here. The initials are `railTile`'s (articles skipped, two words); a title with none shows its first letter.
 */
export function tileInitials(title: string | null | undefined): string {
  const t = railTile(title);
  if (t.kind === "initials") return t.text;
  return (title ?? "").trim().charAt(0).toUpperCase();
}
export const MsTile: React.FC<{ title: string | null; size: "rail" | "side"; add?: boolean }> = ({ title, size, add = false }) => (
  <span className={`sbl-mstile sbl-mstile--${size}${add ? " sbl-mstile--add" : ""}`} data-ms="tile" aria-hidden="true">
    <span className="sbl-mstile-t">{add ? "+" : tileInitials(title)}</span>
  </span>
);

/** The rail tile's hover panel: opens this long after the pointer arrives, closes this long after it leaves both. */
export const MS_PANEL_OPEN_MS = 80;
export const MS_PANEL_CLOSE_MS = 220;
/** The panel's left edge from the rail's right edge, and how far its foot sits below the slot's foot. */
export const MS_PANEL_GAP = 4;
export const MS_PANEL_DROP = 6;

/**
 * The title-page cover (ink shell v1): a typed title page with a terracotta paperclip, drawn entirely in
 * CSS — no art asset. It is what a manuscript without `coverUrl` shows in the sidebar's selector.
 */
export const TitlePageCover: React.FC<{ size: "tile" | "row" }> = ({ size }) => (
  <span className={`ws-ms-cov ws-ms-cov--${size} ws-tp`} data-cover="title-page" aria-hidden="true">
    <i className="ws-tp-t1" /><i className="ws-tp-t2" /><i className="ws-tp-by" /><i className="ws-tp-clip" />
  </span>
);

/** The book: `coverUrl` when set; otherwise the title-page cover in the sidebar, and a tile in the
 *  manuscript's object colour (`--o-ms`) anywhere else. */
const Cover: React.FC<{ ms: Manuscript; size: "tile" | "row"; titlePage?: boolean }> = ({ ms, size, titlePage }) =>
  ms.coverUrl ? (
    <img className={`ws-ms-cov ws-ms-cov--${size} ws-ms-cov--img`} data-cover="img" src={ms.coverUrl} alt="" aria-hidden="true" />
  ) : titlePage ? (
    <TitlePageCover size={size} />
  ) : (
    <span className={`ws-ms-cov ws-ms-cov--${size}`} data-cover="tile" aria-hidden="true" />
  );

const Tick: React.FC = () => (
  <span className="ws-ms-ck" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  </span>
);

export interface BarSwitcherProps {
  manuscripts: Manuscript[];
  queries: Query[];
  activeId: string | null;
  onPick: (id: string) => void;
  onAdd: () => void;
  /** "Open this manuscript" — the active book's own page, through the existing route and view param. */
  onOpenActive: () => void;
  /**
   * ⚠️ INK SHELL v1 MOVES THE SWITCHER TO THE SIDEBAR (`"side"`). The behaviour is unchanged — the menu,
   * the M key, the shelved group, "Now showing…". What changes is the skin, the title-page cover, and
   * that the menu is PORTALLED: the sidebar clips (`overflow: hidden`), so a menu inside it would be cut
   * off at the panel's edge. Default `"bar"` keeps any other mount as it was.
   */
  placement?: "bar" | "side" | "rail";
  /** The sidebar is collapsed: the tile shows its cover only, and the menu opens to its right. */
  collapsed?: boolean;
}

export const BarSwitcher: React.FC<BarSwitcherProps> = ({ manuscripts, queries = [], activeId, onPick, onAdd, onOpenActive, placement = "bar", collapsed = false }) => {
  /* the rail's tile is the side switcher's menu and data with its own button (sidebar layout v1) */
  const rail = placement === "rail";
  const side = placement === "side" || rail;
  const active = manuscripts.find((m) => m.id === activeId) ?? null;
  /* ⚠️ SIDEBAR LAYOUT v1: THE RAIL TILE OPENS THE MENU, as the full sidebar's selector always did — with one manuscript
     too. (The spine it replaces was a door to the book's page when there was only one.) */
  const [open, setOpen] = useState(false);
  /* the portalled menu's place — measured from the tile when it opens, and on resize */
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  /* the empty spine's own ref: `btnRef` is what M looks for, and with no book there is no menu for M to open */
  const emptyRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const notify = useOptionalToast();
  /* ⚠️ BELOW `open`: it reads `open` during render (TDZ, CLAUDE.md) */
  /* ══ THE RAIL TILE'S HOVER PANEL (sidebar layout v1): the rail's page panels' look (RailMenu), opening UPWARDS from the
     tile — the book's title, its status line, a hairline, "Add a manuscript · coming soon". It opens 80ms after the
     pointer arrives (or on keyboard focus) and closes 220ms after the pointer has left both the tile and the panel; a
     bridge on the panel covers the 4px gap. It is hidden whenever the menu is open, and on Escape. Nothing in it is
     focusable: the tile's click (the menu) is the way in. */
  const [peek, setPeek] = useState(false);
  const peekTimer = useRef<number | undefined>(undefined);
  const panelRef = useRef<HTMLDivElement>(null);
  const [peekAt, setPeekAt] = useState<{ left: number; top: number } | null>(null);
  const clearPeek = () => { if (peekTimer.current !== undefined) { window.clearTimeout(peekTimer.current); peekTimer.current = undefined; } };
  const peekIn = () => { if (!rail) return; clearPeek(); peekTimer.current = window.setTimeout(() => setPeek(true), MS_PANEL_OPEN_MS); };
  const peekOut = () => { clearPeek(); peekTimer.current = window.setTimeout(() => setPeek(false), MS_PANEL_CLOSE_MS); };
  const peekNow = (v: boolean) => { clearPeek(); setPeek(v); };
  useEffect(() => () => clearPeek(), []);
  const showPeek = rail && peek && !open;
  useEffect(() => {
    if (!showPeek) return undefined;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") peekNow(false); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [showPeek]);
  useLayoutEffect(() => {
    if (!showPeek) return undefined;
    const place = () => {
      const slot = rootRef.current?.closest<HTMLElement>("[data-sbl='ms']") ?? rootRef.current;
      const railBox = rootRef.current?.closest<HTMLElement>(".wsr")?.getBoundingClientRect();
      const r = slot?.getBoundingClientRect();
      const h = panelRef.current?.offsetHeight ?? 0;
      if (!r) return;
      /* upwards: its foot 6px below the slot's foot (the page panels' top sits 6px above their item), inside the window */
      const top = Math.max(8, Math.min(r.bottom + MS_PANEL_DROP - h, window.innerHeight - 8 - h));
      setPeekAt({ left: (railBox?.right ?? r.right) + MS_PANEL_GAP, top });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [showPeek]);
  const peekProps = {
    onPointerEnter: peekIn,
    onPointerLeave: peekOut,
    onFocus: (e: React.FocusEvent<HTMLElement>) => { if (e.currentTarget.matches(":focus-visible")) peekNow(true); },
    onBlur: () => peekNow(false),
  };

  /* rows a person can choose — Add a manuscript (SOON) is never an arrow-key stop */
  const items = () => menuRows(menuRef.current);
  const openMenu = useCallback(() => setOpen(true), []);
  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) btnRef.current?.focus({ preventScroll: true });
  }, []);

  /* focus lands on the active book when the menu opens */
  useEffect(() => {
    if (!open) return;
    const t = menuRef.current?.querySelector<HTMLElement>('[aria-checked="true"]') ?? items()[0];
    t?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current?.contains(e.target as Node) || menuRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open]);

  useLayoutEffect(() => {
    if (!side || !open) return undefined;
    const place = () => {
      const r = btnRef.current?.getBoundingClientRect();
      if (!r) return;
      /* manuscript spine v1: on the rail the menu stands on the spine's foot and grows upwards, 10px right
         of the spine's button, and never closer than 8px to the window's top */
      if (rail) {
        const h = menuRef.current?.offsetHeight ?? 0;
        setAt({ left: r.right + 10, top: Math.max(8, r.bottom - h) });
        return;
      }
      /* sidebar layout v1: the row sits in the foot, so the menu opens UPWARDS from it, inside the window */
      const h = menuRef.current?.offsetHeight ?? 0;
      setAt(collapsed ? { left: r.right + 10, top: r.top } : { left: r.left, top: Math.max(8, r.top - 8 - h) });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [side, open, collapsed, rail]);

  /* the state flips between expanded and collapsed: whatever was open belongs to the other shape */
  useEffect(() => { setOpen(false); }, [collapsed]);

  /* M, from anywhere — except in an editable field or with a modal open (the registry's guard) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (open || !matchesShortcut(SHORTCUTS.switchManuscript, e) || shortcutBlocked(e)) return;
      if (!btnRef.current || btnRef.current.getBoundingClientRect().width === 0) return;
      /* ⚠️ both sidebar layers stay mounted (sidebar rail v1): the hidden one is `inert`, and has a box */
      if (btnRef.current.closest("[inert]")) return;
      e.preventDefault();
      openMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, openMenu]);

  const onBtnKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") { e.preventDefault(); openMenu(); }
  };
  /* the spine, with two or more books: ArrowUp opens it too, since the menu grows upwards from it */
  const onSpineKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowUp") { e.preventDefault(); openMenu(); return; }
    onBtnKey(e);
  };
  const onMenuKey = (e: React.KeyboardEvent) => {
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    const go = (k: number) => { e.preventDefault(); list[(k + list.length) % list.length]?.focus(); };
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(list.length - 1);
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === "Tab") close(false);
  };

  /* the rail tile's hover panel — portalled, as the menu is: the rail clips */
  const peekPanel = (title: string, st: { status: string | null; withYou: number | null } | null) => {
    if (!rail || typeof document === "undefined") return null;
    return createPortal(
      <div
        ref={panelRef}
        className={`rmenu rmenu--ms${showPeek ? " is-in" : ""}`}
        data-shell="ms-panel"
        hidden={!showPeek}
        style={peekAt ? { left: peekAt.left, top: peekAt.top } : undefined}
        onPointerEnter={() => clearPeek()}
        onPointerLeave={peekOut}
      >
        <div className="rmenu-msh">
          <b className="rmenu-mst">{title}</b>
          {st?.status && (
            <span className="rmenu-mss" data-ms="standing">
              {st.status}
              {st.withYou !== null && <> · <em>{st.withYou} with you</em></>}
            </span>
          )}
        </div>
        {ADD_MANUSCRIPT_SOON && (
          <>
            <span className="rmenu-hr" aria-hidden="true" />
            <span className="rm-row rm-row--soon" aria-disabled="true">
              <svg className="rm-ic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              <span className="rm-lbl">Add a manuscript</span>
              <i className="rm-soon">coming soon</i>
            </span>
          </>
        )}
      </div>,
      document.body,
    );
  };

  /* ⚠️ NO BOOK YET: the switcher is the door to adding one. */
  if (!active) {
    if (rail) {
      /* sidebar layout v1, NO BOOK YET: the tile carries a plus and is the door to adding one */
      return (
        <div className="ws-ms ws-ms--rail" data-shell="switcher" data-placement={placement} ref={rootRef}>
          <button ref={emptyRef} type="button" className="wsr-msb" aria-label="Add a manuscript" {...peekProps} onClick={() => { peekNow(false); onAdd(); }}>
            <MsTile title={null} size="rail" add />
            <span className="wsr-lbl">Manuscript</span>
          </button>
          {peekPanel("Add your manuscript", null)}
        </div>
      );
    }
    return (
      <div className={`ws-ms${side ? " ws-ms--side" : ""}`} data-shell="switcher" data-placement={placement}>
        <button type="button" className="ws-ms-btn" onClick={onAdd}>
          <span className="ws-ms-cov ws-ms-cov--tile ws-ms-cov--add" aria-hidden="true">+</span>
          <span className="ws-ms-tx"><b className="ws-ms-t">Add a manuscript</b></span>
        </button>
      </div>
    );
  }

  const byMs = (id: string) => queries.filter((q) => q.manuscriptId === id);
  const standing = switcherStanding(active, byMs(active.id));
  const pick = (m: Manuscript) => {
    if (m.id === active.id) { close(true); return; }
    close(true);
    onPick(m.id);
    notify?.showToast({ message: `Now showing ${m.title}` });
    window.dispatchEvent(new Event(STAGE_REPLAY_EVENT));
  };
  const shelved = manuscripts.filter((m) => isShelvedPresentation(m));
  const current = manuscripts.filter((m) => !isShelvedPresentation(m));
  const row = (m: Manuscript) => {
    const on = m.id === active.id;
    const meta = switcherMeta(m);
    return (
      <button
        type="button"
        role="menuitemradio"
        aria-checked={on}
        key={m.id}
        className={`ws-ms-it${on ? " on" : ""}${isShelvedPresentation(m) ? " ws-ms-it--shelved" : ""}`}
        onClick={() => pick(m)}
      >
        <Cover ms={m} size="row" titlePage={side} />
        <span className="ws-ms-tx">
          <b className="ws-ms-t">{m.title}</b>
          {meta && <span className="ws-ms-rm" data-ms="meta">{meta}</span>}
          <span className="ws-ms-rf" data-ms="facts">{switcherFacts(byMs(m.id))}</span>
        </span>
        {on && <Tick />}
      </button>
    );
  };

  const menu = (
      <div
        className={`ws-ms-menu${side ? " ws-ms-menu--port sa-pop" : ""}`}
        role="menu" aria-label="Your manuscripts" ref={menuRef} onKeyDown={onMenuKey}
        data-open={open ? "true" : "false"}
        style={side && at ? { left: at.left, top: at.top } : undefined}
      >
        <p className={`ws-ms-h${side ? " sa-peb" : ""}`}>YOUR MANUSCRIPTS</p>
        {current.map(row)}
        {shelved.length > 0 && <p className={`ws-ms-h ws-ms-h--shelved${side ? " sa-peb" : ""}`} data-ms="shelved-h">SHELVED</p>}
        {shelved.map(row)}
        <div className={`ws-ms-sep${side ? " sa-hr" : ""}`} />
        <button type="button" role="menuitem" className={`ws-ms-act${side ? " sa-mi" : ""}`} data-ms="open" onClick={() => { close(false); onOpenActive(); }}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M5 4.5h10.5a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2z" /><path d="M5 18a2 2 0 0 1 2-2h10.5" /></svg>
          Open this manuscript
        </button>
        {/* ⚠️ SOON (follow-up 2, 1b): the beta allows one manuscript, so the row is shown and disabled —
            no navigation, never an arrow-key stop, a SOON tag saying why. (The zero-manuscript tile
            above keeps its add: a writer with no manuscript must still be able to make the one.) */}
        <button
          type="button" role="menuitem" className={`ws-ms-act ws-ms-add${side ? " sa-mi" : ""}`} data-ms="add"
          aria-disabled="true" tabIndex={-1}
          onClick={(e) => e.preventDefault()}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          Add a manuscript
          <span className="sa-soon" aria-label="coming soon">SOON</span>
        </button>
        <p className="ws-ms-hint">↑ ↓ TO MOVE · ↵ TO SWITCH · {shortcutLabel("switchManuscript")} TO OPEN THIS MENU</p>
      </div>
  );
  const menuNode = side && typeof document !== "undefined" ? createPortal(menu, document.body) : menu;

  /* ══ SIDEBAR LAYOUT v1: on the rail the book is a cream title-page tile with its initials, labelled "Manuscript", in
     the foot's first slot. Its click opens the same menu as the full sidebar's row (upwards, beside the rail); hovering
     it shows the panel. The full title is the accessible name. */
  if (rail) {
    return (
      <div className={`ws-ms ws-ms--rail${open ? " is-open" : ""}`} data-shell="switcher" data-placement={placement} ref={rootRef}>
        <button
          ref={btnRef}
          type="button"
          className="wsr-msb"
          aria-label={`Manuscript: ${active.title}`}
          aria-keyshortcuts={shortcutLabel("switchManuscript")}
          aria-haspopup="menu"
          aria-expanded={open}
          {...peekProps}
          onClick={() => { peekNow(false); if (open) close(true); else openMenu(); }}
          onKeyDown={onSpineKey}
        >
          <MsTile title={active.title} size="rail" />
          <span className="wsr-lbl">Manuscript</span>
        </button>
        {peekPanel(active.title, standing)}
        {menuNode}
      </div>
    );
  }

  return (
    <div className={`ws-ms${side ? " ws-ms--side" : ""}${open ? " is-open" : ""}`} data-shell="switcher" data-placement={placement} ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className="ws-ms-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Manuscript: ${active.title}`}
        title={`Switch manuscript (${shortcutLabel("switchManuscript")})`}
        aria-keyshortcuts={shortcutLabel("switchManuscript")}
        onClick={() => (open ? close(true) : openMenu())}
        onKeyDown={onBtnKey}
      >
        {/* sidebar rail v1: the full sidebar's picker wears the rail's initials tile */}
        {/* sidebar layout v1: the full sidebar's row wears the rail's tile, at 36px */}
        {side ? <MsTile title={active.title} size="side" /> : <Cover ms={active} size="tile" titlePage={side} />}
        <span className="ws-ms-tx">
          <b className="ws-ms-t">{active.title}</b>
          {standing.status && (
            <small className="ws-ms-m" data-ms="standing">
              {standing.status}
              {standing.withYou !== null && <> · <em>{standing.withYou} with you</em></>}
            </small>
          )}
        </span>
        <span className="ws-ms-chev" aria-hidden="true">
          {side ? (
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2"><path d="m8 9 4-4 4 4M8 15l4 4 4-4" /></svg>
          ) : (
            <svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 8l4 4 4-4" /></svg>
          )}
        </span>
      </button>
      {menuNode}
    </div>
  );
};
