/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v15 (9 Dec; design-refs/versions-v15 `.w-slim`, screen 08) — THE PINNED PAGE HEADER. 52px, flush at the top
 * of the sheet's scrolling area: "Versions" in the typewriter face at 20px, "+ New version" 34px high on the right.
 *
 * v15.2 (Nick, 9 Dec): it behaves as Comparable titles v78's pinned bar (comps78/CompsSlim78), COPIED, not imported —
 * that component is Comps' own (its title, its classes, its probes) and is not changed here. Copied exactly:
 *   · the reader is the shared `shell/slimReveal` (`useSlimReveal`, imported unchanged): shown once the Manuscript
 *     page's plain header (`[data-ms31="header"]`, since v31; v30's title row is gone) has gone fully under the bar's
 *     line, hidden when it is back;
 *   · the ground is the sheet's colour edge to edge, measured from the page content's edges out to the scroller's
 *     (`--v15-bl` / `--v15-br`, on a `::before`), with a 1px hairline along its bottom;
 *   · a height-0 sticky box, so it takes no room and nothing moves when it shows; a 160ms fade with an 8px slide down,
 *     none under reduced motion (versionsV15.css).
 * It writes no `--pin-cover`: the list's offset is fixed in CSS (52 + 12).
 *
 * ⚠️ HIDDEN IS INERT: `inert` and `aria-hidden` while not shown, so its button is not clickable or in the Tab order.
 * ⚠️ THE BUTTON IS THE HEADER'S: the same label and journey as the Manuscript header's "+ New version".
 */
import React, { useCallback, useLayoutEffect, useRef } from "react";
import { useSlimReveal } from "../../shell/slimReveal";
import { V14 } from "../../../lib/versionsV14";
import { V15 } from "../../../lib/versionsV15";

export const V15Slim: React.FC<{ onNew: () => void }> = ({ onNew }) => {
  const ref = useRef<HTMLDivElement>(null);
  /* Manuscript v31 (B3): the title row is gone; the bar shows once the Manuscript page's plain header (which holds
     "+ New version") has gone under its line */
  const header = useCallback((row: HTMLElement) => row.closest('[data-ms30="page"]')?.querySelector<HTMLElement>('[data-ms31="header"]') ?? null, []);
  const cover = useCallback(() => null, []);
  const shown = useSlimReveal(ref, { header, cover });
  /* the ground's reach: from the page content's edges out to the sheet's (measured, as Comparable titles' bar does) */
  useLayoutEffect(() => {
    const row = ref.current;
    const sc = row?.closest<HTMLElement>(".wpg-scroll");
    if (!row || !sc) return undefined;
    const put = () => {
      const r = row.getBoundingClientRect(), s = sc.getBoundingClientRect();
      if (!r.width) return;
      row.style.setProperty("--v15-bl", `${Math.max(0, r.left - s.left)}px`);
      row.style.setProperty("--v15-br", `${Math.max(0, s.left + sc.clientWidth - r.right)}px`);
    };
    put();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(put);
    ro?.observe(sc);
    window.addEventListener("resize", put);
    return () => { ro?.disconnect(); window.removeEventListener("resize", put); };
  }, []);
  return (
    <div ref={ref} className={`v15-slim${shown ? " on" : ""}`} data-vv15="slim" data-on={shown ? "true" : "false"}>
      <div inert={!shown || undefined} aria-hidden={!shown || undefined}>
        <b>{V15.slim}</b>
        <button type="button" className="v15-b1" data-vv15="slim-new" onClick={onNew}>{V14.newVersion}</button>
      </div>
    </div>
  );
};
