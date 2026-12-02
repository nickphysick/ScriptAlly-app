/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v7 — the page's two journeys (design-refs/versions-v7 `newVersion`, `pickThem`; screens 07, 09, 12) in Query
 * letters v5's journey panel: `JourneyPanel` (imported) around a COPY of letters/v5/LetterJourneys' page-local `Shell`
 * and `useLeave` (the hawk head, the two-line heading, the "Leave without saving?" strip and its shake). They are not
 * exported there, and letters/ is not edited, so they are copied here unchanged but for their data attribute.
 *
 * ⚠️ NOTHING HERE WRITES. The page hands in `onSave`, which calls lib/bookVersions and db.writeVersionChange (one batch,
 *    Undo is the snapshot).
 */
import React, { useEffect, useRef, useState } from "react";
import type { Agent, Manuscript, Query } from "../../../types";
import { MAX_CHANGES, MAX_CHANGE_LEN, MAX_VERSION_NAME, nameProblem, type V2Version } from "../../../lib/bookVersions";
import { dayOfStored, laterBy, savedBy, type VersionsModel } from "../../../lib/versionsV2";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { FlowHead } from "../../shared/FlowHead";
import { ARCHIVIST } from "../../queries/centre/QcRespondStages";
import { I, StagePill } from "../../letters/v5/LettersV5";
import { agentLine, commas, shortDay } from "../v2Bits";
import { Disc } from "./V7Parts";

/* ══ the journey shell — COPIED from letters/v5/LetterJourneys.tsx (`Shell`, `useLeave`) ═══════════════════════════ */
const Shell: React.FC<{
  h1: string; h2: string; data: string; leaveAsk: boolean; onX: () => void; onKeep: () => void; onLeave: () => void;
  shakeRef: React.RefObject<HTMLDivElement | null>; foot: React.ReactNode; children: React.ReactNode;
}> = (p) => (
  <div ref={p.shakeRef} className="laq ql5j ql5s v7j" data-vv7j={p.data}>
    <div className="laq-in">
      <div className="laq-top">
        <FlowHead title={<>{p.h1}<span className="is-c br" data-vv7j="head-2">{p.h2}</span></>} titleKey={`${p.h1}|${p.h2}`}
          mark={<img className="flh-m ql5j-art" src={ARCHIVIST} alt="" width={52} height={52} />}
          onClose={p.onX} data={{ "data-vv7j": "head" }} closeData={{ "data-vv7j": "close" }} />
      </div>
      <div className="laq-sb ql5j-sb" data-vv7j="body">{p.children}</div>
      {p.leaveAsk ? (
        <div className="laq-cf is-leave ql5j-leave" data-vv7j="leave" role="alertdialog" aria-label="Leave without saving?">
          <span className="laq-lv"><b>Leave without saving?</b></span>
          <span className="laq-sp" />
          <button type="button" className="laq-lnk" data-vv7j="keep" autoFocus onClick={p.onKeep}>Keep going</button>
          <button type="button" className="laq-btn is-ghost is-sm" data-vv7j="discard" onClick={p.onLeave}>Leave it</button>
        </div>
      ) : null}
      <div className="laq-cf ql5j-cf" data-vv7j="foot">{p.foot}</div>
    </div>
  </div>
);

function useLeave(dirty: boolean, onClose: () => void) {
  const [ask, setAsk] = useState(false);
  const shakeRef = useRef<HTMLDivElement>(null);
  const shake = () => {
    const el = shakeRef.current;
    if (!el || typeof el.animate !== "function" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ transform: "none" }, { transform: "translateX(-6px)", offset: 0.2 }, { transform: "translateX(5px)", offset: 0.5 }, { transform: "translateX(-2px)", offset: 0.8 }, { transform: "none" }], { duration: 320 });
  };
  const tryClose = () => { if (!dirty) { onClose(); return; } setAsk(true); shake(); };
  return { ask, setAsk, tryClose, shakeRef };
}

/* ══ New version ════════════════════════════════════════════════════════════════════════════════════════════════ */
export interface NewVersionInput { name: string; changes: string[]; wordCount: number | null; parentId: string | null; use: boolean }

const wordsOfV = (v: V2Version | null, ms: Manuscript): number | null => (!v ? null : v.original ? (ms.wordCount > 0 ? ms.wordCount : null) : v.wordCount);

