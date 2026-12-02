/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do nudge desk v2 (design-refs/todo-nudge-desk-v2/) — THE DESKTOP NUDGE DESK, round the three things the writer
 * needs, top to bottom: it's overdue (the hawk beside one headline); you send the nudge yourself and confirm it ("I've
 * sent it"); tell us when (Today / Yesterday / Another day). Nothing folds, glides or moves position. Nothing is saved
 * here: the footer's Log it runs the flow's own commit (`saveNudgeSent`), enabled once both steps are done.
 * The words and shapes are lib/todoNudgeDesk's (pure, locked).
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { addDays } from "../../../lib/queryActions/dates";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { openingMonth } from "../../../lib/monthGrid";
import { calendarShift, needsCompact } from "../../../lib/todoNudgeDesk";
import { MonthGrid } from "../../shared/MonthGrid";
import { nudgeAnswers, nudgeDayWord, nudgeTimeline, shortDate, type TimelineShape } from "../../../lib/todoNudgeDesk";
import type { WsTask } from "../../../lib/todoWs";
import type { Stage } from "../../../lib/stageColours";
import { DeskTimeline, type TlPoint, type TlSeg } from "./WsDeskParts";
import { nrmnSaved } from "../../../lib/taskPrecedence";
import { policyLine, type PolicyLine } from "../../../lib/replyPolicyLine";
import type { NudgeDesk } from "./wsFlows";

const MENTOR = "/images/todo/mentor.webp";
const TICK = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" /></svg>;
/** the answers' plain navy outline icons (no tile behind them): sun, history clock, calendar */
const ICON: Record<"today" | "yesterday" | "other", React.ReactNode> = {
  today: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></svg>,
  yesterday: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4h4" /><path d="M12 8v4l3 2" /></svg>,
  other: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>,
};

/** the desk's headline: what Where to start (v3) writes for the same task */
export const nudgeHead = (first: string) => ({ head: <>{first}’s reply is <em>overdue</em>.</> });

