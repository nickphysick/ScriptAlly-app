/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do list v54, D4–D9 (design-refs/todo-list-v54/todo-batch-v3.html) — "FILL IN WHAT YOU SENT", A BATCH AT A TIME.
 *
 * The band (D4): housekeeping's pale blue, "Fill in what you sent", "{n} queries with nothing recorded", the view switch,
 * one segment per query and the "Now:" line. Then one of two views:
 *   - ONE AT A TIME (To-do housekeeping v1): one screen per query, pre-filled from the agent's asks; "Save and next" saves
 *     it and loads the next in place (WsHouseDesks `FillBody`).
 *   - ALL AT ONCE (D6): a row per query and a column per material, the sample cell opening the full picker under its row.
 *
 * ⚠️ EVERY WRITE IS THE ONE THE BATCH HAS ALWAYS MADE: `updateQuery(id, { materialsWanted })`, one per query, the value
 *    in `materialsToQuery`'s shape (lib/todoBatch54 `answerToMaterials`). Undo writes each query's value back as it was.
 * ⚠️ GUIDELINES ONLY PRE-FILL. A sample that differs from what the agent's guidelines ask for shows a navy note and is
 *    never changed (D8).
 * ⚠️ THE VIEW IS THE WRITER'S CHOICE ONCE THEY MAKE ONE (D9): `todoPrefs.batchView`, one leaf on the user doc (the map is
 *    unconstrained, so no rules change). With none, under 8 queries is one at a time and 8 or more is the table.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { deleteField } from "firebase/firestore";
import type { Agent, Query } from "../../../types";
import { houseAnswer, houseAny, houseAsks, houseToQuery, type HouseAnswer, type HouseAsks } from "../../../lib/todoHouse";
import { CardClip, FillBody, SaveNext } from "./WsHouseDesks";
import {
  BATCH_MATS, andNames, answerFromAsks, answerToMaterials, answerWords, asksOf, copyToGaps,
  fillFromAsksAgain, hasAnswer, sampleMismatch, sentMsOf, type Asks, type BatchAnswer, type BatchMat, type BatchView,
} from "../../../lib/todoBatch54";
import { bookOf, sampleName } from "../../../lib/queryActions/sample";
import { openAgentCard } from "../../../lib/agentCardStore";
import { MON } from "../../../lib/queryActions/dates";
import { SentSamplePicker } from "../../materials/SentSamplePicker";
import { TICK } from "./WsControls";

const MENTOR = "/images/todo/mentor.webp";
const firstOf = (a: Agent | undefined): string => (a?.name ?? "").trim().split(/\s+/)[0] || (a?.agency ?? "").trim() || "the agent";
/** "3 Mar 2024" */
const dayOf = (ms: number | null): string => { if (ms == null) return "no date"; const d = new Date(ms); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };

export interface BatchRow { id: string; q: Query | undefined; agent: Agent | undefined; first: string; name: string; agency: string; sentMs: number | null; asks: Asks | null; house: HouseAsks | null }

export interface WsBatch54Props {
  /** the batch's queries, oldest first (the board's own order) */
  queue: readonly { queryId: string; agentId: string }[];
  queries: readonly Query[];
  agents: readonly Agent[];
  /** a word count for the picker's ceilings (the batch's book, where there is one) */
  wordCount: number | null;
  /** the view this batch opened in (the page decides: Quick fill, a saved choice, or the batch's size) */
  view: BatchView;
  onView: (v: BatchView) => void;
  updateQuery: (id: string, patch: Partial<Query>) => Promise<void>;
  flash: (msg: string, undo?: () => Promise<void>, sub?: string) => void;
  /** the query whose card the side shows */
  onFocus: (queryId: string | null) => void;
  /** the card column (the page's preview of `focus`) */
  card: React.ReactNode;
  /** Snooze and Dismiss, the page's own controls */
  footLeft: React.ReactNode;
  /** To-do housekeeping v1 — the questions column (its scroll is the page's), and whether more is hidden under its foot */
  colRef?: (el: HTMLDivElement | null) => void;
  over?: boolean;
  /** one at a time: a first save is about to leave (the page holds this desk while its rows go); the last was saved */
  onHold?: () => void;
  /** the table logged everything that was left: the desk is the page's again */
  onDrained?: () => void;
  onAllSaved?: (n: number, undo: () => Promise<void>) => void;
  /** the success screen, over the desk's body */
  success?: React.ReactNode;
}

