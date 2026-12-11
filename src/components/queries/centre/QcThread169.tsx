/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169.1, Part A — what sits BEHIND the Tracking thread: the dotted path from each message to the next (thread
 * v1: with each "N days later" placed on its middle), and, on
 * a query with nothing after it, the countdown (a dotted track, a navy arc for the share of the reply window that has
 * passed, "Reply expected" over the date). Both are measured off the rendered thread and re-read when it changes size.
 * (v169's stage mark behind the thread is gone.)
 *
 * ⚠️ LAYOUT SIZES, NOT BOUNDING BOXES: the panel leans, so everything is offsetTop/Left/Width/Height (the mock's own sums).
 * ⚠️ BOTH ARE ABSOLUTE AND TAKE NO ROOM, so measuring them never moves the thread they measure.
 * ⚠️ THE COUNTDOWN IS NEVER CUT OFF: it is the smaller of 176 and the free space less 40, and under 96 it is not drawn.
 */
import React, { useLayoutEffect, useRef, useState } from "react";
import { mut168 } from "./QcEdit168";

export const CDN_MAX = 176, CDN_MIN = 96, CDN_AIR = 40;
interface Behind { free: number; tw: number; d: string; w: number; h: number }
const NONE: Behind = { free: 0, tw: 0, d: "", w: 0, h: 0 };

function read(th: HTMLElement): Behind {
  const kids = [...th.children].filter((e): e is HTMLElement => e instanceof HTMLElement && e.dataset.k169 !== "countdown");
  const ms = kids.filter((e) => e.classList.contains("qc152-m") && e.dataset.leaving === undefined);
  let d = "";
  for (let i = 0; i < ms.length - 1; i++) {
    const A = ms[i], B = ms[i + 1];
    const a = A.querySelector<HTMLElement>(":scope > .qc152-bx"), b = B.querySelector<HTMLElement>(":scope > .qc152-bx");
    if (!a || !b) continue;
    const ax = A.offsetLeft + a.offsetLeft + a.offsetWidth / 2, ay = A.offsetTop + A.offsetHeight - 2;
    const bx = B.offsetLeft + b.offsetLeft + b.offsetWidth / 2, by = B.offsetTop + 2, k = (by - ay) * 0.75;
    /* Query card thread v1 — "3 days later" sits on this stretch of the path, at its middle (the curve's midpoint is
       halfway across); it is absolute in its own row, so placing it moves nothing */
    for (let j = kids.indexOf(A) + 1; j < kids.indexOf(B); j++) {
      const w = kids[j];
      if (!w.classList.contains("qc1522-lt")) continue;
      const v = `${((ax + bx) / 2 - w.offsetLeft).toFixed(1)}px`;
      if (w.style.getPropertyValue("--k169-gx") !== v) w.style.setProperty("--k169-gx", v);
    }
    d += `M${ax.toFixed(1)} ${ay.toFixed(1)}C${ax.toFixed(1)} ${(ay + k).toFixed(1)} ${bx.toFixed(1)} ${(by - k).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  }
  return { d, w: th.clientWidth, h: th.scrollHeight, tw: th.clientWidth, free: kids[0] ? kids[0].offsetTop : th.clientHeight };
}

export interface Countdown169 { share: number; date: string }
export const Behind169: React.FC<{ countdown: Countdown169 | null; sig: string }> = ({ countdown, sig }) => {
  const [b, setB] = useState<Behind>(NONE);
  /* the thread is the path's parent: the card's own ref to it is not set yet when a child's layout effect first runs */
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const th = ref.current?.parentElement;
    if (!th) return undefined;
    const go = () => { const n = read(th); setB((o) => (JSON.stringify(o) === JSON.stringify(n) ? o : n)); };
    go();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(go) : null;
    ro?.observe(th);
    for (const e of [...th.children]) if (e instanceof HTMLElement && e.dataset.k169 !== "countdown") ro?.observe(e);
    let on = true;
    void document.fonts?.ready.then(() => { if (on) go(); });
    return () => { on = false; ro?.disconnect(); };
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const size = Math.round(Math.min(CDN_MAX, b.free - CDN_AIR));
  return (
    <>
      <svg ref={ref} className="k169-fp" data-k169="path" aria-hidden="true" width={b.w} height={b.h}>{b.d ? <path d={b.d} /> : null}</svg>
      {countdown && (size >= CDN_MIN || (size > 0 && mut168("169A2"))) ? (
        <span className={`k169-cdn${size < 130 ? " sm" : ""}`} data-k169="countdown" style={{ width: size, height: size, left: Math.round((b.tw - size) / 2), top: Math.round((b.free - size) / 2) }}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle className="tr" cx="50" cy="50" r="46" />
            <circle className="ac" cx="50" cy="50" r="46" pathLength={100} strokeDasharray={`${(countdown.share * 100).toFixed(1)} 100`} transform="rotate(-90 50 50)" />
          </svg>
          <span className="ct"><i>Reply expected</i><b>{countdown.date}</b></span>
        </span>
      ) : null}
    </>
  );
};