export const WsNudgeDesk: React.FC<{ t: WsTask; nd: NudgeDesk; today: Date; stage: Stage | null; otherOpen: boolean; setOtherOpen: (o: boolean) => void }> = ({ t, nd, today, stage, otherOpen, setOtherOpen }) => {
  const first = nd.facts.first;
  /* nudge or close v1 · Phase 2 — the agent's policy, as saved, under the reply date */
  const policy = policyLine(nrmnSaved(t.query ?? null, t.agent ?? null), t.query?.status);
  const answers = nudgeAnswers(today, nd.when === "other" ? nd.picked : null);
  /* "Another day" opens the picker (the page holds whether it is open, so key 3 can open it); nothing changes until a
     day is set there */
  const choose = (k: "today" | "yesterday" | "other") => {
    if (!nd.sent) return;
    if (k === "other") { setOtherOpen(true); return; }
    setOtherOpen(false);
    nd.pick(k);
  };
  const s1 = nd.sent ? "done" : "on";
  const s2 = !nd.sent ? "off" : nd.picked ? "done" : "on";
  /* Compact on short screens: the desk's own height hook (useCompact) sets data-compact when the questions column's
     height is under the desk's natural height at its current width */
  const deskRef = useRef<HTMLDivElement>(null);
  useCompact(deskRef);
  const howId = `twn2-how-${t.key.replace(/[^\w-]/g, "_")}`;
  return (
    <div className="twn2" data-twn="desk" ref={deskRef}>
      {/* 1 · it's overdue: the hawk beside one headline, no speech bubble */}
      <div className="twn2-ctx" data-twn="context">
        <img src={MENTOR} alt="" />
        <div><h2>{nudgeHead(first).head}</h2><p>Send a nudge, then log it below.</p></div>
      </div>

      {/* the timeline, there from the start; a pick adds the nudge and the next reminder */}
      <NudgeTimeline first={first} picked={nd.picked} shape={nudgeTimeline(nd.facts, nd.picked, nd.then, today)}
        status={t.query?.status ?? "Queried"} stage={stage} policy={policy} />

      {/* 2 and 3 · you send it yourself and confirm it; then tell us when */}
      <div className="twn2-steps" data-twn="steps">
        {/* To-do desks v1 · 1.4 — a finished step folds to its line with Change (step 1's Change un-confirms it, which clears step 2) */}
        {nd.sent ? (
          <div className="twn2-stp tjs-stp" data-st="done" data-twn-step="send">
            <span className="twn2-num" aria-hidden="true">{TICK}</span>
            <div className="twn2-tx"><b>Send {first} a nudge</b><small data-tj="step-line">You’ve sent it.<button type="button" className="tjs-chg" data-tj="change" aria-label="Change" onClick={nd.confirm}>Change</button></small></div>
            <span />
          </div>
        ) : (
        <div className="twn2-stp" data-st={s1} data-twn-step="send">
          <span className="twn2-num" aria-hidden="true">1</span>
          <div className="twn2-tx">
            <b>Send {first} a nudge<button type="button" className="twn2-info" data-twn="info" aria-label="How to send it" aria-describedby={howId}>i</button></b>
            <small id={howId} className="twn2-how" data-twn="how" role="note">From your own email, the way you sent the query: a short note asking if it reached them.</small>
          </div>
          <button type="button" className="sp-btn sp-btn--line twn2-sent tdx-own" data-twn="sent" aria-pressed={false} onClick={nd.confirm}>I’ve sent it</button>
        </div>
        )}
        {nd.picked && nd.unpick ? (
          <div className="twn2-stp tjs-stp" data-st="done" data-twn-step="when">
            <span className="twn2-num" aria-hidden="true">{TICK}</span>
            <div className="twn2-tx"><b>When did you send it?</b><small data-tj="step-line" data-twn="nudged">You sent it <b>{nudgeDayWord(nd.picked, today)}</b>.<button type="button" className="tjs-chg" data-tj="change" aria-label="Change" onClick={() => { setOtherOpen(false); nd.unpick!(); }}>Change</button></small></div>
            <span />
          </div>
        ) : (
        <div className="twn2-stp" data-st={s2} data-twn-step="when" aria-disabled={!nd.sent || undefined}>
          <span className="twn2-num" aria-hidden="true">{nd.picked ? TICK : "2"}</span>
          <div className="twn2-tx">
            <b>When did you send it?</b>
            {nd.picked ? <small data-twn="nudged">You nudged {first} <b>{nudgeDayWord(nd.picked, today)}</b>. Next reminder <b>{shortDate(nd.then)}</b>.</small> : null}
          </div>
          <span />
          <div className="twn2-chs" role="radiogroup" aria-label={`When did you send ${first} the nudge?`} data-twn="answers">
            {answers.map((a) => (
              <button key={a.k} type="button" className="twn2-ch" role="radio" aria-checked={nd.when === a.k} data-twn-when={a.k}
                aria-label={a.short ? `${a.title}, ${a.sub}` : undefined} aria-haspopup={a.k === "other" ? "dialog" : undefined} aria-expanded={a.k === "other" ? otherOpen : undefined}
                disabled={!nd.sent} tabIndex={nd.sent ? 0 : -1} onClick={() => choose(a.k)}>
                <span className="twn2-ic">{ICON[a.k]}</span>
                {/* compact on short screens shows the short words (CSS on the hook's flag); the button's name stays the full one */}
                {a.short ? <>
                  <b><span className="twn2-full">{a.title}</span><span className="twn2-short" aria-hidden="true">{a.short.title}</span></b>
                  <small><span className="twn2-full">{a.sub}</span><span className="twn2-short" aria-hidden="true">{a.short.sub}</span></small>
                </> : <><b>{a.title}</b><small>{a.sub}</small></>}
              </button>
            ))}
            {nd.sent && otherOpen ? (
              <NudgeCalendar today={today} min={nd.facts.sent ?? addDays(today, -730)} value={nd.when === "other" ? nd.picked : null}
                onPick={(d) => { setOtherOpen(false); nd.pick("other", d); }} onClose={() => setOtherOpen(false)} />
            ) : null}
          </div>
        </div>
        )}
      </div>
    </div>
  );
};

