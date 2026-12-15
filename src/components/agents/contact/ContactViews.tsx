/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Contact list rows v1.3 · Phase 2 — THE AGENTS LIST'S SMART FILTER PANEL (design-refs/contact-list-rows-v1-3, "v4.18").
 * The card is the shared shell/FilterPanel (its navy head and Clear all), reused unchanged; this file says what the Agents
 * list's sections, counts and writes are, top to bottom:
 *
 *   head            "Filter"; while a filter is on, "{x} of {n}" beside it, and Clear all
 *   pairs           Queried · Not queried; Open · Closed (Contact list tidy v1: the word, then its count; neither chosen
 *                   at rest; a zero is not pressable)
 *   Minimum fit     five stars: star k is fit ≥ k, the chosen star again clears; while a minimum is set and some agents are
 *                   unrated, a switch row "Include the {n} not rated" (tidy v1; v1.3's dashed "Not rated" pill retired).
 *                   Fit is the writer's own starRating, never derived from genres.
 *   Genres sought   the four genres most carried on this list (the book's first, ticked) — their order FIXED once the panel
 *                   opens; a genre picked from search joins after them. "Find another genre": the matches open INLINE in
 *                   the panel (never a popover), at most 168 high, then scrolling; ↑ ↓ Enter Esc, Backspace on an empty
 *                   field removes the last pick. Contact list tidy v2: the field is HIDDEN AT REST — a 28px magnifier at the
 *                   right of the title row opens it under the pills, focused (180ms fade-down); a pick keeps it open and
 *                   focused; Esc, or leaving it empty, closes it and gives the focus back to the magnifier
 *   Reply time      a two-handle range 1–16+ weeks (handles never cross; keyboard too); its readout beside the title; while
 *                   the range is narrowed and some agents' reply time is not known, a switch row "Include the {n} not
 *                   known", ON from the moment a range is set (as built)
 *   drop-downs      Contact list tidy v2 (design-refs/contact-list-tidy-v2) — three fields, in this order, replacing tidy v1's
 *                   Location row and its two bottom pairs:
 *                     Always replies   Any · Yes (`alwaysReply: "yes"`) · No (`"no"`)
 *                     Profile health   Any · Complete (`profile: "full"`) · Gaps (`"gaps"`; List health's own rule, `lhGaps`)
 *                     Location         Any · each country with an agent on this list, its flag first (`countries`)
 *                   Each opens its options directly beneath it, in the panel's flow; one open at a time; choosing closes it;
 *                   Esc closes it and gives the focus back to the field. Any clears that filter. What each counts and
 *                   matches is unchanged (lib/contactPanel `panelCounts`, lib/contactList `matchesContactFilters`).
 *
 * ⚠️ ONE FILTER STATE: every control writes `ContactFilters` through `onFilters`; every count is lib/contactPanel
 *    `panelCounts`, FACETED. A chosen option clicked again clears it.
 * ⚠️ NOT DRAWN, STILL HONOURED: `status`, `action`, `mats`, `always`, `missing` and the set: from a link they filter, show
 *    as applied chips, and Clear all clears them.
 * ⚠️ HEIGHT: the panel grows with its content (Location or the genre matches open) up to the room below its sticky top,
 *    then scrolls inside itself (overscroll contained). It never cuts anything off.
 * ⚠️ ITS HOOKS ARE `data-clq`: sections `data-clq-sec`, options `data-clq-opt` with their count in `data-n`.

 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { AgentFacts, ContactFilters } from "../../../lib/contactList";
import { RT_MAX, RT_MIN, rtWords } from "../../../lib/contactList";
import { panelCounts, panelSummary, type PanelCounts } from "../../../lib/contactPanel";
import { railOn, toggleGenre, type Sets } from "../../../lib/contactV27";
import { FILTER_TICK, FilterPanel } from "../../shell/FilterPanel";
import { flagFor } from "../../../lib/territory";
import "flag-icons/css/flag-icons.min.css";
import "../../queries/centre/qcv153.css";
import "../../queries/centre/qcv1531.css";
import "../../queries/centre/qcv154.css";
import "../../queries/centre/qcv156.css";
import "./contactQcLayout.css";
import "./contactPanel.css";

/** the quick genre pills */
export const GENRES_SHOWN = 4;
/** the genres' order: the book's first, then by how many agents carry it, then A to Z */
export const orderGenres = <G extends { key: string }>(g: readonly G[], hit: (k: string) => boolean): G[] =>
  [...g].sort((a, b) => Number(hit(b.key)) - Number(hit(a.key)));
/** the suggestion list's height before it scrolls */
export const SUGS_MAX = 168;

export interface ContactViewsProps {
  all: readonly AgentFacts[];
  filters: ContactFilters;
  onFilters: (f: ContactFilters) => void;
  sets: Sets;
  /** Find (and any page-level pool) — every count is taken inside it */
  pool: (x: AgentFacts) => boolean;
  genreLabel: (key: string, raw: string) => string;
  /** a genre the manuscript in scope carries */
  genreHit?: (key: string) => boolean;
  showing: number;
  /** Clear all: every filter, drawn here or not, and the set */
  onReset: () => void;
  loading?: boolean;
}

/** the summary beside "Filter", put into the shared shell's head through a portal (the shell is reused unchanged) */
const HeadSummary: React.FC<{ text: string | null }> = ({ text }) => {
  const probe = useRef<HTMLSpanElement>(null);
  const [head, setHead] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => { setHead(probe.current?.closest(".fp")?.querySelector<HTMLElement>(":scope > .fp-hd") ?? null); }, []);
  return (<><span ref={probe} hidden />{head && text ? createPortal(<small className="clr-sum" data-clq="summary" aria-live="polite">{text}</small>, head) : null}</>);
};

interface PairOpt { k: string; label: string; n: number; on: boolean; press: () => void }
/** Contact list tidy v1 — a row of two quick-pick buttons: the word on the left, its count on the right; a chosen one pressed
 *  again clears it; a zero is not pressable unless it is the choice. Tidy v2: word and count on one line at every width */
const Pair: React.FC<{ label: string; opts: [PairOpt, PairOpt]; loading: boolean }> = ({ label, opts, loading }) => (
  <div className="clr-q" role="group" aria-label={label}>
    {opts.map((o) => (
      <button key={o.k} type="button" aria-pressed={o.on} className={`clr-qb${o.on ? " on" : ""}${o.n === 0 ? " zero" : ""}`} data-clq-opt={o.k} data-n={o.n}
        disabled={loading || (o.n === 0 && !o.on)} onClick={o.press}><span>{o.label}</span><i>{o.n}</i></button>
    ))}
  </div>
);

/** Contact list tidy v2 — one drop-down field's options: "Any" first (that filter cleared), then each choice with its count */
export interface SelOpt { k: string; label: string; n: number; on: boolean; mark?: React.ReactNode }
export type SelKey = "always" | "prof" | "loc";
/** the three drop-downs' choices (after "Any"), from the panel's own faceted counts: Location lists every country with an
 *  agent on this list (`panelCounts`' order); a country reads chosen when it is the one picked */
export function selChoices(c: Pick<PanelCounts, "always" | "profile" | "countries">, f: ContactFilters): Record<SelKey, SelOpt[]> {
  const picked = f.countries ?? [];
  return {
    always: [
      { k: "always:yes", label: "Yes", n: c.always.yes, on: f.alwaysReply === "yes" },
      { k: "always:no", label: "No", n: c.always.no, on: f.alwaysReply === "no" },
    ],
    prof: [
      { k: "prof:full", label: "Complete", n: c.profile.full, on: f.profile === "full" },
      { k: "prof:gaps", label: "Gaps", n: c.profile.gaps, on: f.profile === "gaps" },
    ],
    loc: c.countries.map((x) => ({ k: `loc:${x.code}`, label: x.name, n: x.n, on: picked.length === 1 && picked[0] === x.code })),
  };
}
const CHEV = <svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 5l4 4 4-4" /></svg>;
/** Contact list tidy v2 — a drop-down field ("Title: Value" and a chevron; a 1.5px navy ring and the value in navy while
 *  set) whose options open directly beneath it, in the panel's flow (never a popover) */
const Sel: React.FC<{
  k: SelKey; title: string; value: React.ReactNode; isSet: boolean; opts: readonly SelOpt[]; open: boolean; loading: boolean;
  onToggle: () => void; onAny: () => void; onPick: (o: SelOpt) => void;
}> = ({ k, title, value, isSet, opts, open, loading, onToggle, onAny, onPick }) => (
  <div className="clr-selw" data-clq-sel={k}>
    <button type="button" className={`clr-sel${isSet ? " is-set" : ""}`} data-clq={`sel:${k}`} aria-haspopup="listbox" aria-expanded={open}
      aria-controls={`clr-selm-${k}`} disabled={loading} onClick={onToggle}>
      <span>{title}:</span><b>{value}</b>{CHEV}
    </button>
    {open ? (
      <div id={`clr-selm-${k}`} className="clr-selm" data-clq={`selm:${k}`} role="listbox" aria-label={title}>
        <button type="button" role="option" aria-selected={!isSet} data-clq-opt={`${k}:any`} onClick={onAny}><span>Any</span></button>
        {opts.map((o) => (
          <button key={o.k} type="button" role="option" aria-selected={o.on} className={o.n === 0 ? "zero" : undefined} data-clq-opt={o.k} data-n={o.n}
            disabled={o.n === 0 && !o.on} onClick={() => onPick(o)}>
            <span>{o.mark}{o.label}</span><i>{o.n}</i>
          </button>
        ))}
      </div>
    ) : null}
  </div>
);
/** Contact list tidy v1 — an include switch row (the panel's `.fp-sw`): drawn only while its range is set and n > 0 */
const Include: React.FC<{ k: string; label: string; n: number; on: boolean; disabled: boolean; press: () => void }> = ({ k, label, n, on, disabled, press }) => (
  <button type="button" role="switch" aria-checked={on} className={`fp-sw clr-sw${on ? " is-on" : ""}`} data-clq-opt={k} data-n={n} disabled={disabled} onClick={press}>
    <span className="fp-swl">{label}</span><i className="fp-tog" aria-hidden="true" />
  </button>
);
/** the Minimum fit readout */
export const fitReadout = (k: number | null | undefined): string => (!k ? "Any" : k === 5 ? "5 stars" : `${k} stars and up`);
const Head: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
  <div className="clr-fh"><b>{title}</b>{children}</div>
);
/** the typed letters, marked */
const marked = (label: string, term: string): React.ReactNode => {
  const t = term.trim();
  const i = t ? label.toLowerCase().indexOf(t.toLowerCase()) : -1;
  return i < 0 ? label : <>{label.slice(0, i)}<mark>{label.slice(i, i + t.length)}</mark>{label.slice(i + t.length)}</>;
};

export const ContactViews: React.FC<ContactViewsProps> = (p) => {
  const f = p.filters;
  const loading = !!p.loading;
  const on = railOn(f, p.sets);
  const c = panelCounts(p.all, f, p.sets, p.pool, p.genreLabel);
  const hit = (k: string) => !!p.genreHit?.(k);
  const set = (patch: Partial<ContactFilters>) => p.onFilters({ ...f, ...patch });

  /* Genres: the four quick pills, FIXED once the panel opens (the first time the list has agents) */
  const [quick, setQuick] = useState<string[] | null>(null);
  const ordered = orderGenres(c.genres, hit);
  useEffect(() => { if (quick === null && p.all.length > 0) setQuick(ordered.slice(0, GENRES_SHOWN).map((g) => g.key)); }, [quick, p.all.length, ordered]);
  const byKey = useMemo(() => new Map(c.genres.map((g) => [g.key, g])), [c.genres]);
  const pillKeys = [...(quick ?? ordered.slice(0, GENRES_SHOWN).map((g) => g.key))];
  for (const k of f.genres) if (!pillKeys.includes(k)) pillKeys.push(k);
  const [term, setTerm] = useState("");
  const [sugOpen, setSugOpen] = useState(false);
  /* tidy v2 — the field is hidden at rest; the magnifier opens it (and the open field takes the focus as it mounts) */
  const [gFind, setGFind] = useState(false);
  const findRef = useRef<HTMLInputElement>(null);
  const sugRef = useRef<HTMLDivElement>(null);
  const gIcoRef = useRef<HTMLButtonElement>(null);
  const gFindShown = gFind || !!term;
  const closeFind = () => { setTerm(""); setSugOpen(false); setGFind(false); gIcoRef.current?.focus(); };
  useLayoutEffect(() => { if (gFind) findRef.current?.focus(); }, [gFind]);
  const sugs = term.trim() ? ordered.filter((g) => !f.genres.includes(g.key) && g.n > 0 && g.label.toLowerCase().includes(term.trim().toLowerCase())) : [];
  /* a pick keeps the field open and focused */
  const pick = (k: string) => { p.onFilters(toggleGenre(f, k)); setTerm(""); setSugOpen(false); setGFind(true); findRef.current?.focus(); };
  /* leaving the field empty closes it — unless the focus went to its own matches or the magnifier (which toggles it) */
  const onFindBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const to = e.relatedTarget as HTMLElement | null;
    if (term.trim() || (to && (sugRef.current?.contains(to) || to === gIcoRef.current))) return;
    setSugOpen(false); setGFind(false);
  };

  /* Reply time: the range, and the handle being moved */
  const rt: [number, number] = f.rt ?? [RT_MIN, RT_MAX];
  const setRt = (i: 0 | 1, v: number) => {
    const next: [number, number] = [...rt] as [number, number];
    next[i] = i === 0 ? Math.min(v, rt[1]) : Math.max(v, rt[0]);
    const off = next[0] === RT_MIN && next[1] === RT_MAX;
    /* a range is on once either handle leaves its end; Not known starts ON the moment it is */
    set({ rt: off ? null : next, rtUnknown: off ? true : f.rt ? f.rtUnknown !== false : true });
  };
  const pct = (v: number) => `${((v - RT_MIN) / (RT_MAX - RT_MIN)) * 100}%`;

  /* tidy v2 — the three drop-downs: one open at a time; choosing closes it; Esc closes it and gives the field the focus */
  const [selOpen, setSelOpen] = useState<SelKey | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const focusSel = (k: SelKey) => panelRef.current?.closest(".fp")?.querySelector<HTMLElement>(`[data-clq="sel:${k}"]`)?.focus();
  const choose = (k: SelKey, patch: Partial<ContactFilters>) => { set(patch); setSelOpen(null); focusSel(k); };
  const picked = f.countries ?? [];
  const choices = selChoices(c, f);
  useEffect(() => {
    if (!selOpen) return undefined;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { const k = selOpen; setSelOpen(null); focusSel(k); } };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [selOpen]);
  const flag = (code: string) => { const cl = flagFor(code); return cl ? <span className={`clr-flg ${cl}`} data-clq="flag" aria-hidden="true" /> : null; };
  const countryOf = (code: string) => c.countries.find((x) => x.code === code)?.name ?? code;
  const locValue: React.ReactNode = picked.length === 0 ? "Any" : (
    <>{flag(picked[0])}{countryOf(picked[0])}{picked.length > 1 ? ` +${picked.length - 1}` : null}</>
  );

  return (
    <FilterPanel hook="data-clq" label="Filter your agents" on={on} onClear={p.onReset} loading={loading} foot={null}>
      <HeadSummary text={loading ? null : panelSummary(on > 0, c.showing, c.total)} />
      <section className="clr-fq" data-clq-sec="pairs" aria-label="Queried and open">
        <Pair label="Queried" loading={loading} opts={[
          { k: "queried:yes", label: "Queried", n: c.queried.yes, on: f.queried === "yes", press: () => set({ queried: f.queried === "yes" ? "either" : "yes" }) },
          { k: "queried:no", label: "Not queried", n: c.queried.no, on: f.queried === "no", press: () => set({ queried: f.queried === "no" ? "either" : "no" }) },
        ]} />
        <Pair label="Open to queries" loading={loading} opts={[
          { k: "door:open", label: "Open", n: c.door.open, on: f.open === "open", press: () => set({ open: f.open === "open" ? "either" : "open" }) },
          { k: "door:closed", label: "Closed", n: c.door.closed, on: f.open === "closed", press: () => set({ open: f.open === "closed" ? "either" : "closed" }) },
        ]} />
      </section>

      <section className="clr-fs" data-clq-sec="fit" aria-label="Minimum fit">
        <Head title="Minimum fit"><span data-clq="fit-sum">{fitReadout(f.fitMin)}</span></Head>
        <div className="clr-fitrow">
          <span className="clr-stars" role="radiogroup" aria-label="Minimum fit">
            {([1, 2, 3, 4, 5] as const).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={f.fitMin === k} className={f.fitMin && k <= f.fitMin ? "on" : undefined}
                data-clq-opt={`fit:${k}`} data-n={c.fit[k]} aria-label={`At least ${k} of 5`} disabled={loading}
                onClick={() => set(f.fitMin === k ? { fitMin: null, fitUnrated: false } : { fitMin: k })}>★</button>
            ))}
          </span>
        </div>
        {f.fitMin != null && c.unrated > 0 ? (
          <Include k="fit:unrated" label={`Include the ${c.unrated} not rated`} n={c.unrated} on={!!f.fitUnrated} disabled={loading}
            press={() => set({ fitUnrated: !f.fitUnrated })} />
        ) : null}
      </section>

      <section className="clr-fs" data-clq-sec="genres" aria-label="Genres sought">
        <Head title="Genres sought">
          {f.genres.length ? <span data-clq="genres-sum">{f.genres.length} chosen</span> : null}
          <button ref={gIcoRef} type="button" className="clr-gico" data-clq="genre-search" aria-label="Find another genre" title="Find another genre"
            aria-expanded={gFindShown} aria-controls="clr-gfind" disabled={loading}
            onClick={() => { if (gFindShown) closeFind(); else setGFind(true); }}>
            <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.6" /><path d="M10.6 10.6L14 14" /></svg>
          </button>
        </Head>
        <div className="clr-gpills" role="group" aria-label="Genres sought">
          {pillKeys.map((k) => {
            const g = byKey.get(k); if (!g) return null;
            return (
              <button key={k} type="button" aria-pressed={g.on} className={`clr-chip${g.on ? " on" : ""}`} data-clq-opt={`genre:${k}`} data-label={g.label} data-n={g.n}
                disabled={loading || (g.n === 0 && !g.on)} onClick={() => p.onFilters(toggleGenre(f, k))}>
                {g.on ? <span className="clr-tick" aria-hidden="true">{FILTER_TICK}</span> : null}<span>{g.label}</span><em>{g.n}</em>
              </button>
            );
          })}
        </div>
        {gFindShown ? (
          <label id="clr-gfind" className="clr-gfind" data-clq="genre-find">
            <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="9" cy="9" r="6" /><path d="m14 14 4 4" /></svg>
            <input ref={findRef} value={term} placeholder="Find another genre" aria-label="Find another genre" autoComplete="off" disabled={loading}
              role="combobox" aria-expanded={sugOpen && !!term.trim()} aria-controls="clr-gsugs" onBlur={onFindBlur}
              onChange={(e) => { setTerm(e.target.value); setSugOpen(!!e.target.value.trim()); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" && sugs.length) { e.preventDefault(); sugRef.current?.querySelector<HTMLElement>("button")?.focus(); }
                else if (e.key === "Enter" && sugs.length) { e.preventDefault(); pick(sugs[0].key); }
                else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeFind(); }
                else if (e.key === "Backspace" && !term && f.genres.length) { e.preventDefault(); p.onFilters(toggleGenre(f, f.genres[f.genres.length - 1])); }
              }} />
          </label>
        ) : null}
        {gFindShown && sugOpen && term.trim() ? (
          <div ref={sugRef} id="clr-gsugs" className="clr-sugs" data-clq="genre-sugs" role="listbox" aria-label="Matching genres" style={{ maxHeight: SUGS_MAX }}
            onKeyDown={(e) => {
              const items = [...(sugRef.current?.querySelectorAll<HTMLElement>("button") ?? [])];
              const i = items.indexOf(document.activeElement as HTMLElement);
              if (e.key === "ArrowDown") { e.preventDefault(); (items[i + 1] ?? items[i])?.focus(); }
              else if (e.key === "ArrowUp") { e.preventDefault(); if (i <= 0) findRef.current?.focus(); else items[i - 1].focus(); }
              else if (e.key === "Escape") { e.preventDefault(); setSugOpen(false); findRef.current?.focus(); }
            }}>
            {sugs.length ? sugs.map((g) => (
              <button key={g.key} type="button" role="option" aria-selected="false" className="clr-sug" data-clq="genre-sug" onClick={() => pick(g.key)}>
                {hit(g.key) ? <span className="clr-tick" title="Your book">{FILTER_TICK}</span> : null}<span>{marked(g.label, term)}</span><em>{g.n}</em>
              </button>
            )) : <p className="clr-sug-none">No agent on your list seeks “{term.trim()}”.</p>}
          </div>
        ) : null}
      </section>

      <section className="clr-fs" data-clq-sec="reply" aria-label="Reply time">
        <Head title="Reply time"><span data-clq="rt-label">{f.rt ? rtWords(f.rt) : "Any"}</span></Head>
        <div className="clr-rtrow">
          <div className="clr-dual" style={{ ["--lo" as string]: pct(rt[0]), ["--hi" as string]: pct(rt[1]) } as React.CSSProperties}>
            <span className="clr-track" /><span className="clr-fill" />
            <input type="range" min={RT_MIN} max={RT_MAX} step={1} value={rt[0]} data-clq="rt-lo" aria-label="Shortest reply time, weeks" disabled={loading}
              onChange={(e) => setRt(0, Number(e.target.value))} />
            <input type="range" min={RT_MIN} max={RT_MAX} step={1} value={rt[1]} data-clq="rt-hi" aria-label="Longest reply time, weeks" disabled={loading}
              onChange={(e) => setRt(1, Number(e.target.value))} />
          </div>
        </div>
        {f.rt && c.unknown > 0 ? (
          <Include k="rt:unknown" label={`Include the ${c.unknown} not known`} n={c.unknown} on={f.rtUnknown !== false} disabled={loading}
            press={() => set({ rtUnknown: f.rtUnknown === false })} />
        ) : null}
      </section>

      {/* tidy v2 — the three drop-downs (they drive the same filters tidy v1's pairs and Location row did) */}
      <section className="clr-sels" data-clq-sec="sels" aria-label="Replies, profile and location" ref={panelRef}>
        <Sel k="always" title="Always replies" loading={loading} open={selOpen === "always"} onToggle={() => setSelOpen((v) => (v === "always" ? null : "always"))}
          isSet={f.alwaysReply === "yes" || f.alwaysReply === "no"} value={f.alwaysReply === "yes" ? "Yes" : f.alwaysReply === "no" ? "No" : "Any"}
          onAny={() => choose("always", { alwaysReply: "any" })} onPick={(o) => choose("always", { alwaysReply: o.k === "always:yes" ? "yes" : "no" })}
          opts={choices.always} />
        <Sel k="prof" title="Profile health" loading={loading} open={selOpen === "prof"} onToggle={() => setSelOpen((v) => (v === "prof" ? null : "prof"))}
          isSet={f.profile === "full" || f.profile === "gaps"} value={f.profile === "full" ? "Complete" : f.profile === "gaps" ? "Gaps" : "Any"}
          onAny={() => choose("prof", { profile: "any" })} onPick={(o) => choose("prof", { profile: o.k === "prof:full" ? "full" : "gaps" })}
          opts={choices.prof} />
        <Sel k="loc" title="Location" loading={loading} open={selOpen === "loc"} onToggle={() => setSelOpen((v) => (v === "loc" ? null : "loc"))}
          isSet={picked.length > 0} value={locValue}
          onAny={() => choose("loc", { countries: [] })} onPick={(o) => choose("loc", { countries: [o.k.slice(4)] })}
          opts={choices.loc.map((o) => ({ ...o, mark: flag(o.k.slice(4)) }))} />
      </section>
    </FilterPanel>
  );
};
