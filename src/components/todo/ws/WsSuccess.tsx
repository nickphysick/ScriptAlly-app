/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1.1 · Phase 3 (design-refs/todo-journeys-v1-1/ screens 04–06, 08–10) — THE SUCCESS SCREEN, in place of
 * v1's corner card on every To-do desk (saying yes to an offer keeps the full-screen Signed moment). It takes the desk
 * below the navy bar — the questions column and the card column together; the list stays usable — on the colour of the
 * stage the query has just moved to, washing out from Log it. The Courier, the rust stamp and its day, one line in the
 * typewriter face, one serif line, "Next: …" and Undo. A rust line drains along its foot over 4.5 seconds, then the
 * desk moves on; hovering or focusing anything in it pauses the drain; Esc (the page's escape stack) dismisses it.
 * ⚠️ THE TIMER IS THE CLOCK, NOT THE ANIMATION (as the corner card's was): reduced motion stills the line and the wash,
 * and the screen still leaves at 4.5 seconds. A pause keeps what is left.
 */
import React, { useEffect, useRef, useState } from "react";
import { DASH_ART, artUrl } from "../../../lib/dashArt";
import { MON } from "../../../lib/queryActions/dates";

/** how long the screen stays before the desk moves on by itself */
export const SUCCESS_MS = 4500;
const ARROW = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;

export interface SuccessWords { stamp: string; on: Date | null; line: string; sub: string }
export interface SuccessProps extends SuccessWords {
  /** the ground: the new stage's colour (lib/stageColours), or the neutral paper */
  ground: string;
  /** where the wash starts, as a percentage of the screen (the Log it button's centre) */
  origin: { x: number; y: number };
  nextLabel: string;
  onNext: () => void;
  onUndo: () => void;
}

export const WsSuccess: React.FC<SuccessProps> = ({ stamp, on, line, sub, ground, origin, nextLabel, onNext, onUndo }) => {
  const ref = useRef<HTMLDivElement>(null);
  const goRef = useRef(onNext);
  goRef.current = onNext;
  const left = useRef(SUCCESS_MS);
  const started = useRef(0);
  const timer = useRef<number | null>(null);
  const run = () => {
    if (timer.current != null) return;
    started.current = Date.now();
    timer.current = window.setTimeout(() => { timer.current = null; goRef.current(); }, left.current);
  };
  const pause = () => {
    if (timer.current == null) return;
    window.clearTimeout(timer.current); timer.current = null;
    left.current = Math.max(0, left.current - (Date.now() - started.current));
  };
  useEffect(() => { run(); return () => { if (timer.current != null) window.clearTimeout(timer.current); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const hover = useRef(false), focus = useRef(false);
  const sync = () => { const el = ref.current; if (el) el.toggleAttribute("data-paused", hover.current || focus.current); if (hover.current || focus.current) pause(); else run(); };
  /* which mount this is (a lock reads it: a remount would restart the clock) */
  const [mount] = useState(() => Math.random().toString(36).slice(2, 8));
  const art = DASH_ART.courier;
  const day = on ?? new Date();
  return (
    <div ref={ref} className="tjw" data-tj="success" data-tj-mount={mount} role="status" aria-live="polite"
      style={{ background: ground, "--tjw-ox": `${origin.x}%`, "--tjw-oy": `${origin.y}%` } as React.CSSProperties}
      /* ⚠️ IT APPEARS UNDER A POINTER ALREADY THERE (on Log it), behind a wash that starts as a clip of zero, so no
         pointerenter comes (measured: data-paused stayed unset after a hover). Any pointer over or moving in it pauses
         it, and `:hover` is read once the wash has ended. */
      onPointerOver={() => { if (!hover.current) { hover.current = true; sync(); } }} onPointerMove={() => { if (!hover.current) { hover.current = true; sync(); } }}
      onPointerLeave={() => { hover.current = false; sync(); }}
      onAnimationEnd={(e) => { if (e.target === e.currentTarget && ref.current?.matches(":hover") && !hover.current) { hover.current = true; sync(); } }}
      onFocus={() => { focus.current = true; sync(); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) { focus.current = false; sync(); } }}>
      <div className="tjw-in">
        <span className="tjw-ill" aria-hidden="true"><img src={artUrl(art)} alt="" width={art.width} height={art.height} /></span>
        <div className="tjw-tx">
          <span className="tjw-stamp" data-tj="success-stamp">{stamp}<small>{day.getDate()} {MON[day.getMonth()]} {day.getFullYear()}</small></span>
          <h2 className="tjw-h tjw-h2" data-tj="success-line">{line}</h2>
          <p data-tj="success-sub">{sub}</p>
          <div className="tjw-acts">
            <button type="button" className="tws-go" data-tj="success-next" onClick={onNext}>{nextLabel} {ARROW}</button>
            <button type="button" className="tjw-lk" data-tj="success-undo" onClick={onUndo}>Undo</button>
          </div>
        </div>
      </div>
      <i className="tjw-drain" data-tj="success-drain" aria-hidden="true" style={{ animationDuration: `${SUCCESS_MS}ms` }} />
    </div>
  );
};
