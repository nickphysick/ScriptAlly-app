/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3 (design-refs/todo-start-v3/) — "WHERE TO START", THE LEFT COLUMN. The workspace draws the frame
 * (the navy bar, this white column, the paper column) and this draws what the column holds.
 * To-do welcome v1 (design-refs/todo-welcome-v1/, Nick's rulings 5 Dec) — a welcome, then a plan:
 *   · the greeting as the headline ("{Greeting}, {name}."), no picture beside it;
 *   · "{n} things need you today." (n: the header ring's own figure, `needYou`; none at 0: the greeting stands alone);
 *   · "First up": the first task as one row — its own glyph (ruling 3's icon), its title and agency, the reason under it,
 *     and Start — on its stage colour (the desk's, `stageVars`);
 *   · "Then": the next two tasks, the list's own rows;
 *   · one ruled row of the rail's groups: glyph, count and title only (ruling 5);
 *   · the line: "Here’s when each item landed on your list", capped at 120 days.
 * v3.1: every day count is the task's own desk's.
 * It never scrolls: where the column is too short, "Then" steps aside first, then the line. Every word and shape is
 * computed in lib/todoStart3 and lib/todoArrival. Hovering a group or a disc lights its group in the rail (`onLight`).
 */
import React, { useLayoutEffect, useRef, useState } from "react";
import { agentFirst, linePoints, startLabel, spreadDiscs, DISC_SPREAD_PX, type LinePoint } from "../../../lib/todoArrival";
import { LINE_CAP, LINE_TICKS, cappedLine, type DaysOf } from "../../../lib/todoStart3";
import type { WsTask } from "../../../lib/todoWs";
import { railGroups } from "./WsRail";
import { fitStart } from "./wsStartFit";

const ARROW = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;
/** the line's own inset, and the room kept clear between its end and the pills past it (the ref's) */
const PAD = 30;
const PILL_CLEAR = 18;

/** what is lit: a group, or one task (its disc) */
export type RunLight = { src: "pile"; id: string; keys: ReadonlySet<string> } | { src: "task"; key: string; group: string; keys: ReadonlySet<string> } | null;

export interface StartProps {
  /** every day count here: the task's own desk's (wsStartDays) */
  daysOf: DaysOf;
  all: readonly WsTask[];
  /** the category sections the rail draws (wsSections(all, "category")) */
  sections: readonly { id: string; tasks: WsTask[] }[];
  /** the first task in the list's order (Start opens it) */
  first: WsTask;
  /** "{Greeting}, {name}." — the headline */
  greeting: string;
  /** "{n} things need you today." (lib/todoStart3 `needLine`), null at 0 */
  need: string | null;
  /** why the first task is first, without the greeting (lib/todoStart3 `startWords`), or null */
  reason: string | null;
  /** the first task's stage colours, as the desk wears them (`stageVars`); undefined where it has no stage */
  stage?: React.CSSProperties;
  /** the next two, drawn by the list's own row */
  then: React.ReactNode[];
  /** the row's own glyph, as the list draws it, with `cls` added to its `.tws-av` */
  glyph: (t: WsTask, cls: string) => React.ReactNode;
  onOpen: (key: string) => void;
  lit: RunLight;
  onLight: (l: RunLight) => void;
}

const dayTitle = (p: LinePoint) => `${p.task.title}, ${p.days} ${p.days === 1 ? "day" : "days"}`;

export const WsStart: React.FC<StartProps> = ({ daysOf, all, sections, first, greeting, need, reason, stage, then, glyph, onOpen, lit, onLight }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  /* the column's fit (wsStartFit): the line measures itself, then asks the column to fit again */
  const fitRoot = () => { if (rootRef.current) fitStart(rootRef.current); };
  const off = () => onLight(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    fitRoot();
    const ro = new ResizeObserver(fitRoot);
    ro.observe(root);
    void document.fonts?.ready.then(fitRoot);
    return () => ro.disconnect();
  }, [first.key, then.length, need, reason]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="tjd tsv" data-twa="run" data-tsv="start" ref={rootRef}>
      <div className="tsv-hi" data-tsv="hello">
        <h2 data-tsv="greeting">{greeting}</h2>
        {need ? <p data-tsv="need">{need}</p> : null}
      </div>

      <StartFirst first={first} reason={reason} stage={stage} glyph={glyph} onOpen={onOpen} />

      {then.length ? <div className="tsv-then" data-tsv="then"><h6>Then</h6>{then}</div> : null}

      <div className="tsv-grp" data-tsv="groups">
        {railGroups(sections).map((g) => {
          const light = () => onLight({ src: "pile", id: g.id, keys: new Set(g.tasks.map((t) => t.key)) });
          return (
            <button key={g.id} type="button" className="tsv-gc" data-twa-pile={g.id} data-twa-open={g.tasks[0].key} data-quiet={g.id === "house" ? "" : undefined}
              data-lit={lit?.src === "pile" && lit.id === g.id ? "" : undefined}
              onClick={() => onOpen(g.tasks[0].key)} onMouseEnter={light} onMouseLeave={off} onFocus={light} onBlur={off}>
              <span className="tsv-gt">{glyph(g.tasks[0], "twa-av")}<span className="tsv-gn" data-twa="count">{g.tasks.length}</span><b>{g.name}</b></span>
            </button>
          );
        })}
      </div>

      <StartLine daysOf={daysOf} all={all} firstKey={first.key} glyph={glyph} onOpen={onOpen} lit={lit} onLight={onLight} fit={fitRoot} />
    </div>
  );
};

/**
 * Tasks overview v1 — "FIRST UP", MOVED OUT OF WsStart so the Tasks overview draws the same card: the first task's own
 * glyph, its title and agency, the reason under it, and its filled Start ("Start with {First} →").
 */
export const StartFirst: React.FC<{ first: WsTask; reason: string | null; stage?: React.CSSProperties; glyph: StartProps["glyph"]; onOpen: (key: string) => void }> = ({ first, reason, stage, glyph, onOpen }) => (
  <div className="tsv-first" data-tsv="first">
    <h6>First up</h6>
    <div className="tsv-fu" data-tsv="first-row" data-kind={first.kind} style={stage}>
      {glyph(first, "tsv-fav")}
      <b className="tsv-ft" data-tsv="first-title">{first.title}<em>{first.kind === "own" ? "Your task" : first.agency || first.agentName || ""}</em></b>
      {reason ? <small data-tsv="reason">{reason}</small> : null}
      <button type="button" className="tws-go" data-twa="start" data-twa-open={first.key} onClick={() => onOpen(first.key)}>{startLabel(first)} {ARROW}</button>
    </div>
  </div>
);

/**
 * Tasks overview v1 — "HERE'S WHEN EACH ITEM LANDED ON YOUR LIST", MOVED OUT OF WsStart so the Tasks overview draws the
 * same line at the page's full width: capped at 120 days, past it two pills and "and {n} more" (v3.2). It measures its
 * own width and its pills' (never the viewport's); `fit` lets the column it sits in fit again after it has.
 */
export const StartLine: React.FC<{ daysOf: DaysOf; all: readonly WsTask[]; firstKey: string | null; glyph: StartProps["glyph"]; onOpen: (key: string) => void;
  lit?: RunLight; onLight?: (l: RunLight) => void; fit?: () => void }> = ({ daysOf, all, firstKey, glyph, onOpen, lit = null, onLight = () => {}, fit }) => {
  const { on, pills, more } = cappedLine(linePoints(all, daysOf));
  const lineRef = useRef<HTMLDivElement>(null), pastRef = useRef<HTMLDivElement>(null);
  const [m, setM] = useState({ w: 0, past: 0 });
  useLayoutEffect(() => {
    const line = lineRef.current;
    const measure = () => {
      fit?.();
      const w = lineRef.current?.clientWidth ?? 0, past = pastRef.current?.offsetWidth ?? 0;
      setM((x) => (x.w === w && x.past === past ? x : { w, past }));
    };
    measure();
    if (!line) return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(line);
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [on.length, pills.length, more]); // eslint-disable-line react-hooks/exhaustive-deps
  const right = m.past ? m.past + PILL_CLEAR + 24 : PAD;
  const xOf = (d: number) => PAD + (d / LINE_CAP) * Math.max(0, m.w - PAD - right);
  const placed = m.w > 0 ? spreadDiscs(on.map((p) => ({ ...p, x: xOf(p.days) })), DISC_SPREAD_PX, PAD, Math.max(PAD, m.w - right)) : [];
  /* a line too full for its discs (dozens of tasks on a narrow screen): they draw smaller, so the middle of each is its own */
  const gap = placed.slice(1).reduce((n, p, i) => Math.min(n, p.x - placed[i].x), DISC_SPREAD_PX);
  const disc = gap >= 14 ? 26 : Math.max(8, Math.floor(gap * 2) - 4);
  const isLit = (key: string) => !!lit && lit.src === "task" && lit.key === key;
  const lightTask = (t: WsTask) => onLight({ src: "task", key: t.key, group: t.group, keys: new Set([t.key]) });
  const off = () => onLight(null);
  return on.length || pills.length ? (
      <div className="twn-tl tsv-line" data-twa="line">
        <h5 className="twn-band" data-tsv="line-head">Here’s when each item landed on your list</h5>
        <div className="tsv-track" ref={lineRef} data-tsv="track" style={{ "--tsv-d": `${disc}px` } as React.CSSProperties}>
          <span className="tsv-axis" aria-hidden="true" style={{ left: PAD, right }} />
          {m.w > 0 ? LINE_TICKS.map((d) => <span key={d} className="tsv-tick" data-tsv="tick" style={{ left: xOf(d) }} aria-hidden="true">{d === 0 ? "Today" : `${d} days`}</span>) : null}
          {placed.map((p) => (
            <React.Fragment key={p.task.key}>
              {p.task.key === firstKey ? <span className="tsv-lab" data-tsv="label" style={{ left: p.x - 14 }} aria-hidden="true">{agentFirst(p.task) ? <b>{agentFirst(p.task)}</b> : null} <i>{p.days}d</i></span> : null}
              <button type="button" className="twa-dot" data-twa-dot={p.task.key} data-lit={isLit(p.task.key) ? "" : undefined} style={{ left: p.x }} title={dayTitle(p)} aria-label={dayTitle(p)}
                onClick={() => onOpen(p.task.key)} onMouseEnter={() => lightTask(p.task)} onMouseLeave={off} onFocus={() => lightTask(p.task)} onBlur={off}>
                {glyph(p.task, "twa-av")}
              </button>
            </React.Fragment>
          ))}
          {pills.length ? (
            <div className="tsv-past" ref={pastRef} data-tsv="past">
              {pills.map((p) => (
                <button key={p.task.key} type="button" className="tsv-pill" data-tsv-pill={p.task.key} data-twa-open={p.task.key} title={dayTitle(p)} aria-label={dayTitle(p)}
                  onClick={() => onOpen(p.task.key)} onMouseEnter={() => lightTask(p.task)} onMouseLeave={off} onFocus={() => lightTask(p.task)} onBlur={off}>
                  {glyph(p.task, "twa-av")}<span><b>{agentFirst(p.task) ?? p.task.title}</b> <i>{p.days} days</i></span>
                </button>
              ))}
              {more > 0 ? <span className="tsv-more" data-tsv="more">and {more} more</span> : null}
            </div>
          ) : null}
        </div>
      </div>
    ) : null;
};