export const NewVersionPanel: React.FC<{
  ms: Manuscript;
  m: VersionsModel;
  /** the version it starts from: the one it was opened from, else the in-use version */
  from: string | null;
  onSave: (input: NewVersionInput) => Promise<boolean>;
  onClose: () => void;
}> = ({ ms, m, from, onSave, onClose }) => {
  const first = m.versions.length === 0;
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState<string | null>(first ? null : from ?? m.inUse ?? m.live[m.live.length - 1]?.id ?? null);
  const [list, setList] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [words, setWords] = useState("");
  const [use, setUse] = useState(first);
  const [busy, setBusy] = useState(false);
  const [needChange, setNeedChange] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const chRef = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = window.setTimeout(() => nameRef.current?.focus(), 300); return () => window.clearTimeout(t); }, []);
  const nm = name.trim();
  const dupe = !!nm && nameProblem(nm, m.versions) === "taken";
  const parent = parentId ? m.versions.find((v) => v.id === parentId) ?? null : null;
  const pw = wordsOfV(parent, ms);
  const dirty = !!name || list.length > 0 || !!draft.trim() || !!words.trim() || (!first && parentId !== (from ?? m.inUse)) || (!first && use);
  const { ask, setAsk, tryClose, shakeRef } = useLeave(dirty, onClose);
  useEscapeLayer(true, () => { if (ask) setAsk(false); else tryClose(); }, ESC_LEVEL.drawer);
  const add = () => { const t = draft.trim(); if (!t || list.length >= MAX_CHANGES) return; setList([...list, t.slice(0, MAX_CHANGE_LEN)]); setDraft(""); setNeedChange(false); chRef.current?.focus(); };
  const save = async () => {
    if (!nm || dupe || busy) return;
    const pend = draft.trim();
    const changes = pend ? [...list, pend.slice(0, MAX_CHANGE_LEN)] : list;
    if (!changes.length) { setNeedChange(true); chRef.current?.focus(); return; }
    const n = parseInt(words.replace(/\D/g, ""), 10);
    setBusy(true);
    try {
      const ok = await onSave({ name: nm, changes, wordCount: Number.isFinite(n) && n > 0 ? n : pw, parentId: first ? null : parentId, use: first || use });
      if (ok) onClose();
    } finally { setBusy(false); }
  };
  const earlier = m.sentTotal;
  return (
    <Shell h1="A new version." h2="What did you change?" data="new" leaveAsk={ask} shakeRef={shakeRef}
      onX={tryClose} onKeep={() => setAsk(false)} onLeave={onClose}
      foot={<>
        <button type="button" className="laq-lnk" data-vv7j="cancel" onClick={tryClose}>Cancel</button>
        <span className="laq-sp" />
        <button type="button" className="laq-btn" data-vv7j="save" disabled={!nm || dupe || busy} onClick={() => void save()}>Save version</button>
      </>}>
      {first && earlier ? (
        <p className="v7j-pulled" data-vv7j="first-note">You already have {earlier} {earlier === 1 ? "query" : "queries"} out. We'll assume the materials that went with these were part of your original manuscript. Don't worry — if that's not the case, it's easy to update.</p>
      ) : null}
      <div className="ql5j-q">
        <label htmlFor="vv7j-name" className="ql5j-lab">What do you call it?</label>
        <input id="vv7j-name" ref={nameRef} className="v7j-in" data-vv7j="name" autoComplete="off" placeholder="e.g. Prologue first" maxLength={MAX_VERSION_NAME} value={name}
          aria-invalid={dupe || undefined} onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void save(); } }} />
        {dupe ? <div className="ql5j-err" data-vv7j="dupe">You already have a version called this.</div> : null}
      </div>
      {first ? null : (
        <div className="ql5j-q">
          <span className="ql5j-lab">Which version did you start from?</span>
          <div className="ql5-cpick" data-vv7j="from" role="group" aria-label="Which version did you start from?">
            {m.live.map((v) => (
              <button key={v.id} type="button" className="ql5-cp v7j-cp" aria-pressed={v.id === parentId} data-vv7j="from-chip" data-id={v.id} onClick={() => setParentId(v.id)}>
                <Disc v={v} size="xs" />{v.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="ql5j-q">
        <label htmlFor="vv7j-ch" className="ql5j-lab">What did you change?</label>
        {list.length ? <div className="v7j-gps" data-vv7j="changes">{list.map((c, i) => <span key={i} className="v7-gp" data-vv7j="change">{c}<button type="button" aria-label={`Remove ${c}`} onClick={() => setList(list.filter((_, k) => k !== i))}>{I.x}</button></span>)}</div> : null}
        <div className="v7-addrow">
          <input id="vv7j-ch" ref={chRef} className="v7j-in" data-vv7j="change-in" autoComplete="off" placeholder="e.g. Added a prologue" maxLength={MAX_CHANGE_LEN} value={draft}
            disabled={list.length >= MAX_CHANGES} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); add(); } }} />
          <button type="button" className="sp-btn sp-btn--line ql5-b2" data-vv7j="change-add" disabled={list.length >= MAX_CHANGES} onClick={add}>Add</button>
        </div>
        {needChange ? <div className="ql5j-err" data-vv7j="need-change">Add at least one change.</div> : <div className="ql5j-hint">Add each change separately.</div>}
      </div>
      <div className="ql5j-q">
        <label htmlFor="vv7j-w" className="ql5j-lab">Word count</label>
        <input id="vv7j-w" className="v7j-in v7j-w" data-vv7j="words" inputMode="numeric" autoComplete="off" value={words} onChange={(e) => setWords(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } }} />
        <div className="ql5j-hint" data-vv7j="words-hint">{pw ? `Leave it blank to keep ${commas(pw)}.` : "Leave it blank if you don't know it yet."}</div>
      </div>
      {first ? null : (
        <button type="button" className="ql5j-tg" aria-pressed={use} data-vv7j="use" onClick={() => setUse((u) => !u)}>
          <i /><span><b>Use it for new queries</b><span>Log a query will pick it for you. You can still choose another each time.</span></span>
        </button>
      )}
    </Shell>
  );
};

