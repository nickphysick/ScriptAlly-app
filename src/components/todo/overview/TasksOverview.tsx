/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tasks overview v1 (11 Dec; design-refs/tasks-overview-v1, screens 01 and 07) — `/todo/overview`, "WHAT'S ON MY PLATE?".
 * Desktop and tablet (768px up); a phone is sent to its own To do (App.tsx).
 *
 * Top to bottom:
 *   1. THE NAVY HEADER, moved from the To-do list as it was (WsHeader56): the count, "for {book}", "+ Add a task" and
 *      "Quick fill" (each taking the writer to the To-do list, where they need the desk), and the "What needs doing"
 *      ring. One change: NO DRAWING (`art={false}`).
 *   2. THE GREETING STRIP (the ref's `.ostart`): one white card, the Mentor 112px tall on his wash, the built greeting and
 *      line (lib/todoStart3 `startWords`, `needLine`), and the built First up (WsStart `StartFirst`), whose filled
 *      "Start with {First} →" opens the list with that task on the desk. The page's one filled button.
 *   3. THE PILES (`.ogrid`): a section per pile with anything in it, in the piles' order (WsRail `RAIL_GROUPS`: Agents are
 *      waiting, Nudges, Gone quiet, Your tasks, Housekeeping). Its heading on the page in the typewriter face (count, name,
 *      "Open ›"); beneath, a white card of its next three, in the list's own order (wsSections "category", longest
 *      waited first) and drawn by the list's own row face (wsShared `RowFace`); then "and {n} more". Your tasks ends in an
 *      add field instead: a dated own task for today, through the built create (`addUserTask`).
 *   4. THE TIMELINE (WsStart `StartLine`) at the page's full width, its heading in the typewriter face.
 * Day one and all caught up: the workspace's own "Nothing to do yet" and "You're all caught up." under the header.
 *
 * ⚠️ MOVED, NOT REBUILT: every count, order, word and row here is the list's (wsShared, todoStart3, todoArrival).
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useScriptAllyDb } from "../../../lib/db";
import { breakdownOf, stageVars, wsSections, wsStage, type WsGroupId, type WsTask } from "../../../lib/todoWs";
import { deskMode, needsYou } from "../../../lib/todoArrival";
import { needLine, startWords } from "../../../lib/todoStart3";
import { needYou } from "../../../lib/todoHeader54";
import { todoLinkTo, type TodoLink } from "../../../lib/todoLinks";
import { openQueryDrawer } from "../../../lib/queryActions/drawerStore";
import { WorkspacePageGrid } from "../../shell/WorkspacePageGrid";
import { useLoadFailure } from "../../notes/useLoadFailure";
import { useWsCore } from "../ws/useWsCore";
import { RowFace, listOrder, savedGrouping, taskGlyph, useDeskCounts, useSetUpLeft } from "../ws/wsShared";
import { WsHeader56 } from "../ws/WsHeader56";
import { StartFirst, StartLine } from "../ws/WsStart";
import { RAIL_GROUPS } from "../ws/WsRail";
import { TrayFailed, useTodoLoad } from "../ws/WsLoading";
import "../ws/todoWs.css";
import "../ws/todoWs54.css";
import "../ws/todoStart3.css";
import "../ws/todoJourneys.css";
import "./tasksOverview.css";

const MENTOR = "/images/todo/mentor.webp";
const HOUR = "/images/todo/hour.webp";
const NO_BREAKDOWN = { wait: 0, nudge: 0, quiet: 0, house: 0, late: 0, need: 0 } as const;
/** how many of a pile's tasks its card shows */
export const PILE_ROWS = 3;
const CHEVRON = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" /></svg>;
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** the sections the page draws: the piles with anything in them, in the piles' order, each with its tasks in the list's */
export function overviewPiles(catSections: readonly { id: string; tasks: WsTask[] }[]): { id: WsGroupId; name: string; tasks: WsTask[] }[] {
  const byId = new Map(catSections.map((s) => [s.id, s.tasks]));
  return RAIL_GROUPS.map((g) => ({ id: g.id, name: g.name, tasks: byId.get(g.id) ?? [] })).filter((g) => g.tasks.length > 0);
}
/** the grid's span for a section (six columns): the first three share the first row equally, the rest the second */
export function pileSpan(index: number, count: number): number {
  const inRow = index < 3 ? Math.min(3, count) : count - 3;
  return 6 / Math.max(1, inRow);
}

