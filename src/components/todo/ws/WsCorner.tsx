/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do start v2 · Phase 3 (design-refs/todo-start-v2/, screens/04) — THE CORNER CARD WHEN A NUDGE IS LOGGED. On the
 * nudge desk only (other task types keep "stamp, then on"). It rises bottom right of the desk: the Courier (the
 * Dashboard's own art, lib/dashArt), "Nudge logged", "{First}'s next reminder is {day month}.", then "Next: {First}" (or
 * "Where to start" on the last nudge) and "Undo". A rust line drains along its foot over 7 seconds, then the desk moves
 * on by itself. Hovering or focusing the card pauses it; Esc (the page's escape stack) dismisses it and stays.
 * ⚠️ THE TIMER IS THE CLOCK, NOT THE ANIMATION: under reduced motion the line does not move and the card still leaves at
 * 7 seconds. The timer keeps what is left when paused, so a pause never restarts it.
 */
import React, { useEffect, useRef } from "react";
import { DASH_ART, artUrl } from "../../../lib/dashArt";

/** how long the card stays before the desk moves on by itself */
export const CORNER_MS = 7000;

export interface CornerProps {
  first: string;
  /** "28 Dec" */
  next: string;
  /** the next nudge's agent's first name, or null on the last nudge (the link reads "Where to start") */
  nextFirst: string | null;
  onNext: () => void;
  onUndo: () => void;
}

export const WsCorner: React.FC<CornerProps> = ({ first, next, nextFirst, onNext, onUndo }) => {
  const ref = useRef<HTMLDivElement>(null);
  const goRef = useRef(onNext);
  goRef.current = onNext;
  /* the clock: what is left, and the timer running it (none while paused) */
  const left = useRef(CORNER_MS);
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
  /* paused while the pointer is over it or focus is inside it; it runs again only when neither holds */
  const hover = useRef(false), focus = useRef(false);
  const sync = () => { const el = ref.current; if (el) el.toggleAttribute("data-paused", hover.current || focus.current); if (hover.current || focus.current) pause(); else run(); };
  const art = DASH_ART.courier;
  return (
    <div ref={ref} className="twc-card" data-twc="corner" role="status" aria-live="polite"
      onPointerEnter={() => { hover.current = true; sync(); }} onPointerLeave={() => { hover.current = false; sync(); }}
      onFocus={() => { focus.current = true; sync(); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) { focus.current = false; sync(); } }}>
      <span className="twc-ill" aria-hidden="true"><img src={artUrl(art)} alt="" width={art.width} height={art.height} /></span>
      <div className="twc-tx">
        <h3 className="twc-h">Nudge logged</h3>
        <p data-twc="next-date">{first}’s next reminder is {next}.</p>
        <div className="twc-acts">
          <button type="button" className="twc-lk" data-twc="next" onClick={onNext}>{nextFirst ? `Next: ${nextFirst}` : "Where to start"}</button>
          <button type="button" className="twc-lk twc-undo" data-twc="undo" onClick={onUndo}>Undo</button>
        </div>
      </div>
      <i className="twc-drain" data-twc="drain" aria-hidden="true" style={{ animationDuration: `${CORNER_MS}ms` }} />
    </div>
  );
};
