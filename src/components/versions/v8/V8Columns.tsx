/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v8 — the columns (design-refs/versions-v8 `wsHtml` / `colHtml`, screens 01, 04–11): the no-version notice,
 * the manuscript rail, and one column per live version in number order, three in view, scrolling sideways with
 * scroll-snap. It replaces v7's open-version sheet. Versions v9 (design-refs/versions-v9) took the section's heading
 * away. Versions v10 (design-refs/versions-v10.html) made the rail ONE WIDE WHITE CARD across the columns' row: a small
 * title page, the title and its chips (one click target, opening Manuscripts), "Querying since …" and the total on the
 * right, then the "1–3 of 5" and previous / next after a hairline. There is no rail line: each column's connector
 * rises from the column to the card's bottom edge.
 *
 * ⚠️ EVERY COLUMN HAS THE SAME FIVE ROWS IN THE SAME ORDER (`data-row`): tile · figure · What's different · Samples sent ·
 *    Who it's gone to; the tile is one fixed height in every column; only "Who it's gone to" scrolls, inside a column of
 *    fixed height.
 * ⚠️ EVERY FIGURE IS v2's `versionFacts`: the figure and the three steps (v9; each its own version's share), and the list,
 *    which is the facts' queries WITHOUT Withdrawn (`counts`), so "{n} queries" equals the figure's sent.
 * ⚠️ NOTHING HERE WRITES. Every edit is the page's: one writeVersionChange batch through lib/bookVersions, a toast with
 *    Undo (the snapshot), and the postmark.
 * ⚠️ THE ROW IS ONE BUTTON (it opens the query card) and the swap is a button BESIDE it, never inside it.
 * ⚠️ THE SIDEWAYS SCROLL IS THE COLUMNS' OWN (`.v8-cols`), so it survives every re-render: the element is never
 *    re-keyed. On load and on every change of selection the selected column is scrolled into view, sideways only.
 */
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Agent, Manuscript, Query } from "../../../types";
import type { AnalyticsRow } from "../../../lib/analytics";
import { MAX_CHANGES, MAX_CHANGE_LEN, MAX_VERSION_NAME, type EditVersionInput, type V2Version, type VersionRefusal } from "../../../lib/bookVersions";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { counts, type VersionsModel } from "../../../lib/versionsV2";
import { factsCounts } from "../../../lib/versionsV6";
import { columnOrder, samplesSent, viewPos } from "../../../lib/versionsV8";
import { chipIcon } from "../../queries/centre/QcBubble152";
import { I, Postmark, StagePill } from "../../letters/v5/LettersV5";
import { agentLine, commas, shortDay } from "../v2Bits";
import { Disc } from "../v7/V7Parts";
import { V9Steps } from "../v9/V9Steps";
import { ICON, IconBtn, pageTo } from "./V8Parts";

export type EditResult = "ok" | "failed" | VersionRefusal;
/** A request to bring a column into view: sideways always; `page` also scrolls the page to it; `focus` its add box. */
export interface Reveal { id: string; page: boolean; focus: boolean; n: number }

/** Versions v10: how many sample rows show before "and n more" */
const SAMPLES_SHOWN = 3;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const wordsOf = (v: V2Version, ms: Manuscript): number | null => (v.original ? (ms.wordCount > 0 ? ms.wordCount : null) : v.wordCount);

export interface V8ColumnsProps {
  ms: Manuscript;
  m: VersionsModel;
  rows: ReadonlyMap<string, AnalyticsRow>;
  agents: Map<string, Agent>;
  sel: string | null;
  stamp: { id: string; word: string; n: number } | null;
  reveal: Reveal | null;
  notice: React.ReactNode;
  /** the manuscript card's chips (Versions v10, lib/versionsV10 `msChips`): age category, genre, words — unset ones left out */
  msChips: readonly string[];
  /** the card's right-hand lines (`msSide`), or "An example manuscript" on day one's example */
  msSide: readonly string[];
  /** the title area's one click: open Manuscripts */
  onOpenMs: () => void;
  /** false while the page is not the one on show (every workspace page stays mounted): an open "Add a change" closes */
  active?: boolean;
  /** the day-one example (Versions v9): no count and no arrows on the card */
  example?: boolean;
  usePopOpen: boolean;
  archFor: string | null;
  swapFor: string | null;
  onSelect: (id: string) => void;
  onUse: (id: string) => void;
  onUsePop: (anchor: HTMLElement) => void;
  onArchiveAsk: (id: string, anchor: HTMLElement) => void;
  onNewFrom: (id: string) => void;
  onNew: () => void;
  onEdit: (id: string, input: EditVersionInput) => Promise<EditResult>;
  onChanges: (id: string, next: string[], kind: "added" | "removed") => Promise<boolean>;
  onOpenQuery: (q: Query) => void;
  onSwap: (q: Query, from: string, anchor: HTMLElement) => void;
  onSeeAll: (v: V2Version, qs: readonly Query[]) => void;
}

