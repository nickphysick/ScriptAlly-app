/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169.1, Part A — what sits BEHIND the Tracking thread: the dotted path from each message to the next (thread
 * v1: with each "N days later" placed on its middle), measured off the rendered thread and re-read when it changes size.
 * (v169's stage mark behind the thread is gone; Thread lifecycle v2 L10: so is the countdown — the reply date is drawn once,
 * in the footer.)
 * Thread lifecycle v2 (L3): the stretch INTO the live step is its own path, 2px in that step's colour (`--lp` on its bubble),
 * and its "N days later" is ink (`data-k169-hot`); every other stretch, and the one into a pass, stays grey.
 *
 * ⚠️ LAYOUT SIZES, NOT BOUNDING BOXES: the panel leans, so everything is offsetTop/Left/Width/Height (the mock's own sums).
 * ⚠️ IT IS ABSOLUTE AND TAKES NO ROOM, so measuring it never moves the thread it measures.
 */
import React, { useLayoutEffect, useRef, useState } from "react";

interface Behind { d: string; hot: string; hc: string; w: number; h: number }
const NONE: Behind = { d: "", hot: "", hc: "", w: 0, h: 0 };

function read(th: HTMLElement): Behind {
  const kids = [...th.children].filter((e): e is HTMLElement => e instanceof HTMLElement);
  const ms = kids.filter((e) => e.classList.contains("qc152-m") && e.dataset.leaving === undefined);
  let d = "", hot = "", hc = "";
  for (let i = 0; i < ms.length - 1; i++) {
    const A = ms[i], B = ms[i + 1];
    const a = A.querySelector<HTMLElement>(":scope > .qc152-bx"), b = B.querySelector<HTMLElement>(":scope > .qc152-bx");
    if (!a || !b) continue;
    const ax = A.offsetLeft + a.offsetLeft + a.offsetWidth / 2, ay = A.offsetTop + A.offsetHeight - 2;
    const bx = B.offsetLeft + b.offsetLeft + b.offsetWidth / 2, by = B.offsetTop + 2, k = (by - ay) * 0.75;
    /* the live step's colour, when it has one (a pass has none: its path stays grey) */
    const into = B.classList.contains("k169-live") ? getComputedStyle(b).getPropertyValue("--lp").trim() : "";
    /* Query card thread v1 — "3 days later" sits on this stretch of the path, at its middle (the curve's midpoint is
       halfway across); it is absolute in its own row, so placing it moves nothing */
    for (let j = kids.indexOf(A) + 1; j < kids.indexOf(B); j++) {
      const w = kids[j];
      if (!w.classList.contains("qc1522-lt")) continue;
      const v = `${((ax + bx) / 2 - w.offsetLeft).toFixed(1)}px`;
      if (w.style.getPropertyValue("--k169-gx") !== v) w.style.setProperty("--k169-gx", v);
      if (into) w.dataset.k169Hot = ""; else delete w.dataset.k169Hot;
    }
    const seg = `M${ax.toFixed(1)} ${ay.toFixed(1)}C${ax.toFixed(1)} ${(ay + k).toFixed(1)} ${bx.toFixed(1)} ${(by - k).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
    if (into) { hot += seg; hc = into; } else d += seg;
  }
  return { d, hot, hc, w: th.clientWidth, h: th.scrollHeight };
}

export const Behind169: React.FC<{ sig: string }> = ({ sig }) => {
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
    for (const e of [...th.children]) if (e instanceof HTMLElement) ro?.observe(e);
    /* L9 — the live look eases over half a second: read the path again once it has settled */
    const te = (e: TransitionEvent) => { if (e.propertyName === "padding-top" || e.propertyName === "rotate") go(); };
    th.addEventListener("transitionend", te);
    let on = true;
    void document.fonts?.ready.then(() => { if (on) go(); });
    return () => { on = false; ro?.disconnect(); th.removeEventListener("transitionend", te); };
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <svg ref={ref} className="k169-fp" data-k169="path" aria-hidden="true" width={b.w} height={b.h}>
      {b.d ? <path d={b.d} /> : null}
      {b.hot ? <path className="hot" data-k169="path-hot" d={b.hot} style={{ stroke: b.hc }} /> : null}
    </svg>
  );
};
