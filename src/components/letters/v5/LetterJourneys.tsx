/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v5, Phase C — the page's two journeys and its popover (design-refs/query-letters-v5: `newLetter`,
 * `pickThem`, `openPop`). The journeys open in the right-hand panel Record a response uses (`shell/SidePanel`: the slide
 * in, the scrim, the shake, the "Leave without saving?" strip) with its navy head, the Archivist and the two-line
 * typewriter heading (`FlowHead`), and its footer: a text link on the left, the filled pill on the right. The classes are
 * Log a query's journey shell (`.laq-*`, qcLogStages.css); this file adds only `.ql5j-*`.
 *
 * ⚠️ NOTHING HERE WRITES. The page hands in `onSave` and `onUndo`, which call the existing writers (`addVersion`,
 *    `updateManuscriptQuiet`, `updateQuery`, `deleteVersion`). There are no confirm dialogs: every save is undoable.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Agent, ManuscriptVersion, Query } from "../../../types";
import { SidePanel } from "../../shell/SidePanel";
import { FlowHead } from "../../shared/FlowHead";
import { ARCHIVIST } from "../../queries/centre/QcRespondStages";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { agentPrimary, agentSecondary } from "../../../lib/agentDisplay";
import { dayMonth } from "../../../lib/dates";
import { dayOfStored } from "../../../lib/versionsV2";
import { AgentDisc, I, Postmark, StagePill } from "./LettersV5";
import "../../queries/centre/qcLogStages.css";
import "./qlv5j.css";

/* ══ the popover (In use, and the attached file) ══════════════════════════════════════════════════════════════════ */
/**
 * A small card under its anchor, right-aligned to it, 300 wide (the ref's `.pop`). Esc and a click anywhere outside it (or
 * its anchor) close it; the first button takes focus.
 */
export const QlPop: React.FC<{ anchor: HTMLElement; label: string; onClose: () => void; children: React.ReactNode; data?: string }> = ({ anchor, label, onClose, children, data }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const w = 300;
      setPos({ left: Math.min(window.innerWidth - w - 16, Math.max(16, r.right - w)), top: r.bottom + 8 });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [anchor]);
  useEffect(() => { ref.current?.querySelector<HTMLElement>("button")?.focus(); }, [pos != null]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (ref.current?.contains(t) || anchor.contains(t)) return;
      onClose();
    };
    document.addEventListener("mousedown", down, true);
    return () => document.removeEventListener("mousedown", down, true);
  }, [anchor, onClose]);
  useEscapeLayer(true, () => { onClose(); anchor.focus(); }, ESC_LEVEL.page);
  return createPortal(
    <div ref={ref} className="ql5-pop ql5s" role="dialog" aria-label={label} data-ql5={data ?? "pop"} style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden" }}>
      {children}
    </div>,
    document.body,
  );
};

/* ══ the journey shell ════════════════════════════════════════════════════════════════════════════════════════════ */
const Shell: React.FC<{
  label: string; h1: string; h2: string; data: string; leaveAsk: boolean; onX: () => void; onKeep: () => void; onLeave: () => void;
  shakeRef: React.RefObject<HTMLDivElement | null>; foot: React.ReactNode; children: React.ReactNode;
}> = (p) => (
  <div ref={p.shakeRef} className="laq ql5j ql5s" data-ql5j={p.data}>
    <div className="laq-in">
      <div className="laq-top">
        <FlowHead title={<>{p.h1}<span className="is-c br" data-ql5j="head-2">{p.h2}</span></>} titleKey={`${p.h1}|${p.h2}`}
          mark={<img className="flh-m ql5j-art" src={ARCHIVIST} alt="" width={52} height={52} />}
          onClose={p.onX} data={{ "data-ql5j": "head" }} closeData={{ "data-ql5j": "close" }} />
      </div>
      <div className="laq-sb ql5j-sb" data-ql5j="body">{p.children}</div>
      {p.leaveAsk ? (
        <div className="laq-cf is-leave ql5j-leave" data-ql5="leave" role="alertdialog" aria-label="Leave without saving?">
          <span className="laq-lv"><b>Leave without saving?</b></span>
          <span className="laq-sp" />
          <button type="button" className="laq-lnk" data-ql5j="keep" autoFocus onClick={p.onKeep}>Keep going</button>
          <button type="button" className="laq-btn is-ghost is-sm" data-ql5j="discard" onClick={p.onLeave}>Leave it</button>
        </div>
      ) : null}
      <div className="laq-cf ql5j-cf" data-ql5j="foot">{p.foot}</div>
    </div>
  </div>
);

