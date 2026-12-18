/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1 (design-refs/desktop-birds-eye-world-v3.html) — the Query Centre's Birds-eye at 768px and
 * up: the phone's world (phone world v3.3, first look v1, polish v1 / v1.1), sized for a big screen. It replaces the
 * v150 timeline (QcBirds150) in the list column; the phone (components/phone/birds) and the List view are untouched.
 *   - THE RULES ARE THE PHONE'S, CALLED, NEVER COPIED (lib/birdsWorld): the groups and their sort, the segments, gone
 *     quiet (waiting on the agent only, from the writer's setting), the marks, the news, the one-liners, the filter, the
 *     search, the timeline steps and the day words. lib/deskBirds holds only the desktop's sizes,
 *     scale and ruler.
 *   - ONE WHITE SHEET: a 56px navy band (hawk, the page's view switch and Find (Birds-eye first v1: they replaced "N
 *     queries sent"), the filter chip, the news pill (Birds-eye first v1.1: the four-stage track left the band; the colour key
 *     still names the stages),
 *     All · Months · Weeks, back to today, the filter menu, ⋯), a 32px sticky ruler, then the groups. The sheet scrolls in
 *     both directions inside itself; headings stick under the ruler; the agent column sticks left.
 *   - THE TODAY LINE is one element down the world, and each heading carries its own piece at the same x, so a stuck
 *     heading never breaks it. The name column (z above the line) covers it when the world scrolls sideways.
 *   - NOTHING RE-RENDERS PER POINTER MOVE: the cursor line, its ruler chip, the tooltip, the drag and the edge chip are
 *     set on refs.
 *   - v1.4 (design-refs/desktop-birds-eye-world-v11.html): A FIXED AGENT COLUMN on the left (disc, name, agency; "Agent" on
 *     the dates bar), the List's Next words on each bar (lib/birdsCard), the landing page's hover row and card, and it opens
 *     on about 12 weeks. No name, agency or stage words inside a bar, and no figure after today.
 *   - ARRIVAL (every mount, as phone polish v1.1): the line drops in, each bar is revealed outward from today, staggered
 *     (the column is there from the start), and the news pill comes last. Reduced motion: it all just appears.
 * ⚠️ COPY: never "overdue" or "late"; no "tap"; no he/she for an agent.
 */
import { STAGE_INK, bandInk, stageOf } from "../../../lib/stageColours";
import { birdsCard, birdsFull, birdsWords } from "../../../lib/birdsCard";
import { birdsHawk, birdsPiles, keepPileFolds, type BirdsPile } from "../../../lib/birdsPiles";
import { ACT172, LIST_LABEL172, SW172, nextMs172 } from "../../../lib/smart172";
import type { QcRow } from "../../../lib/qcSummary";
import type { DrawerMode } from "../../../lib/queryActions/drawerStore";
import { StatusDot } from "../../StatusDot";
import React, { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ghDot, QcNavLead, QcNavTools, useNavFit } from "./QcNavBar";
import { createPortal } from "react-dom";
import { QueryStatus } from "../../../types";
import {
  bandOf, changes, dayFromMs, dm, edgeOf, fadedBand, ringOf, setAxis,
  fadedEdge, hatchOf, markOf, searchRows, seenLabel,
  type BwRow, type BwSeg,
} from "../../../lib/birdsWorld";
import {
  ANCHOR, DB_DISC, DB_DISC_COMPACT, DB_GUT, DB_PILL_EDGE, DB_RX_GAP, DB_HEAD, DB_RULER, DB_ZOOM_STEP, anchorDay, anchorX, cursorDay, dayUnder, dbBarH, dbCompact, dbFades, dbNameAt,
  dbOpenRange, dbOpenScroll, dbOpenZoom, dbPieceBox, dbRowH, dbRuler, dbScale, dbUnder, keepDayAt, reachedStatus, scrollFor, sliderToZoom, stageWord,
  todayAt, zoomToSlider, type DbScale,
} from "../../../lib/deskBirds";
import { ESC_LEVEL, escapeDepth, useEscapeLayer } from "../../../lib/escapeStack";
import { SHORTCUTS, isEditableTarget, matchesShortcut, modalOpen } from "../../../lib/shortcuts";
import { MARK_SVG, QUIET_FADE, cssOf, hatchAt, segBg } from "../../phone/birds/drawWorld";
import { dbBar, dbDayState, dbPinstripe, dbQuietFrom, type DbBar } from "../../../lib/deskBars";
import { anyToMs } from "../../../lib/qcStages";
import { NUDGE_MARK } from "./QcBubble152";
import { nudgeMsOf, type Stamped } from "../../../lib/queryState";
import { BW_HAWK, BW_SEEN_KEY } from "../../phone/birds/BirdsWorld";
import { BW_E2E_NOLOOK_KEY } from "../../phone/birds/firstLook";
import { KEY_STAGES } from "../../phone/birds/BirdsSheets";
import "./deskBirds.css";

