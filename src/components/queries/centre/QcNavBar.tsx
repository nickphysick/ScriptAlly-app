/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Queries: Birds-eye first v1 (design-refs/queries-birds-eye-first-v1/) — ONE NAVY BAR TOPS BOTH VIEWS of the desktop
 * Query Centre. It replaces the light bar above the list card (Query Centre v153's `QcBar153`, which wrapped the shared
 * `shell/ListBar`; the Contact list still mounts ListBar and is untouched). Left to right: the hawk, the view switch
 * (Birds-eye, then List), Find, a gap that takes the spare width, then the view's own controls.
 *   - BIRDS-EYE: the bar IS Birds-eye's own band (DeskBirds `.dbw-band`): its hawk, its zoom,
 *     back to today and ⋯, as built. The switch and Find reach it through `QcNavLead` (a context, so DeskBirds needs no
 *     new prop from the page that builds it). Its "N queries sent" title is gone: the page header says it.
 *   - LIST: `QcListNav` draws the same band (the same `.dbw-band` / `.dbw-hk` rules, deskBirds.css) at the top of the
 *     list card, with Sort, Group and Export as three 36px icon buttons. Each opens exactly what the light bar's labelled
 *     button opened: the shared SortChipMenu, the Group RadioMenu151, the page's export.
 *   - ONE LINE AT EVERY DESKTOP WIDTH: Find shrinks first, to FIND_MIN; still short, the zoom's slider hides
 *     (`data-fit="tight"` on the band, measured on every resize: `useNavFit`).
 * ⚠️ `/` IS NOT BOUND HERE: it is `SHORTCUTS.qcFind`, bound once in useQcListKeys, which focuses the page's find ref.
 * ⚠️ THE SEARCH MATCHES THE AGENT'S NAME AND AGENCY ONLY (lib/qcSummary `matchesFind`), so its words say so.
 * ⚠️ THE HOOKS ARE THE LIGHT BAR'S (`data-qc151="switch"`, `data-qc151="find"`, `data-qc153="group"` …) so the probes
 *    written against it still find the parts; the switch also carries `data-qc150="switch"`, the getting-started
 *    step's pointer.
 */
import React, { createContext, useLayoutEffect, useRef } from "react";
import { usePopover } from "../../shell/ListPills";
import { RadioMenu151 } from "./QcToolbar140";
import { SortChipMenu } from "../../shell/SortChip";
import { QC_LIST_SORT_FIELDS, QC_LIST_SORT_NAMED, sort151Of, sortValue151 } from "../../../lib/cardsSort";
import { GROUP_1522, GROUP_MENU_HEAD, PACKAGE_LOCKED_LINE } from "../../../lib/qc1522";
import type { GroupBy } from "../../../lib/qcCalView";
import type { Sort151 } from "../../../lib/qc151";
import { FIND_PLACEHOLDER } from "../../../lib/qc153";
import { BW_HAWK } from "../../phone/birds/BirdsWorld";
/* ⚠️ deskBirds.css (the band's own rules) is NOT imported here: DeskBirds imports it, and importing it from this earlier
   module moved it ahead of qcv151.css, whose `.qc151 :where(div, span …) { font-family: inherit }` then outranked
   `.dbw`'s own type — Birds-eye's words turned Playfair. Queries.tsx always loads DeskBirds. */
import "./qcNavBar.css";

export type QcNavView = "list" | "birds";
/** Find's narrowest before the zoom's slider gives way (the light bar's FIND_MIN, shell/ListBar) */
export const NAV_FIND_MIN = 160;
/** Birds-eye first v1 (B3) — the 11px dot before each top-level group heading's title, in both views (the ref's `.cm`).
 *  Only these three groups (What's next's top level) get one; keyed as lib/birdsPiles' tops and the List's sections are. */
export const GH_DOT = { act: "#dfa697", window: "#cfd5e0", closed: "#aaa59d" } as const;
export const ghDot = (k: string): string | undefined => (GH_DOT as Record<string, string>)[k];
export const NO_GROUPING = { key: "none", label: "No grouping", line: "One list, in the order you sort by" } as const;

