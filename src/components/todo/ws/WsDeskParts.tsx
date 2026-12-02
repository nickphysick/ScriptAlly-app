/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1 · Phase 3 (design-refs/todo-journeys-v1/) — THE DESKS' SHARED PARTS, drawn the nudge desk's way
 * (WsNudgeDesk, whose classes they reuse): the hawk beside one headline whose emphasis word is the thing in question;
 * the banded timeline card in the query's stage colour, its events as StatusDot glyphs; the steps (a finished one folds
 * to a line with Change; one not reached is its number and title, dimmed); Today / Yesterday / Another day with the
 * nudge desk's calendar popover. Nothing here writes.
 */
import type { PolicyLine } from "../../../lib/replyPolicyLine";
import React, { useLayoutEffect, useRef } from "react";
import type { QueryStatus } from "../../../types";
import { StatusDot } from "../../StatusDot";
import { NUDGE_MARK } from "../../queries/centre/QcBubble152";
import { STAGE_COLOURS, type Stage } from "../../../lib/stageColours";
import { dayDiff, dm, fmt } from "../../../lib/queryActions/dates";
import { NudgeCalendar } from "./WsNudgeDesk";

export const TICK = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>;
export const MENTOR = "/images/todo/mentor.webp";

/* ── the headline ─────────────────────────────────────────────────────────────────────────────── */

/** the hawk beside one headline (the emphasis word an `<em>`: typewriter, rust — todoJourneys.css) and one sub-line */
export const DeskHead: React.FC<{ art?: string; head: React.ReactNode; sub: React.ReactNode }> = ({ art = MENTOR, head, sub }) => (
  <div className="twn2-ctx tjd-ctx" data-twn="context" data-tj="head">
    <img src={art} alt="" />
    <div><h2>{head}</h2><p>{sub}</p></div>
  </div>
);

/* To-do desks v1 · 1.2 — the other ways out are the footer's (`DeskExits`): the "Or:" line under the headline is gone */

/* ── the timeline ─────────────────────────────────────────────────────────────────────────────── */

/** a glyph on the line: a status (StatusDot, the only status drawing), the nudge's mark, or a plain ring */
export type TlGlyph = { k: "status"; status: QueryStatus | string } | { k: "nudge" } | { k: "ring" };
export interface TlPoint {
  key: string;
  x: number;
  glyph: TlGlyph;
  label?: React.ReactNode;
  date?: string;
  row?: "up" | "dn";
  align?: "lft" | "end";
  /** placed by the writer's answers: it drops in */
  fresh?: boolean;
  /** a future reminder: the nudge glyph at 55% */
  later?: boolean;
  /** To-do nudge or close v1 — the agent's policy, under the reply date (lib/replyPolicyLine); "no" rings the node rust */
  policy?: PolicyLine | null;
}
export interface TlSeg { key: string; from: number; to: number; kind: "solid" | "hatch" | "dash"; stage?: Stage }
export interface TlShape {
  title: string;
  points: TlPoint[];
  segs: TlSeg[];
  /** Today, while nothing the writer answers sits there yet: the white pill with three blinking dots */
  today?: { x: number } | null;
  /** an italic note over a stretch ("Waiting on you for 11 days") */
  note?: { x: number; text: React.ReactNode } | null;
}

const glyphOf = (g: TlGlyph): React.ReactNode => g.k === "status" ? <StatusDot status={g.status as QueryStatus} overrideSize={26} decorative />
  : g.k === "nudge" ? <span className="tjt-nm">{NUDGE_MARK}</span> : null;
const segVars = (s: TlSeg): React.CSSProperties => {
  const c = STAGE_COLOURS[s.stage ?? "queried"];
  /* To-do desks v1 · 2.3 — the offer's hatch is in its navy tints (its band is the navy itself) */
  return { left: `${s.from}%`, width: `${Math.max(0, s.to - s.from)}%`, "--tjt-a": c.edge, "--tjt-b": s.stage === "offer" ? c.tint : c.bandRequested } as React.CSSProperties;
};

/**
 * THE TIMELINE CARD: the band in the query's stage colour (the card's own strip, `--tj-band` from the desk), the line in
 * the colour of each stage the query was in (hatched where it waited), every event its StatusDot glyph at 26px, a plain
 * date marker a small ring, a future reminder the nudge glyph at 55%. `updKey` replays only the new parts.
 */
/**
 * v3.2 (Nick, 2 Dec) — A COMPUTED DATE IS A NODE: a small hollow ring in the colour of the stretch that leads to it (the
 * stage the query was in), centred where the bar parts for it. ⚠️ It was a white disc ringed in `--twn-slate`, a token
 * defined nowhere, so every "weeks up", "Reply expected", "Answer by" and "Back on your list" drew a blank gap.
 */