/** Bring a column into view inside the columns' own scroller (sideways only). */
function colInto(box: HTMLElement, id: string, smooth: boolean) {
  const el = box.querySelector<HTMLElement>(`[data-vv8="col"][data-id="${CSS.escape(id)}"]`);
  if (!el) return;
  const l = el.offsetLeft - 8;
  const r = el.offsetLeft + el.offsetWidth + 8;
  let to: number | null = null;
  if (l < box.scrollLeft) to = l;
  else if (r > box.scrollLeft + box.clientWidth) to = r - box.clientWidth;
  if (to !== null) box.scrollTo({ left: Math.max(0, to), behavior: smooth ? "smooth" : "auto" });
}

export const V8Columns: React.FC<V8ColumnsProps> = (p) => {
  const { ms, m, sel, reveal } = p;
  const titleId = useId();
  const cols = columnOrder(m.live);
  const n = cols.length;
  const boxRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ label: string; over: boolean; atStart: boolean; atEnd: boolean }>({ label: "", over: false, atStart: true, atEnd: true });

  const measure = useCallback(() => {
    const c = boxRef.current;
    if (!c) return;
    const els = [...c.querySelectorAll<HTMLElement>('[data-vv8="col"]')];
    const inView: number[] = [];
    els.forEach((e, i) => { const mid = e.offsetLeft + e.offsetWidth / 2; if (mid > c.scrollLeft && mid < c.scrollLeft + c.clientWidth) inView.push(i + 1); });
    const over = c.scrollWidth - c.clientWidth > 4;
    setPos({ label: over ? viewPos(inView, els.length) : "", over, atStart: c.scrollLeft < 4, atEnd: c.scrollLeft > c.scrollWidth - c.clientWidth - 4 });
  }, []);
  useLayoutEffect(() => {
    const c = boxRef.current;
    if (!c) return undefined;
    measure();
    c.addEventListener("scroll", measure, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(c);
    return () => { c.removeEventListener("scroll", measure); ro?.disconnect(); };
  }, [measure, n]);

  /* the selected column into view: at once on load, smoothly after */
  const first = useRef(true);
  useLayoutEffect(() => {
    const c = boxRef.current;
    if (!c || !sel) return;
    colInto(c, sel, !first.current);
    first.current = false;
  }, [sel, n]);
  /* a reveal: sideways, then the page, then the add box (the cursor never scrolls anything itself). Versions v10: the
     add box is closed until asked for, so a focused reveal (after a save) asks that column to open it */
  const [addFor, setAddFor] = useState<{ id: string; n: number } | null>(null);
  const done = useRef(0);
  useEffect(() => {
    const c = boxRef.current;
    if (!c || !reveal || done.current === reveal.n) return;
    const col = c.querySelector<HTMLElement>(`[data-vv8="col"][data-id="${CSS.escape(reveal.id)}"]`);
    if (!col) return;
    done.current = reveal.n;
    colInto(c, reveal.id, true);
    if (reveal.page) pageTo(col, "show");
    if (reveal.focus) setAddFor({ id: reveal.id, n: reveal.n });
  });

  const step = (dir: 1 | -1) => {
    const c = boxRef.current;
    const w = c?.querySelector<HTMLElement>('[data-vv8="col"]')?.offsetWidth ?? 0;
    c?.scrollBy({ left: dir * (w + 20), behavior: "smooth" });
  };

  return (
    <section className="v8-ws" data-vv8="columns-sec" aria-labelledby={titleId}>
      {p.notice}
      <div className="v10-ms" data-vv8="rail" data-vv10="ms-card">
        <button type="button" className="v10-msw" data-vv9="ms-card" data-vv10="ms-open" onClick={p.onOpenMs}>
          <span className="v10-tp" aria-hidden="true" data-vv10="ms-page"><b>{ms.title}</b><u /><u /></span>
          <span className="v10-mt">
            <b id={titleId} data-vv9="ms-title">{ms.title}</b>
            {p.msChips.length ? <span className="v10-ch" data-vv10="ms-chips">{p.msChips.map((c) => <span key={c} data-vv10="ms-chip">{c}</span>)}</span> : null}
          </span>
          {p.msSide.length ? <span className="v10-mr" data-vv10="ms-side">{p.msSide.map((l) => <span key={l} data-vv10="ms-line">{l}</span>)}</span> : null}
        </button>
        {p.example ? null : (
          <div className="v8-ws-nav" data-vv8="ws-nav" hidden={!pos.over}>
            <span data-vv8="ws-pos">{pos.label}</span>
            <button type="button" aria-label="Earlier versions" data-vv8="ws-prev" disabled={pos.atStart} onClick={() => step(-1)}>{ICON.left}</button>
            <button type="button" aria-label="Later versions" data-vv8="ws-next" disabled={pos.atEnd} onClick={() => step(1)}>{ICON.right}</button>
          </div>
        )}
      </div>
      <div className="v8-cols" ref={boxRef} data-vv8="cols">
        {cols.map((v) => <V8Column key={v.id} {...p} v={v} addReq={addFor?.id === v.id ? addFor.n : 0} />)}
        {n < 3 ? (
          <section className="v8-col is-ghost" data-vv8="ghost">
            <div className="v8-vin">
              <b>Create another</b>
              <span>Each version gets its own column here.</span>
              <button type="button" className="v8-b2" data-vv8="ghost-new" onClick={p.onNew}>+ New version</button>
            </div>
          </section>
        ) : null}
      </div>
    </section>
  );
};

