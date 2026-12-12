/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * THE MATERIALS GROUND (Materials backgrounds v1, 12 Dec) — the one rule for the page background of the Materials
 * group: the Materials page (/materials/library, the standard), the Overview (/materials), Manuscript (The book and
 * Versions) and Submission packages. Each page's ROOT carries `MATERIALS_GROUND`, and its sheet (materialsGround.css)
 * paints the cool ground with the doodle tile from the root's top-left, from 768px up. The tab above reads the same
 * colour (inkShell.css), so the current tab and the page are one piece.
 *
 * The values are the Materials page's, measured on dev before the move (reports/materials-backgrounds-v1): it painted
 * them through Query letters' `.ql5p`, which still paints them for the pages outside this group that carry it.
 *
 * `useGroundPort` publishes the nearest scroller's height on the root, so the ground reaches the window's foot when the
 * page is shorter than the window (the Materials page stopped short of it before).
 */
import { useEffect, useRef } from "react";
import "./materialsGround.css";

export const MATERIALS_GROUND = "mgr";

/** The nearest scrolling ancestor's height, as `--mgr-port-h` on the root. Re-binds whenever the root node changes, so a
 *  page whose root appears after a loading state is still measured (an effect bound once at mount would never see it). */
export function useGroundPort(ref: React.RefObject<HTMLElement | null>): void {
  const bound = useRef<{ node: HTMLElement | null; off: () => void }>({ node: null, off: () => {} });
  useEffect(() => {
    const node = ref.current;
    if (node === bound.current.node) return;
    bound.current.off();
    bound.current = { node, off: () => {} };
    if (!node || typeof ResizeObserver === "undefined") return;
    let port: HTMLElement | null = node.parentElement;
    while (port && !/(auto|scroll)/.test(getComputedStyle(port).overflowY)) port = port.parentElement;
    const target = port ?? document.documentElement;
    const set = () => node.style.setProperty("--mgr-port-h", `${target.clientHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(target);
    bound.current.off = () => ro.disconnect();
  });
  useEffect(() => () => bound.current.off(), []);
}