const ymd = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/**
 * v2 Phase 2 — THE TIMELINE, THERE FROM THE START, "{First}'s timeline" until a day is picked, then "{First}'s updated
 * timeline". To-do journeys v1 · Phase 3: drawn by the desks' shared timeline (WsDeskParts `DeskTimeline`) — the send
 * as its StatusDot glyph, the expected date a plain ring, the line in the query's stage colour (hatched where it is
 * overdue), Today the typing dots until a day is picked, then "You nudged" (the nudge's glyph) drops in and the next
 * reminder is the nudge glyph at 55%. The shape (lib/todoNudgeDesk `nudgeTimeline`, locked) is unchanged.
 */
const NudgeTimeline: React.FC<{ first: string; picked: Date | null; shape: TimelineShape; status: string; stage: Stage | null; policy: PolicyLine | null }> = ({ first, picked, shape: s0, status, stage, policy }) => {
  /* To-do desks v1 · 1.1 — on opening the slim line takes the mock's places (sent 0, reply date 40, Today 80): placed by date,
     the reply date and Today sat close enough for their one-line labels to collide. Once a day is picked the dates place it. */
  const s: TimelineShape = picked || !s0.due || !s0.today ? s0 : {
    ...s0, start: { ...s0.start, x: 0 }, due: { ...s0.due, x: 40 }, today: { x: 80 }, solid: { from: 0, to: 40 }, hatch: s0.hatch ? { ...s0.hatch, from: 40, to: 80 } : null,
  };
  const st = stage ?? "queried";
  const points: TlPoint[] = [{ key: "start", x: s.start.x, glyph: { k: "status", status }, label: s.start.label, date: s.start.date, row: "dn", align: "lft" }];
  if (s.due) points.push({ key: "due", x: s.due.x, glyph: { k: "ring" }, label: s.due.label, date: s.due.date, row: "dn", policy });
  if (s.nudge) points.push({ key: "nudge", x: s.nudge.x, glyph: { k: "nudge" }, label: "You nudged", date: s.nudge.date, row: "dn", fresh: true });
  if (s.nudge && s.next) points.push({ key: "next", x: s.next.x, glyph: { k: "nudge" }, label: "Next reminder", date: s.next.date, row: "up", align: "end", fresh: true, later: true });
  const segs: TlSeg[] = [{ key: "solid", from: s.solid.from, to: s.solid.to, kind: "solid", stage: st }];
  if (s.hatch) segs.push({ key: "hatch", from: s.hatch.from, to: s.hatch.to, kind: "hatch", stage: st });
  if (s.nudge && s.dashed) segs.push({ key: "dashed", from: s.dashed.from, to: s.dashed.to, kind: "dash", stage: st });
  return <DeskTimeline updKey={picked ? ymd(picked) : ""} shape={{
    title: `${first}’s ${picked ? "updated timeline" : "timeline"}`, points, segs,
    today: s.today && !s.nudge ? { x: s.today.x } : null,
    note: s.hatch ? { x: (s.hatch.from + s.hatch.to) / 2, text: <>No reply for {s.hatch.ago}</> } : null,
  }} />;
};

/**
 * v2 Phase 3 — THE CALENDAR FOR "ANOTHER DAY": a popover anchored above the answers row, right-aligned to it (320px, the
 * app's popover surface), so it never pushes the layout. The month grid is the shared primitive (components/shared/
 * MonthGrid): the arrows stop at the month the query was sent and at this month; days after today and before the send
 * are not open. A pick closes it and sets the answer; a click outside, or Esc, closes it and changes nothing — Esc is the
 * popover's own layer (ESC_LEVEL.page), so it never reaches the page's "Where to start" Esc while the popover is open.
 */
