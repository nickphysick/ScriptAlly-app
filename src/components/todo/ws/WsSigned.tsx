/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1 · Phase 5 (design-refs/todo-journeys-v1/ screen 12) — SAYING YES TO AN OFFER IS FULL SCREEN, the one
 * exception to the corner card. Navy, covering the page below the top bar, washing out from the footer's button (~500ms):
 * an illustration slot (the app's placeholder treatment; no art exists for it), the stamp "Signed" with the date,
 * "You're signing with {First}.", "Congratulations, {name}.", then what happens to the other queries. "Back to my list"
 * (filled, white on navy) and Undo. Esc does what "Back to my list" does; focus stays inside while it shows.
 * Reduced motion: a fade, no wash.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { IlloSlot } from "../../queries/IlloSlot";
import { MON } from "../../../lib/queryActions/dates";

const ARROW = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;

export const WsSigned: React.FC<{ first: string; on: Date; userFirst: string; others: string; onBack: () => void; onUndo: () => void }> = ({ first, on, userFirst, others, onBack, onUndo }) => {
  const ref = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  /* below the top bar: the page's own box (the To-do page's root), read as it opens and on resize */
  const [box, setBox] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const read = () => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="root"]')].find((e) => e.getBoundingClientRect().height > 0);
      const r = root?.getBoundingClientRect();
      if (r) setBox({ top: r.top, left: r.left, width: r.width, height: Math.max(0, window.innerHeight - r.top) });
    };
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  useEffect(() => { backRef.current?.focus(); }, []);
  useEscapeLayer(true, onBack, ESC_LEVEL.page);
  /* focus stays inside: Tab and Shift+Tab cycle through its own buttons */
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const els = [...(ref.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    if (!els.length) return;
    const i = els.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    els[(i + (e.shiftKey ? -1 : 1) + els.length) % els.length].focus();
  };
  return (
    <div ref={ref} className="tjf" data-tj="signed" role="dialog" aria-modal="true" aria-labelledby="tjf-h" onKeyDown={trap}
      style={box ? { top: box.top, left: box.left, width: box.width, height: box.height } : undefined}>
      <div className="tjf-in">
        <IlloSlot name="celebration · signed" width={340} height={360} className="tjf-ill" />
        <div className="tjf-tx">
          <span className="tjf-stamp" data-tj="signed-stamp">Signed<small>{on.getDate()} {MON[on.getMonth()]} {on.getFullYear()}</small></span>
          <h2 id="tjf-h" className="tjf-h tjf-h2">You’re signing with {first}.</h2>
          <p>{userFirst ? `Congratulations, ${userFirst}.` : "Congratulations."}</p>
          {others ? <p className="tjf-o" data-tj="signed-others">{others}</p> : null}
          <div className="tjf-acts">
            <button ref={backRef} type="button" className="tjf-go" data-tj="signed-back" onClick={onBack}>Back to my list {ARROW}</button>
            <button type="button" className="tjf-lk" data-tj="signed-undo" onClick={onUndo}>Undo</button>
          </div>
        </div>
      </div>
    </div>
  );
};