/* ══ Pick them ══════════════════════════════════════════════════════════════════════════════════════════════════ */
export const PickThemPanel: React.FC<{
  m: VersionsModel;
  agents: Map<string, Agent>;
  onSave: (choice: ReadonlyMap<string, string>) => Promise<boolean>;
  onClose: () => void;
}> = ({ m, agents, onSave, onClose }) => {
  /* the rows as they stood when the panel opened */
  const [rows] = useState<Query[]>(() => [...m.unrecorded]);
  const [choice, setChoice] = useState<ReadonlyMap<string, string>>(new Map());
  const [busy, setBusy] = useState(false);
  const k = choice.size;
  const { ask, setAsk, tryClose, shakeRef } = useLeave(k > 0, onClose);
  useEscapeLayer(true, () => { if (ask) setAsk(false); else tryClose(); }, ESC_LEVEL.drawer);
  const pick = (qid: string, vid: string) => setChoice((c) => { const n = new Map(c); if (n.get(qid) === vid) n.delete(qid); else n.set(qid, vid); return n; });
  const save = async () => {
    if (!k || busy) return;
    setBusy(true);
    try { if (await onSave(choice)) onClose(); } finally { setBusy(false); }
  };
  const n = rows.length;
  return (
    <Shell h1="Which version went?" h2={n === 1 ? "1 query to place." : `${n} queries to place.`} data="pick" leaveAsk={ask} shakeRef={shakeRef}
      onX={tryClose} onKeep={() => setAsk(false)} onLeave={onClose}
      foot={<>
        <button type="button" className="laq-lnk" data-vv7j="cancel" onClick={tryClose}>Cancel</button>
        <span className="laq-sp" />
        <button type="button" className="laq-btn" data-vv7j="save" disabled={!k || busy} onClick={() => void save()}>{k ? `Save ${k} ${k === 1 ? "pick" : "picks"}` : "Save"}</button>
      </>}>
      <div className="ql5j-pk" data-vv7j="rows">
        {rows.map((q) => {
          const a = agentLine(q, agents);
          const day = dayOfStored(q.dateSent);
          const chosen = choice.get(q.id) ?? null;
          const cv = chosen ? m.versions.find((v) => v.id === chosen) ?? null : null;
          const late = !!cv && !!day && !savedBy(cv, day);
          return (
            <div key={q.id} className={`ql5j-pkr${chosen ? " on" : ""}`} data-vv7j="row" data-id={q.id} data-day={day ?? ""}>
              <div className="ql5j-pkt">
                <span className="ql5-qi" style={{ width: 40, height: 40 }} aria-hidden="true">{a.initials}</span>
                <span className="ql5j-pkn"><b>{a.name}</b><em>{[a.agency, day ? `queried ${shortDay(day)}` : ""].filter(Boolean).join(" · ")}</em></span>
                <StagePill status={q.status} />
              </div>
              <div className="ql5-cpick" role="group" aria-label={`Which version went to ${a.name}`}>
                {m.live.map((v) => (
                  <button key={v.id} type="button" className="ql5-cp v7j-cp" aria-pressed={chosen === v.id} data-vv7j="chip" data-id={v.id} onClick={() => pick(q.id, v.id)}>
                    <Disc v={v} size="xs" />{v.name}
                  </button>
                ))}
              </div>
              {late && cv && day ? <p className="v7j-late" role="status" data-vv7j="late">Are you sure? This version was saved {laterBy(cv.createdDate, day)} after you sent the query to {a.name}.</p> : null}
            </div>
          );
        })}
      </div>
    </Shell>
  );
};
