/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v11 (6 Dec; design-refs/versions-v11, screens 01, 03, 05, 06, 07) — THE OPEN VERSION, on the right. Query
 * letters' open-letter card (`.ql7-desk.sp-rc` › `.ql7-in.sp-rc-in`, the navy `.ql7-band`, the `.ql7-tog` tabs, the
 * round `.ql7-ia` buttons with their `data-tip`s, the `.ql7-dab > .ql6-pn` boxes with the blue heading band).
 *
 * Everything in the boxes is MOVED from Versions v8–v10's column (V8Columns, deleted with v9's day one): the same
 * data (`versionFacts` via `factsCounts`, `samplesSent`), the same handlers, the same toasts (the page's). What changed
 * is where it sits, and that "Add a change" is always open and takes a pasted list (one change per line, as the New
 * version panel does with `pastedChanges`).
 *
 * ⚠️ THE TABS ARE A REAL TABLIST: roving tabindex, ←/→/Home/End move and select (Query letters' own `LetterSeg` is click
 *    only and is not changed). The page holds the tab, so it is kept when another version is selected (VV11-6).
 * ⚠️ NO ARCHIVE ON ORIGINAL OR ON THE VERSION IN USE; NO EDIT ON ORIGINAL (VV11-12).
 * Versions v12 (7 Dec; design-refs/versions-v12) — THE NAVY BAR IS GONE. The card is white; row one is a navy disc, the
 * name (Source Serif 4, 600, 22px) and its meta, then the white "In use" pill or the navy "Use for new queries", then
 * round 36px icon buttons; row two, full width, is the tabs as plain words with a 3px navy underline under the selected
 * one. The boxes are plain white with a thin outline and their bold heading inside the padding (no coloured band).
 * Versions' own classes (`v12-*`), so nothing here leans on Query letters' `.ql7-band` / `.ql7-dab` / `.ql6-pn` any more.
 * ⚠️ NOTHING HERE WRITES. The page hands in every action; every write is the page's, one batch, with an Undo.
 */
import React, { useEffect, useRef, useState } from "react";
import type { Agent, Manuscript, Query } from "../../../types";
import type { AnalyticsRow } from "../../../lib/analytics";
import { MAX_CHANGES, MAX_CHANGE_LEN, MAX_VERSION_NAME, type EditVersionInput, type V2Version, type VersionRefusal } from "../../../lib/bookVersions";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { counts, type VersionFacts } from "../../../lib/versionsV2";
import { factsCounts } from "../../../lib/versionsV6";
import { addChanges, pastedChanges, samplesSent } from "../../../lib/versionsV8";
import { V11, changesFrom } from "../../../lib/versionsV11";
import { chipIcon } from "../../queries/centre/QcBubble152";
import { I, Postmark, StagePill } from "../../letters/v5/LettersV5";
import { I6, UsePill } from "../../letters/v6/LettersV6";
import { agentLine, commas, shortDay } from "../v2Bits";
import { V9Steps } from "../v9/V9Steps";
import { NumDisc } from "./V11List";

export type EditResult = "ok" | "failed" | VersionRefusal;
export type OpenTab = "changes" | "results";
const TABS: readonly OpenTab[] = ["changes", "results"];
const TAB_LABEL: Record<OpenTab, string> = { changes: V11.tabChanges, results: V11.tabResults };
/** how many sample rows show before "and n more" (Versions v10's) */
const SAMPLES_SHOWN = 3;

const BRANCH = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M7 12h3c4 0 3-6 7-6M10 12c4 0 3 6 7 6" /><circle cx="5" cy="12" r="2" /><circle cx="19" cy="6" r="2" /><circle cx="19" cy="18" r="2" /></svg>;

export const wordsOf = (v: V2Version, ms: Manuscript): number | null => (v.original ? (ms.wordCount > 0 ? ms.wordCount : null) : v.wordCount);

export interface V11OpenProps {
  ms: Manuscript;
  v: V2Version;
  n: number;
  f: VersionFacts;
  parent: V2Version | null;
  rows: ReadonlyMap<string, AnalyticsRow>;
  agents: Map<string, Agent>;
  inUse: boolean;
  /** more than one live version: the query rows' "Change version" */
  multi: boolean;
  /** this version carries "Most asked for more" */
  most: boolean;
  tab: OpenTab;
  stamp: { word: string; n: number } | null;
  archOpen: boolean;
  swapFor: string | null;
  onTab: (t: OpenTab) => void;
  onUse: () => void;
  onEdit: (input: EditVersionInput) => Promise<EditResult>;
  onNewFrom: () => void;
  onArchiveAsk: (anchor: HTMLElement) => void;
  onChanges: (next: string[], kind: "added" | "removed") => Promise<boolean>;
  onOpenQuery: (q: Query) => void;
  onSwap: (q: Query, anchor: HTMLElement) => void;
  onSeeAll: (qs: Query[]) => void;
  /** a request (by count) to focus "Add a change" — after a save */
  focusAdd?: number;
  /** day one's "Tweak it." picture: the bar without its controls, one box with this heading and a change being typed */
  tweak?: { heading: string; typing: string };
  /** probes: a picture's ids must not collide with the page's */
  idBase?: string;
}

/** the tabs: the chart card's segmented control (Query letters' `.ql7-tog`), with arrow keys */
const Tabs: React.FC<{ name: string; tab: OpenTab; onTab: (t: OpenTab) => void; idBase: string }> = ({ name, tab, onTab, idBase }) => {
  const refs = useRef<Record<OpenTab, HTMLButtonElement | null>>({ changes: null, results: null });
  const move = (e: React.KeyboardEvent, from: OpenTab) => {
    const i = TABS.indexOf(from);
    const to = e.key === "ArrowRight" ? TABS[(i + 1) % TABS.length] : e.key === "ArrowLeft" ? TABS[(i + TABS.length - 1) % TABS.length]
      : e.key === "Home" ? TABS[0] : e.key === "End" ? TABS[TABS.length - 1] : null;
    if (!to) return;
    e.preventDefault();
    onTab(to);
    refs.current[to]?.focus();
  };
  return (
    <span className="v12-tabs" role="tablist" aria-label={name} data-vv11="tabs">
      {TABS.map((t) => (
        <button key={t} ref={(el) => { refs.current[t] = el; }} type="button" role="tab" id={`${idBase}-tab-${t}`} aria-controls={`${idBase}-panel`}
          aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} data-vv11="tab" data-t={t}
          onClick={() => onTab(t)} onKeyDown={(e) => move(e, t)}>{TAB_LABEL[t]}</button>
      ))}
    </span>
  );
};