/** the leave rule shared by both journeys: anything entered asks first, and asking again shakes the panel */
function useLeave(dirty: boolean, onClose: () => void) {
  const [ask, setAsk] = useState(false);
  const shakeRef = useRef<HTMLDivElement>(null);
  const shake = () => {
    const el = shakeRef.current;
    if (!el || typeof el.animate !== "function" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ transform: "none" }, { transform: "translateX(-6px)", offset: 0.2 }, { transform: "translateX(5px)", offset: 0.5 }, { transform: "translateX(-2px)", offset: 0.8 }, { transform: "none" }], { duration: 320 });
  };
  const tryClose = () => {
    if (!dirty) { onClose(); return; }
    setAsk(true);
    shake();
  };
  return { ask, setAsk, tryClose, shakeRef };
}

/* ══ New letter ═══════════════════════════════════════════════════════════════════════════════════════════════════ */
export interface CompOption { key: string; title: string }
/** Query letters v6: `includes` (what the letter includes, in order) replaces v5's `notes` ("How it's structured"). */
export interface NewLetterInput { name: string; includes: string[]; compKeys: string[]; use: boolean }
export const NewLetterPanel: React.FC<{
  /** the manuscript has no live letter: this one is in use automatically, so the toggle is hidden */
  first: boolean;
  /** every letter's name, retired included (a name already used cannot be saved again) */
  names: readonly string[];
  comps: readonly CompOption[];
  onSave: (input: NewLetterInput) => Promise<string | null>;
  onUndo: (id: string) => Promise<void>;
  /** the saved letter's card, still (the done screen) */
  renderCard: (id: string) => React.ReactNode;
  /** Part D's note when the first letter is saved with queries already out (`firstLetterNote`) */
  firstNote: (id: string) => string | null;
  inUseAfter: (id: string) => boolean;
  onAgain: () => void;
  onClose: () => void;
  onDone: (id: string) => void;
}> = (p) => {
  const [name, setName] = useState("");
  const [parts, setParts] = useState<string[]>([]);
  const [part, setPart] = useState("");
  const partRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [use, setUse] = useState(false);
  const [saved, setSaved] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = window.setTimeout(() => nameRef.current?.focus(), 300); return () => window.clearTimeout(t); }, []);
  const trimmed = name.trim();
  const dupe = !!trimmed && p.names.some((n) => n.trim().toLowerCase() === trimmed.toLowerCase());
  const canSave = !!trimmed && !dupe && !busy;
  const dirty = !saved && (!!name || parts.length > 0 || !!part.trim() || picked.length > 0 || use);
  const addPart = () => { const v = part.trim(); if (!v) return; setParts((ps) => [...ps, v]); setPart(""); partRef.current?.focus(); };
  const removePart = (i: number) => { setParts((ps) => ps.filter((_, j) => j !== i)); partRef.current?.focus(); };
  const { ask, setAsk, tryClose, shakeRef } = useLeave(dirty, p.onClose);
  useEscapeLayer(true, () => { if (ask) setAsk(false); else if (saved) p.onDone(saved.id); else tryClose(); }, ESC_LEVEL.drawer);

  const save = async () => {
    if (!canSave) return;
    setBusy(true);
    try {
      /* anything typed but not yet added is added on Save */
      const pending = part.trim();
      const id = await p.onSave({ name: trimmed, includes: pending ? [...parts, pending] : parts, compKeys: picked, use: p.first || use });
      if (id) { setSaved({ id, name: trimmed }); setAsk(false); }
    } finally { setBusy(false); }
  };
  const flip = (k: string) => setPicked((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));

  if (saved) {
    const note = p.firstNote(saved.id);
    return (
      <Shell label="A new letter" h1="Saved." h2={`${saved.name} is ready to go.`} data="new" leaveAsk={false} shakeRef={shakeRef}
        onX={() => p.onDone(saved.id)} onKeep={() => undefined} onLeave={() => undefined}
        foot={<>
          <button type="button" className="laq-lnk" data-ql5j="undo" onClick={() => void p.onUndo(saved.id).then(p.onClose)}>Undo</button>
          <span className="laq-sp" />
          <button type="button" className="laq-lnk" data-ql5j="again" onClick={p.onAgain}>Add another</button>
          <button type="button" className="laq-btn" data-ql5j="done" onClick={() => p.onDone(saved.id)}>Done</button>
        </>}>
        <div className="ql5j-done" data-ql5j="done-screen">
          <h3 className="ql5j-h">{saved.name}</h3>
          <p>{p.inUseAfter(saved.id) ? "New queries will go out with it. " : ""}Pick it when you log a query and its results will show here.</p>
          {note ? <p className="ql5j-note" data-ql5j="first-note">{note}</p> : null}
          <div className="ql5j-prev">{p.renderCard(saved.id)}<Postmark word="Saved" className="is-still ql5j-prev-post" /></div>
        </div>
      </Shell>
    );
  }
  return (
    <Shell label="A new letter" h1="A new letter." h2="How's this one structured?" data="new" leaveAsk={ask} shakeRef={shakeRef}
      onX={tryClose} onKeep={() => setAsk(false)} onLeave={p.onClose}
      foot={<>
        <button type="button" className="laq-lnk" data-ql5j="cancel" onClick={tryClose}>Cancel</button>
        <span className="laq-sp" />
        <button type="button" className="laq-btn" data-ql5j="save" disabled={!canSave} onClick={() => void save()}>Save letter</button>
      </>}>
      <div className="ql5j-q">
        <label htmlFor="ql5j-name" className="ql5j-lab">What do you call it?</label>
        <input id="ql5j-name" ref={nameRef} data-ql5j="name" autoComplete="off" placeholder="e.g. Hook-first" maxLength={40} value={name}
          aria-invalid={dupe || undefined} aria-describedby={dupe ? "ql5j-name-err" : undefined}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void save(); } }} />
        {dupe ? <div className="ql5j-err" id="ql5j-name-err" data-ql5j="dupe">You already have a letter called {trimmed}.</div> : null}
      </div>
      <div className="ql5j-q ql6p ql6j-inc" data-ql6j="includes">
        <label htmlFor="ql6j-part" className="ql5j-lab">What does it include?</label>
        <div className="ql5j-hint ql6j-hint">List the parts in the order they appear. You can change this later.</div>
        {parts.length ? (
          <ol className="ql6-parts" data-ql6j="parts">
            {parts.map((it, i) => (
              <li key={`${i}:${it}`} data-ql6j="part"><span>{it}</span>
                <button type="button" className="ql6-rm" data-ql6j="part-rm" aria-label={`Remove ${it}`} onClick={() => removePart(i)}>{I.x}</button>
              </li>
            ))}
          </ol>
        ) : null}
        <div className="ql6-addrow">
          <input id="ql6j-part" ref={partRef} type="text" data-ql6j="part-input" placeholder="e.g. Opens with the hook" maxLength={2000} value={part}
            onChange={(e) => setPart(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); addPart(); } }} />
          <button type="button" className="sp-btn sp-btn--line ql6-b2" data-ql6j="part-add" onClick={addPart}>Add</button>
        </div>
      </div>
      <div className="ql5j-q">
        <span className="ql5j-lab">Comps it names</span>
        {p.comps.length ? (
          <div className="ql5-cpick" data-ql5j="comps">
            {p.comps.map((c) => <button key={c.key} type="button" className="ql5-cp" aria-pressed={picked.includes(c.key)} data-ql5j="comp" onClick={() => flip(c.key)}>{I.book}{c.title}</button>)}
          </div>
        ) : null}
        <div className="ql5j-hint" data-ql5j="comps-hint">{p.comps.length ? "From your comparable titles." : "Your comparable titles will show here once you add some."}</div>
      </div>
      {p.first ? null : (
        <button type="button" className="ql5j-tg" aria-pressed={use} data-ql5j="use" onClick={() => setUse((u) => !u)}>
          <i /><span><b>Use it for new queries</b><span>Log a query will pick it for you. You can still choose another each time.</span></span>
        </button>
      )}
    </Shell>
  );
};

