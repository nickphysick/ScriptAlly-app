/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v7, Phase 4 — the workspace's size (replaces v6's deskFit entirely; design-refs/query-letters-v7 `fit()`).
 *
 * At 1100px wide and up the workspace (the list and the open letter) is one window tall, less 32px and less any sticky
 * app chrome above it, and never less than 640px. There is no "fit what is left under the header" case any more: the
 * page's own scroller scrolls the header away and brings the whole workspace into view.
 *
 * On "Results" the table body shows at least four full rows whenever the letter has four or more queries: if the rule
 * above would leave it shorter, the workspace grows by the shortfall and the page scrolls.
 *
 * Query letters v7.1: only on "Results". On "The letter" the workspace is its natural height (the card as tall as its
 * content and never shorter than the list; the list does not scroll inside itself), so the page asks for the size only
 * on that tab. `holdInPlace` keeps the navy band where it is on screen when the tab changes the card's height.
 *
 * ⚠️ MEASURED, never a constant: the scroller (the stage, `#app-stage-scroll`, on the Materials pages) and the slim bar's
 *    published height (`--wpg-stuck-h`) are read each time, and re-read when the scroller changes size or the fonts land.
 * ⚠️ NOTHING HERE TOUCHES THE SCROLLER'S OVERFLOW. Nothing on this route may set overflow hidden on the page's scroller.
 */
import React from "react";
import { scrollerOf } from "../../versions/v8/V8Parts";

export const SIZE_MIN_W = 1100;
export const SIZE_FLOOR = 640;
export const SIZE_LESS = 32;
export const MIN_ROWS = 4;

/**
 * The page's scroller: the workspace grid's `.wpg-scroll` where there is one, else the nearest ancestor that scrolls
 * (the stage, `#app-stage-scroll`, for the Materials pages; `.wpg-scroll` alone finds nothing there).
 */
export function portOf(el: Element): { port: HTMLElement | null; stuck: number } {
  const { sc, stuck } = scrollerOf(el);
  if (sc) return { port: sc, stuck };
  let p = el.parentElement;
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
  return { port: p, stuck };
}

/** The window height the scroller shows: its box, clipped to the window. */
export function visibleHeight(box: { top: number; bottom: number }, innerHeight: number): number {
  return Math.max(0, Math.min(box.bottom, innerHeight) - Math.max(box.top, 0));
}

/** The workspace's height by the rule (pure, so the rule itself is locked in a unit test); null below 1100 wide. */
export function workspaceHeight(m: { viewportW: number; portH: number; stuck: number }): number | null {
  if (m.viewportW < SIZE_MIN_W || m.portH <= 0) return null;
  return Math.round(Math.max(SIZE_FLOOR, m.portH - m.stuck - SIZE_LESS));
}

/**
 * How much taller the workspace must be so the table body shows `MIN_ROWS` full rows (0 when it already does, or when
 * there are fewer rows). `bodyH` is the body's height at the current workspace height `curH`; `baseH` is the rule's.
 */
export function rowsShortfall(m: { rows: number; rowH: number; pad: number; bodyH: number; curH: number; baseH: number }): number {
  if (m.rows < MIN_ROWS || m.rowH <= 0) return 0;
  const atBase = m.bodyH - (m.curH - m.baseH);
  return Math.max(0, Math.ceil(MIN_ROWS * m.rowH + m.pad - atBase));
}

/**
 * The workspace's height (null: not sized), kept up to date while `on`. `bodyRef` is the table body when Results is
 * showing (else null); `key` changes whenever what is showing changes (letter, tab), so the four-rows floor re-measures.
 */
export function useWorkspaceSize(
  dkRef: React.RefObject<HTMLDivElement | null>,
  bodyRef: React.RefObject<HTMLDivElement | null>,
  on: boolean,
  key: string,
): number | null {
  const [h, setH] = React.useState<number | null>(null);
  const hRef = React.useRef<number | null>(null);
  hRef.current = h;
  React.useLayoutEffect(() => {
    const dk = dkRef.current;
    if (!on || !dk) { setH(null); return; }
    const { port: sc } = portOf(dk);
    const measure = () => {
      const { port, stuck } = portOf(dk);
      if (!port) { setH(null); return; }
      const base = workspaceHeight({ viewportW: window.innerWidth, portH: visibleHeight(port.getBoundingClientRect(), window.innerHeight), stuck });
      if (base == null) { setH(null); return; }
      let next = base;
      const body = bodyRef.current;
      const cur = hRef.current;
      if (body && cur != null) {
        const rows = body.querySelectorAll('[data-ql6="qrow"]');
        const first = rows[0] as HTMLElement | undefined;
        const cs = getComputedStyle(body);
        const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
        next = base + rowsShortfall({ rows: rows.length, rowH: first ? first.getBoundingClientRect().height : 0, pad, bodyH: body.clientHeight, curH: cur, baseH: base });
      }
      setH((was) => (was === next ? was : next));
    };
    const ro = new ResizeObserver(measure);
    if (sc) ro.observe(sc);
    window.addEventListener("resize", measure);
    let live = true;
    void document.fonts?.ready.then(() => { if (live) measure(); });
    measure();
    /* once more after the sized layout has painted, so the four-rows floor reads the body at its new height */
    const raf = requestAnimationFrame(() => { if (live) measure(); });
    return () => { live = false; cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [dkRef, bodyRef, on, key, h]);
  return h;
}

/** When a letter is chosen: if the sized workspace is not wholly in view, bring its top up under the slim bar. */
export function revealWorkspace(dk: HTMLElement | null) {
  if (!dk) return;
  const { port, stuck } = portOf(dk);
  if (!port) return;
  const box = port.getBoundingClientRect();
  const r = dk.getBoundingClientRect();
  const bottom = Math.min(box.bottom, window.innerHeight);
  if (r.bottom > bottom + 2 || r.top < box.top + stuck) {
    const by = r.top - (box.top + stuck + 16);
    if (Math.abs(by) > 1) port.scrollBy({ top: by, behavior: "smooth" });
  }
}

/**
 * Keep an element where it is on screen while the layout under it changes (v7.1: switching tabs changes the card's
 * height, and the workspace is re-sized a frame or two later). Reads its top now, then for the next few frames scrolls
 * the page by however far it has moved. The page can only scroll as far as it is tall, so a page shorter than the window
 * still settles where the browser clamps it.
 */
export function holdInPlace(el: Element | null, frames = 12) {
  if (!el) return;
  const { port } = portOf(el);
  if (!port) return;
  const top0 = el.getBoundingClientRect().top;
  let n = 0;
  const step = () => {
    const by = el.getBoundingClientRect().top - top0;
    if (Math.abs(by) > 0.5) port.scrollTop += by;
    if (++n < frames) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
