/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v7 — the open version, on its own sheet (design-refs/versions-v7 `openHtml`, screens 04 and 05), in Query
 * letters v5's open-letter frame (`.ql5-open` › `.ql5-ob` bar › `.ql5-og` columns, the tinted `.ql5-or` with its `.ql5-kv`
 * pencil sections). Letters v5's `OpenLetter`, `KvRest` and `KvEdit` carry a letter's own copy and keys, so the frame's
 * markup is written here with its classes; nothing in letters/ is edited.
 *
 * ⚠️ EVERY FIGURE IS `versionFacts` (lib/versionsV2): the funnel, its four counts and the query rows read one `f`.
 * ⚠️ EVERY EDIT IS ONE writeVersionChange BATCH THROUGH `editVersion` (the page's `onEdit`), toast "Saved." with Undo.
 *    Original's name and word count are locked by `editVersion` (R1), so Original shows no pencil for either, and it has
 *    no "What changed" pencil (it has no parent).
 */
import React, { useEffect, useRef, useState } from "react";
import type { Agent, Manuscript, Query } from "../../../types";
import { MAX_CHANGES, MAX_CHANGE_LEN, MAX_VERSION_NAME, type EditVersionInput, type V2Version, type VersionRefusal } from "../../../lib/bookVersions";
import type { VersionsModel } from "../../../lib/versionsV2";
import { factsCounts, ofSent } from "../../../lib/versionsV6";
import { counts } from "../../../lib/versionsV2";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { I, Postmark, StagePill } from "../../letters/v5/LettersV5";
import { agentLine, commas, longDay, sentDay, shortDay } from "../v2Bits";
import { Disc, VFunnel } from "./V7Parts";

/** How many query rows the sheet lists, newest first. */
export const OPEN_ROWS = 6;

export type EditResult = "ok" | "failed" | VersionRefusal;
type Pen = "name" | "changes" | "words";

const wordsOf = (v: V2Version, ms: Manuscript): number | null => (v.original ? (ms.wordCount > 0 ? ms.wordCount : null) : v.wordCount);
/** v2's own words for each refusal (VersionForm's), so the sheet and the journey say the same thing */
const refusalText = (r: EditResult, emptyName: boolean): string =>
  r === "name" ? (emptyName ? "Give it a name." : "You already have a version called this.")
    : r === "changes" ? "Add at least one change."
      : r === "failed" ? "That didn't save. Check your connection and try again."
        : "That couldn't be saved. Nothing has changed.";

export interface V7OpenProps {
  ms: Manuscript;
  m: VersionsModel;
  v: V2Version;
  agents: Map<string, Agent>;
  stampKey: string | null;
  onEdit: (input: EditVersionInput) => Promise<EditResult>;
  onUse: () => void;
  onArchiveAsk: (anchor: HTMLElement) => void;
  archOpen: boolean;
  onNewFrom: () => void;
  onOpen: (id: string) => void;
  onOpenQuery: (q: Query) => void;
  /** the row's swap button: v2's Picker in change mode for that query (ruling 4, 3 Dec) */
  onChangeVersion: (q: Query) => void;
  onSeeAll: (qs: readonly Query[]) => void;
}

export const V7Open: React.FC<V7OpenProps> = ({ ms, m, v, agents, stampKey, onEdit, onUse, onArchiveAsk, archOpen, onNewFrom, onOpen, onOpenQuery, onChangeVersion, onSeeAll }) => {
  const f = m.facts.get(v.id)!;
  const c = factsCounts(f);
  const use = v.id === m.inUse;
  const multi = m.live.length > 1;
  const parent = v.parentId ? m.versions.find((x) => x.id === v.parentId) ?? null : null;
  const words = wordsOf(v, ms);
  /* Withdrawn left out (v2's `counts`), so the list and its "{n}" match the card's sent (ruling 8, 3 Dec) */
  const listed = f.all.filter(counts);
  const shown = listed.slice(0, OPEN_ROWS);

  /* ── the pencils: one open at a time; Esc cancels ── */
  const [pen, setPen] = useState<Pen | null>(null);
  const [name, setName] = useState(v.name);
  const [list, setList] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [wc, setWc] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inRef = useRef<HTMLInputElement>(null);
  const open = (p: Pen) => {
    setErr(null); setDraft("");
    if (p === "name") setName(v.name);
    if (p === "changes") setList([...v.changes]);
    if (p === "words") setWc(words ? commas(words) : "");
    setPen(p);
  };
  useEffect(() => { if (pen) requestAnimationFrame(() => { inRef.current?.focus(); if (pen !== "changes") inRef.current?.select(); }); }, [pen]);
  useEscapeLayer(!!pen, () => setPen(null), ESC_LEVEL.page);
  const save = async () => {
    if (!pen || busy) return;
    let input: EditVersionInput;
    if (pen === "name") input = { name };
    else if (pen === "changes") { const t = draft.trim(); input = { changes: t ? [...list, t.slice(0, MAX_CHANGE_LEN)] : list }; }
    else { const n = parseInt(wc.replace(/\D/g, ""), 10); input = { wordCount: Number.isFinite(n) && n > 0 ? n : null }; }
    setBusy(true);
    try {
      const r = await onEdit(input);
      if (r === "ok") setPen(null); else setErr(refusalText(r, !name.trim()));
    } finally { setBusy(false); }
  };
  const add = () => { const t = draft.trim(); if (!t || list.length >= MAX_CHANGES) return; setList([...list, t.slice(0, MAX_CHANGE_LEN)]); setDraft(""); inRef.current?.focus(); };
  const tc = (
    <span className="ql5-tc">
      <button type="button" className="ok" aria-label="Save" data-vv7="kv-ok" disabled={busy} onClick={() => void save()}>{I.tick}</button>
      <button type="button" className="no" aria-label="Cancel" data-vv7="kv-no" onClick={() => setPen(null)}>{I.x}</button>
    </span>
  );
  const errLine = err ? <p className="ql5-kv-err" role="alert" data-vv7="kv-err">{err}</p> : null;

  const flow = (list2: readonly string[]) => (
    <div className="v7-flow" data-vv7="flow">
      {parent ? (
        parent.archived
          ? <div className="v7-fl" data-vv7="flow-parent"><Disc v={parent} size="s" /><span><b>{parent.name}</b><em>Started from this version</em></span></div>
          : <button type="button" className="v7-fl" data-vv7="flow-parent" title={`Open ${parent.name}`} onClick={() => onOpen(parent.id)}><Disc v={parent} size="s" /><span><b>{parent.name}</b><em>Started from this version</em></span></button>
      ) : null}
      {parent ? <ul className="v7-fl-c" data-vv7="flow-changes">{list2.length ? list2.map((x, i) => <li key={i}>{x}</li>) : <li className="none">No changes noted yet</li>}</ul> : null}
      <div className="v7-fl now"><Disc v={v} size="s" /><span><b>{v.name}</b>{words ? <em>{commas(words)} words</em> : null}</span></div>
      {parent ? null : <p className="v7-rootnote">Queries sent before you saved your first version are counted here. You can change the version on any query.</p>}
    </div>
  );

  return (
    <section className="ql5-open v7-open" data-vv7="open" data-id={v.id} aria-label={v.name}>
      <div className="ql5-ob" data-vv7="open-bar">
        <Disc v={v} size="m" />
        {pen === "name" ? (
          <span className="v7-nm-ed" data-vv7="rename">
            <input ref={inRef} value={name} maxLength={MAX_VERSION_NAME} aria-label="Version name" data-vv7="rename-in" onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } }} />
            {tc}
            {errLine}
          </span>
        ) : (<>
          <h3 className="ql5-h ql5-nb-n" data-vv7="open-name">{v.name}</h3>
          {v.original ? null : <button type="button" className="ql5-pen" aria-label="Rename this version" title="Rename" data-vv7="pen-name" onClick={() => open("name")}>{I.pen}</button>}
          {stampKey === `name:${v.id}` ? <Postmark word="Saved" className="v7-post-bar" /> : null}
        </>)}
        {use && multi ? <span className="ql5-ob-u" data-vv7="open-in-use">{I.tick}In use for new queries</span> : null}
        <div className="ql5-lt-acts">
          <button type="button" className="sp-btn sp-btn--line ql5-b2" data-vv7="new-from" onClick={onNewFrom}>New version from this</button>
          {use ? null : <button type="button" className="sp-btn sp-btn--line ql5-b2" data-vv7="use" onClick={onUse}>Use for new queries</button>}
          {use || v.original ? null : <button type="button" className="sp-btn sp-btn--line ql5-b2" data-vv7="archive" aria-haspopup="dialog" aria-expanded={archOpen} onClick={(e) => onArchiveAsk(e.currentTarget)}>Archive</button>}
        </div>
      </div>
      <div className="ql5-og">
        <div className="ql5-ol" data-vv7="open-left">
          {c.sent ? (<>
            <div className="ql5-oh"><h4 className="ql5-h ql5-oh-t">How far this version gets</h4>{f.avgReply != null ? <span data-vv7="avg">Replies took {f.avgReply} {f.avgReply === 1 ? "day" : "days"} on average</span> : null}</div>
            <div className="v7-far" data-vv7="far">
              <div className="v7-fun-big"><VFunnel c={c} W={400} H={104} gap="#fff" gapW={4} probe="open-funnel" /></div>
              <div className="v7-fun-l" data-vv7="open-counts">
                {([["sent", c.sent], ["replied", c.replied], ["asked for more", c.more], ["asked for the full", c.full]] as const).map(([l, n], i) => (
                  <div key={l} data-k={i}><b>{n}</b>{l}{i ? <em>{ofSent(n, c.sent)}% of sent</em> : null}</div>
                ))}
              </div>
            </div>
          </>) : null}
          <div className="ql5-oh"><h4 className="ql5-h ql5-oh-t">Queries sent with this version</h4>{listed.length > shown.length ? <span data-vv7="latest">Latest {shown.length} of {listed.length}</span> : null}</div>
          {!listed.length ? (
            <p className="ql5-quiet v7-quiet" data-vv7="not-sent">Not sent yet. Pick {v.name} when you log a query and it will be counted here.</p>
          ) : (<>
            {shown.map((q) => {
              const a = agentLine(q, agents);
              const d = sentDay(q);
              return (
                <div key={q.id} className="v7-qrow" data-vv7="qrow" data-id={q.id} data-status={q.status}>
                  <button type="button" className="v7-qopen" data-vv7="qopen" onClick={() => onOpenQuery(q)}>
                    <span className="ql5-qi" style={{ width: 36, height: 36 }} aria-hidden="true">{a.initials}</span>
                    <span className="v7-qn"><b>{a.name}</b>{a.agency ? <em>{a.agency}</em> : null}</span>
                    <StagePill status={q.status} />
                    <span className="v7-qd">{d ? `Queried ${shortDay(d)}` : ""}</span>
                  </button>
                  <button type="button" className="v7-qswap" aria-label={`Change the version for ${a.name}`} title="Change version" data-vv7="qswap" onClick={() => onChangeVersion(q)}>{I.swap}</button>
                </div>
              );
            })}
            {listed.length > shown.length ? <button type="button" className="ql5-lnk ql5-more" data-vv7="see-all" onClick={() => onSeeAll(listed)}>See all {listed.length} in the Query Centre</button> : null}
          </>)}
        </div>
        <div className="ql5-or" data-vv7="open-right">
          <section className="ql5-rc">
            {pen === "changes" ? (
              <div className="ql5-kv is-edit" data-vv7="kv-changes" data-editing="true">
                <h4 className="ql5-h ql5-kv-t">What changed</h4>{tc}
                <div className="ql5-kv-v">
                  <div data-vv7="chips">{list.map((x, i) => <span key={i} className="v7-gp" data-vv7="chip">{x}<button type="button" aria-label={`Remove ${x}`} onClick={() => setList(list.filter((_, k) => k !== i))}>{I.x}</button></span>)}</div>
                  <div className="v7-addrow">
                    <input ref={inRef} value={draft} placeholder="e.g. Added a prologue" autoComplete="off" aria-label="Add a change" maxLength={MAX_CHANGE_LEN} data-vv7="change-in"
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (draft.trim()) add(); else void save(); } }} />
                    <button type="button" className="sp-btn sp-btn--line ql5-b2" data-vv7="change-add" onClick={add}>Add</button>
                  </div>
                </div>
                {errLine}
              </div>
            ) : (
              <div className="ql5-kv" data-vv7="kv-changes">
                <h4 className="ql5-h ql5-kv-t">What changed</h4>
                {parent ? <button type="button" className="ql5-pen" aria-label="Edit what changed" title="Edit" data-vv7="pen-changes" onClick={() => open("changes")}>{I.pen}</button> : null}
                <div className="ql5-kv-v v7-kv-wide">{flow(v.changes)}</div>
                {stampKey === `changes:${v.id}` ? <Postmark word="Saved" className="is-kv" /> : null}
              </div>
            )}
            {pen === "words" ? (
              <div className="ql5-kv is-edit" data-vv7="kv-words" data-editing="true">
                <h4 className="ql5-h ql5-kv-t">Word count</h4>{tc}
                <div className="ql5-kv-v"><input ref={inRef} className="v7-w" inputMode="numeric" value={wc} aria-label="Word count" data-vv7="words-in"
                  onChange={(e) => setWc(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } }} /></div>
                {errLine}
              </div>
            ) : (
              <div className="ql5-kv" data-vv7="kv-words">
                <h4 className="ql5-h ql5-kv-t">Word count</h4>
                {v.original ? null : <button type="button" className="ql5-pen" aria-label="Edit the word count" title="Edit" data-vv7="pen-words" onClick={() => open("words")}>{I.pen}</button>}
                <p className="ql5-kv-v" data-vv7="words">{words ? `${commas(words)} words` : "No word count yet"}</p>
                {stampKey === `words:${v.id}` ? <Postmark word="Saved" className="is-kv" /> : null}
              </div>
            )}
            <div className="ql5-kv" data-vv7="kv-saved">
              <h4 className="ql5-h ql5-kv-t">Saved</h4>
              <p className="ql5-kv-v">{longDay(v.createdDate)}</p>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
};