/* ══ Pick them ════════════════════════════════════════════════════════════════════════════════════════════════════ */
export const PickPanel: React.FC<{
  queries: readonly Query[];
  agents: readonly Agent[];
  letters: readonly ManuscriptVersion[];
  /** writes each chosen letter; returns the tally per letter name, or null when nothing saved */
  onSave: (choices: ReadonlyMap<string, string>) => Promise<boolean>;
  onUndo: () => Promise<void>;
  onClose: () => void;
}> = (p) => {
  /* the rows are the queries as they stood when the panel opened: a pick takes a query out of the band, not off this screen */
  const [rows] = useState(() => [...p.queries]);
  const [choice, setChoice] = useState<ReadonlyMap<string, string>>(new Map());
  const [done, setDone] = useState<{ k: number; left: number; tally: [string, number][] } | null>(null);
  const [busy, setBusy] = useState(false);
  const k = choice.size;
  const { ask, setAsk, tryClose, shakeRef } = useLeave(!done && k > 0, p.onClose);
  useEscapeLayer(true, () => { if (ask) setAsk(false); else if (done) p.onClose(); else tryClose(); }, ESC_LEVEL.drawer);
  const byId = new Map(p.agents.map((a) => [a.id, a]));
  const nameOf = new Map(p.letters.map((l) => [l.id, l.versionName]));
  const pick = (qid: string, lid: string) => setChoice((m) => { const n = new Map(m); if (n.get(qid) === lid) n.delete(qid); else n.set(qid, lid); return n; });
  const save = async () => {
    if (!k || busy) return;
    setBusy(true);
    try {
      const ok = await p.onSave(choice);
      if (!ok) return;
      const t = new Map<string, number>();
      for (const lid of choice.values()) t.set(nameOf.get(lid) ?? "", (t.get(nameOf.get(lid) ?? "") ?? 0) + 1);
      setDone({ k, left: rows.length - k, tally: [...t.entries()] });
      setAsk(false);
    } finally { setBusy(false); }
  };
  const n = rows.length;
  if (done) {
    return (
      <Shell label="Pick the letters" h1="Saved." h2={done.k === 1 ? "1 more query now counts." : `${done.k} more queries now count.`} data="pick" leaveAsk={false} shakeRef={shakeRef}
        onX={p.onClose} onKeep={() => undefined} onLeave={() => undefined}
        foot={<>
          <button type="button" className="laq-lnk" data-ql5j="undo" onClick={() => void p.onUndo().then(p.onClose)}>Undo</button>
          <span className="laq-sp" />
          <button type="button" className="laq-btn" data-ql5j="done" onClick={p.onClose}>Done</button>
        </>}>
        <div className="ql5j-done" data-ql5j="done-screen">
          <h3 className="ql5j-h">Counted</h3>
          <p>{done.left ? `${done.left} ${done.left === 1 ? "query is" : "queries are"} still without a letter. You can pick them later from the list.` : "Every query now has its letter."}</p>
          <div className="ql5j-tally" data-ql5j="tally">{done.tally.map(([name, c]) => <div key={name}><b>{name}</b><span>+{c}</span></div>)}</div>
        </div>
      </Shell>
    );
  }
  return (
    <Shell label="Pick the letters" h1={n === 1 ? "1 query, no letter yet." : `${n} queries, no letter yet.`} h2="Which one went with each?" data="pick" leaveAsk={ask} shakeRef={shakeRef}
      onX={tryClose} onKeep={() => setAsk(false)} onLeave={p.onClose}
      foot={<>
        <button type="button" className="laq-lnk" data-ql5j="cancel" onClick={tryClose}>Cancel</button>
        <span className="laq-sp" />
        <button type="button" className="laq-btn" data-ql5j="save" disabled={!k || busy} onClick={() => void save()}>{k ? `Save ${k}` : "Save"}</button>
      </>}>
      <div className="ql5j-pk" data-ql5j="rows">
        {rows.map((q) => {
          const a = byId.get(q.agentId);
          const day = dayOfStored(q.dateSent);
          const chosen = choice.get(q.id);
          return (
            <div key={q.id} className={`ql5j-pkr${chosen ? " on" : ""}`} data-ql5j="row" data-id={q.id}>
              <div className="ql5j-pkt">
                <AgentDisc agent={a} size={40} />
                <span className="ql5j-pkn"><b>{agentPrimary(a)}</b><em>{[agentSecondary(a), day ? `Queried ${dayMonth(`${day}T12:00:00Z`)}` : ""].filter(Boolean).join(" · ")}</em></span>
                <StagePill status={q.status} />
              </div>
              <div className="ql5-cpick" role="group" aria-label={`Which letter went to ${agentPrimary(a)}`}>
                {p.letters.map((l) => (
                  <button key={l.id} type="button" className="ql5-cp" aria-pressed={chosen === l.id} data-ql5j="chip" data-letter={l.id} onClick={() => pick(q.id, l.id)}>{l.versionName}</button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
};

/* ══ the panel host: one SidePanel, whichever journey is open ══════════════════════════════════════════════════════ */
/* a press on the scrim is the Escape key (SidePanel's default), which each journey's own layer turns into "leave, or ask" */
export const JourneyPanel: React.FC<{ label: string; data: string; children: React.ReactNode }> = ({ label, data, children }) => (
  <SidePanel label={label} className="qsp" attrs={{ "data-ql5": "panel", "data-journey": data }}>{children}</SidePanel>
);
