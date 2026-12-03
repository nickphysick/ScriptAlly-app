/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Preview cards v2 — THE CARD A JOURNEY ENDS ON, WHOLE AND AT AN ANGLE. A journey's last screens show the card the
 * writer has just made (the query card after Log a query, the contact card after Add an agent). The card is drawn at
 * its own width, turned a degree and a half, and — where `fit` is set — scaled so ALL of it sits in the space the screen has
 * left: never cut off by the footer, never scrolled to.
 *
 * ⚠️ THE SCALE HAS A FLOOR (0.78): below it a card is too small to read. Before the floor is reached the screen gives
 *    up its illustration and its repeated headline instead (`data-pvt-tight` on the `[data-pvt-space]` ancestor, which that screen's sheet reads),
 *    and only a window too short for even that scrolls.
 * ⚠️ TIGHT IS SET, NEVER UNSET, while the screen is up: taking it back when the room returns would put the
 *    illustration back, take the room away again, and flicker.
 * ⚠️ STILL TOO TALL (After testing fixes v3.1, Nick 3 Dec): when even the tight screen leaves less than the floor needs,
 *    the box says so — `data-pvt-over` on the space and `PvtOver` to the card inside — and a card that can be shorter
 *    (the card journeys' Send: the thread's own fold, the latest two steps) is. Set, never unset, like tight.
 * ⚠️ MEASURED, NOT DECLARED: the card's size is its rendered box (a ResizeObserver), so a card whose content grows
 *    (a long agency name wrapping, a fourth material) is still fitted.
 */
import React, { createContext, useLayoutEffect, useRef, useState } from "react";
import "./previewTilt.css";

export const PVT_FLOOR = 0.78;
/** After testing fixes v3.2 (Nick 3 Dec) — the one screen allowed lower: the card journeys' Send, done (its thread already
 *  folded to the latest two). Every other screen stays at PVT_FLOOR. */
export const PVT_FLOOR_SEND_DONE = 0.75;
/** the turn, in degrees (clockwise: the way the slide-out card sits) */
export const PVT_TURN = 1.5;
/** true inside a fitted box whose screen is tight and still too short for the card at the floor */
export const PvtOver = createContext(false);

/** the scale that fits a card of `h` into `room`, held between the floor and its true size */
export const fitScale = (h: number, room: number, floor: number = PVT_FLOOR): number => (h > 0 ? Math.max(floor, Math.min(1, room / h)) : 1);

export const PreviewTilt: React.FC<{
  /** scale the card to the room the screen has left (a screen that does not scroll); without it the card is its true size */
  fit?: boolean;
  /** what hangs on the card's bottom right corner (the Logged / Added stamp) */
  stamp?: React.ReactNode;
  /** re-measure when this changes */
  k?: unknown;
  data?: Record<string, string>;
  /** this screen's floor, where it differs from PVT_FLOOR (v3.2: cjSend done only). TIGHT still trips at PVT_FLOOR, so the
   *  screen gives up its illustration and line exactly as before; only "over" and the scale's clamp read this one. */
  floor?: number;
  children: React.ReactNode;
}> = ({ fit = false, stamp, k, data, floor = PVT_FLOOR, children }) => {
  const box = useRef<HTMLDivElement>(null);
  const inn = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<{ w: number; h: number; sc: number } | null>(null);
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const el = inn.current, bx = box.current;
    if (!el || !bx) return undefined;
    const space = fit ? bx.closest<HTMLElement>("[data-pvt-space]") : null;
    const measure = () => {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) return;
      let sc = 1;
      if (space) {
        /* the room: the screen's height, less everything in it that is not this box (its children's own extent, so a
           screen with space to spare lets the card grow back to its true size) */
        const top = space.getBoundingClientRect().top - space.scrollTop;
        let used = 0;
        for (const c of Array.from(space.children)) {
          const r = c.getBoundingClientRect();
          used = Math.max(used, r.bottom - top + (parseFloat(getComputedStyle(c).marginBottom) || 0));
        }
        /* the box's own bottom margin (the stamp's hang) collapses through a wrapper with no padding or border
           (`.laq-slipw`), so the wrapper's box does not include it: count it from the box itself */
        used = Math.max(used, bx.getBoundingClientRect().bottom - top + (parseFloat(getComputedStyle(bx).marginBottom) || 0));
        used += parseFloat(getComputedStyle(space).paddingBottom) || 0;
        const room = space.clientHeight - (used - bx.offsetHeight);
        if (room < h * PVT_FLOOR && !space.hasAttribute("data-pvt-tight")) { space.setAttribute("data-pvt-tight", ""); requestAnimationFrame(measure); return; }
        if (room < h * floor - 0.5 && !space.hasAttribute("data-pvt-over")) { space.setAttribute("data-pvt-over", ""); setOver(true); }
        sc = fitScale(h, room, floor);
      }
      /* never wider than the column */
      /* never wider than the column (its content box), with room for the turn's corners */
      const par = bx.parentElement;
      const pcs = par ? getComputedStyle(par) : null;
      const col = par && pcs ? par.clientWidth - (parseFloat(pcs.paddingLeft) || 0) - (parseFloat(pcs.paddingRight) || 0) : w;
      sc = Math.min(sc, (col - 20) / w);
      setM((o) => (o && o.w === w && o.h === h && Math.abs(o.sc - sc) < 0.004 ? o : { w, h, sc }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (space) ro.observe(space);
    /* the screen's own entrance (a rise) moves its parts while they are measured: once more when it has settled */
    const t = window.setTimeout(measure, 1200);
    return () => { ro.disconnect(); window.clearTimeout(t); };
  }, [k, fit, floor]); // eslint-disable-line react-hooks/exhaustive-deps
  const sc = m?.sc ?? 1;
  return (
    <div ref={box} className={`pvt${stamp ? " has-stamp" : ""}`} data-pvt="box" data-scale={sc.toFixed(3)} data-floor={floor.toFixed(2)} {...data}
      style={m ? { width: Math.round(m.w * sc), height: Math.round(m.h * sc) } : undefined}>
      <div ref={inn} className="pvt-in" data-pvt="card" style={{ transform: `rotate(${PVT_TURN}deg) scale(${sc})` }}><PvtOver.Provider value={over}>{children}</PvtOver.Provider></div>
      {stamp}
    </div>
  );
};