export function nodeStage(x: number, segs: readonly TlSeg[]): Stage {
  /* the last stretch with a stage that ends at it or before it (a dashed stretch ahead has none of its own) */
  const into = segs.filter((s) => s.stage && s.to <= x + 0.01).sort((a, b) => b.to - a.to)[0] ?? segs.find((s) => s.stage && s.from <= x && x <= s.to);
  return into?.stage ?? "queried";
}
export const DeskTimeline: React.FC<{ shape: TlShape; updKey: string; data?: string }> = ({ shape, updKey, data = "timeline" }) => {
  const lineRef = useRef<HTMLDivElement>(null);
  useLabelSpread(lineRef);
  const pc = (n: number) => `${n}%`;
  return (
    <div className="twn-tl tjt" data-twn="timeline" data-tj={data} data-tj-upd={updKey || undefined} data-tj-pol={shape.points.some((p) => p.policy) ? "" : undefined}>
      <h5 className="twn-band" data-twn="band"><span key={updKey ? "upd" : "now"} className="twn-ttl">{shape.title}</span></h5>
      <div className="twn-line tjt-line" data-twn="line" ref={lineRef}>
        {shape.segs.map((s) => <span key={`${s.key}|${s.kind === "dash" ? updKey : ""}`} className="twn-seg tjt-seg" data-k={s.kind} data-tj-seg={s.key} style={segVars(s)} />)}
        {shape.note ? <span className="twn-l twn-up twn-ago" data-twn-lab="note" data-twn-x={shape.note.x} style={{ left: pc(shape.note.x) }}><i>{shape.note.text}</i></span> : null}
        {shape.today ? <>
          <span className="tjt-now" data-twn-pt="today" data-tj-pt="today" style={{ left: pc(shape.today.x) }} aria-hidden="true"><i /><i /><i /></span>
          <span className="twn-l twn-dn" data-twn-lab="today" data-twn-x={shape.today.x} style={{ left: pc(shape.today.x) }}><b>Today</b></span>
        </> : null}
        {shape.points.map((p) => (
          <React.Fragment key={p.fresh ? `${p.key}|${updKey}` : p.key}>
            {p.glyph.k === "ring"
              ? <span className="twn-p tjt-node" data-twn-pt={p.key} data-tj-pt={p.key} data-tj-node={nodeStage(p.x, shape.segs)} data-tj-no={p.policy?.no ? "" : undefined} data-fresh={p.fresh ? "" : undefined}
                  style={{ left: pc(p.x), "--tjt-node": p.policy?.no ? "var(--sp-rust)" : STAGE_COLOURS[nodeStage(p.x, shape.segs)].edge } as React.CSSProperties} />
              : <span className="tjt-g" data-twn-pt={p.key} data-tj-pt={p.key} data-fresh={p.fresh ? "" : undefined} data-later={p.later ? "" : undefined} style={{ left: pc(p.x) }}>{glyphOf(p.glyph)}</span>}
            {p.label || p.date ? (
              <span className={`twn-l twn-${p.row ?? "dn"}${p.align ? ` twn-${p.align}` : ""}${p.fresh ? " twn-nw tjt-fresh" : ""}`} data-twn-lab={p.key} data-twn-x={p.x}
                style={{ left: p.align === "end" ? `calc(${pc(p.x)} + 8px)` : p.align === "lft" ? `calc(${pc(p.x)} - 8px)` : pc(p.x) }}>{p.label}{p.date ? <b>{p.date}</b> : null}{p.policy ? <span className="tjt-pol" data-tj="policy" data-no={p.policy.no ? "" : undefined}>{p.policy.text}</span> : null}</span>
            ) : null}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

/**
 * Labels in one row slide apart where dates sit close, and stay inside the card (the nudge desk v1's pass, moved here
 * unchanged so every desk's timeline keeps it).
 */
export function useLabelSpread(lineRef: React.RefObject<HTMLDivElement | null>): void {
  useLayoutEffect(() => {
    const line = lineRef.current;
    if (!line) return undefined;
    /* To-do desks v1 · 1.1 — the slim line's labels are one line ("Queried 15 Nov"), wider than the stacked ones: they are
       spread again once the fonts are in and whenever the line changes width (measured: a single pass, before the fonts,
       left "Full sent" under the policy line) */
    const spread = () => {
    const W = line.clientWidth, PAD = 36, GAP = 6;
    for (const row of ["twn-up", "twn-dn"]) {
      const items = [...line.querySelectorAll<HTMLElement>(`.twn-l.${row}`)].map((el) => {
        el.style.setProperty("--twn-dx", "0px");
        const x = (parseFloat(el.dataset.twnX ?? "0") / 100) * W, w = el.offsetWidth;
        const left = el.classList.contains("twn-end") ? x + 8 - w : el.classList.contains("twn-lft") ? x - 8 : x - w / 2;
        return { el, left, w, dx: 0 };
      }).sort((a, b) => a.left - b.left);
      for (let i = items.length - 2; i >= 0; i--) {
        const a = items[i], b = items[i + 1];
        const over = a.left + a.dx + a.w + GAP - (b.left + b.dx);
        if (over > 0) a.dx -= over;
        if (a.left + a.dx < -PAD) a.dx = -PAD - a.left;
      }
      for (let i = 1; i < items.length; i++) {
        const a = items[i - 1], b = items[i];
        const over = a.left + a.dx + a.w + GAP - (b.left + b.dx);
        if (over > 0) b.dx += over;
      }
      const last = items[items.length - 1];
      if (last && last.left + last.dx + last.w > W + PAD) last.dx = W + PAD - last.left - last.w;
      for (let i = items.length - 2; i >= 0; i--) {
        const a = items[i], b = items[i + 1];
        const over = a.left + a.dx + a.w + GAP - (b.left + b.dx);
        if (over > 0) a.dx -= over;
      }
      for (const it of items) it.el.style.setProperty("--twn-dx", `${Math.round(it.dx)}px`);
    }
    };
    spread();
    let live = true;
    void document.fonts?.ready.then(() => { if (live) spread(); });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => spread());
    ro?.observe(line);
    return () => { live = false; ro?.disconnect(); };
  });
}

/* ── the steps ────────────────────────────────────────────────────────────────────────────────── */

export interface DeskStepSpec {
  key: string;
  title: React.ReactNode;
  /** the line under the title: while open, what to do; once done, the answer */
  small?: React.ReactNode;
  state: "on" | "done" | "off";
  /** a finished step folds to its line with Change (never the "I've sent it" step, never the last) */
  onChange?: () => void;
  /** the thing on the right (the "I've sent it" button) */
  right?: React.ReactNode;
  /** the controls, while the step is open */
  body?: React.ReactNode;
}

/**
 * THE STEPS: one card, each step a row. Open: its number, title, line and controls. Done: a tick, the answer, and
 * "Change" unless it holds its own button or is the last step. Not reached: its number and title only, dimmed. With
 * `solo` (one decision, no numbers) no number is drawn.
 */
export const DeskSteps: React.FC<{ steps: DeskStepSpec[]; solo?: boolean; label?: string }> = ({ steps, solo, label }) => (
  <div className="twn2-steps tjs" data-twn="steps" data-tj="steps" aria-label={label}>
    {steps.map((s, i) => {
      /* To-do desks v1 · 1.4 — every finished step that can be changed folds to its line with Change (the screens: the
         "I've sent it" step and the last one too) */
      const folded = s.state === "done" && !!s.onChange;
      const open = s.state === "on" || (s.state === "done" && !folded);
      return (
        <div key={s.key} className="twn2-stp tjs-stp" data-st={s.state} data-tj-step={s.key} data-solo={solo ? "" : undefined} aria-disabled={s.state === "off" || undefined}>
          {solo ? null : <span className="twn2-num" aria-hidden="true">{s.state === "done" ? TICK : i + 1}</span>}
          <div className="twn2-tx">
            <b>{s.title}</b>
            {s.state !== "off" && s.small ? <small data-tj="step-line">{s.small}{folded && s.onChange ? <button type="button" className="tjs-chg" data-tj="change" onClick={s.onChange} aria-label="Change">Change</button> : null}</small> : null}
          </div>
          {folded ? <span /> : s.right ?? <span />}
          {open && s.body ? <div className="tjs-body" data-tj="step-body">{s.body}</div> : null}
        </div>
      );
    })}
  </div>
);

/* ── when: Today / Yesterday / Another day ───────────────────────────────────────────────────────── */

const DAY_ICON: Record<"today" | "yesterday" | "other", React.ReactNode> = {
  today: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></svg>,
  yesterday: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4h4" /><path d="M12 8v4l3 2" /></svg>,
  other: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>,
};
export type DayWhen = "today" | "yesterday" | "other";

/** the answer as the step's line: "today", "yesterday", "on Fri 21 Nov" */
export const dayWords = (d: Date, today: Date): string => { const n = dayDiff(today, d); return n === 0 ? "today" : n === 1 ? "yesterday" : `on ${fmt(d)}`; };
/** the answer as the timeline's date: "Today", "Yesterday", "21 Nov" */
export const dayShort = (d: Date, today: Date): string => { const n = dayDiff(today, d); return n === 0 ? "Today" : n === 1 ? "Yesterday" : dm(d); };

/**
 * Today, Yesterday, Another day — the nudge desk's three answers and its calendar popover (no day before `min`, none
 * after today). Yesterday is offered only where it is not before `min`. Picking Today or Yesterday answers at once.
 */
export const DayChoices: React.FC<{
  name: string; today: Date; min: Date; when: DayWhen | null; picked: Date | null;
  open: boolean; setOpen: (o: boolean) => void; onPick: (w: DayWhen, d: Date) => void; footnote: string;
}> = ({ name, today, min, when, picked, open, setOpen, onPick, footnote }) => {
  const yest = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const ok = (d: Date) => dayDiff(d, min) >= 0;
  const opts: { k: DayWhen; title: string; sub: string; off?: boolean }[] = [
    { k: "today", title: "Today", sub: fmt(today), off: !ok(today) },
    { k: "yesterday", title: "Yesterday", sub: fmt(yest), off: !ok(yest) },
    { k: "other", title: "Another day", sub: when === "other" && picked ? fmt(picked) : "Pick the day" },
  ];
  return (
    <div className="twn2-chs tjs-days" role="radiogroup" aria-label={name} data-tj="days">
      {opts.map((a) => (
        <button key={a.k} type="button" className="twn2-ch" role="radio" aria-checked={when === a.k} data-tj-when={a.k} data-twn-when={a.k}
          aria-haspopup={a.k === "other" ? "dialog" : undefined} aria-expanded={a.k === "other" ? open : undefined} disabled={a.off}
          onClick={() => { if (a.k === "other") { setOpen(true); return; } setOpen(false); onPick(a.k, a.k === "today" ? today : yest); }}>
          <span className="twn2-ic">{DAY_ICON[a.k]}</span><b>{a.title}</b><small>{a.sub}</small>
        </button>
      ))}
      {open ? <NudgeCalendar today={today} min={min} value={when === "other" ? picked : null} label={footnote} footnote={footnote}
        onPick={(d) => { setOpen(false); onPick("other", d); }} onClose={() => setOpen(false)} /> : null}
    </div>
  );
};

/* ── choice rows: one line each, the consequence underneath; picking moves on ─────────────────────── */

export const ChoiceRows: React.FC<{ name: string; cols: 2 | 3; value: string | null; opts: { k: string; title: string; sub: string; icon: React.ReactNode }[]; onPick: (k: string) => void; data: string }> = ({ name, cols, value, opts, onPick, data }) => (
  <div className="tjs-rows" role="radiogroup" aria-label={name} data-cols={cols} data-tj={data}>
    {opts.map((o) => (
      <button key={o.k} type="button" className="tjs-row" role="radio" aria-checked={value === o.k} data-tj-pick={o.k} onClick={() => onPick(o.k)}>
        {o.icon}<b>{o.title}</b>{o.sub ? <small>{o.sub}</small> : null}
      </button>
    ))}
  </div>
);

/** To-do desks v1 · 1.2 — the footer's ways out: plain words with their icon (the mock's set) */
export const EXIT_ICON = {
  close: <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M6.5 10h7" /></svg>,
  clock: <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M10 6v4l3 2" /></svg>,
  nudge: <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M10 6.5v4.2M10 13.4h0" /></svg>,
  trash: <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 6h11M8 6V4.5h4V6M6 6l.7 9.5h6.6L14 6" /></svg>,
  pencil: <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16l1-3.6L13 4.4a1.4 1.4 0 0 1 2 0l.6.6a1.4 1.4 0 0 1 0 2L7.6 15 4 16z" /></svg>,
  done: <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.4l3.2 3L15 6.6" /></svg>,
  unsure: <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M8 8a2 2 0 1 1 2.8 1.8c-.6.3-.8.7-.8 1.3M10 13.6h0" /></svg>,
};
export interface DeskExit { k: string; label: string; icon: React.ReactNode; go: (opener: HTMLElement) => void; title?: string }
/** the footer's left side: each way out a plain button, its icon then its words */
export const DeskExits: React.FC<{ exits: DeskExit[]; refs?: Record<string, React.Ref<HTMLButtonElement>> }> = ({ exits, refs }) => (
  <>{exits.map((x) => (
    <button key={x.k} ref={refs?.[x.k]} type="button" className="tws-sb tdx-x" data-tdx-exit={x.k} title={x.title}
      onClick={(e) => x.go(e.currentTarget)}>{x.icon}<span>{x.label}</span></button>
  ))}</>
);

export const ROW_ICON = {
  yes: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M8 12.4l2.8 2.7L16.2 9" /></svg>,
  no: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M9 9l6 6M15 9l-6 6" /></svg>,
  list: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7h10M9 12h10M9 17h10" /><circle cx="5" cy="7" r="1" /><circle cx="5" cy="12" r="1" /><circle cx="5" cy="17" r="1" /></svg>,
  later: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>,
  shut: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="8" width="16" height="11" rx="2" /><path d="M4 8l2-3h12l2 3M10 12.5h4" /></svg>,
  reply: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16v11H9l-5 3z" /></svg>,
};