/** the groups folded on this device (a JSON list of group ids; the phone's own key is its own) */
export const DBW_FOLD_KEY = "dbw1.folded";
const store = {
  get: (k: string): string | null => { try { return window.localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string): void => { try { window.localStorage.setItem(k, v); } catch { /* storage refused: the view still works */ } },
};
/** v1.4.2: the folds kept on this device (Needs action, No action needed), and Closed — folded at the start of every visit */
const readFolded = (): Set<string> => { try { const v = JSON.parse(store.get(DBW_FOLD_KEY) ?? "[]"); return new Set([...keepPileFolds(Array.isArray(v) ? v.map(String) : []), "closed"]); } catch { return new Set(["closed"]); } };
const calm = (): boolean => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const px = (n: number) => `${Math.round(n * 100) / 100}px`;

const SV = (d: string, w = 2) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />;
const IC = {
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  tick: '<path d="M5 12l5 5 9-10"/>',
  key: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.8h.01"/>',
  exp: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  tgt: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
};

export interface DeskBirdsProps {
  /** Birds-eye's rows (lib/birdsWorld `bwRowsFromQc`) over the queries the page is scoped to */
  rows: readonly BwRow[];
  nowMs: number;
  /** v1.4.1 — the whole campaign's first day (`dbFirstDay`), whatever the panel shows: it decides the opening view */
  firstDay: number;
  /** v1.4.1 — the page header's own count. Birds-eye first v1: the band no longer says it (the header does); kept on
   *  the band as `data-n` for the probes */
  sent: number;
  /** the writer's "A query goes quiet after", in weeks (Settings) */
  quietWeeks: number;
  /** v1.4.2 — the logged nudges of a query (ms), from the activity log; the bar restarts at each (lib/deskBars) */
  nudgesOf?: (id: string) => readonly number[];
  /** the List's row for a query: its Next words and the card's sentence are read from it (lib/birdsCard) */
  rowOf: (id: string) => QcRow | null;
  /** the manuscript's title, for news lines that would start with the same agent's name (the phone's rule) */
  titleOf?: (id: string) => string | null | undefined;
  /** the toolbar's search: typing flies to the first match */
  find: string;
  /** the toolbar's search field, for Enter */
  findEl: () => HTMLInputElement | null;
  /** open the slide-out query card (the List's), with Birds-eye's order as the card's set */
  onOpen: (id: string, order: string[]) => void;
  /** v1.4 — open the query's journey (the List's own door); "date": the agent's reply time, which gives the query its date */
  onAct: (id: string, mode: DrawerMode | "date", order: string[]) => void;
  onExport: () => void;
  /** Birds-eye first v1.1 (B) — the List's own sections over Birds-eye's rows (Queries.tsx `sectionsOf`): each group's key,
   *  name and query ids in the List's order. Absent: the What's next piles in Birds-eye's own order (v1.4.1) */
  sections?: readonly { key: string; label: string; ids: readonly string[] }[];
  /** the List's grouping (lib/qc1522 `listGroupOf`): "attention" (What's next), "status", "package" or "none" */
  group?: string;
}
/** Birds-eye first v1.1 (B) — a heading as drawn: What's next's tops (with its piles and dots, its folds kept on this
 *  device), or one group of Status or Package (one pile, no dot, folded for the visit only), or No grouping (no heading) */
interface ViewTop { k: string; label: string; n: number; piles: BirdsPile[]; wn: boolean; head: boolean }

type Menu = null | "more" | "key";
/** an earlier stage's piece, for the phone's faded look (`segBg` with `last` false) */
const SEG0: BwSeg = { a: 0, b: 0, d: 0, st: "", k: "stage", first: false, last: false, cont: false };
/** v1.2 — the parts of a bar that open its query (and show its tooltip): the stage segments, the hatched or fading part,
 *  the no-date tail, the marks, the "!" and the bar's words. v1.4: and the agent in the column (`who`). Everything else in the world is background, for dragging. */
export const DBW_BARPART = "[data-dbw=\"bar\"], [data-dbw=\"ndt\"], [data-dbw=\"evmark\"], [data-dbw=\"due-mark\"], [data-dbw=\"words\"], [data-dbw=\"hit\"], [data-dbw=\"who\"]";
const partOf = (t: EventTarget | null): HTMLElement | null => (t instanceof Element ? t.closest<HTMLElement>(DBW_BARPART) : null);
interface Peek { id: string; x: number; y: number }

export const DeskBirds: React.FC<DeskBirdsProps> = ({ rows, nowMs, firstDay, sent: total, quietWeeks, rowOf, nudgesOf, titleOf, find, findEl, onOpen, onAct, onExport, sections, group = "attention" }) => {
  const quietDays = quietWeeks * 7;
  /* Queries: Birds-eye first v1 — the band is the page's one navy bar: the switch and Find come from the page */
  const lead = useContext(QcNavLead);
  const tools = useContext(QcNavTools);
  const bandRef = useRef<HTMLDivElement>(null);
  useNavFit(bandRef);
  const byId = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);

  /* v1.2: one smooth zoom (1 fits the campaign). Birds-eye first v1.1 (C1): every visit opens on the campaign's own dates,
     first query to last expected reply (null until the writer zooms; `dbOpenZoom`, `dbOpenRange`) */
  const [zoom, setZoom] = useState<number | null>(null);
  const [folded, setFolded] = useState<Set<string>>(readFolded);
  const [menu, setMenu] = useState<Menu>(null);
  const [bub, setBub] = useState(-1);
  const [peek, setPeek] = useState<Peek | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [glow, setGlow] = useState(false);
  const [flyId, setFlyId] = useState<string | null>(null);
  const [sheetW, setSheetW] = useState(0);
  const [sheetH, setSheetH] = useState(0);
  const [arrive, setArrive] = useState(true);
  /* the "drag anywhere · pinch to zoom" hint, gone after 4.5s */
  const [hint, setHint] = useState(true);
  useEffect(() => { const t = window.setTimeout(() => setHint(false), 4500); return () => window.clearTimeout(t); }, []);

  /* v1.4.1: the panel's piles (lib/birdsPiles). A heading or a pile shown on its own is never folded, as in the List.
     Birds-eye first v1.1 (B): they still decide each BAR (its pile) and the hawk's lines, whatever the grouping; what is
     DRAWN — the headings, their counts and the rows' order — is the List's own sections (`view`) */
  const tops = useMemo(() => birdsPiles(rows, rowOf, nowMs, quietDays), [rows, rowOf, nowMs, quietDays]);
  /* v1.4.2: each query's pile, which the bar follows (its "!", and from Phase 4 its quiet and its date) */
  const pileOf = useMemo(() => new Map(tops.flatMap((t) => t.piles).flatMap((g) => g.rows.map((r) => [r.id, g.k] as const))), [tops]);
  const byIdRows = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);
  const view: ViewTop[] = useMemo(() => {
    if (!sections) return tops.map((t) => ({ k: t.k, label: t.label, n: t.n, piles: t.piles, wn: true, head: true }));
    const secs: BirdsPile[] = sections.filter((x) => x.key !== "practice")
      .map((x) => ({ k: x.key as BirdsPile["k"], label: x.label, rows: x.ids.map((id) => byIdRows.get(id)).filter((r): r is BwRow => !!r) }))
      .filter((x) => x.rows.length);
    const sum = (ps: BirdsPile[]) => ps.reduce((n, x) => n + x.rows.length, 0);
    if (group === "attention") {
      const act = (k: string) => (ACT172 as readonly string[]).includes(k);
      const top = (k: string, label: string, ps: BirdsPile[]): ViewTop => ({ k, label, n: sum(ps), piles: ps, wn: true, head: true });
      return [top("act", "Needs action", secs.filter((x) => act(x.k))), top("window", LIST_LABEL172.window, secs.filter((x) => x.k === "window")), top("closed", LIST_LABEL172.closed, secs.filter((x) => x.k === "closed"))].filter((t) => t.piles.length);
    }
    if (group === "none") return secs.length ? [{ k: "all", label: "", n: sum(secs), piles: secs, wn: false, head: false }] : [];
    return secs.map((x) => ({ k: `g:${x.k}`, label: x.label, n: x.rows.length, piles: [x], wn: false, head: true }));
  }, [sections, group, tops, byIdRows]);
  const groups = useMemo(() => view.flatMap((t) => t.piles), [view]);
  const order = useMemo(() => groups.flatMap((g) => g.rows.map((r) => r.id)), [groups]);
  /* v1.4.2: the desktop's own bar (lib/deskBars), told what the classifier says: the pile, the date it waits on (nudges
     included), the logged nudges, and for an undated query gone quiet the day it crossed the mark. The bar and the
     tooltip's day words both read it */
  const barOf = (r: BwRow): DbBar => {
    const q = rowOf(r.id), pile = pileOf.get(r.id) ?? null, at = q && pile && pile !== "closed" ? nextMs172(q, nowMs) : null;
    const st = q as (QcRow & Stamped) | null, last = q ? anyToMs(q.query?.lastNudgeSentDate) : null;
    const nudges = [...(nudgesOf?.(r.id) ?? []), ...(last != null ? [last] : [])].map((t) => dayFromMs(t, nowMs));
    /* only the nudges the classifier counts move the bar's date (lib/queryState `nudgeMsOf`, its own latest this stage) */
    const counted = q ? nudgeMsOf({ ...q, nrmn: false }, nowMs) : null;
    return dbBar(r, quietDays, { pile, due: pile === "offer" || at == null ? null : dayFromMs(at, nowMs), quietFrom: st ? dbQuietFrom(r, st.quietDays) : null, nudges, counted: counted == null ? null : dayFromMs(counted, nowMs), policyClose: !!st?.policyClose });
  };
  const shutTop = (k: string) => view.length > 1 && folded.has(k);
  /* a heading that is one pile (No action needed, Closed) folds as a heading; the piles under Needs action never fold alone */
  const shutPile = (k: string) => groups.length > 1 && folded.has(k);
  /* Birds-eye first v1.1 (B): under Status and Package every group starts open and folds for this visit only */
  const [vfold, setVfold] = useState<Set<string>>(() => new Set());
  useEffect(() => { setVfold(new Set()); }, [group]);
  const shutFlat = (k: string) => view.length > 1 && vfold.has(k);
  const zOpen = useMemo(() => (sheetW > 0 ? dbOpenZoom(rows, sheetW, firstDay) : 1), [rows, sheetW, firstDay]);
  const openRange = useMemo(() => dbOpenRange(rows, firstDay), [rows, firstDay]);
  const scale: DbScale | null = useMemo(() => (sheetW > 0 ? dbScale(rows, zoom ?? zOpen, sheetW) : null), [rows, zoom, sheetW, zOpen]);
  /* Birds-eye first v1.1 (C2): the rows' height follows the zoom (42px at the opening, as built fully in), never shorter
     than every drawn row needs to fill the sheet on screen (`fitH`) */
  let drawnRows = 0, drawnHeads = 0, drawnPiles = 0;
  for (const t of view) {
    const solo = !t.wn || t.k !== "act", shut = !t.head ? false : !t.wn ? shutFlat(t.k) : solo ? shutPile(t.k) : shutTop(t.k);
    if (t.head) drawnHeads++;
    if (!shut) for (const g of t.piles) { if (!solo) drawnPiles++; drawnRows += g.rows.length; }
  }
  const fitH = drawnRows && sheetH ? Math.floor((sheetH - DB_RULER - drawnHeads * DB_HEAD - drawnPiles * 24 - 24) / drawnRows) : 0;
  const rowH = scale ? dbRowH(scale.z, zOpen, scale.zmax, fitH) : 50;
  const compact = dbCompact(rowH);
  const L = { rh: rowH, bh: scale ? dbBarH(rowH, scale.bh) : 26, mk: scale?.mk ?? 18 };
  const zoomed = (scale?.z ?? 1) > 1.03;

  /* ── the news: since this device last opened Birds-eye (the phone's key: same writer, same device) ── */
  const [seenMs] = useState<number | null>(() => { const v0 = Number(store.get(BW_SEEN_KEY)); return Number.isFinite(v0) && v0 > 0 ? v0 : null; });
  const seenDay = seenMs == null ? 0 : dayFromMs(seenMs, nowMs);
  const news = useMemo(() => (seenMs == null ? [] : changes(rows, seenDay, titleOf)), [seenMs, rows, seenDay, titleOf]);
  const newsIds = useMemo(() => new Set(news.map((c) => c.id)), [news]);
  const [newsDone, setNewsDone] = useState(false);
  const recordVisit = useCallback(() => store.set(BW_SEEN_KEY, String(Date.now())), []);
  useEffect(() => {
    const away = () => { if (document.visibilityState === "hidden") recordVisit(); };
    document.addEventListener("visibilitychange", away);
    return () => { document.removeEventListener("visibilitychange", away); recordVisit(); };
  }, [recordVisit]);
  /* v1.4.2: the hawk's lines count the panel's piles (lib/birdsPiles `birdsHawk`), its first "N need you: …" */
  const lines = useMemo(() => birdsHawk(tops, rows, rowOf, nowMs), [tops, rows, rowOf, nowMs]);

  /* ── refs ── */
  const root = useRef<HTMLDivElement>(null);
  const sc = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const hl = useRef<HTMLElement>(null);
  const hc = useRef<HTMLSpanElement>(null);
  const tp = useRef<HTMLSpanElement>(null);
  const tedge = useRef<HTMLButtonElement>(null);
  const efl = useRef<HTMLElement>(null), efr = useRef<HTMLElement>(null);
  const tipEl = useRef<HTMLDivElement>(null);
  /** a zoom's anchor, applied once the new scale has laid out: the day under a point across stays under it, and the
   *  row under a point down stays under it (its share of the row, or its px above the row in a heading's gap) */
  const pendingZoom = useRef<{ day: number; x: number; id: string | null; frac: number; above: number; y: number } | null>(null);
  const pendingFly = useRef<string | null>(null);
  const drag = useRef<{ x: number; y: number; l: number; t: number; moved: boolean; pill?: boolean } | null>(null);
  const moved = useRef(false);
  const hday = useRef<number | null>(null);
  const scaleRef = useRef(scale); scaleRef.current = scale;
  /* the zoom asked for, ahead of its render (wheel events arrive faster than renders) */
  const zRef = useRef(1);

  /* ── the sheet's height (v1.1). Birds-eye takes the list's place and moves nothing else, so the page is never scrolled
     for it. The world is a fixed-height sheet that scrolls inside itself. Queries: Birds-eye first v1 — there is no light
     toolbar above it any more: the sheet's own navy band is the page's bar, and it pins where that toolbar pinned, at
     the sheet lip's cover (`--pin-cover`, measured by usePinCover). So the sheet is sized to the room under that line:
     the port's height, less the pin line, less 10px (the slip's rim and line under the sheet, and the column's foot)
     and 24px under — measured positions, never a constant offset from the viewport — so at the page's foot the band
     sits on the line. The card also sticks on it (qcNavBar.css), for a filter rail taller than the list. A wheel over the sheet scrolls the PAGE first until the band reaches the pin line, then the world; at the
     world's top a wheel up hands back to the page. ── */
  const footRef = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = root.current, sheetSc = sc.current;
    if (!el) return undefined;
    const port = el.closest<HTMLElement>(".wpg-scroll");
    if (!port) { el.style.height = `${Math.max(420, window.innerHeight - 24)}px`; return undefined; }
    const rel = (r: DOMRect) => r.top - port.getBoundingClientRect().top;
    /* the pin line (`footRef`): the lip's cover, read where the sheet inherits it; 12px (the lip) before it is measured */
    const pinLine = () => parseFloat(getComputedStyle(el).getPropertyValue("--pin-cover")) || 12;
    const fit = () => {
      footRef.current = pinLine();
      const h = Math.max(420, Math.round(port.clientHeight - footRef.current - 10 - 24));
      if (el.style.height !== `${h}px`) el.style.height = `${h}px`;
      Object.assign(el.dataset, { foot: String(Math.round(footRef.current)), portH: String(port.clientHeight) });
    };
    fit();
    let raf = 0;
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fit(); }); };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      /* down: the page until the band sits on the pin line; up at the world's top: the page */
      const room = rel(el.getBoundingClientRect()) - (footRef.current ?? 0);
      if (e.deltaY > 0 && room > 1) { e.preventDefault(); port.scrollTop += Math.min(e.deltaY, room); }
      else if (e.deltaY < 0 && sheetSc && sheetSc.scrollTop <= 0 && port.scrollTop > 0) { e.preventDefault(); port.scrollTop += e.deltaY; }
    };
    port.addEventListener("scroll", onScroll, { passive: true });
    sheetSc?.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("resize", fit);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    ro?.observe(port);
    return () => { cancelAnimationFrame(raf); port.removeEventListener("scroll", onScroll); sheetSc?.removeEventListener("wheel", wheel); window.removeEventListener("resize", fit); ro?.disconnect(); };
  }, []);
  /** bring the whole sheet on screen: scroll the page until the band sits on the pin line (for a peek with no room in
   *  the part on screen) — never on the toggle */
  const wholeOnScreen = () => {
    const el = root.current, port = el?.closest<HTMLElement>(".wpg-scroll");
    if (!el || !port || footRef.current == null) return;
    const off = el.getBoundingClientRect().top - port.getBoundingClientRect().top - footRef.current;
    if (off > 1) port.scrollTop += off;
  };
  /** the part of the sheet on screen (the port and the window), in the sheet's own coordinates */
  const visible = (): { top: number; bottom: number } => {
    const el = root.current;
    if (!el) return { top: 0, bottom: 0 };
    const r = el.getBoundingClientRect(), port = el.closest<HTMLElement>(".wpg-scroll")?.getBoundingClientRect();
    const top = Math.max(r.top, port?.top ?? 0, 0), bottom = Math.min(r.bottom, port ? port.top + (el.closest<HTMLElement>(".wpg-scroll")!.clientHeight) : innerHeight, innerHeight);
    return { top: top - r.top, bottom: bottom - r.top };
  };

  /* arrival's scroll is still to come (this visit) */
  const first = useRef(true);
  /* the scale last laid out, so a change of the card's width (or of the rows) keeps the day at the anchor where it was */
  const was = useRef<{ s: DbScale; vis: number } | null>(null);
  /* ── the sheet's width (the track fills what the scroll box shows, less its own scrollbar) ── */
  useLayoutEffect(() => {
    const el = sc.current;
    if (!el) return undefined;
    /* v1.4.1: the page stays mounted behind the others, so coming back to it is a new visit that no mount marks. The sheet
       has no width while it is away: that is the visit's end, and the next one opens on the opening view, whatever the zoom
       was and however it was reached */
    const read = () => {
      setSheetH(el.clientHeight);
      if (el.clientWidth === 0) { pendingZoom.current = null; was.current = null; first.current = true; setZoom(null); setPeek(null); setFolded(readFolded()); setVfold(new Set()); }
      setSheetW(el.clientWidth);
    };
    read();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(read); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* ── the edges: the "← Today" / "Today →" chip. v1.4: the chart's left edge is the agent column's right; the line's
     pieces on the headings, and the Today pill, go once they would be drawn over the column ── */
  const edges = useCallback(() => {
    const el = sc.current, s = scaleRef.current, b = tedge.current;
    if (!el || !s) return;
    const l = el.scrollLeft, vis = el.clientWidth, tx = s.X(0);
    const off = tx < l + s.nc + 4 ? -1 : tx > l + vis - 4 ? 1 : 0;
    if (b) {
      b.hidden = !off;
      b.dataset.off = String(off);
      if (off) { b.textContent = off < 0 ? "← Today" : "Today →"; b.style.left = off < 0 ? px(s.nc + 10) : "auto"; b.style.right = off > 0 ? "12px" : "auto"; }
    }
    if (root.current) root.current.dataset.todayoff = String(off);
    if (tp.current) tp.current.style.visibility = tx - tp.current.offsetWidth / 2 < l + s.nc ? "hidden" : "";
  }, []);
  /* v1.4 — the words ride along the visible chart's left edge (the column's right) as the world pans, as the names did
     (ref `place`); a mark under them fades so they read, and comes back as they slide past. A month label or a week number
     that would be cut by the column is hidden, never half shown; so is a cursor line a pan has carried under it. Refs only:
     reads, then writes. */
  const place = useCallback(() => {
    const el = sc.current, s = scaleRef.current;
    if (!el || !s) return;
    const l = el.scrollLeft + s.nc, rr = el.scrollLeft + el.clientWidth;
    const words = [...el.querySelectorAll<HTMLElement>("[data-dbw=\"words\"]")], ws = words.map((n) => n.offsetWidth);
    const ms = [...el.querySelectorAll<HTMLElement>("[data-dbw=\"rm\"]")].map((m) => ({ m, x: m.dataset.k === "day" ? m.offsetLeft - m.offsetWidth / 2 : m.offsetLeft }));
    words.forEach((n, i) => {
      const w = ws[i], p = dbNameAt(Number(n.dataset.a), Number(n.dataset.b), w, l, rr, Number(n.dataset.end));
      n.style.left = px(p.x); n.dataset.out = p.out;
      n.parentElement?.querySelectorAll<HTMLElement>("[data-dbw=\"evmark\"], [data-dbw=\"due-mark\"]").forEach((m) => {
        const u = dbUnder(Number(m.dataset.x), Number(m.dataset.r), p.x, w);
        m.classList.toggle("under", u); m.dataset.under = u ? "1" : "0";
      });
    });
    ms.forEach(({ m, x }) => { m.style.visibility = x < l + 2 ? "hidden" : ""; });
    /* v1.1 D1: "reply expected …" whole or not at all — inside the visible chart, and clear of its row's own words */
    const rx = [...el.querySelectorAll<HTMLElement>("[data-dbw=\"reply\"]")].map((n) => ({ n, w: n.offsetWidth || n.scrollWidth, wd: n.parentElement?.querySelector<HTMLElement>("[data-dbw=\"words\"]") ?? null }));
    const rxL = s.X(0) + DB_RX_GAP;
    rx.forEach(({ n, w, wd }) => {
      const wl = wd ? parseFloat(wd.style.left) : NaN, ww = wd ? wd.offsetWidth : 0;
      const clash = wd != null && !Number.isNaN(wl) && wl < rxL + w + 8 && wl + ww + 8 > rxL;
      n.hidden = !(rxL >= l && rxL + w <= rr - 2) || clash;
    });
    if (hl.current && !hl.current.hidden && parseFloat(hl.current.style.left) < l) { hl.current.hidden = true; if (hc.current) hc.current.hidden = true; }
    /* v1.3: the edge fades — over the chart below the ruler, clear of a scrollbar, each on only while there is more of
       the world off its side (`dbFades`). v1.4: the left one starts at the column's edge */
    const fd = dbFades(el.scrollLeft, el.clientWidth, el.scrollWidth), top = px(el.offsetTop + DB_RULER), foot = px(el.offsetHeight - el.clientHeight);
    for (const [f, on] of [[efl.current, fd.l], [efr.current, fd.r]] as const) {
      if (!f) continue;
      f.classList.toggle("on", on); f.dataset.on = on ? "1" : "0"; f.style.top = top; f.style.bottom = foot;
    }
    if (efl.current) efl.current.style.left = px(s.nc);
    if (efr.current) efr.current.style.right = px(el.offsetWidth - el.clientWidth);
  }, []);
  useLayoutEffect(() => { place(); });
  /* Birds-eye first v1.1 (C1): where Today sat across the chart when the view opened; "back to today" puts it there again,
     at whatever the zoom is now (the opening's place, for the visit only: nothing is saved) */
  const openAt = useRef<number | null>(null);
  const toToday = useCallback((smooth: boolean) => {
    const el = sc.current, s = scaleRef.current;
    if (!el || !s) return;
    el.scrollTo({ left: scrollFor(s, 0, el.clientWidth, openAt.current ?? ANCHOR), behavior: smooth && !calm() ? "smooth" : "auto" });
  }, []);

  /* arrival opens on the campaign's own dates (v1.1 C1); a zoom keeps its anchor (the day and the top row) — once the new
     scale has laid out */
  useLayoutEffect(() => {
    const el = sc.current;
    if (!el || !scale) return;
    const pz = pendingZoom.current;
    /* until the writer zooms, the view stays the opening one: rows that arrive late re-open it */
    if (zoom == null) zRef.current = scale.z;
    const open = () => { el.scrollLeft = dbOpenScroll(scale, openRange.L); openAt.current = todayAt(scale, el.scrollLeft, el.clientWidth); };
    if (first.current) { first.current = false; open(); }
    else if (pz) {
      el.scrollLeft = keepDayAt(scale, pz.day, pz.x);
      const row = pz.id ? el.querySelector<HTMLElement>(`[data-dbw="row"][data-id="${CSS.escape(pz.id)}"]`) : null;
      if (row) el.scrollTop = Math.max(0, row.offsetTop + (pz.above ? -pz.above : pz.frac * row.offsetHeight) - pz.y);
    }
    else if (zoom == null) { if (!(was.current && was.current.s.PPD === scale.PPD && was.current.s.ext.D0 === scale.ext.D0)) open(); }
    else if (was.current && was.current.s !== scale && scale.z > 1.001) el.scrollLeft = scrollFor(scale, anchorDay(was.current.s, el.scrollLeft, was.current.vis), el.clientWidth);
    was.current = { s: scale, vis: el.clientWidth };
    pendingZoom.current = null;
    edges(); place();
    if (root.current) Object.assign(root.current.dataset, { z: scale.z.toFixed(3), zmax: scale.zmax.toFixed(3), zopen: zOpen.toFixed(3), openl: String(openRange.L), openr: String(openRange.R), tw: scale.TW.toFixed(2), ppd: scale.PPD.toFixed(5), d0: String(scale.ext.D0), d1: String(scale.ext.D1), tx: scale.X(0).toFixed(2), gut: String(DB_GUT), nc: String(scale.nc), vw: String(el.clientWidth), d0p: String(setAxis(rows).D0) });
  }, [scale, zoom, edges, place]); // eslint-disable-line react-hooks/exhaustive-deps

  /** zoom to `z` about a point in the world (client px; none: the day at 72% across) — ref `zoomTo`. Birds-eye first v1.1
   *  (C): while Today is on screen a zoom keeps Today where it is on screen, whatever the point; and the first visible row
   *  stays where it is (the rows' height follows the zoom), so the page never jumps */
  const zoomTo = useCallback((z: number, cx?: number, _cy?: number) => {
    const el = sc.current, s = scaleRef.current;
    if (!el || !s) return;
    const nz = Math.max(1, Math.min(s.zmax, z));
    if (Math.abs(nz - zRef.current) < 1e-4) return;
    const r = el.getBoundingClientRect();
    const tx = s.X(0) - el.scrollLeft, todayOn = tx >= s.nc && tx <= el.clientWidth;
    const x = todayOn ? tx : cx == null ? anchorX(s, el.clientWidth, ANCHOR) : cx - r.left, y = DB_RULER + 1;
    const day = todayOn ? 0 : pendingZoom.current?.day != null && cx == null ? pendingZoom.current.day : dayUnder(s, el.scrollLeft, x);
    /* the row under the point (or the first below it, from a heading's gap) */
    const at = el.scrollTop + y;
    const row = [...el.querySelectorAll<HTMLElement>("[data-dbw=\"row\"]")].find((n) => n.offsetTop + n.offsetHeight > at) ?? null;
    const off = row ? at - row.offsetTop : 0;
    pendingZoom.current = { day, x, id: row?.dataset.id ?? null, frac: row && off >= 0 ? off / row.offsetHeight : 0, above: row && off < 0 ? -off : 0, y };
    zRef.current = nz;
    setPeek(null);
    setZoom(nz);
  }, []);
  const fitAll = useCallback(() => zoomTo(1), [zoomTo]);

  /* ── arrival (every mount): the line drops in, the bars grow out from today, the pill last (the column is there from the start) ── */
  const arrived = useRef(false);
  const arriveEnd = useRef(0);
  useLayoutEffect(() => {
    if (arrived.current || !scale || !inner.current) return undefined;
    arrived.current = true;
    const e2eNoLook = import.meta.env.MODE !== "production" && store.get(BW_E2E_NOLOOK_KEY) === "1";
    if (calm() || e2eNoLook) { setArrive(false); if (root.current) root.current.dataset.arrival = "none"; return undefined; }
    if (root.current) root.current.dataset.arrival = "running";
    const tx = scale.X(0), TW = scale.TW;
    inner.current.querySelectorAll<HTMLElement>("[data-dbw=\"track\"]").forEach((t, i) => {
      t.animate?.([{ clipPath: `inset(-4px ${px(TW - tx)} -4px ${px(tx)})` }, { clipPath: "inset(-4px 0px -4px 0px)" }],
        { duration: 720, delay: 120 + Math.min(i, 40) * 24, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
    });
    /* ⚠️ the end is NOT cleared when the scale changes (a resize during the arrival): only on unmount, below */
    arriveEnd.current = window.setTimeout(() => { setArrive(false); if (root.current) root.current.dataset.arrival = "done"; }, 2200);
    return undefined;
  }, [scale]);
  useEffect(() => () => window.clearTimeout(arriveEnd.current), []);

  /* ── the hawk's one-liner: cycles on each click, gone after 6s ── */
  useEffect(() => { if (bub < 0) return undefined; const t = window.setTimeout(() => setBub(-1), 6000); return () => window.clearTimeout(t); }, [bub]);
  useEffect(() => { if (!toast) return undefined; const t = window.setTimeout(() => setToast(null), 2600); return () => window.clearTimeout(t); }, [toast]);

  /* ── folding ── */
  const foldFlat = (t: string) => setVfold((s) => { const n = new Set(s); if (n.has(t)) n.delete(t); else n.add(t); return n; });
  const fold = (t: string) => setFolded((s) => { const n = new Set(s); if (n.has(t)) n.delete(t); else n.add(t); store.set(DBW_FOLD_KEY, JSON.stringify(keepPileFolds([...n]))); return n; });

  /* ── search flies to the first match: unfold its group, clear a filter if it hides it, then the navy edge ── */
  const fly = useCallback((q: string) => {
    const hit = q.trim() ? searchRows(rows, q, 1)[0] : undefined;
    if (!hit) return;
    const t = view.find((x) => x.piles.some((g) => g.rows.some((r) => r.id === hit.id)));
    const ks = t ? [t.k, ...t.piles.filter((g) => g.rows.some((r) => r.id === hit.id)).map((g) => g.k)] : [];
    if (t && !t.wn) { if (vfold.has(t.k)) setVfold((s) => { const n = new Set(s); n.delete(t.k); return n; }); }
    else if (ks.some((k) => folded.has(k))) setFolded((s) => { const n = new Set(s); ks.forEach((k) => n.delete(k)); store.set(DBW_FOLD_KEY, JSON.stringify(keepPileFolds([...n]))); return n; });
    pendingFly.current = hit.id;
    setFlyId(hit.id);
  }, [rows, view, folded, vfold]);
  useLayoutEffect(() => {
    const id = pendingFly.current, el = sc.current, s = scaleRef.current;
    if (!id || !el || !s) return;
    const row = el.querySelector<HTMLElement>(`[data-dbw="row"][data-id="${CSS.escape(id)}"]`);
    if (!row) return;
    pendingFly.current = null;
    const r = byId.get(id);
    el.scrollTo({ top: Math.max(0, row.offsetTop - 120), left: Math.max(0, s.X(r?.ev[0]?.d ?? 0) - s.nc - 60), behavior: calm() ? "auto" : "smooth" });
  });
  const lastFind = useRef(find);
  useEffect(() => { if (find !== lastFind.current) { lastFind.current = find; if (find.trim()) fly(find); else setFlyId(null); } }, [find, fly]);
  useEffect(() => {
    const el = findEl();
    if (!el) return undefined;
    const k = (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); fly(el.value); } };
    el.addEventListener("keydown", k);
    return () => el.removeEventListener("keydown", k);
  }, [findEl, fly]);

  /* "/" focuses the toolbar's search (SHORTCUTS.qcFind): the List's key hook walks list rows and Birds-eye has none, so
     the sheet binds the one shortcut it needs, on the same definition and under the same guards */
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!root.current?.offsetParent || isEditableTarget(e.target) || modalOpen() || escapeDepth() > 0) return;
      if (matchesShortcut(SHORTCUTS.qcFind, e)) { const el = findEl(); if (el) { e.preventDefault(); el.focus(); } }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [findEl]);

  /* ── the cursor date, the tooltip and the drag (refs only) ── */
  const showTip = (r: BwRow | null, e?: { clientX: number; clientY: number }) => {
    const t = tipEl.current;
    if (!t) return;
    if (!r || !e) { t.hidden = true; return; }
    const d = hday.current, q = rowOf(r.id);
    /* v1.4.2: the day words read the bar's own pieces (lib/deskBars `dbDayState`), so they agree with what is drawn */
    const st = d != null ? dbDayState(barOf(r), r, d, quietDays, nowMs) : null;
    t.innerHTML = "";
    const b = document.createElement("b"); b.textContent = r.name; t.appendChild(b);
    t.appendChild(document.createTextNode(`${r.agency ? `, ${r.agency}` : ""}`));
    t.appendChild(document.createElement("br"));
    t.appendChild(document.createTextNode(`Now: ${stageWord(r.status)}`));
    /* v1.4.1: the whole Next cell, both its lines — the bar carries only the first */
    if (q) { t.appendChild(document.createElement("br")); const x = document.createElement("span"); x.dataset.dbw = "tip-next"; x.textContent = birdsFull(q, nowMs); t.appendChild(x); }
    if (d != null && st) { const i = document.createElement("i"); const ib = document.createElement("b"); ib.textContent = `${cursorDay(d, nowMs)}:`; i.appendChild(ib); i.appendChild(document.createTextNode(` ${st}`)); t.appendChild(i); }
    const sm = document.createElement("small"); sm.textContent = "Click to open"; t.appendChild(sm);
    t.hidden = false;
    t.dataset.id = r.id; t.dataset.day = d == null ? "" : String(d);
    t.style.left = px(Math.min(window.innerWidth - 300, e.clientX + 14)); t.style.top = px(e.clientY + 16);
  };
  const hover = (e: { clientX: number; clientY: number } | null) => {
    const el = sc.current, s = scaleRef.current, line = hl.current, chip = hc.current;
    if (!el || !s || !line || !chip) return;
    const r = el.getBoundingClientRect();
    const x = e ? e.clientX - r.left + el.scrollLeft : -1;
    const inside = !!e && e.clientX >= r.left + s.nc && e.clientX <= r.left + el.clientWidth && e.clientY >= r.top + DB_RULER && e.clientY <= r.bottom && x >= 0 && x <= s.TW;
    const marks = el.querySelectorAll<HTMLElement>("[data-dbw=\"rm\"]");
    if (!inside || drag.current?.moved) {
      line.hidden = chip.hidden = true; if (tp.current) tp.current.style.opacity = "1";
      marks.forEach((m) => { m.style.opacity = "1"; });
      hday.current = null; if (root.current) root.current.dataset.cursor = ""; return;
    }
    const d = s.dayAt(x), cx = s.X(d);
    hday.current = d;
    line.hidden = chip.hidden = false;
    line.style.left = px(cx);
    chip.textContent = cursorDay(d, nowMs);
    /* the chip stays inside the chart at its ends, clear of the column (the line itself is not moved) */
    const half = chip.offsetWidth / 2, cw = half + 6;
    chip.style.left = px(Math.max(el.scrollLeft + s.nc + half + 2, Math.min(s.TW - half - 2, cx)));
    marks.forEach((m) => { const ml = m.offsetLeft, mr = ml + m.offsetWidth + 6; m.style.opacity = mr > cx - cw && ml < cx + cw ? "0" : "1"; });
    if (tp.current) tp.current.style.opacity = Math.abs(cx - s.X(0)) < 70 && d !== 0 ? "0.25" : "1";
    if (root.current) root.current.dataset.cursor = String(d);
  };
  /* v1.2: pointing at a bar part shows its tooltip and marks its row `.hov`; the background does neither. v1.3: `.hov`
     lifts that whole bar 2px over a shadow and brightens it a touch (deskBirds.css); no other row changes */
  const hovRow = useRef<HTMLElement | null>(null);
  const tint = (row: HTMLElement | null) => {
    if (hovRow.current === row) return;
    hovRow.current?.classList.remove("hov");
    row?.classList.add("hov");
    hovRow.current = row;
  };
  const onMove = (e: React.PointerEvent) => {
    hover(e);
    if (drag.current) return;
    const row = partOf(e.target)?.closest<HTMLElement>("[data-dbw=\"row\"]") ?? null;
    tint(row);
    showTip(row && !peek && !menu ? byId.get(row.dataset.id ?? "") ?? null : null, e);
  };
  const onLeave = () => { showTip(null); hover(null); tint(null); };
  const onDown = (e: React.PointerEvent) => {
    const el = sc.current;
    if (!el || e.button !== 0 || (e.target as Element).closest("button")) return;
    /* Birds-eye first v1.1 (D2): a press on the Today pill drags the world exactly as the timeline does, but stops with
       Today 8% in from either edge of the chart */
    drag.current = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop, moved: false, pill: !!(e.target as Element).closest("[data-dbw=\"today-pill\"]") };
    moved.current = false;
  };
  useEffect(() => {
    const mv = (e: PointerEvent) => {
      const d = drag.current, el = sc.current;
      if (!d || !el) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      /* a move of 4px or more pans, in both directions, wherever it started (a bar included: it then opens nothing) */
      if (!d.moved && Math.hypot(dx, dy) >= 4) { d.moved = true; moved.current = true; el.classList.add("drag"); showTip(null); hover(null); tint(null); }
      if (d.moved) {
        let left = d.l - dx;
        const s = scaleRef.current;
        if (d.pill && s) {
          const cw = el.clientWidth - s.nc, t0 = s.X(0) - s.nc;
          left = Math.max(t0 - cw * (1 - DB_PILL_EDGE), Math.min(t0 - cw * DB_PILL_EDGE, left));
        }
        el.scrollLeft = left; el.scrollTop = d.t - dy;
      }
    };
    const up = () => { if (drag.current) sc.current?.classList.remove("drag"); drag.current = null; window.setTimeout(() => { moved.current = false; }, 0); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
  }); // eslint-disable-line react-hooks/exhaustive-deps
  /* a trackpad pinch (Ctrl + wheel in Chrome, Edge and Firefox; gesture events in Safari) or Ctrl/⌘ + scroll zooms
     smoothly about the cursor (non-passive: the page itself must not zoom) */
  useEffect(() => {
    const el = sc.current;
    if (!el) return undefined;
    const w = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomTo(zRef.current * Math.exp(-dy * 0.01), e.clientX, e.clientY);
    };
    type Gesture = Event & { scale: number; clientX: number; clientY: number };
    let z0 = 1;
    const gs = (e: Event) => { e.preventDefault(); z0 = zRef.current; };
    const gc = (e: Event) => { e.preventDefault(); const g = e as Gesture; zoomTo(z0 * g.scale, g.clientX, g.clientY); };
    el.addEventListener("wheel", w, { passive: false });
    el.addEventListener("gesturestart", gs as EventListener);
    el.addEventListener("gesturechange", gc as EventListener);
    return () => { el.removeEventListener("wheel", w); el.removeEventListener("gesturestart", gs as EventListener); el.removeEventListener("gesturechange", gc as EventListener); };
  }, [zoomTo]);
  /* + / − zoom ×1.6 (the day at 72% and the top row kept), 0 goes back to fit all — while Birds-eye shows, not in a field */
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!root.current?.offsetParent || isEditableTarget(e.target) || modalOpen() || escapeDepth() > 0) return;
      if (matchesShortcut(SHORTCUTS.qcZoomIn, e)) { e.preventDefault(); zoomTo(zRef.current * DB_ZOOM_STEP); }
      else if (matchesShortcut(SHORTCUTS.qcZoomOut, e)) { e.preventDefault(); zoomTo(zRef.current / DB_ZOOM_STEP); }
      else if (matchesShortcut(SHORTCUTS.qcZoomFit, e)) { e.preventDefault(); fitAll(); }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [zoomTo, fitAll]);
  const onDbl = (e: React.MouseEvent) => {
    const el = sc.current, s = scaleRef.current;
    /* the background only: a double-click on a bar does nothing more than its clicks */
    if (!el || !s || partOf(e.target) || (e.target as Element).closest("button")) return;
    /* the background's double-click zooms ×2 there */
    zoomTo(zRef.current * 2, e.clientX, e.clientY);
  };

  /* ── a click on a row (never a drag) opens the peek near the cursor ── */
  const openPeek = (id: string, cx: number, cy: number) => {
    const rt = root.current?.getBoundingClientRect();
    if (!rt) return;
    showTip(null); setMenu(null); setBub(-1);
    setPeek({ id, x: Math.min(rt.width - 356, Math.max(12, cx - rt.left + 16)), y: Math.max(64, cy - rt.top - 40) });
  };
  /* v1.2: only a bar part opens its query; a plain click anywhere else in the world closes an open peek or menu (a drag
     is never a click) */
  const onWorldClick = (e: React.MouseEvent) => {
    if (moved.current || (e.target as Element).closest("button")) return;
    const row = partOf(e.target)?.closest<HTMLElement>("[data-dbw=\"row\"]");
    const id = row?.dataset.id;
    if (!id) { setPeek(null); setMenu(null); setBub(-1); return; }
    if (peek?.id === id) { setPeek(null); return; }
    openPeek(id, e.clientX, e.clientY);
  };
  /* keep the peek inside the sheet once its height is known */
  const peekRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const p = peekRef.current, rt = root.current;
    if (!p || !rt || !peek) return;
    /* inside the sheet AND the part of it on screen: under the band where there is room, over it where there is not,
       and with no room at all the page first brings the whole sheet on screen */
    let v = visible();
    if (v.bottom - v.top < p.offsetHeight + 24) { wholeOnScreen(); v = visible(); }
    const hi = Math.min(rt.clientHeight, v.bottom) - p.offsetHeight - 12, lo = Math.min(Math.max(64, v.top + 12), Math.max(v.top + 12, hi));
    p.style.top = px(Math.max(lo, Math.min(peek.y, hi)));
    p.querySelector<HTMLButtonElement>(".dbw-cta")?.focus({ preventScroll: true });
  }, [peek]);

  /* ── Escape closes the top layer: the peek, then a menu, the key or the hawk's words ── */
  const anyOpen = !!peek || !!menu || bub >= 0;
  useEscapeLayer(anyOpen, () => {
    if (peek) { setPeek(null); return; }
    setMenu(null); setBub(-1);
  }, ESC_LEVEL.page);
  /* a click outside a menu or the peek closes it */
  useEffect(() => {
    if (!menu && !peek) return undefined;
    const c = (e: MouseEvent) => {
      const t = e.target as Element;
      /* the world's own clicks are its handler's (a bar opens, the background closes) */
      if (t.closest?.("[data-dbw-layer], [data-dbw-opener], [data-dbw=\"scroll\"]")) return;
      setMenu(null); setPeek(null);
    };
    document.addEventListener("click", c);
    return () => document.removeEventListener("click", c);
  }, [menu, peek]);

  const showMe = () => {
    if (glow) { setGlow(false); setNewsDone(true); recordVisit(); return; }
    setGlow(true);
    window.setTimeout(() => {
      const el = sc.current, r = el?.querySelector<HTMLElement>("[data-dbw=\"row\"][data-glow=\"1\"]");
      if (el && r) el.scrollTo({ top: Math.max(0, r.offsetTop - 90), behavior: calm() ? "auto" : "smooth" });
    }, 50);
  };

  /* ── drawing ── */
  const s = scale;
  const TW = s?.TW ?? 0, X = s?.X ?? (() => 0), tx = X(0);
  const showNews = news.length > 0 && !newsDone;
  const ruler = s ? dbRuler(s, nowMs) : [];
  const months = ruler.filter((m) => m.k === "month");

  /* v1.4 — the bar carries the List's Next words, at every zoom, on a white halo. Their x is set by `place` (refs, on every
     scroll), never by a render. v1.4.2: an offer's words are white on its ink, from the offer's own piece */
  const bar = (r: BwRow): React.ReactNode[] => {
    if (!s) return [];
    const out: React.ReactNode[] = [], y = (L.rh - L.bh) / 2, th = L.bh, rad = th / 2, my = L.rh / 2;
    let a0: number | null = null, b0 = 0, sb = 0, wa: number | null = null;
    const bb = barOf(r);
    if (bb.nodate) {
      /* no reply date (the phone's `ndRow`): its bar in the Queried colours to today, then a dashed tail fading out */
      const Q = QueryStatus.QUERIED, a = X(r.ev[0].d), b = X(0);
      out.push(<i key="nd" className="dbw-bar" data-dbw="bar" data-k="nodate" style={{ left: px(a), width: px(Math.max(3, b - a)), top: px(y), height: px(th), background: bandOf(Q), boxShadow: `inset 0 0 0 1px ${edgeOf(Q)}`, borderRadius: `${px(rad)} 0 0 ${px(rad)}` }} />);
      out.push(<i key="ndt" className="dbw-ndt" data-dbw="ndt" style={{ left: px(b), width: px(Math.max(0, X(28) - b)), top: px(y), height: px(th), borderColor: edgeOf(Q) }} />);
      a0 = a; b0 = b + (X(28) - b) * 0.5; sb = a + Math.max(3, b - a);
    } else {
      /* v1.4.2: the desktop's own bar (lib/deskBars). Its pieces already end where they should: nothing of a query past its
         date right of today, an offer's ink on to its answer-by date. A piece wider than its span grows left from its end */
      bb.pieces.forEach((g, i) => {
        const a = X(g.a), b = X(g.b);
        /* the current stage of a query that reached it today keeps its 3px least width, ending at today */
        if (b - a < 1 && !(g.k === "stage" && g.cur)) return;
        const k = `${i}`, ink = g.k === "opast" || (g.cur && stageOf(g.st) === "offer"), e = ink ? bandOf(g.st) : edgeOf(g.st);
        const rl = g.first ? px(rad) : "0", rr = g.end ? px(rad) : "0", radius = `${rl} ${rr} ${rr} ${rl}`;
        /* an edge on top and bottom; on the left at the bar's start, on the right at its end (a quiet tail fades, open) */
        const sh = `inset 0 1px 0 ${e},inset 0 -1px 0 ${e}${g.first ? `,inset 1px 0 0 ${e}` : ""}${g.end && g.k !== "quiet" ? `,inset -1px 0 0 ${e}` : ""}`;
        const gap = g.k === "stage" && !g.cur ? 2 : 0, bx = dbPieceBox(a, b - gap, g.k === "stage" ? 3 : 2), w = bx.w;
        b0 = Math.max(b0, b); sb = Math.max(sb, bx.left + w); if (a0 == null) a0 = bx.left;
        const box: React.CSSProperties = { left: px(bx.left), width: px(w), top: px(y), height: px(th), borderRadius: radius };
        const data = { "data-dbw": "bar", "data-k": g.k, "data-st": g.st, "data-cur": g.cur ? 1 : 0, "data-b": b.toFixed(1), "data-ink": ink ? 1 : 0 };
        if (g.k === "stage") {
          out.push(<i key={k} className={`dbw-bar${g.sheen ? " sh" : ""}`} {...data}
            style={{ ...box, ...(g.cur ? { background: bandOf(g.st), boxShadow: sh } : cssOf(segBg({ ...SEG0, st: g.st }))) }} />);
        } else if (g.k === "ahead") {
          out.push(<i key={k} className="dbw-bar ah" {...data} style={{ ...box, background: bandOf(g.st), boxShadow: sh }} />);
        } else if (g.k === "opast") {
          /* Phase 1: an offer past its answer-by date — a fine pinstripe in two inks, the second the ink lightened 10% */
          out.push(<i key={k} className="dbw-bar" {...data} style={{ ...box, background: dbPinstripe(bandOf(g.st)), boxShadow: sh }} />);
        } else {
          const quiet = g.k === "quiet";
          out.push(<i key={k} className="dbw-bar" {...data}
            style={{ ...box, background: hatchAt(g.st, a), boxShadow: sh, ...(quiet ? { WebkitMaskImage: QUIET_FADE, maskImage: QUIET_FADE } : {}) }} />);
        }
      });
      if (bb.wordsFrom != null) wa = X(bb.wordsFrom);
      if (bb.bang) {
        /* the "!" at the date: navy; white with an ink ring and an ink "!" for an offer past its answer-by date */
        const d = bb.bang, x = X(d.d), sz = Math.min(18, th + 2), ink = bandOf(QueryStatus.OFFER);
        out.push(<i key="!" className={`dbw-ovd${d.k === "navy" ? "" : ` ${d.k}`}`} data-dbw="due-mark" data-bang={d.k} data-day={d.d} data-x={x.toFixed(1)} data-r={sz / 2}
          title={d.k === "inv" ? "Past its answer-by date" : "Past its reply date"}
          style={{ left: px(x), top: px(my), width: px(sz), height: px(sz), fontSize: px(sz * 0.7), lineHeight: px(sz), ...(d.k === "inv" ? { color: ink, boxShadow: `0 0 0 2px ${ink}` } : {}) }}>!</i>);
      }
      /* Phase 5: a mark at each logged nudge — the query card's nudge glyph, the "!" in a ring */
      (bb.nudges ?? []).forEach((n) => out.push(<i key={`n${n}`} className="dbw-mk dbw-nm" data-dbw="evmark" data-k="nudge" data-day={n} data-x={X(n).toFixed(1)} data-r={L.mk / 2} title="You nudged" style={{ left: px(X(n)), top: px(my), width: px(L.mk), height: px(L.mk) }}>{NUDGE_MARK}</i>));
    }
    /* v1.3 (ref `.shd`): the lift's shadow, under the bar's full length and shaped to its rounded ends — first in the
       row so every piece draws over it; it shows only while the row is lifted (`.hov`) */
    if (a0 != null && sb > a0) {
      out.unshift(<i key="shd" className="dbw-shd" data-dbw="shadow" aria-hidden="true" style={{ left: px(a0), width: px(sb - a0), top: px(y), height: px(th), borderRadius: px(rad) }} />);
      /* the lifted bar's ground: its own box, NOT lifted, live only while its row is lifted — so the pointer that lifted it
         (in its bottom 2px, or a rounded corner the lift moves away) still holds it and still opens it */
      out.unshift(<i key="hit" className="dbw-hit" data-dbw="hit" aria-hidden="true" style={{ left: px(a0), width: px(sb - a0), top: px(y), height: px(th), borderRadius: px(rad) }} />);
    }
    /* Dashboard "Coming up" v1 (Nick, 28 Nov): no vertical mark at the bar's end at any level — the bar's rounded end is the date */
    /* the marks, at every zoom: materials asked for, and a pass */
    r.ev.forEach((e, i) => {
      const k = markOf(e.status);
      if (!k) return;
      out.push(<i key={`m${i}`} className={`dbw-mk${k === "pass" ? " pass" : ""}`} data-dbw="evmark" data-k={k} data-day={e.d} data-x={X(e.d).toFixed(1)} data-r={L.mk / 2} style={{ left: px(X(e.d)), top: px(my), width: px(L.mk), height: px(L.mk) }} dangerouslySetInnerHTML={{ __html: MARK_SVG[k] }} />);
    });
    /* v1.4: the List's Next words, at every zoom: `place` sets their x from the bar's start and end, kept here */
    const q = rowOf(r.id);
    /* v1.4.1: a query with no dated history has no bar; its words stand beside today */
    if (q && !r.ev.length) out.push(<span key="wd" className="dbw-wd" data-dbw="words" data-nobar="1" data-a={X(0).toFixed(1)} data-b={X(0).toFixed(1)} data-end={X(0).toFixed(1)} style={{ left: px(X(0) + 12), top: px(y + (th - 18) / 2) }}>{birdsWords(q, nowMs)}</span>);
    else if (a0 != null && q) {
      /* v1.4.2: an offer's words start at the offer, in white on its ink ("inv"); beside it, in body colour, where they do not fit */
      const from = wa ?? a0;
      out.push(<span key="wd" className={`dbw-wd${wa != null ? " inv" : ""}`} data-dbw="words" data-a={from.toFixed(1)} data-b={b0.toFixed(1)} data-end={b0.toFixed(1)} style={{ left: px(from + 14), top: px(y + (th - 18) / 2) }}>{birdsWords(q, nowMs)}</span>);
    }
    return out;
  };

  /** v1.4 — the status disc: the current stage's glyph on its band, with an edge ring; a closed query shows the stage it
   *  reached, on the pass's grey */
  const disc = (r: BwRow, sz: number, g: number) => {
    const st = reachedStatus(r), on = r.closed ? QueryStatus.REJECTED : st;
    return <span className="dbw-dsc" data-dbw="disc" data-st={st} style={{ width: sz, height: sz, background: bandOf(on), color: r.closed ? STAGE_INK : bandInk(st), boxShadow: `0 0 0 1px ${ringOf(on)}` }}><StatusDot status={st} overrideSize={g} decorative tone="inherit" /></span>;
  };

  /* v1.4 — the card (the landing page's): the disc, the name and agency, one sentence, the one action, "Open query card" */
  const peekRow = peek ? byId.get(peek.id) ?? null : null;
  const peekBody = peekRow ? (() => {
    const q = rowOf(peekRow.id), c = q ? birdsCard(q, nowMs) : null;
    const open = () => { const id = peekRow.id; setPeek(null); onOpen(id, order); };
    return (
      <div ref={peekRef} className="dbw-peek" data-dbw="peek" data-dbw-layer="" data-id={peekRow.id} data-k={c?.k ?? ""} role="dialog" aria-label={`${peekRow.name}: where the query stands`} style={{ left: px(peek!.x), top: px(peek!.y) }}>
        <div className="dbw-ph">
          {disc(peekRow, 36, 22)}
          <div><b>{peekRow.name}</b>{peekRow.agency ? <small>{peekRow.agency}</small> : null}</div>
          <button type="button" className="dbw-x" data-dbw="peek-close" aria-label="Close" onClick={() => setPeek(null)}>{SV(IC.x)}</button>
        </div>
        {c ? <p className="dbw-lead" data-dbw="peek-lead">{c.lead.map((x, i) => (x.b ? <b key={i}>{x.t}</b> : <React.Fragment key={i}>{x.t}</React.Fragment>))}</p> : null}
        <div className="dbw-pf">
          {c?.act ? <button type="button" className="dbw-cta" data-dbw="peek-act" data-mode={c.act.mode} onClick={() => { const id = peekRow.id, m = c.act!.mode; setPeek(null); onAct(id, m, order); }}>{c.act.label}</button> : null}
          <button type="button" className={c?.act ? "dbw-lk" : "dbw-cta"} data-dbw="peek-open" onClick={open}>Open query card</button>
        </div>
      </div>
    );
  })() : null;

  return (
    <div ref={root} className={`dbw${arrive ? " arrive" : ""}`} data-dbw="sheet" style={{ "--dbw-nc": px(s?.nc ?? 250) } as React.CSSProperties} data-zoomed={zoomed ? 1 : 0} data-arrival="pending"
      data-rh={L.rh} data-bh={L.bh} data-compact={compact ? 1 : 0} data-fith={fitH}
      data-n={order.length} data-quietdays={quietDays} data-news={news.length} data-glow={glow ? 1 : 0} data-flown={flyId ?? ""}>
      {/* ── the band: one 56px navy line ── */}
      <div ref={bandRef} className="dbw-band" data-dbw="band" data-qcnav="bar" data-view="birds" data-n={total}>
        <button type="button" className="dbw-hk" data-dbw="hawk" data-dbw-opener="" aria-label="What the hawk has noticed" onClick={() => { setMenu(null); setPeek(null); setBub((b) => (lines.length ? b + 1 : -1)); }}>
          <img src={BW_HAWK} alt="" />
        </button>
        {/* Queries: Birds-eye first v1 — the switch and Find (QcNavBar, from the page); "N queries sent" left the band */}
        {lead}
        <span className="dbw-sp" />
        {showNews ? (
          <button type="button" className={`dbw-since${arrive ? " in" : ""}`} data-dbw="since" onClick={showMe}>
            <i aria-hidden="true" /><span>{news.length} {news.length === 1 ? "thing" : "things"} changed since {seenLabel(seenDay, nowMs)}</span><b>{glow ? "Done" : "Show me"}</b>
          </button>
        ) : null}
        {/* Birds-eye first v1.1 (B): the List's Sort and Group (QcSortGroup, from the page), before the zoom */}
        {tools}
        {/* v1.2: the zoom control takes the levels' place — − [slider] +, the slider logarithmic from fit-all to a month */}
        <div className="dbw-zoom" role="group" aria-label="Zoom" data-dbw="zoom">
          <button type="button" data-dbw="zoom-out" aria-label="Zoom out" onClick={() => zoomTo(zRef.current / DB_ZOOM_STEP)}>{SV(IC.minus, 2.2)}</button>
          <input type="range" min={0} max={100} step={1} data-dbw="zoom-range" aria-label="Zoom" value={s ? zoomToSlider(s.z, s.zmax) : 0}
            onChange={(e) => { if (s) zoomTo(sliderToZoom(Number(e.currentTarget.value), s.zmax)); }} />
          <button type="button" data-dbw="zoom-in" aria-label="Zoom in" onClick={() => zoomTo(zRef.current * DB_ZOOM_STEP)}>{SV(IC.plus, 2.2)}</button>
        </div>
        <button type="button" className="dbw-ib" data-dbw="to-today" aria-label="Back to today" title="Back to today" onClick={() => toToday(true)}>{SV(IC.tgt, 1.8)}</button>
        <button type="button" className={`dbw-ib${menu === "more" ? " on" : ""}`} data-dbw="more" data-dbw-opener="" aria-label="More" aria-haspopup="menu" aria-expanded={menu === "more"} onClick={() => { setBub(-1); setMenu((m) => (m === "more" ? null : "more")); }}>{SV(IC.more, 2.4)}</button>
      </div>

      {/* ── the world ── */}
      <div ref={sc} className="dbw-sc" data-dbw="scroll" onScroll={() => { edges(); place(); }} onPointerMove={onMove} onPointerLeave={onLeave} onPointerDown={onDown} onDoubleClick={onDbl} onClick={onWorldClick}>
        <div ref={inner} className="dbw-inner" style={{ width: px(TW) }}>
          <div className="dbw-ruler" data-dbw="ruler" style={{ width: px(TW) }}>
            <span className="dbw-rnc" data-dbw="agent-head">Agent</span>
            <div className="dbw-rt" style={{ width: px(TW) }}>
              <span className="dbw-fz" style={{ left: px(tx), right: 0 }} />
              {ruler.map((m) => m.k === "month"
                ? <React.Fragment key={`m${m.d}`}><span className="dbw-rk m" style={{ left: px(m.x) }} /><span className="dbw-rm" data-dbw="rm" data-k="month" style={{ left: px(m.x) }}>{m.t}</span></React.Fragment>
                : m.k === "tick" ? <span key={`t${m.d}`} className="dbw-rk" style={{ left: px(m.x) }} />
                  : <span key={`d${m.d}`} className="dbw-rm wk" data-dbw="rm" data-k="day" style={{ left: px(m.x - 2) }}>{m.t}</span>)}
              <span ref={tp} className="dbw-tpill" data-dbw="today-pill" style={{ left: px(tx) }}
                onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>Today</span>
              <span ref={hc} className="dbw-hchip" data-dbw="cursor-chip" hidden />
            </div>
          </div>
          {months.map((m) => <span key={`g${m.d}`} className="dbw-gridl" style={{ left: px(m.x) }} />)}
          <span className="dbw-fz dbw-fzw" style={{ left: px(tx), width: px(Math.max(0, TW - tx)) }} />
          {groups.length === 0 ? <p className="dbw-none" data-dbw="none">No queries match these filters.</p> : null}
          {view.map((t) => {
            const solo = !t.wn || t.k !== "act", shut = !t.head ? false : !t.wn ? shutFlat(t.k) : solo ? shutPile(t.k) : shutTop(t.k);
            const dot = t.wn ? ghDot(t.k) : undefined;
            const head = (k: string, label: string, n: number, folds: boolean) => (
              <div className={`dbw-gh${folds ? " shut" : ""}`} data-dbw="group" data-qcgh="head" data-g={k} data-n={n} data-folded={folds ? 1 : 0} style={{ width: px(TW) }}>
                <i className="dbw-gtl" data-dbw="head-line" style={{ left: px(tx) }} />
                <div className="dbw-ghl">
                  <button type="button" data-dbw="fold" aria-expanded={!folds} onClick={() => (t.wn ? fold(k) : foldFlat(k))}>{SV(IC.chev, 2.4)}{dot ? <i className="qcgh-dot" data-qcgh="dot" aria-hidden="true" style={{ background: dot }} /> : null}{label} <em data-dbw="group-count">{n}</em></button>
                </div>
              </div>
            );
            /* each heading sticks inside its own block, so one leaves as the next arrives */
            return (
              <div key={t.k} className="dbw-blk">
                {t.head ? head(t.k, t.label, t.n, shut) : null}
                {shut ? null : t.piles.map((g) => (
                  <div key={g.k} className="dbw-blk">
                    {/* v1.4.2: under Needs action each pile is a slim 24px line — the panel's dot, its name in small capitals, its count */}
                    {solo ? null : <div className="dbw-sl" data-dbw="pile" data-g={g.k} data-n={g.rows.length} style={{ width: px(TW) }}><div><i className="dt" data-dbw="pile-dot" style={{ background: SW172[g.k] }} />{g.label}<em data-dbw="group-count">· {g.rows.length}</em></div></div>}
                    {g.rows.map((r) => (
            <div key={r.id} className={`dbw-row${pileOf.get(r.id) === "closed" ? " closedg" : ""}${peek?.id === r.id ? " sel" : ""}${flyId === r.id ? " fly" : ""}${glow && newsIds.has(r.id) ? " glow" : ""}`}
                      data-dbw="row" data-id={r.id} data-g={g.k} data-glow={glow && newsIds.has(r.id) ? 1 : 0} data-due={r.due ?? ""} data-closed={r.closed ? 1 : 0} data-you={r.you ? 1 : 0} data-first={r.ev[0]?.d ?? ""}
                      style={{ height: px(L.rh) }} tabIndex={0} role="button" aria-label={`${r.name}${r.agency ? `, ${r.agency}` : ""}: ${stageWord(r.status)}`}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const b = e.currentTarget.getBoundingClientRect(); openPeek(r.id, b.left + 24, b.top + b.height / 2); } }}>
                      <div className="dbw-nc" data-dbw="who">{compact ? disc(r, DB_DISC_COMPACT, 16) : disc(r, DB_DISC, 20)}<span><b>{r.name}</b>{r.agency ? <small>{r.agency}</small> : null}</span></div>
                      <div className="dbw-tr" data-dbw="track" style={{ width: px(TW), height: px(L.rh) }}>{bar(r)}
                        {/* Birds-eye first v1.1 (D1): a query waiting on the agent with a reply date says so just after
                            the Today line, in the bar's typeface — whole, and only while wholly in view (`place`). Nick's
                            ruling, 18 Dec: only a reply date still ahead (as the ref draws it); a date already passed is
                            never written after Today */}
                        {!r.you && !r.closed && r.due != null && r.due > 0 ? <span className="dbw-rx" data-dbw="reply" style={{ left: px(tx + DB_RX_GAP) }} hidden>reply expected {dm(r.due, nowMs)}</span> : null}</div>
                    </div>
                    ))}
                  </div>
                ))}
              </div>
            );
          })}
          <div style={{ height: 24 }} />
          <i ref={hl} className="dbw-hl" data-dbw="cursor-line" hidden />
          <span className={`dbw-tline${arrive ? " in" : ""}`} data-dbw="today-line" style={{ left: px(tx) }} />
        </div>
      </div>
      {/* v1.3: a 28px fade from white over each side of the chart (below the ruler) while there is more off that side */}
      <i ref={efl} className="dbw-efd l" data-dbw="fade-l" data-on="0" aria-hidden="true" />
      <i ref={efr} className="dbw-efd r" data-dbw="fade-r" data-on="0" aria-hidden="true" />
      <button ref={tedge} type="button" className="dbw-tedge" data-dbw="today-edge" hidden onClick={() => toToday(true)} />
      {/* v1.2: zoomed in, a navy "See it all" floats at the card's bottom centre and returns to fit all */}
      <button type="button" className="dbw-fit" data-dbw="fit" hidden={!zoomed} onClick={fitAll}>See it all</button>
      <div className={`dbw-zl${hint ? "" : " gone"}`} data-dbw="zoom-hint" aria-hidden="true">Drag anywhere to move · pinch or Ctrl + scroll to zoom</div>

      {/* ── the layers ── */}
      {menu === "more" ? (
        <div className="dbw-menu" data-dbw="more-menu" data-dbw-layer="" role="menu" aria-label="More" style={{ right: 12 }}>
          <button type="button" role="menuitem" data-dbw="key-btn" onClick={() => setMenu("key")}>{SV(IC.key, 1.8)}<span>What the colours mean</span></button>
          <button type="button" role="menuitem" data-dbw="export" onClick={() => { setMenu(null); onExport(); }}>{SV(IC.exp, 1.8)}<span>Export</span></button>
        </div>
      ) : null}
      {menu === "key" ? (
        <div className="dbw-key" data-dbw="key" data-dbw-layer="" role="dialog" aria-label="What the colours mean">
          <div className="dbw-kh"><h4>What the colours mean</h4><button type="button" className="dbw-x" aria-label="Close" onClick={() => setMenu(null)}>{SV(IC.x)}</button></div>
          {KEY_STAGES.map(([st, t]) => <div key={st} className="dbw-kr" data-dbw="swatch"><i style={{ background: bandOf(st), boxShadow: `inset 0 0 0 1px ${edgeOf(st)}` }} />{t}</div>)}
          <div className="dbw-kr"><i style={{ background: fadedBand(QueryStatus.PARTIAL_SENT), boxShadow: `inset 0 0 0 1px ${fadedEdge(QueryStatus.PARTIAL_SENT)}` }} />An earlier stage</div>
          <div className="dbw-kr"><i style={{ background: hatchOf(QueryStatus.QUERIED), boxShadow: `inset 0 0 0 1px ${edgeOf(QueryStatus.QUERIED)}` }} />Past its reply date</div>
          <div className="dbw-kr"><i data-dbw="key-quiet" style={{ background: hatchOf(QueryStatus.QUERIED), boxShadow: `inset 0 1px 0 ${edgeOf(QueryStatus.QUERIED)},inset 0 -1px 0 ${edgeOf(QueryStatus.QUERIED)}`, WebkitMaskImage: QUIET_FADE, maskImage: QUIET_FADE }} />Gone quiet</div>
          <div className="dbw-kr"><span className="dbw-km" dangerouslySetInnerHTML={{ __html: MARK_SVG.partial }} />Materials asked for</div>
          <div className="dbw-kr"><span className="dbw-km pass" dangerouslySetInnerHTML={{ __html: MARK_SVG.pass }} />Agent passed</div>
        </div>
      ) : null}
      {bub >= 0 && lines.length ? (
        <div className="dbw-bub" data-dbw="bubble" data-dbw-layer="" data-i={bub % lines.length} role="status">{lines[bub % lines.length]}<small>Click the hawk again for another</small></div>
      ) : null}
      {peekBody}
      {toast ? <div className="dbw-toast" data-dbw="toast" role="status">{toast}</div> : null}
      {typeof document === "undefined" ? null : createPortal(<div ref={tipEl} className="dbw-tip" data-dbw="tooltip" hidden />, document.body)}
    </div>
  );
};

