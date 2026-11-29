/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard "With you" + "Expected back" v1 (ref design-refs/dashboard-with-you-expected-back-v4.html, Info icon
 * "Footnote") — the small "i" at the start of Expected back's footnote, and the popover it opens.
 *
 * ⚠️ OPENS on hover, focus or click; a click PINS it (a second click unpins); Escape (the one Escape stack, at the page's
 *    level) and a click anywhere else close it. ⚠️ THE POPOVER IS ON THE PAGE, NOT IN THE CARD: portalled to <body>,
 *    `position: fixed`, placed from the button's box and kept 8px inside the window, so the card's `overflow: hidden`
 *    can never clip it. Below the button when it fits, else above.
 * ⚠️ THE WORDS SAY WHAT THE CODE DOES: logging a nudge does not give a query a new reply-by date (saveNudgeSent writes
 *    lastNudgeSentDate and closePlan; expectedFor never reads either), so the popover does not say it comes back.
 */
import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { EB_INFO_HEAD, EB_INFO_LABEL, EB_INFO_TEXT } from "../../../lib/comingUp";

/** the popover's width, and its distance from the window's edges */
export const EB_POP_W = 290, EB_POP_EDGE = 8;

export const EbInfo: React.FC = () => {
  /* every workspace page stays mounted: the popover's id is per instance, never hard-coded */
  const id = `eb-info-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [at, setAt] = useState<{ left: number; top: number; side: "below" | "above"; ax: number } | null>(null);
  const close = useCallback(() => { setPinned(false); setOpen(false); }, []);
  useEscapeLayer(open, close, ESC_LEVEL.page);

  /* placed from the button, then kept inside the window once its own height is known */
  const place = useCallback(() => {
    const b = btn.current?.getBoundingClientRect(), p = pop.current;
    if (!b || !p) return;
    const w = Math.min(EB_POP_W, window.innerWidth - EB_POP_EDGE * 2), h = p.offsetHeight;
    const left = Math.max(EB_POP_EDGE, Math.min(window.innerWidth - EB_POP_EDGE - w, b.left - 14));
    const below = b.bottom + 10, above = b.top - 10 - h;
    const side = below + h <= window.innerHeight - EB_POP_EDGE || above < EB_POP_EDGE ? "below" : "above";
    const top = side === "below" ? Math.max(EB_POP_EDGE, Math.min(below, window.innerHeight - EB_POP_EDGE - h)) : above;
    /* the arrow points at the button's centre, wherever the popover was pushed to */
    const ax = Math.max(12, Math.min(w - 12, b.left + b.width / 2 - left));
    setAt((o) => (o && o.left === left && o.top === top && o.side === side && o.ax === ax ? o : { left, top, side, ax }));
  }, []);
  useLayoutEffect(() => { if (open) place(); else setAt(null); }, [open, place]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (btn.current?.contains(t) || pop.current?.contains(t)) return;
      close();
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", away, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); document.removeEventListener("pointerdown", away, true); };
  }, [open, place, close]);

  return (
    <>
      <button ref={btn} type="button" className="eb-ib" data-eb="info" aria-label={EB_INFO_LABEL} aria-expanded={open} aria-describedby={id}
        onPointerEnter={() => { if (!pinned) setOpen(true); }}
        onPointerLeave={() => { if (!pinned) setOpen(false); }}
        onFocus={() => setOpen(true)}
        onBlur={() => { if (!pinned) setOpen(false); }}
        onClick={() => { const p = !pinned; setPinned(p); setOpen(p); }}>i</button>
      {typeof document !== "undefined" ? createPortal(
        <div ref={pop} id={id} role="tooltip" className={`eb-pop${open && at ? " on" : ""}`} data-eb="pop" data-open={open ? 1 : 0} data-pinned={pinned ? 1 : 0} data-side={at?.side}
          style={at ? ({ left: `${at.left}px`, top: `${at.top}px`, ["--eb-ax" as string]: `${at.ax}px` } as React.CSSProperties) : undefined}>
          <b>{EB_INFO_HEAD}</b> {EB_INFO_TEXT}
        </div>, document.body) : null}
    </>
  );
};
