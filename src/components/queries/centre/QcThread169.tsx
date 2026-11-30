/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169, Part A — what sits BEHIND the Tracking thread: the stage's mark (whole, with the day count, when there
 * is room; rising soft from the footer when the thread is full; gone when the newest message is the agent's) and the
 * dotted path from each message to the next. Both are measured off the rendered thread and re-read when it changes size.
 *
 * ⚠️ LAYOUT SIZES, NOT BOUNDING BOXES: the panel leans, so everything is offsetTop/Left/Width/Height (the mock's own sums).
 * ⚠️ BOTH ARE ABSOLUTE AND TAKE NO ROOM, so measuring them never moves the thread they measure.
 */
import React, { useLayoutEffect, useRef, useState } from "react";
import { StatusDot } from "../../StatusDot";

/** the mark is drawn whole only when the free space above the first message, less 30, is at least this */
export const WHOLE_FROM = 84;
interface Behind { mode: "whole" | "rise" | "gone"; size: number; left: number; top: number; d: string; w: number; h: number }
const NONE: Behind = { mode: "gone", size: 0, left: 0, top: 0, d: "", w: 0, h: 0 };

function read(th: HTMLElement): Behind {
  const kids = [...th.children].filter((e): e is HTMLElement => e instanceof HTMLElement && !e.classList.contains("k169-wm"));
  const ms = kids.filter((e) => e.classList.contains("qc152-m") && e.dataset.leaving === undefined);
  let d = "";
  for (let i = 0; i < ms.length - 1; i++) {
    const A = ms[i], B = ms[i + 1];
    const a = A.querySelector<HTMLElement>(":scope > .qc152-bx"), b = B.querySelector<HTMLElement>(":scope > .qc152-bx");
    if (!a || !b) continue;
    const ax = A.offsetLeft + a.offsetLeft + a.offsetWidth / 2, ay = A.offsetTop + A.offsetHeight - 2;
    const bx = B.offsetLeft + b.offsetLeft + b.offsetWidth / 2, by = B.offsetTop + 2, k = (by - ay) * 0.75;
    d += `M${ax.toFixed(1)} ${ay.toFixed(1)}C${ax.toFixed(1)} ${(ay + k).toFixed(1)} ${bx.toFixed(1)} ${(by - k).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  }
  const free = kids[0] ? kids[0].offsetTop : th.clientHeight;
  const out = { d, w: th.clientWidth, h: th.scrollHeight };
  if (free - 30 >= WHOLE_FROM) {
    const size = Math.round(Math.min(210, free - 30));
    return { ...out, mode: "whole", size, left: Math.round((th.clientWidth - size) / 2), top: Math.round((free - size) / 2) };
  }
  const last = kids[kids.length - 1];
  if (!last || !last.classList.contains("me")) return { ...out, mode: "gone", size: 170, left: 18, top: 0 };
  return { ...out, mode: "rise", size: 170, left: 18, top: Math.round(th.clientHeight - 92) };
}

export const Behind169: React.FC<{ status: string; day: string | null; arc: number | null; sig: string }> = ({ status, day, arc, sig }) => {
  const [b, setB] = useState<Behind>(NONE);
  /* the thread is this mark's parent: the card's own ref to it is not set yet when a child's layout effect first runs */
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const th = ref.current?.parentElement;
    if (!th) return undefined;
    const go = () => { const n = read(th); setB((o) => (JSON.stringify(o) === JSON.stringify(n) ? o : n)); };
    go();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(go) : null;
    ro?.observe(th);
    for (const e of [...th.children]) if (e instanceof HTMLElement && !e.classList.contains("k169-wm")) ro?.observe(e);
    let on = true;
    void document.fonts?.ready.then(() => { if (on) go(); });
    return () => { on = false; ro?.disconnect(); };
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const size = Math.max(12, b.size);
  return (
    <>
      <span ref={ref} className="k169-wm" data-k169="mark" data-mode={b.mode} aria-hidden="true" style={{ left: b.left, top: b.top, width: size, height: size }}>
        <StatusDot status={status} overrideSize={size} tone="inherit" decorative />
        {arc != null ? <svg className="k169-arc" data-k169="arc" viewBox="0 0 24 24" width={size} height={size}><circle cx="12" cy="12" r="10" transform="rotate(-90 12 12)" strokeDasharray={`${(arc * 62.83).toFixed(2)} 70`} /></svg> : null}
        {day ? <span className="k169-wd" data-k169="day" style={{ fontSize: Math.max(14, Math.round(size * 0.125)) }}>{day}</span> : null}
      </span>
      <svg className="k169-fp" data-k169="path" aria-hidden="true" width={b.w} height={b.h}>{b.d ? <path d={b.d} /> : null}</svg>
    </>
  );
};
