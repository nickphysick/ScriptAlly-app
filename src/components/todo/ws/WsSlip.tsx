/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do welcome v1 · Phase 3 (design-refs/todo-welcome-v1/, the mock's `.ti.cur`; ruling 8, Nick 5 Dec: "i quite liked
 * that effect. can it work?") — THE SLIP ACROSS THE GAP. With the list open as a column and a task open, the open row is
 * the workspace's white and runs to the list's edge (todoJourneys.css); the list and the workspace are now two panels
 * with 14px of page between them, and the list's rows scroll inside it, which clips anything past its edge. So the rest
 * of the slip is drawn here, on the workspace grid (`.tws-ws`, a containing block): from the row's end, across the gap,
 * over the workspace's 1px edge, at the row's height — only the part of the row that is in view, and nothing while the
 * row is out of view. It is read from the boxes on every move (the list's scroll, a resize, the list unfolding), never
 * stored. Keyed on the open task, so a new row's slip runs out again (350ms; none under reduced motion).
 */
import React, { useLayoutEffect, useRef } from "react";

export const WsSlip: React.FC<{ openKey: string }> = ({ openKey }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current, ws = el?.parentElement;
    if (!el || !ws) return undefined;
    const tray = () => ws.querySelector<HTMLElement>(':scope > [data-tws="tray"]:not([data-twr]):not([data-slim]):not([data-tj="list-over"])');
    const place = () => {
      const t = tray(), desk = ws.querySelector<HTMLElement>(':scope > [data-tws="desk-col"]');
      const list = t?.querySelector<HTMLElement>('[data-tws="list"]');
      const row = list?.querySelector<HTMLElement>('.tws-ti[aria-current="true"]');
      if (!t || !desk || !list || !row) { el.hidden = true; return; }
      const w = ws.getBoundingClientRect(), d = desk.getBoundingClientRect(), r = row.getBoundingClientRect(), l = list.getBoundingClientRect();
      const top = Math.max(r.top, l.top), bottom = Math.min(r.bottom, l.bottom);
      if (bottom - top < 1 || d.left - r.right < 0.5) { el.hidden = true; return; }
      el.hidden = false;
      el.style.top = `${top - w.top}px`;
      el.style.height = `${bottom - top}px`;
      el.style.left = `${r.right - w.left}px`;
      el.style.width = `${d.left - r.right + 1}px`;
    };
    place();
    /* the list unfolding (the grid's 340ms) and the row's own run-out move it: follow every frame for a moment */
    let raf = 0, until = 0;
    const follow = () => { until = performance.now() + 700; if (!raf) raf = requestAnimationFrame(function tick(now) { place(); raf = now < until ? requestAnimationFrame(tick) : 0; }); };
    follow();
    const list = tray()?.querySelector<HTMLElement>('[data-tws="list"]');
    list?.addEventListener("scroll", place, { passive: true });
    ws.addEventListener("transitionrun", follow);
    const ro = new ResizeObserver(place);
    ro.observe(ws);
    if (list) ro.observe(list);
    const row = list?.querySelector<HTMLElement>('.tws-ti[aria-current="true"]');
    if (row) ro.observe(row);
    window.addEventListener("resize", place);
    return () => { cancelAnimationFrame(raf); list?.removeEventListener("scroll", place); ws.removeEventListener("transitionrun", follow); ro.disconnect(); window.removeEventListener("resize", place); };
  }, [openKey]);
  return <span ref={ref} className="twm-slip" data-twm="slip" data-twm-open={openKey} aria-hidden="true" hidden />;
};
