/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do list v50 §7 — YOUR OWN TASK on the desk: a big tick, the editable title, "Your task · added … · Due …", the
 * steps, a lined notepad and what it is about.
 *
 * ⚠️ EVERY EDIT IS ONE FIELD, WRITTEN WHEN IT SETTLES (blur, Enter, a pick) through `updateUserTask`: the title is
 *    `text`, the notepad `detail`, the steps `steps` (new, To-do v50), the link `queryId` / `agentId` (both existed).
 * ⚠️ A TASK KEEPS A DATE. A user task without one is a note (the board's two-natures law), and notes never reach this
 *    list, so the due menu offers dates and not "No date".
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Agent, Query, TaskStep, UserTask } from "../../../types";
import { addDays, fmt } from "../../../lib/queryActions/dates";
import { DatePick, TICK, dayFromYmd } from "./WsControls";
import { statusWords } from "../../queryActions/journeys/common";
import { isHeldSendTask } from "../../../lib/queryActions/journeyCreated";

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const initials = (n: string) => { const w = n.trim().split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : (w[0] ?? "").slice(0, 2)).toUpperCase(); };

export interface OwnTaskWrites {
  update: (fields: { text?: string; detail?: string | null; dueDate?: string; steps?: TaskStep[] | null; queryId?: string | null; agentId?: string | null }) => Promise<void>;
  done: () => void;
  said: (msg: string) => void;
}

export function dueWords(t: UserTask, today: Date): string {
  if (!t.dueDate) return "No date";
  const d = dayFromYmd(t.dueDate.slice(0, 10));
  const n = Math.round((d.getTime() - today.getTime()) / 86400000);
  return n === 0 ? "Due today" : n === 1 ? "Due tomorrow" : n < 0 ? `Was due ${fmt(d)}` : `Due ${fmt(d)}`;
}