/* the switch's icons: the ref's (Birds-eye's staggered lines, the List's even ones) */
const BE_I = <svg viewBox="0 0 16 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M1 2h8M4 7h11M2 12h6" /></svg>;
const LIST_I = <svg viewBox="0 0 16 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M1 2h14M1 7h14M1 12h14" /></svg>;
const FIND_I = <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" /></svg>;
const CROSS = <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" /></svg>;
const SORT_I = <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3v14M6 17l-3-3M6 17l3-3M14 17V3M14 3l-3 3M14 3l3 3" /></svg>;
const GROUP_I = <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="14" height="5" rx="1.2" /><rect x="3" y="12" width="14" height="5" rx="1.2" /></svg>;
const EXPORT_I = <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3v10M10 13l-4-4M10 13l4-4M3 16h14" /></svg>;

/** the switch and Find, as the page hands them to whichever view is drawn (Birds-eye reads them from here) */
export const QcNavLead = createContext<React.ReactNode>(null);

export const QcNavSwitch: React.FC<{ view: QcNavView; onView: (v: QcNavView) => void; loading: boolean }> = ({ view, onView, loading }) => (
  <div className="qcn-vs" role="group" aria-label="View" data-qc151="switch" data-qc150="switch">
    <button type="button" aria-pressed={view === "birds"} data-v="birds" disabled={loading} onClick={() => onView("birds")}>{BE_I}Birds-eye</button>
    <button type="button" aria-pressed={view === "list"} data-v="list" disabled={loading} onClick={() => onView("list")}>{LIST_I}List</button>
  </div>
);

export const QcNavFind: React.FC<{ value: string; onChange: (v: string) => void; inputRef?: React.Ref<HTMLInputElement>; disabled?: boolean }> = ({ value, onChange, inputRef, disabled }) => (
  <label className="qcn-find" data-qc151="find" data-qc140="find" data-qcnav="find">
    {FIND_I}
    <input ref={inputRef} value={value} onChange={(e) => onChange(e.target.value)} placeholder={FIND_PLACEHOLDER} aria-label={FIND_PLACEHOLDER} autoComplete="off" disabled={disabled} />
    {value
      ? <button type="button" className="qcn-findx" aria-label="Clear the search" data-qc151="find-clear" onClick={() => onChange("")}>{CROSS}</button>
      : <kbd aria-hidden="true">/</kbd>}
  </label>
);

/** the fold, read from the band as drawn: the zoom's slider hides only while the band overflows with Find at its least */
export function fitNav(band: HTMLElement): "" | "tight" {
  band.removeAttribute("data-fit");
  if (band.scrollWidth <= band.clientWidth + 1) return "";
  band.setAttribute("data-fit", "tight");
  return "tight";
}
/** measured after every render (a label can change the room) and on every resize of the band */
export function useNavFit(ref: React.RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => { const b = ref.current; if (b && b.clientWidth > 0) fitNav(b); });
  useLayoutEffect(() => {
    const b = ref.current;
    if (!b || typeof ResizeObserver === "undefined") return undefined;
    let raf = 0;
    const ro = new ResizeObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (b.clientWidth > 0) fitNav(b); }); });
    ro.observe(b);
    return () => { ro.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [ref]);
}

type Pop = "sort" | "group";
export interface QcListNavProps {
  lead: React.ReactNode;
  /** Sort, Group and Export: the List's own (false while Birds-eye is chosen but not yet drawn) */
  controls?: boolean;
  loading: boolean;
  /** the rows the list shows (Export's count) */
  showing: number;
  sort: Sort151;
  onSort: (s: Sort151) => void;
  group: GroupBy;
  onGroup: (g: GroupBy) => void;
  packageOk: boolean;
  onExport: () => void;
}