export const V11Open: React.FC<V11OpenProps> = (p) => {
  const { ms, v, f } = p;
  const c = factsCounts(f);
  const idBase = p.idBase ?? "vv11";
  const words = wordsOf(v, ms);
  /* Withdrawn left out (v2's `counts`), so the list's {n} is the figure's sent; f.all is newest first */
  const listed = f.all.filter(counts);
  const samples = samplesSent(listed, p.rows as Map<string, AnalyticsRow>);
  const [smOpen, setSmOpen] = useState(false);
  const shownSamples = smOpen ? samples : samples.slice(0, SAMPLES_SHOWN);

  /* ── name and word count, edited at the top of the body ── */
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(v.name);
  const [wc, setWc] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nameIn = useRef<HTMLInputElement>(null);
  const startEdit = () => { setName(v.name); setWc(words ? commas(words) : ""); setErr(null); setEditing(true); };
  useEffect(() => { if (editing) requestAnimationFrame(() => { nameIn.current?.focus(); nameIn.current?.select(); }); }, [editing]);
  const saveEdit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const n = parseInt(wc.replace(/\D/g, ""), 10);
      const r = await p.onEdit({ name, wordCount: Number.isFinite(n) && n > 0 ? n : null });
      if (r === "ok") setEditing(false);
      else setErr(r === "name" ? (name.trim() ? "You already have a version called this." : "Give it a name first.") : r === "failed" ? "That didn't save. Check your connection and try again." : "That couldn't be saved. Nothing has changed.");
    } finally { setBusy(false); }
  };
  const editKeys = (e: React.KeyboardEvent) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void saveEdit(); } };
  useEscapeLayer(editing, () => setEditing(false), ESC_LEVEL.page);

  /* ── "Add a change": always open; Enter adds one, a pasted list adds one per line (never past eight) ── */
  const [add, setAdd] = useState(p.tweak?.typing ?? "");
  const addIn = useRef<HTMLInputElement>(null);
  useEffect(() => { if (p.focusAdd) requestAnimationFrame(() => addIn.current?.focus({ preventScroll: true })); }, [p.focusAdd]);
  const full = v.changes.length >= MAX_CHANGES;
  const addThese = async (incoming: string[]) => {
    if (full) return;
    const next = addChanges(v.changes, incoming);
    if (next.length === v.changes.length) { addIn.current?.focus(); return; }
    if (await p.onChanges(next, "added")) { setAdd(""); addIn.current?.focus({ preventScroll: true }); }
  };
  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const t = e.clipboardData.getData("text");
    if (!/[\r\n]/.test(t)) return;
    e.preventDefault();
    void addThese(pastedChanges(t));
  };

  const changesBox = v.original && !p.tweak ? (
    <div className="v12-bx" data-vv11="box" data-box="changes">
      <h3 className="v12-bx-h" data-vv11="box-h">{V11.whereStarted}</h3>
      <p className="v8-vnone" data-vv8="original-note">{V11.originalNote}</p>
    </div>
  ) : (
    <div className="v12-bx" data-vv11="box" data-box="changes">
      <h3 className="v12-bx-h" data-vv11="box-h">{p.tweak ? p.tweak.heading : changesFrom(v.changes.length, p.parent?.name ?? "Original")}</h3>
      {v.changes.length ? (
        <ol className="v10-slips" data-vv8="changes">
          {v.changes.map((x, i) => (
            <li key={`${i}-${x}`} data-vv8="change"><i aria-hidden="true">{i + 1}</i><span>{x}</span>
              {v.changes.length > 1 && !p.tweak ? <button type="button" className="v8-rm v11-rm" data-tip="Remove" aria-label={`Remove ${x}`} data-vv8="change-rm"
                onClick={() => void p.onChanges(v.changes.filter((_, k) => k !== i), "removed")}>{I.x}</button> : null}
            </li>
          ))}
        </ol>
      ) : null}
      <div className="v8-addrow v11-addrow" data-vv10="add-row">
        <input ref={addIn} value={add} placeholder="Add a change" autoComplete="off" maxLength={MAX_CHANGE_LEN} aria-label={`Add a change to ${v.name}`} data-vv8="add-in"
          disabled={full} onChange={(e) => setAdd(e.target.value)} onPaste={onPaste}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void addThese([add]); } }} />
        <button type="button" className="v8-b2" data-vv8="add" disabled={full} onClick={() => void addThese([add])}>Add</button>
      </div>
    </div>
  );

  return (
    <section className="v12-open" data-vv11="open" data-id={v.id} data-tab={p.tab} aria-label={v.name}>
      <div className="v12-in">
        <div className="v12-hd" data-vv11="bar">
          <NumDisc n={p.n} on />
          <span className="v11-bn v12-hn">
            <h2 className="v12-name" data-vv11="name">{v.name}</h2>
            <span className="v12-meta" data-vv11="meta">{words ? `${commas(words)} words · saved ${shortDay(v.createdDate)}` : `Saved ${shortDay(v.createdDate)}`}</span>
          </span>
          {p.tweak ? null : (<>
            {p.inUse ? <UsePill /> : <button type="button" className="v12-use" data-vv11="use" onClick={p.onUse}>{V11.use}</button>}
            <span className="v12-ctl">
              {v.original ? null : <button type="button" className="v12-ia" data-tip={V11.edit} aria-label={V11.edit} data-vv11="edit" aria-pressed={editing} onClick={startEdit}>{I6.pen}</button>}
              <button type="button" className="v12-ia" data-tip={V11.newFrom} aria-label={V11.newFrom} data-vv11="new-from" onClick={p.onNewFrom}>{BRANCH}</button>
              {v.original || p.inUse ? null : <button type="button" className="v12-ia" data-tip={V11.archive} aria-label={V11.archive} data-vv11="archive"
                aria-haspopup="dialog" aria-expanded={p.archOpen} onClick={(e) => p.onArchiveAsk(e.currentTarget)}>{I6.box}</button>}
            </span>
            <Tabs name={v.name} tab={p.tab} onTab={p.onTab} idBase={idBase} />
          </>)}
          {p.stamp ? <Postmark key={p.stamp.n} word={p.stamp.word} className="v11-post" /> : null}
        </div>

        <div className="v12-bd" role={p.tweak ? undefined : "tabpanel"} id={`${idBase}-panel`} aria-labelledby={p.tweak ? undefined : `${idBase}-tab-${p.tab}`} data-vv11="panel">
          {editing ? (
            <div className="v11-ed" data-vv8="tile-edit">
              <span className="v8-nm-ed">
                <NumDisc n={p.n} />
                <input ref={nameIn} value={name} maxLength={MAX_VERSION_NAME} aria-label="Version name" data-vv8="rename-in" onChange={(e) => { setName(e.target.value); setErr(null); }} onKeyDown={editKeys} />
                <span className="v8-tc">
                  <button type="button" className="ok" aria-label="Save" data-vv8="edit-ok" disabled={busy} onClick={() => void saveEdit()}>{I.tick}</button>
                  <button type="button" className="no" aria-label="Cancel" data-vv8="edit-no" onClick={() => setEditing(false)}>{I.x}</button>
                </span>
              </span>
              <label className="v8-wed"><input inputMode="numeric" value={wc} aria-label="Word count" data-vv8="words-in" onChange={(e) => setWc(e.target.value)} onKeyDown={editKeys} /> words</label>
              {err ? <span className="v8-vt-err" role="alert" data-vv8="edit-err">{err}</span> : null}
            </div>
          ) : null}

          {p.tweak || p.tab === "changes" ? (<>
            {changesBox}
            {p.tweak ? null : (
              <div className="v12-bx" data-vv11="box" data-box="samples">
                <h3 className="v12-bx-h" data-vv11="box-h">{V11.samples}</h3>
                {samples.length ? (<>
                  <ul className="v8-sml" aria-label={`Samples sent with ${v.name}`} data-vv8="samples">
                    {shownSamples.map((s) => <li key={s.label} data-vv8="sample"><i aria-hidden="true">{chipIcon(s.icon, 17)}</i><span data-vv8="sample-label">{s.label}</span><b data-vv8="sample-n">{s.n}</b></li>)}
                  </ul>
                  {!smOpen && samples.length > SAMPLES_SHOWN
                    ? <button type="button" className="v8-lnk v10-smore" data-vv10="sm-more" onClick={() => setSmOpen(true)}>and {samples.length - SAMPLES_SHOWN} more</button> : null}
                </>) : <p className="v8-vnone" data-vv8="samples-none">None yet.</p>}
              </div>
            )}
          </>) : (<>
            <div className="v12-bx" data-vv11="box" data-box="replies">
              <h3 className="v12-bx-h" data-vv11="box-h">{V11.replies}</h3>
              {c.sent ? (<>
                {p.most ? <span className="v11-most" data-vv11="most">{I6.check}{V11.most}</span> : null}
                <div className="v11-fig" data-vv8="col-fig"><b>{c.more}</b> of <b>{c.sent}</b> asked for more</div>
                <V9Steps c={c} probe="col-steps" />
              </>) : <p className="v8-vnone" data-vv8="col-fig">Not sent yet</p>}
            </div>
            <div className="v12-bx" data-vv11="box" data-box="queries">
              <h3 className="v12-bx-h" data-vv11="box-h">{V11.sentWith}</h3>
              {listed.length ? (<>
                <div className="v8-vq v11-vq" tabIndex={0} aria-label={`Queries sent with ${v.name}`} data-vv8="who">
                  {listed.map((q) => {
                    const a = agentLine(q, p.agents);
                    return (
                      <div key={q.id} className="v8-qw" data-vv8="qrow" data-id={q.id} data-status={q.status}>
                        <button type="button" className="v8-qr" data-vv8="qopen" onClick={() => p.onOpenQuery(q)}>
                          <span className="ql5-qi v8-qi" aria-hidden="true">{a.initials}</span>
                          <span className="v8-qn"><b>{a.name}</b>{a.agency ? <em>{a.agency}</em> : null}</span>
                          <StagePill status={q.status} />
                        </button>
                        {p.multi ? <button type="button" className="v8-sw" data-tip="Change version" aria-label={`Change the version for ${a.name}`} data-vv8="qswap"
                          aria-haspopup="dialog" aria-expanded={p.swapFor === q.id} onClick={(e) => p.onSwap(q, e.currentTarget)}>{I.swap}</button> : null}
                      </div>
                    );
                  })}
                </div>
                <button type="button" className="v8-lnk v8-more" data-vv8="see-all" onClick={() => p.onSeeAll(listed)}>See all {listed.length} in the Query Centre</button>
              </>) : <p className="v8-vnone" data-vv8="not-sent">Not sent yet. Pick {v.name} when you log a query and it shows up here.</p>}
            </div>
          </>)}
        </div>
      </div>
    </section>
  );
};