export const NudgeCalendar: React.FC<{ today: Date; min: Date; value: Date | null; onPick: (d: Date) => void; onClose: () => void;
  /** To-do journeys v1: every desk's "Another day" opens this popover, with its own words */
  label?: string; footnote?: string }> = ({ today, min, value, onPick, onClose, label = "The day the nudge went", footnote = "The day the nudge went. Later days aren’t open." }) => {
  const [month, setMonth] = useState(() => openingMonth(value, min, today));
  const ref = useRef<HTMLDivElement>(null);
  useEscapeLayer(true, onClose, ESC_LEVEL.page);
  /* wholly inside the column: anchored above the answers, but where its top would cross the column's top (measured in
     compact at 1280 and 1366: 20–24px over, onto the desk's navy bar) it comes down just enough to sit 8px inside it.
     Where it fits (1512, 1920) nothing moves. Re-read on each month (a six-week month is a row taller). */
  useLayoutEffect(() => {
    const el = ref.current;
    const col = el?.closest<HTMLElement>('[data-tws="qcol"]');
    if (!el || !col) return;
    el.style.bottom = "";
    const over = col.getBoundingClientRect().top + 8 - el.getBoundingClientRect().top;
    if (calendarShift(over) > 0) el.style.bottom = `calc(100% + 8px - ${calendarShift(over)}px)`;
  }, [month]);
  useEffect(() => {
    const away = (e: PointerEvent) => {
      const el = e.target as Element | null;
      if (!el || ref.current?.contains(el) || el.closest('[data-twn-when="other"]')) return;
      onClose();
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [onClose]);
  return (
    <div ref={ref} className="twn2-cal" role="dialog" aria-label={label} data-twn="calendar">
      <MonthGrid month={month} onMonth={setMonth} min={min} max={today} today={today} value={value} onPick={onPick}
        label={label} footnote={footnote} />
    </div>
  );
};

/**
 * COMPACT ON SHORT SCREENS (Nick, 28 Nov): the trigger is the questions column's HEIGHT, never the viewport. The desk's
 * natural height is read with the flag off; if the column's room (its height less its padding) is under it, the flag is
 * set. The flag is read and set in the same task, before paint, so the desk never shows a frame in the wrong mode. It is
 * re-read whenever the column or the desk changes size (a pick adds a line; a resize changes the room).
 * v1.2.2 — the desk's OWN size is watched too: the hawk used to arrive after the reading (480px without it, 508 with,
 * in 499px of room) and nothing asked again. The picture's place is now held by its shape (260 × 438), so the reading is
 * the laid-out desk's from the first one, and it does not change mode when the picture comes.
 */
/** the opening has settled: longer than the fold (200ms) and the list's unfold (340ms) */
const OPEN_SETTLE_MS = 600;
export function useCompact(ref: React.RefObject<HTMLDivElement | null>): void {
  useLayoutEffect(() => {
    const el = ref.current;
    const col = el?.closest<HTMLElement>(".tws-wq");
    if (!el || !col) return undefined;
    let busy = false, stay = false;
    const fit = () => {
      if (busy || stay) return;
      busy = true;
      const cs = getComputedStyle(col);
      const room = col.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      el.removeAttribute("data-compact");
      const natural = el.offsetHeight;
      if (needsCompact(natural, room)) el.setAttribute("data-compact", "");
      busy = false;
    };
    fit();
    const ro = new ResizeObserver(() => fit());
    ro.observe(col);
    /* a frame later, so a change of mode never lands inside the observer's own delivery; it settles: the reading is the
       same whichever mode the desk is in, so the second reading changes nothing */
    let raf = 0;
    const own = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); });
    own.observe(el);
    /* To-do housekeeping v1 · Phase 1 (Nick) — ONCE THE DESK HAS OPENED COMPACT IT STAYS COMPACT for this task (the desk is
       a new one for each task). Held from the first answer, or once the opening has settled (the fold below 1459 is still
       growing the column until then), so a room it only passed through never decides it. */
    const hold = () => { if (el.hasAttribute("data-compact")) stay = true; };
    const settled = window.setTimeout(hold, OPEN_SETTLE_MS);
    const mo = new MutationObserver(() => { hold(); fit(); });
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    return () => { window.clearTimeout(settled); cancelAnimationFrame(raf); ro.disconnect(); own.disconnect(); mo.disconnect(); };
  }, [ref]);
}