export const WsBatch54: React.FC<WsBatch54Props> = ({ queue, queries, agents, wordCount, view, onView, updateQuery, flash, onFocus, card, footLeft, colRef, over, onHold, onDrained, onAllSaved, success }) => {
  /* the batch as opened: logged rows leave the board a moment after the write, so they are held here until then */
  const [logged, setLogged] = useState<ReadonlySet<string>>(() => new Set());
  const [opened] = useState<string[]>(() => queue.map((m) => m.queryId));
  const rows: BatchRow[] = useMemo(() => {
    const live = new Set(queue.map((m) => m.queryId));
    const ids = [...opened.filter((id) => live.has(id) || logged.has(id)), ...queue.map((m) => m.queryId).filter((id) => !opened.includes(id))];
    return ids.map((id) => {
      const q = queries.find((x) => x.id === id);
      const agentId = queue.find((m) => m.queryId === id)?.agentId ?? q?.agentId;
      const agent = agents.find((a) => a.id === agentId);
      return { id, q, agent, first: firstOf(agent), name: (agent?.name ?? "").trim() || (agent?.agency ?? "").trim() || "The agent", agency: (agent?.agency ?? "").trim(), sentMs: sentMsOf(q), asks: asksOf(agent), house: houseAsks(agent) };
    });
  }, [queue, queries, agents, opened, logged]);
  const asksById = useMemo(() => Object.fromEntries(rows.map((r) => [r.id, r.asks])), [rows]);
  /* D5/D6: every row opens pre-filled from its agent's guidelines, where they're saved.
     ⚠️ ONLY WHAT THE WRITER HAS CHANGED IS HELD; AN UNTOUCHED ROW IS DERIVED FROM THE GUIDELINES AS THEY ARE NOW. The
        page's first render can come from Firestore's local cache, and an answer seeded once at mount kept the agent's
        OLD guidelines for the life of the batch (TD54 L7 caught it). */
  const [touched, setAns] = useState<Record<string, HouseAnswer>>({});
  const get = (id: string): BatchAnswer => touched[id] ?? answerFromAsks(asksById[id] ?? null);
  const put = (id: string, a: BatchAnswer) => setAns((x) => ({ ...x, [id]: a }));
  /** every pending row's answer, held or derived (for the table's two tools) */
  const answersNow = (): Record<string, BatchAnswer> => Object.fromEntries(rows.map((r) => [r.id, get(r.id)]));
  const book = useMemo(() => bookOf(wordCount), [wordCount]);
  const pending = rows.filter((r) => !logged.has(r.id));

  /* ── one at a time ── */
  const [skip, setSkip] = useState<ReadonlySet<string>>(() => new Set());
  /* To-do housekeeping v1 — one screen per query: its answer (the asks' free line included), and the last one saved */
  const one = (r: BatchRow): HouseAnswer => touched[r.id] ?? houseAnswer(r.house);
  const [last, setLast] = useState<{ id: string; first: string; a: HouseAnswer } | null>(null);
  const cur = pending.find((r) => !skip.has(r.id)) ?? pending[0] ?? null;
  const others = cur ? pending.filter((r) => r.id !== cur.id) : [];

  /* ── all at once ── */
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [tmsg, setTmsg] = useState("");
  const [focusRow, setFocusRow] = useState<string | null>(null);

  const focus = view === "table" ? (openRow ?? focusRow ?? pending[0]?.id ?? null) : cur?.id ?? null;
  const focusRef = useRef<string | null>(null);
  useEffect(() => { if (focusRef.current !== focus) { focusRef.current = focus; onFocus(focus); } }, [focus, onFocus]);

  const total = rows.length;
  const filled = pending.filter((r) => hasAnswer(get(r.id))).length;

  /* ── the writes ── */
  const [busy, setBusy] = useState(false);
  const logMany = async (ids: string[], copyFrom: BatchAnswer | null) => {
    if (busy || !ids.length) return;
    setBusy(true);
    /* ⚠️ UNDO PUTS EACH QUERY BACK EXACTLY: a query with no `materialsWanted` gets the field removed, never `[]` */
    const before = new Map(ids.map((id) => [id, queries.find((q) => q.id === id)?.materialsWanted]));
    const done: string[] = [];
    try {
      for (const id of ids) {
        const a = copyFrom ?? get(id);
        await updateQuery(id, { materialsWanted: answerToMaterials(a) } as Partial<Query>);
        done.push(id);
      }
      if (copyFrom) setAns((x) => { const n = { ...x }; for (const id of ids) n[id] = { ...copyFrom, s: { ...copyFrom.s } }; return n; });
      setLogged((x) => new Set([...x, ...done]));
      setOpenRow(null); setTmsg("");
      if (pending.every((r) => done.includes(r.id))) onDrained?.();
      const n = done.length;
      flash(`Logged for ${n} ${n === 1 ? "query" : "queries"}`, async () => {
        await Promise.all(done.map((id) => { const b = before.get(id); return updateQuery(id, { materialsWanted: b ?? deleteField() } as unknown as Partial<Query>); }));
        setLogged((x) => { const s = new Set(x); for (const id of done) s.delete(id); return s; });
      }, "what you sent is on each query");
    } catch (e) {
      console.error("[to-do] the batch save failed", e);
      flash(done.length ? `Logged ${done.length}, then a save failed. The rest weren’t changed.` : "Couldn’t save that. Nothing was changed.");
      if (done.length) setLogged((x) => new Set([...x, ...done]));
    } finally { setBusy(false); }
  };

  /** one query saved, and the next in place: no success screen until the last */
  const saveOne = async (r: BatchRow, a: HouseAnswer) => {
    if (busy) return;
    setBusy(true);
    onHold?.();
    const before = r.q?.materialsWanted;
    const was = last;
    try {
      await updateQuery(r.id, { materialsWanted: houseToQuery(a) } as Partial<Query>);
      setAns((x) => ({ ...x, [r.id]: { ...a, s: { ...a.s } } }));
      setLogged((x) => new Set([...x, r.id]));
      setLast({ id: r.id, first: r.first, a });
      const undo = async () => {
        await updateQuery(r.id, { materialsWanted: before ?? deleteField() } as unknown as Partial<Query>);
        setLogged((x) => { const n = new Set(x); n.delete(r.id); return n; });
        setSkip((x) => { const n = new Set(x); n.delete(r.id); return n; });
        setLast(was);
      };
      if (pending.every((x) => x.id === r.id) && onAllSaved) onAllSaved(rows.length, undo);
      else flash(`Saved for ${r.first}.`, undo);
    } catch (e) {
      console.error("[to-do] the save failed", e);
      flash("Couldn’t save that. Nothing was changed.");
    } finally { setBusy(false); }
  };

  /* ── the band (D4) ── */
  const segs = rows.map((r) => {
    const st = view === "table" ? (logged.has(r.id) || hasAnswer(get(r.id)) ? "done" : "") : logged.has(r.id) ? "done" : cur && r.id === cur.id ? "cur" : "";
    return <span key={r.id} data-st={st || undefined} data-tws54-seg={r.id} />;
  });
  const band = (
    <div className="tws-wh tws54-band" data-band="batch" data-tws54="band">
      <div className="tws54-bt">
        <h2 data-tws="desk-title">Fill in what you sent</h2>
        <span className="tws-m" data-tws54="band-sub">{pending.length} {pending.length === 1 ? "query" : "queries"} with nothing recorded</span>
        <span className="tws-sp" />
        <div className="tws54-vsw" role="radiogroup" aria-label="How to fill them in" data-tws54="view-switch">
          <button type="button" role="radio" aria-checked={view === "one"} data-v="one" onClick={() => { if (view !== "one") { setOpenRow(null); onView("one"); } }}>One at a time</button>
          <button type="button" role="radio" aria-checked={view === "table"} data-v="table" onClick={() => { if (view !== "table") onView("table"); }}>All at once</button>
        </div>
      </div>
      <div className="tws54-prog" data-tws54="progress" aria-hidden="true">{segs}</div>
      <p className="tws54-now" data-tws54="now">
        {view === "table" ? <><b>{filled}</b> of {pending.length} filled in, ready to log</>
          : cur ? <>Now: <b>{cur.name}</b> · {cur.agency || "No agency"} · queried {dayOf(cur.sentMs)}<span className="tjh-n" data-tjh="nth">{rows.indexOf(cur) + 1} of {total}</span></> : <>All {total} filled in</>}
      </p>
    </div>
  );

  /* ── one at a time: the body ── */
  let body: React.ReactNode = null;
  let foot: React.ReactNode = null;
  if (view === "one") {
    if (!cur) {
      body = <div className="tws-mnote" data-tws="hawk"><img src={MENTOR} alt="" /><p>Every query in this batch has a record of what went.</p></div>;
    } else {
      const a = one(cur);
      const who = cur.agency || cur.name;
      const prev = last && last.id !== cur.id ? last : null;
      body = <FillBody id={cur.id} first={cur.first} agency={who} asks={cur.house} a={a} set={(x) => put(cur.id, x)} book={book} busy={busy}
        last={prev} onSame={() => { if (prev) void saveOne(cur, prev.a); }}
        onChangeAsks={() => { if (cur.agent) openAgentCard(cur.agent.id, { tab: "work", focus: "materials", from: "task" }); }}
        data={{ "data-tws54": "step", "data-step": "what", "data-tws54-cur": cur.id, "data-tws54-agent": cur.agent?.id, "data-tws54-sent": cur.sentMs ?? undefined }} />;
      foot = (
        <>
          {footLeft}
          {pending.length > 1 ? <button type="button" className="tjh-skip" data-tws="skip" onClick={() => setSkip((x) => { const rest = pending.filter((r) => r.id !== cur.id && !x.has(r.id)); return rest.length ? new Set([...x, cur.id]) : new Set(); })}>Skip this one</button> : null}
          <span className="tws-sp" />
          <em className="tj-left" data-tj="left">{others.length ? `${others.length} more after this` : "The last one"}</em>
          <SaveNext off={busy || !houseAny(a)} onClick={() => void saveOne(cur, a)} />
        </>
      );
    }
  } else {
    /* ── all at once (D6) ── */
    /* first names, unless two share one (then the full names, so the line names two people) */
    const label = (r: BatchRow) => (pending.filter((x) => x.first === r.first).length > 1 ? r.name : r.first);
    const missing = pending.filter((r) => !r.asks).map(label);
    const msg = tmsg || (missing.length ? `Rows with guidelines are filled in from them. No guidelines saved for ${andNames(missing)}.` : "Every row is filled in from their guidelines.");
    body = (
      <div data-tws54="table-view">
        <div className="tws54-tools">
          <button type="button" data-tws54="fill-asks" onClick={() => {
            const ids = pending.map((r) => r.id);
            const f = fillFromAsksAgain(ids, asksById, answersNow());
            setAns(f.answers);
            const miss = f.missing.map((id) => label(rows.find((r) => r.id === id)!));
            setTmsg(miss.length ? `Filled ${f.filled}. No guidelines saved for ${andNames(miss)}, so ${miss.length === 1 ? "that row is" : "those rows are"} left as they were.` : "Filled every row from their guidelines.");
          }}>Fill from their asks again</button>
          <button type="button" data-tws54="copy-gaps" onClick={() => {
            const ids = pending.map((r) => r.id);
            const c = copyToGaps(ids, answersNow());
            setAns(c.answers);
            const f0 = rows.find((r) => r.id === ids[0]);
            setTmsg(hasAnswer(get(ids[0])) ? `Copied ${f0?.first ?? "the first"}’s row to ${c.filled} empty ${c.filled === 1 ? "row" : "rows"}.` : "The first row is empty, so there’s nothing to copy.");
          }}>Copy the first row to the gaps</button>
          <span className="tws54-tmsg" data-tws54="table-msg">{msg}</span>
        </div>
        <table className="tws54-tbl" data-tws54="table">
          <thead>
            <tr><th scope="col">Query</th>{BATCH_MATS.map((m) => <th key={m.k} scope="col" className={m.k === "samp" ? "sc" : "c"}>{m.k === "samp" ? "Sample" : m.label}</th>)}</tr>
          </thead>
          <tbody>
            {pending.map((r) => {
              const a = get(r.id);
              const clash = sampleMismatch(r.first, r.asks, a);
              const isOpen = openRow === r.id;
              return (
                <React.Fragment key={r.id}>
                  <tr data-tws54-row={r.id} data-tws54-agent={r.agent?.id} data-tws54-sent={r.sentMs ?? undefined} data-open={isOpen ? "" : undefined} onFocusCapture={() => setFocusRow(r.id)} onPointerDown={() => setFocusRow(r.id)}>
                    <td>{r.name}<i>{r.agency || "No agency"} · {dayOf(r.sentMs)}{r.asks ? null : <> · <span className="tws54-na">no guidelines saved</span></>}</i>
                      {clash ? <span className="tws54-mmi" data-tws54="mismatch">{clash}</span> : null}</td>
                    {BATCH_MATS.map((m) => m.k === "samp" ? (
                      <td key={m.k} className="sc">
                        <button type="button" className="tws54-scell" data-on={a.samp ? "" : undefined} data-tws54="sample-cell" aria-expanded={isOpen}
                          onClick={() => { if (isOpen) { setOpenRow(null); return; } setOpenRow(r.id); if (!a.samp) put(r.id, { ...a, samp: true }); }}>
                          {a.samp ? sampleName(a.s) : "None"}<span aria-hidden="true">▾</span>
                        </button>
                      </td>
                    ) : (
                      <td key={m.k} className="c">
                        <button type="button" className="tws54-tk" aria-pressed={m.k === "ql" ? a.ql : a.syn} aria-label={`${m.label} went to ${r.first}`} data-tws54-tick={m.k}
                          onClick={() => put(r.id, { ...a, [m.k]: !(m.k === "ql" ? a.ql : a.syn) } as BatchAnswer)}>{(m.k === "ql" ? a.ql : a.syn) ? TICK : null}</button>
                      </td>
                    ))}
                  </tr>
                  {isOpen ? (
                    <tr className="tws54-exp" data-tws54="sample-panel">
                      <td colSpan={BATCH_MATS.length + 1}>
                        <div className="tws54-exph">
                          <label><input type="checkbox" checked={a.samp} onChange={() => put(r.id, { ...a, samp: !a.samp })} /> An opening sample went to {r.first}</label>
                          <button type="button" className="tws54-lnk" data-tws54="sample-done" onClick={() => setOpenRow(null)}>Done</button>
                        </div>
                        {a.samp ? <SentSamplePicker sample={a.s} book={book} idPrefix={`tbl-${r.id}`} onChange={(s) => put(r.id, { ...a, s })} /> : null}
                      </td>
                    </tr>
                  ) : null}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    );
    foot = (
      <>
        {footLeft}
        <span className="tws-sp" />
        <em className="tws-prog" data-tws="progress">{filled} of {pending.length} filled in</em>
        <button type="button" className="tws-go" data-tws="primary" data-log="" disabled={!filled || busy}
          onClick={() => void logMany(pending.filter((r) => hasAnswer(get(r.id))).map((r) => r.id), null)}>Log {filled} {filled === 1 ? "query" : "queries"}</button>
      </>
    );
  }

  const fa = view === "table" && focus ? get(focus) : null;
  return (
    <>
      {band}
      <div className="tws-wbody">
        <div className="tws-wcol" data-tws="qcol">
          <div className="tws-wq" ref={colRef} data-tws="questions" data-tws54-view={view}>{body}</div>
          <div className="tws-wf" data-tws="footer" data-over={over ? "" : undefined} data-twn-foot={view === "one" ? "" : undefined}>{foot}</div>
        </div>
        <div className="tws-wp" data-tws="side">
          {card}
          {fa && hasAnswer(fa) ? <p className="tws54-clipline" data-tws54="clip-line">📎 {answerWords(fa)}</p> : null}
          {view === "one" && cur ? <CardClip a={one(cur)} k={cur.id} /> : null}
        </div>
        {success}
      </div>
    </>
  );
};