export const TasksOverview: React.FC = () => {
  const navigate = useNavigate();
  const db = useScriptAllyDb();
  const { manuscripts, currentUser, addUserTask, tasksReady, collectionsReady, tasksReadFailed } = db;
  const loadFail = useLoadFailure();
  const tasksIn = tasksReady ?? collectionsReady;
  const load = useTodoLoad(tasksIn, !!loadFail || !!tasksReadFailed, null);
  const loaded = load.phase === "loaded";
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 60000); return () => window.clearInterval(id); }, []);
  const core = useWsCore(now);
  const { today, all, quietFacts } = core;
  const { countOf, daysOf } = useDeskCounts(all, now, today, quietFacts);
  const { suLeft } = useSetUpLeft();
  const counts = useMemo(() => all.map((t) => countOf(t)?.days ?? null).join(","), [all, countOf]);
  const catSections = useMemo(() => wsSections(all, "category", daysOf), [all, counts]); // eslint-disable-line react-hooks/exhaustive-deps
  const bd = useMemo(() => breakdownOf(catSections), [catSections]);
  const prefs = currentUser?.todoPrefs as Parameters<typeof savedGrouping>[0];
  const order = useMemo(() => listOrder(all, savedGrouping(prefs), daysOf), [all, counts, prefs?.trayGrouping]); // eslint-disable-line react-hooks/exhaustive-deps
  const statBook = manuscripts.length === 1 ? (manuscripts[0].title ?? "").trim() || null : null;
  const userFirst = (currentUser?.name ?? "").trim().split(/\s+/)[0] || "";
  const go = (link: TodoLink) => navigate(todoLinkTo(link));
  const open = (key: string) => go({ task: key });

  /* the list's own Where to start rule: the first task in the list's order, else in the whole list */
  const mode = deskMode({ loaded, all, selected: false });
  const first = mode === "run" ? order[0] ?? all.find(needsYou) ?? null : null;
  const piles = overviewPiles(catSections);

  /* ── Your tasks' add field: a dated own task for today, through the built create; it shows at the top of its card ── */
  const [addText, setAddText] = useState("");
  const [added, setAdded] = useState<string[]>([]);
  const addRef = useRef<HTMLInputElement>(null);
  const addOwn = async () => {
    const text = addText.trim();
    if (!text) { addRef.current?.focus(); return; }
    setAddText("");
    addRef.current?.focus();
    try {
      const id = await addUserTask({ text, dueDate: ymd(today) });
      if (id) setAdded((a) => [id, ...a.filter((x) => x !== id)]);
    } catch { setAddText(text); }
  };
  const pileRows = (id: WsGroupId, tasks: WsTask[]): WsTask[] => {
    if (id !== "yours" || !added.length) return tasks.slice(0, PILE_ROWS);
    const top = added.map((a) => tasks.find((t) => t.userTask?.id === a || t.key === a)).filter((t): t is WsTask => !!t);
    return [...top, ...tasks.filter((t) => !top.includes(t))].slice(0, PILE_ROWS);
  };

  /* ⚠️ DECLARED ABOVE `body`, which reads it during render (an IIFE reading a later const is a TDZ tsc cannot see) */
  const pilesGrid = ((): React.ReactNode => {
    if (!piles.length) return null;
    return (
      <div className="ogrid" data-tov="piles">
        {piles.map((p, i) => {
          const rows = pileRows(p.id, p.tasks);
          const more = p.tasks.length - rows.length;
          return (
            <section key={p.id} className="gcard" data-tov-pile={p.id} style={{ gridColumn: `span ${pileSpan(i, piles.length)}` }} aria-label={`${p.name}, ${p.tasks.length}`}>
              <div className="gb">
                <span className="n" data-tov="count">{p.tasks.length}</span><b>{p.name}</b>
                <button type="button" className="op" data-tov="open" onClick={() => go({ pile: p.id })} aria-label={`Open ${p.name}`}>Open {CHEVRON}</button>
              </div>
              <div className="orows">
                {rows.map((t) => (
                  <div key={t.key} className="tws-ti" role="button" tabIndex={0} data-tov-row={t.key} data-kind={t.kind} title={t.title}
                    data-tws58-stage={wsStage(t) ?? undefined} style={stageVars(wsStage(t), t.query?.status) as React.CSSProperties | undefined}
                    onClick={() => open(t.key)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(t.key); } }}>
                    <RowFace t={t} count={countOf(t)} nowMs={now} />
                  </div>
                ))}
                {p.id === "yours" ? (
                  <form className="oadd" data-tov="add" onSubmit={(e) => { e.preventDefault(); void addOwn(); }}>
                    <input ref={addRef} type="text" value={addText} onChange={(e) => setAddText(e.target.value)} placeholder="What do you need to do?" aria-label="Add a task of your own" />
                    <button type="submit" className="tov-addb">Add</button>
                  </form>
                ) : <div className="ofoot" data-tov="more">{more > 0 ? `and ${more} more` : ""}</div>}
              </div>
            </section>
          );
        })}
      </div>
    );
  })();

  const body = (() => {
    if (!loaded) return load.phase === "failed" ? <div className="tov-fail"><TrayFailed onRetry={() => { if (loadFail) loadFail.retry(); else window.location.reload(); load.restart(); }} busy={loadFail?.busy} /></div> : null;
    /* day one, and all caught up: the workspace's own states, moved with the header */
    if (mode === "empty") return (
      <div className="tov-calm ocard" data-tov="empty"><div className="tws-calm">
        <img src={MENTOR} alt="" />
        <div><h2>Nothing to do yet</h2><p>Tasks show up here when something needs doing. You pick one from the tray and finish it right here.</p>
          <div className="tws-bt"><button type="button" className="tws-btn" data-k="k" onClick={() => openQueryDrawer({ mode: "log" } as never)}>+ Log a query</button><button type="button" className="tws-btn" data-k="o" onClick={() => go({ compose: true })}>+ Add a task</button></div></div>
      </div></div>
    );
    if (!first) return (
      <>
        <div className="tov-calm ocard" data-tov="caught-up"><div className="tws-calm">
          <img src={HOUR} alt="" />
          <div><h2>You’re all caught up.</h2><p>No agent is waiting on you and nothing needs a nudge.</p>
            <div className="tws-bt"><button type="button" className="tws-btn" data-k="o" onClick={() => go({ compose: true })}>+ Add a task</button></div></div>
        </div></div>
        {pilesGrid}
      </>
    );
    const words = startWords(first, catSections, userFirst, new Date(now), daysOf);
    return (
      <>
        <div className="ocard ostart" data-tov="start">
          <div className="ohello" data-tov="hello">
            <span className="gm" aria-hidden="true"><img src={MENTOR} alt="" data-tov="mentor" /></span>
            <div className="tsv-hi"><h2 data-tsv="greeting">{words.greeting}</h2>{needLine(needYou(bd)) ? <p data-tsv="need">{needLine(needYou(bd))}</p> : null}</div>
          </div>
          <StartFirst first={first} reason={words.reason} stage={stageVars(wsStage(first), first.query?.status) as React.CSSProperties | undefined} glyph={taskGlyph} onOpen={open} />
        </div>
        {pilesGrid}
        <section className="otl" data-tov="timeline">
          <StartLine daysOf={daysOf} all={all} firstKey={first.key} glyph={taskGlyph} onOpen={open} />
        </section>
      </>
    );
  })();


  return (
    <div className="tws-root tov-root" data-tov="root">
      <WorkspacePageGrid className="tws-wpg tov-wpg" scrollLabel="Tasks overview" masthead={null}>
        <div className="tws tws56 tov" data-tov="page">
          <WsHeader56 art={false} todo={loaded ? all.length : null} setUp={loaded ? suLeft.length : 0} loading={loaded ? null : load.phase === "outline" ? "outline" : "blank"}
            bd={loaded ? bd : NO_BREAKDOWN} book={statBook}
            onAdd={() => go({ compose: true })}
            onQuickFill={all.some((x) => x.key === "materials-batch") ? () => go({ quickFill: true }) : null}
            onJump={(k) => go({ pile: k })} />
          {body}
        </div>
      </WorkspacePageGrid>
    </div>
  );
};