export const WsOwnTask: React.FC<{
  task: UserTask; today: Date; agents: readonly Agent[]; queries: readonly Query[];
  titleOf: (msId: string) => string | null; w: OwnTaskWrites;
  /** the link picker is open (the right column's empty state opens it too) */
  picking: boolean; setPicking: (open: boolean) => void;
  /** To-do journeys v1 · Phase 7 — the desktop desk's paper slip (the phone keeps the panel below) */
  slip?: { done: boolean; onHeldSent: (() => void) | null };
}> = ({ task, today, agents, queries, titleOf, w, picking, setPicking, slip }) => {
  const [title, setTitle] = useState(task.text);
  const [notes, setNotes] = useState(task.detail ?? "");
  const [dueOpen, setDueOpen] = useState<"menu" | "cal" | null>(null);
  const [find, setFind] = useState("");
  const [stepIn, setStepIn] = useState("");
  useEffect(() => { setTitle(task.text); setNotes(task.detail ?? ""); setDueOpen(null); }, [task.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const steps = task.steps ?? [];
  /* v2.3 · Phase 4 — the app's own held task: no title edit, no unlink (lib/queryActions/journeyCreated `isHeldSendTask`) */
  const fixed = isHeldSendTask(task);
  const added = task.createdAt ? fmt(new Date(task.createdAt)) : "today";
  const linkQ = task.queryId ? queries.find((q) => q.id === task.queryId) : undefined;
  const linkA = agents.find((a) => a.id === (task.agentId ?? linkQ?.agentId));
  const dueMenu: [string, string][] = [["Today", ymd(today)], ["Tomorrow", ymd(addDays(today, 1))], ["Next week", ymd(addDays(today, ((8 - today.getDay()) % 7) || 7))]];
  const titleRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const el = titleRef.current; if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; } }, [title]);

  const options = useMemo(() => {
    const f = find.trim().toLowerCase();
    const ag = agents.map((a) => ({ kind: "agent" as const, id: a.id, name: (a.name || a.agency || "").trim(), sub: (a.agency ?? "").trim() || "Agent" }));
    const qs = queries.map((q) => {
      const a = agents.find((x) => x.id === q.agentId);
      return { kind: "query" as const, id: q.id, name: `${(a?.name || a?.agency || "An agent").trim()}’s query`, sub: [titleOf(q.manuscriptId), statusWords(q.status)].filter(Boolean).join(" · ") };
    });
    return [...ag, ...qs].filter((o) => !f || `${o.name} ${o.sub}`.toLowerCase().includes(f)).slice(0, 30);
  }, [agents, queries, find, titleOf]);

  const setSteps = (next: TaskStep[]) => void w.update({ steps: next.length ? next : null });

  /* the title, editable in place through the one edit path (`text`); the app's held task keeps its words */
  const titleField = fixed ? <p className="tws-ott tws-ott--fixed" data-tws="fixed-title">{task.text}</p> : (
    <textarea ref={titleRef} className="tws-ott" rows={1} value={title} aria-label="What needs doing" spellCheck={false}
      onChange={(e) => setTitle(e.target.value)}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }}
      onBlur={() => { const v = title.trim(); if (!v) { setTitle(task.text); return; } if (v !== task.text) void w.update({ text: v }); }} />
  );
  const dueEditor = dueOpen === "menu" ? (
    <span className="tws-oddm" role="menu">
      {dueMenu.map(([l, v]) => (
        <button key={l} type="button" role="menuitemradio" aria-checked={task.dueDate?.slice(0, 10) === v} onClick={() => { setDueOpen(null); void w.update({ dueDate: v }); }}>{l}</button>
      ))}
      <button type="button" role="menuitem" onClick={() => setDueOpen("cal")}>A date…</button>
    </span>
  ) : dueOpen === "cal" ? (
    <span className="tws-oddm" style={{ padding: 10 }}>
      <DatePick value={task.dueDate ? dayFromYmd(task.dueDate.slice(0, 10)) : addDays(today, 1)} today={addDays(today, -1)} dir="future"
        onPick={(d) => { setDueOpen(null); void w.update({ dueDate: ymd(d) }); }} />
    </span>
  ) : null;

  if (slip) {
    /* To-do journeys v1 · Phase 7 — THE TASK IS A PAPER SLIP in the middle of the desk, turned 1.4° the other way and
       straight on hover or focus within: a blush top edge, the round tick, the words in the typewriter face, "Added …
       · {n} days on your list · {date}", the note, its steps, what it is about, and the date. Every edit is the one
       field it was (`text`, `detail`, `steps`, `dueDate`, the link). The tick is the footer's Mark as done. */
    const addedMs = task.createdAt ? new Date(task.createdAt).getTime() : null;
    const onList = addedMs != null ? Math.max(0, Math.round((today.getTime() - new Date(new Date(addedMs).toDateString()).getTime()) / 86400000)) : null;
    return (
      <div className="tjo-wrap" data-tj="slip-wrap">
        <div className="tjo-slip" data-tj="slip" data-tws="own" data-done={slip.done ? "" : undefined}>
          <div className="tjo-h">
            <button type="button" className="tjo-tk" data-tj="tick" aria-label="Mark as done" title="Mark as done" aria-pressed={slip.done} onClick={w.done} disabled={slip.done}>{TICK}</button>
            {titleField}
          </div>
          <p className="tjo-meta" data-tj="slip-meta">
            Added {addedMs != null ? `${new Date(addedMs).getDate()} ${fmt(new Date(addedMs)).split(" ")[2]}` : "today"}
            {onList != null ? ` · ${onList} ${onList === 1 ? "day" : "days"} on your list` : ""} · {task.dueDate ? dueWords(task, today) : "No date"}
          </p>
          <textarea className="tjo-note" value={notes} placeholder="Add a note" aria-label="Note" onChange={(e) => setNotes(e.target.value)}
            onBlur={() => { const v = notes.trim(); if (v !== (task.detail ?? "").trim()) void w.update({ detail: v || null }); }} />
          {steps.length ? (
            <div className="tjo-steps" data-tj="slip-steps">
              {steps.map((st, i) => (
                <button key={i} type="button" className="tws-ostep" role="checkbox" aria-checked={st.done}
                  onClick={() => setSteps(steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}>
                  <span className="tws-obx">{st.done ? TICK : null}</span><span>{st.text}</span>
                </button>
              ))}
            </div>
          ) : null}
          <div className="tjo-ft">
            <span className="tws-odd">
              <button type="button" className="tjo-lk" data-tj="slip-date" aria-expanded={!!dueOpen} onClick={() => setDueOpen(dueOpen ? null : "menu")}>{task.dueDate ? "Change the date" : "Add a date"}</button>
              {dueEditor}
            </span>
            <label className="tjo-stepin"><span aria-hidden="true">+</span>
              <input value={stepIn} placeholder={steps.length ? "Add another step" : "Add a step"} aria-label="Add a step" onChange={(e) => setStepIn(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { const v = stepIn.trim(); if (!v) return; setStepIn(""); setSteps([...steps, { text: v, done: false }]); } }} />
            </label>
            {linkQ || linkA ? (
              <span className="tjo-about" data-tj="slip-about">About <b>{(linkA?.name || linkA?.agency || "").trim()}</b>
                {fixed ? null : <button type="button" className="tjo-lk" aria-label="Unlink" onClick={() => { void w.update({ queryId: null, agentId: null }); w.said("Unlinked."); }}>Unlink</button>}</span>
            ) : <button type="button" className="tjo-lk" onClick={() => setPicking(!picking)}>Link an agent or query</button>}
            {slip.onHeldSent ? <button type="button" className="sp-btn sp-btn--line tjo-held" data-tws="held-sent" onClick={slip.onHeldSent}>I’ve sent it</button> : null}
          </div>
          {picking ? (
            <div className="tws-picker" data-tws="link-picker">
              <input autoFocus placeholder="Find an agent or a query" value={find} onChange={(e) => setFind(e.target.value)} aria-label="Find an agent or a query" />
              <ul>
                {options.map((o) => (
                  <li key={`${o.kind}:${o.id}`}>
                    <button type="button" onClick={() => {
                      setPicking(false); setFind("");
                      if (o.kind === "agent") void w.update({ agentId: o.id, queryId: null });
                      else { const q = queries.find((x) => x.id === o.id); void w.update({ queryId: o.id, agentId: q?.agentId ?? null }); }
                      w.said(`Linked to ${o.name}.`);
                    }}><b>{o.name}</b><span>{o.sub}</span></button>
                  </li>
                ))}
                {!options.length ? <li style={{ padding: 8, color: "var(--tw-mut2)" }}>Nothing matches.</li> : null}
              </ul>
            </div>
          ) : null}
          {slip.done ? <span className="tjo-stamp" data-tj="slip-stamp" aria-hidden="true">Done<small>{today.getDate()} {fmt(today).split(" ")[2]} {today.getFullYear()}</small></span> : null}
        </div>
      </div>
    );
  }

  return (
    <div className="tws-otask" data-tws="own">
      <div className="tws-ot1">
        <button type="button" className="tws-otick" aria-label="Mark done" title="Mark done" onClick={w.done}>{TICK}</button>
        {/* Log a query v2.3 · Phase 4 (D3) — the held "Send your query to {agent}" task is the app's own: its words are fixed */}
        {fixed ? <p className="tws-ott tws-ott--fixed" data-tws="fixed-title">{task.text}</p> : (
        <textarea ref={titleRef} className="tws-ott" rows={1} value={title} aria-label="What needs doing" spellCheck={false}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }}
          onBlur={() => { const v = title.trim(); if (!v) { setTitle(task.text); return; } if (v !== task.text) void w.update({ text: v }); }} />
        )}
      </div>
      <div className="tws-otm">
        <span>Your task · added {added}</span><span aria-hidden="true">·</span>
        <span className="tws-odd">
          <button type="button" className="tws-oddb" aria-expanded={!!dueOpen} onClick={() => setDueOpen(dueOpen ? null : "menu")}>{dueWords(task, today)} <i aria-hidden="true">▾</i></button>
          {dueOpen === "menu" ? (
            <span className="tws-oddm" role="menu">
              {dueMenu.map(([l, v]) => (
                <button key={l} type="button" role="menuitemradio" aria-checked={task.dueDate?.slice(0, 10) === v} onClick={() => { setDueOpen(null); void w.update({ dueDate: v }); }}>{l}</button>
              ))}
              <button type="button" role="menuitem" onClick={() => setDueOpen("cal")}>A date…</button>
            </span>
          ) : dueOpen === "cal" ? (
            <span className="tws-oddm" style={{ padding: 10 }}>
              <DatePick value={task.dueDate ? dayFromYmd(task.dueDate.slice(0, 10)) : addDays(today, 1)} today={addDays(today, -1)} dir="future"
                onPick={(d) => { setDueOpen(null); void w.update({ dueDate: ymd(d) }); }} />
            </span>
          ) : null}
        </span>
      </div>

      <div className="tws-osec">
        <h5>Steps</h5>
        {steps.map((s, i) => (
          <button key={i} type="button" className="tws-ostep" role="checkbox" aria-checked={s.done}
            onClick={() => setSteps(steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}>
            <span className="tws-obx">{s.done ? TICK : null}</span><span>{s.text}</span>
          </button>
        ))}
        <label className="tws-ostep" style={{ cursor: "text" }}>
          <span className="tws-obx" aria-hidden="true">+</span>
          <input value={stepIn} placeholder={steps.length ? "Add another step" : "Add a step"} aria-label="Add a step" onChange={(e) => setStepIn(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { const v = stepIn.trim(); if (!v) return; setStepIn(""); setSteps([...steps, { text: v, done: false }]); } }} />
        </label>
      </div>

      <div className="tws-osec">
        <h5>Notes</h5>
        <textarea className="tws-opad" value={notes} placeholder="Anything to remember" aria-label="Notes" onChange={(e) => setNotes(e.target.value)}
          onBlur={() => { const v = notes.trim(); if (v !== (task.detail ?? "").trim()) void w.update({ detail: v || null }); }} />
      </div>

      <div className="tws-osec">
        <h5>About</h5>
        {linkQ || linkA ? (
          <span className="tws-olk">
            <span className="tws-av">{initials((linkA?.name || linkA?.agency || "").trim())}</span>
            <b>{(linkA?.name || linkA?.agency || "").trim()}</b>
            <em>{linkQ ? `${titleOf(linkQ.manuscriptId) ?? "Your query"} · ${statusWords(linkQ.status)}` : (linkA?.agency ?? "")}</em>
            {fixed ? null : <button type="button" aria-label="Unlink" title="Unlink" onClick={() => { void w.update({ queryId: null, agentId: null }); w.said("Unlinked."); }}>✕</button>}
          </span>
        ) : (
          <button type="button" className="tws-olkadd" onClick={() => setPicking(!picking)}>+ Link an agent or query</button>
        )}
        {picking ? (
          <div className="tws-picker" data-tws="link-picker">
            <input autoFocus placeholder="Find an agent or a query" value={find} onChange={(e) => setFind(e.target.value)} aria-label="Find an agent or a query" />
            <ul>
              {options.map((o) => (
                <li key={`${o.kind}:${o.id}`}>
                  <button type="button" onClick={() => {
                    setPicking(false); setFind("");
                    if (o.kind === "agent") void w.update({ agentId: o.id, queryId: null });
                    else { const q = queries.find((x) => x.id === o.id); void w.update({ queryId: o.id, agentId: q?.agentId ?? null }); }
                    w.said(`Linked to ${o.name}.`);
                  }}><b>{o.name}</b><span>{o.sub}</span></button>
                </li>
              ))}
              {!options.length ? <li style={{ padding: 8, color: "var(--tw-mut2)" }}>Nothing matches.</li> : null}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
};