export type QcSortGroupProps = Pick<QcListNavProps, "loading" | "sort" | "onSort" | "group" | "onGroup" | "packageOk">;
/** Birds-eye first v1.1 (B) — the List's Sort and Group buttons and their two menus, ONE component for both views: the List's
 *  band draws it before Export, Birds-eye's band before its zoom (through `QcNavTools`). Both read and write the List's own
 *  sort and group state and memory, so a choice made in either view is the other's. */
export const QcSortGroup: React.FC<QcSortGroupProps> = (p) => {
  const pop = usePopover<Pop>();
  const sortV = sortValue151(p.sort);
  const sortF = QC_LIST_SORT_NAMED.find((f) => f.key === sortV.key) ?? null;
  const sortLabel = `Sort: ${sortF ? (sortF.chip ? sortF.chip(sortV.reversed) : sortF.label) : "Order"}`;
  const groupLabel = `Group: ${GROUP_1522.find((g) => g.key === p.group)?.label ?? "None"}`;
  return (
    <>
      <button type="button" className="dbw-ib qcn-ib" data-qc153="sort" data-qcnav="sort" aria-haspopup="menu" aria-expanded={pop.open === "sort"} disabled={p.loading}
        aria-label={sortLabel} title={sortLabel} onClick={(e) => pop.toggle("sort", e.currentTarget)}>{SORT_I}</button>
      <button type="button" className="dbw-ib qcn-ib" data-qc153="group" data-qc151="group" data-qcnav="group" aria-haspopup="menu" aria-expanded={pop.open === "group"} disabled={p.loading}
        aria-label={groupLabel} title={groupLabel} onClick={(e) => pop.toggle("group", e.currentTarget)}>{GROUP_I}</button>
      {pop.open === "sort" && pop.anchor
        ? <SortChipMenu anchor={pop.anchor} fields={QC_LIST_SORT_FIELDS} value={sortV} ns="qc153" heading="Sort by" note={null}
            onChange={(v) => p.onSort(sort151Of(v))} />
        : null}
      {pop.open === "group" && pop.anchor
        ? <RadioMenu151 anchor={pop.anchor} title={GROUP_MENU_HEAD} k="group" value={p.group} plainHead
            opts={[...GROUP_1522.map((o) => {
              const locked = !!o.pro && !p.packageOk;
              return { key: o.key, label: o.label, line: locked ? PACKAGE_LOCKED_LINE : o.line, pro: o.pro, locked };
            }), { ...NO_GROUPING, divide: true }]}
            onPick={(v) => { p.onGroup(v as GroupBy); pop.close(); }} />
        : null}
    </>
  );
};
/** Birds-eye first v1.1 (B) — the Sort and Group buttons for Birds-eye's band, from the page (as `QcNavLead`) */
export const QcNavTools = createContext<React.ReactNode>(null);

/** the List's navy bar: the hawk, the switch and Find, then Sort, Group and Export as icons */
export const QcListNav: React.FC<QcListNavProps> = (p) => {
  const ref = useRef<HTMLDivElement>(null);
  useNavFit(ref);
  const exportLabel = `Export ${p.showing} ${p.showing === 1 ? "query" : "queries"}`;
  return (
    <div ref={ref} className="dbw-band qcn-band" data-qcnav="bar" data-view={p.controls === false ? "birds" : "list"}>
      <span className="dbw-hk qcn-hk" aria-hidden="true"><img src={BW_HAWK} alt="" /></span>
      {p.lead}
      <span className="dbw-sp" />
      {p.controls === false ? null : <>
      <QcSortGroup loading={p.loading} sort={p.sort} onSort={p.onSort} group={p.group} onGroup={p.onGroup} packageOk={p.packageOk} />
      <button type="button" className="dbw-ib qcn-ib" data-qc153="export" data-qcnav="export" disabled={p.loading || p.showing === 0}
        aria-label={exportLabel} title={exportLabel} onClick={p.onExport}>{EXPORT_I}</button>
      </>}
    </div>
  );
};