/* ══ one column ══════════════════════════════════════════════════════════════════════════════════════════════════ */
const V8Column: React.FC<V8ColumnsProps & { v: V2Version; addReq: number }> = ({ ms, m, rows, agents, v, sel, stamp, usePopOpen, archFor, swapFor, active = true, addReq, onSelect, onUse, onUsePop, onArchiveAsk, onNewFrom, onEdit, onChanges, onOpenQuery, onSwap, onSeeAll }) => {
  const f = m.facts.get(v.id)!;
  const c = factsCounts(f);
  const use = v.id === m.inUse;
  const selected = v.id === sel;
  const multi = m.live.length > 1;
  const parent = v.parentId ? m.versions.find((x) => x.id === v.parentId) ?? null : null;
  const words = wordsOf(v, ms);
  /* Withdrawn left out (v2's `counts`), so the list's {n} is the figure's sent; f.all is newest first */
  const listed = f.all.filter(counts);
  const samples = samplesSent(listed, rows);
  /* Versions v10: the three most-sent on show ("No sample recorded" counts as a row), the rest behind "and n more" */
  const [smOpen, setSmOpen] = useState(false);
  const smList = useRef<HTMLUListElement>(null);
  const openMore = () => { setSmOpen(true); requestAnimationFrame(() => smList.current?.focus({ preventScroll: true })); };
  const shownSamples = smOpen ? samples : samples.slice(0, SAMPLES_SHOWN);

  /* ── the tile's in-place edit: name and word count ── */
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(v.name);
  const [wc, setWc] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nameIn = useRef<HTMLInputElement>(null);
  const startEdit = () => { setName(v.name); setWc(words ? commas(words) : ""); setErr(null); setEditing(true); onSelect(v.id); };
  useEffect(() => { if (editing) requestAnimationFrame(() => { nameIn.current?.focus(); nameIn.current?.select(); }); }, [editing]);
  const saveEdit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const n = parseInt(wc.replace(/\D/g, ""), 10);
      const r = await onEdit(v.id, { name, wordCount: Number.isFinite(n) && n > 0 ? n : null });
      if (r === "ok") setEditing(false);
      else setErr(r === "name" ? (name.trim() ? "You already have a version called this." : "Give it a name first.") : r === "failed" ? "That didn't save. Check your connection and try again." : "That couldn't be saved. Nothing has changed.");
    } finally { setBusy(false); }
  };
  const editKeys = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void saveEdit(); }
  };
  useEscapeLayer(editing, () => setEditing(false), ESC_LEVEL.page);

  /* ── What's different: add / remove, one write each ── */
  const [add, setAdd] = useState("");
  const addIn = useRef<HTMLInputElement>(null);
  /* Versions v10: the field is closed until "+ Add a change" (or a save's reveal) opens it; it stays open after an add,
     so several go in a row, and closes when the page is left */
  const [addOpen, setAddOpen] = useState(false);
  const openAdd = () => { setAddOpen(true); requestAnimationFrame(() => addIn.current?.focus({ preventScroll: true })); };
  useEffect(() => { if (addReq) openAdd(); }, [addReq]);
  useEffect(() => { if (!active) { setAddOpen(false); setAdd(""); } }, [active]);
  const addChange = async () => {
    const t = add.trim().slice(0, MAX_CHANGE_LEN);
    if (!t) { addIn.current?.focus(); return; }
    if (v.changes.length >= MAX_CHANGES) return;
    if (await onChanges(v.id, [...v.changes, t], "added")) { setAdd(""); addIn.current?.focus({ preventScroll: true }); }
  };

  return (
    <section className={`v8-col${selected ? " is-sel" : ""}`} data-vv8="col" data-id={v.id} data-selected={selected ? "true" : undefined}
      data-in-use={use ? "true" : undefined} aria-label={v.name}>
      <div className="v8-vin">
        {/* a) the tile */}
        <div className={`v8-vt${use ? " use" : ""}`} data-vv8="row" data-row="tile">
          {editing ? (
            <div className="v8-vt-m is-edit" data-vv8="tile-edit">
              <Disc v={v} />
              <span className="v8-nm-ed">
                <input ref={nameIn} value={name} maxLength={MAX_VERSION_NAME} aria-label="Version name" data-vv8="rename-in" onChange={(e) => { setName(e.target.value); setErr(null); }} onKeyDown={editKeys} />
                <span className="v8-tc">
                  <button type="button" className="ok" aria-label="Save" data-vv8="edit-ok" disabled={busy} onClick={() => void saveEdit()}>{I.tick}</button>
                  <button type="button" className="no" aria-label="Cancel" data-vv8="edit-no" onClick={() => setEditing(false)}>{I.x}</button>
                </span>
              </span>
            </div>
          ) : (
            <button type="button" className="v8-vt-m" data-vv8="tile-sel" aria-pressed={selected} onClick={() => onSelect(v.id)}>
              <Disc v={v} />
              <span className="v8-vt-n" data-vv8="col-name">{v.name}</span>
            </button>
          )}
          {editing ? (
            <div className="v8-vt-f">
              <label className="v8-wed"><input inputMode="numeric" value={wc} aria-label="Word count" data-vv8="words-in" onChange={(e) => setWc(e.target.value)} onKeyDown={editKeys} /> words</label>
              {err ? <span className="v8-vt-err" role="alert" data-vv8="edit-err">{err}</span> : null}
            </div>
          ) : (
            <div className="v8-vt-f">
              <span data-vv8="col-meta">{words ? `${commas(words)} words` : "No word count yet"} · {shortDay(v.createdDate)}</span>
              <span className="v8-vt-a" data-vv8="col-acts">
                {use ? (multi
                  ? <button type="button" className="v7-use is-live v8-use" data-vv8="in-use" aria-haspopup="dialog" aria-expanded={usePopOpen} onClick={(e) => onUsePop(e.currentTarget)}>{I.tick}In use{I.chev}</button>
                  : <span className="v7-use v8-use" data-vv8="in-use">{I.tick}In use</span>)
                  : <IconBtn label="Use for new queries" probe="ia-use" onClick={() => onUse(v.id)}>{I.tick}</IconBtn>}
                {v.original ? null : <IconBtn label="Edit name and word count" probe="ia-edit" onClick={startEdit}>{I.pen}</IconBtn>}
                <IconBtn label="New version from this" probe="ia-new" onClick={() => onNewFrom(v.id)}>{ICON.branch}</IconBtn>
                {v.original || use ? null : <IconBtn label="Archive" probe="ia-arch" popup expanded={archFor === v.id} onClick={(e) => onArchiveAsk(v.id, e.currentTarget)}>{ICON.box}</IconBtn>}
              </span>
            </div>
          )}
          {stamp && stamp.id === v.id ? <Postmark key={stamp.n} word={stamp.word} className="v8-post" /> : null}
        </div>

        {/* b) the figure */}
        <div className="v8-vfig" data-vv8="row" data-row="fig">
          <span className="v8-fig" data-vv8="col-fig">{c.sent ? <><b>{c.more}</b> of <b>{c.sent}</b> asked for more</> : "Not sent yet"}</span>
          {c.sent ? <V9Steps c={c} probe="col-steps" /> : null}
        </div>

        {/* c) What's different */}
        <div className="v8-vs2" data-vv8="row" data-row="diff">
          <div className="v8-vh"><h3 className="v8-h3">What's different</h3>
            {parent ? (parent.archived
              ? <span data-vv8="from">from {parent.name}</span>
              : <button type="button" className="v8-lnk" data-vv8="from" onClick={() => onSelect(parent.id)}>from {parent.name}</button>) : null}
          </div>
          {v.original ? (
            <p className="v8-vnone" data-vv8="original-note">This is the manuscript before any changes. Every other version starts from it.</p>
          ) : (<>
            <ol className="v10-slips" data-vv8="changes">
              {v.changes.map((x, i) => (
                <li key={`${i}-${x}`} data-vv8="change"><i aria-hidden="true">{i + 1}</i><span>{x}</span>
                  {v.changes.length > 1 ? <button type="button" className="v8-rm" data-tip="Remove" aria-label={`Remove ${x}`} data-vv8="change-rm"
                    onClick={() => void onChanges(v.id, v.changes.filter((_, k) => k !== i), "removed")}>{I.x}</button> : null}
                </li>
              ))}
            </ol>
            {addOpen ? <div className="v8-addrow" data-vv10="add-row">
              <input ref={addIn} value={add} placeholder="Add a change" autoComplete="off" maxLength={MAX_CHANGE_LEN} aria-label={`Add a change to ${v.name}`} data-vv8="add-in"
                disabled={v.changes.length >= MAX_CHANGES}
                onChange={(e) => setAdd(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void addChange(); } }} />
              <button type="button" className="v8-b2" data-vv8="add" disabled={v.changes.length >= MAX_CHANGES} onClick={() => void addChange()}>Add</button>
            </div> : <button type="button" className="v8-lnk v10-addl" data-vv10="add-open" disabled={v.changes.length >= MAX_CHANGES} onClick={openAdd}>+ Add a change</button>}
          </>)}
        </div>

        {/* d) Samples sent */}
        <div className="v8-vs2 is-s" data-vv8="row" data-row="samples">
          <div className="v8-vh"><h3 className="v8-h3">Samples sent</h3></div>
          {samples.length ? (
            <>
              <ul className="v8-sml" ref={smList} tabIndex={-1} aria-label={`Samples sent with ${v.name}`} data-vv8="samples">
                {shownSamples.map((s) => <li key={s.label} data-vv8="sample"><i aria-hidden="true">{chipIcon(s.icon, 17)}</i><span data-vv8="sample-label">{s.label}</span><b data-vv8="sample-n">{s.n}</b></li>)}
              </ul>
              {!smOpen && samples.length > SAMPLES_SHOWN
                ? <button type="button" className="v8-lnk v10-smore" data-vv10="sm-more" onClick={openMore}>and {samples.length - SAMPLES_SHOWN} more</button> : null}
            </>
          ) : <p className="v8-vnone" data-vv8="samples-none">None yet.</p>}
        </div>

        {/* e) Who it's gone to */}
        <div className="v8-vs2 is-q" data-vv8="row" data-row="who">
          <div className="v8-vh"><h3 className="v8-h3">Who it's gone to</h3>{listed.length ? <span data-vv8="who-n">{plural(listed.length, "query", "queries")}</span> : null}</div>
          <div className="v8-vq" tabIndex={0} aria-label={`Queries sent with ${v.name}`} data-vv8="who">
            {listed.length ? (<>
              {listed.map((q) => {
                const a = agentLine(q, agents);
                return (
                  <div key={q.id} className="v8-qw" data-vv8="qrow" data-id={q.id} data-status={q.status}>
                    <button type="button" className="v8-qr" data-vv8="qopen" onClick={() => onOpenQuery(q)}>
                      <span className="ql5-qi v8-qi" aria-hidden="true">{a.initials}</span>
                      <span className="v8-qn"><b>{a.name}</b>{a.agency ? <em>{a.agency}</em> : null}</span>
                      <StagePill status={q.status} />
                    </button>
                    {multi ? <button type="button" className="v8-sw" data-tip="Change version" aria-label={`Change the version for ${a.name}`} data-vv8="qswap"
                      aria-haspopup="dialog" aria-expanded={swapFor === q.id} onClick={(e) => onSwap(q, v.id, e.currentTarget)}>{I.swap}</button> : null}
                  </div>
                );
              })}
              <button type="button" className="v8-lnk v8-more" data-vv8="see-all" onClick={() => onSeeAll(v, listed)}>See all {listed.length} in the Query Centre</button>
            </>) : <p className="v8-vnone" data-vv8="not-sent">Not sent yet. Pick {v.name} when you log a query and it shows up here.</p>}
          </div>
        </div>
      </div>
    </section>
  );
};
