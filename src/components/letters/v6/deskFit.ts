/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v6, Phase 4 — the workspace fitted to the screen (design-refs/query-letters-v6: `fit()` and `reveal()`).
 *
 * At 1100px and up the workspace is one fixed height and the list, the desk's left column and the table body each scroll
 * on their own. The height is the room from the workspace's top (with the page scrolled to the top) to the bottom of the
 * page's scroller, less 20px — if that is at least 460px. Otherwise it is the scroller's height less the slim bar
 * (`--wpg-stuck-h`) less 32px, and never under 440px.
 *
 * ⚠️ MEASURED, never a constant: the scroller (`.wpg-scroll`) and the slim bar's published height are read each time, and
 *    re-read whenever the scroller or the page header changes size, the fonts land, or the page comes back into view.
 */
import React from "react";
import { scrollerOf } from "../../versions/v8/V8Parts";

export const FIT_MIN_W = 1100;
export const FIT_ROOM = 460;
export const FIT_FLOOR = 440;
export const FIT_GAP = 20;
export const FIT_LESS = 32;

/**
 * The page's scroller: the workspace grid's `.wpg-scroll` where there is one, else the nearest ancestor that scrolls
 * (the stage, `#app-stage-scroll`, for the Materials pages). ⚠️ `.wpg-scroll` alone found nothing here, and the
 * workspace was never fitted (QL6-3's first run, 6 Dec).
 */
export function portOf(el: Element): { port: HTMLElement | null; stuck: number } {
  const { sc, stuck } = scrollerOf(el);
  if (sc) return { port: sc, stuck };
  let p = el.parentElement;
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
  return { port: p, stuck };
}

/** The fitted height, from the measured parts (pure, so the rule itself is locked in a unit test). */
export function fitHeight(m: { viewportW: number; portH: number; topInPort: number; stuck: number }): number | null {
  if (m.viewportW < FIT_MIN_W || m.portH <= 0) return null;
  const room = m.portH - m.topInPort - FIT_GAP;
  return Math.round(room >= FIT_ROOM ? room : Math.max(FIT_FLOOR, m.portH - m.stuck - FIT_LESS));
}

/** The workspace's fitted height (null: not fitted), kept up to date while `on`. */
export function useDeskFit(dkRef: React.RefObject<HTMLDivElement | null>, on: boolean): number | null {
  const [h, setH] = React.useState<number | null>(null);
  React.useLayoutEffect(() => {
    const dk = dkRef.current;
    if (!on || !dk) { setH(null); return; }
    const { port: sc } = portOf(dk);
    const measure = () => {
      const { port, stuck } = portOf(dk);
      if (!port) { setH(null); return; }
      const box = port.getBoundingClientRect();
      const topInPort = dk.getBoundingClientRect().top - box.top + port.scrollTop;
      const next = fitHeight({ viewportW: window.innerWidth, portH: port.clientHeight, topInPort, stuck });
      setH((was) => (was === next ? was : next));
    };
    const ro = new ResizeObserver(measure);
    if (sc) ro.observe(sc);
    const head = dk.previousElementSibling;
    if (head) ro.observe(head);
    window.addEventListener("resize", measure);
    let live = true;
    void document.fonts?.ready.then(() => { if (live) measure(); });
    measure();
    return () => { live = false; ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [dkRef, on]);
  return h;
}

/** When a letter is chosen: if the fitted workspace is not wholly in view, bring its top up under the slim bar. */
export function revealDesk(dk: HTMLElement | null) {
  if (!dk || !dk.classList.contains("fit")) return;
  const { port, stuck } = portOf(dk);
  if (!port) return;
  const box = port.getBoundingClientRect();
  const r = dk.getBoundingClientRect();
  if (r.bottom > Math.min(box.bottom, window.innerHeight) + 2 || r.top < box.top + stuck) {
    /* its top to just under the slim bar, as the ref's scrollIntoView with a 16px scroll margin */
    const by = r.top - (box.top + stuck + 16);
    if (Math.abs(by) > 1) port.scrollBy({ top: by, behavior: "smooth" });
  }
}
