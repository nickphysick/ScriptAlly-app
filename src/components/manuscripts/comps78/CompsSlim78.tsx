/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v78, Phase 2 (design-refs/comps-v78: `.z-slim`) — THE SLIM BAR ON SCROLL. Once the page heading has
 * gone under it, a 52px bar sticks under the app's top bar: "Comparable titles" in the typewriter face at 19 on the left,
 * the page's add button at 32 high on the right. Its ground is the page colour edge to edge (out to the sheet's edges)
 * with a hairline under it; it fades in over 160ms (none under reduced motion).
 *
 * ⚠️ BUILT HERE, NOT SHARED: on this base neither Versions nor Submission packages has a slim bar, and the shell's
 *    `SlimBar` is the Query Centre's 60px bar in its own classes. Only its reader is shared: `shell/slimReveal`
 *    (`useSlimReveal`, unchanged), the one place that decides "the header has gone under the bar's line". This bar has no
 *    pinned rows under it, so it writes no `--pin-cover` (`cover` finds nothing).
 * ⚠️ HIDDEN IS INERT: `inert` and `aria-hidden` while it is not shown, so its button is not in the Tab order.
 * ⚠️ THE BUTTON IS THE HEADING'S: the same label and the same handler (the page's `addComp`, the 100-comp ceiling included).
 */
import React, { useCallback, useLayoutEffect, useRef } from "react";
import { useSlimReveal } from "../../shell/slimReveal";
import { SLIM_TITLE78 } from "./compsCopy78";
import "./comps78.css";

export const CompsSlim78: React.FC<{ label: string; onAdd: () => void }> = ({ label, onAdd }) => {
  const ref = useRef<HTMLDivElement>(null);
  const header = useCallback((row: HTMLElement) => row.parentElement?.querySelector<HTMLElement>('[data-cp="heading"]'), []);
  const cover = useCallback(() => null, []);
  const shown = useSlimReveal(ref, { header, cover });
  /* the ground's reach: from the page content's edges out to the sheet's (measured, as the shell's bar does) */
  useLayoutEffect(() => {
    const row = ref.current;
    const sc = row?.closest<HTMLElement>(".wpg-scroll");
    if (!row || !sc) return undefined;
    const put = () => {
      const r = row.getBoundingClientRect(), s = sc.getBoundingClientRect();
      row.style.setProperty("--cp78-bl", `${Math.max(0, r.left - s.left)}px`);
      row.style.setProperty("--cp78-br", `${Math.max(0, s.left + sc.clientWidth - r.right)}px`);
    };
    put();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(put);
    ro?.observe(sc);
    window.addEventListener("resize", put);
    return () => { ro?.disconnect(); window.removeEventListener("resize", put); };
  }, []);
  return (
    <div ref={ref} className={`cp78-slim${shown ? " is-on" : ""}`} data-cp="slim-bar" data-shown={shown ? "" : undefined}
      inert={!shown || undefined} aria-hidden={!shown || undefined}>
      <div className="cp78-slim-in">
        <b data-cp="slim-title">{SLIM_TITLE78}</b>
        <button type="button" className="cp78-slim-b" data-cp="slim-add" onClick={onAdd}>{label}</button>
      </div>
    </div>
  );
};
