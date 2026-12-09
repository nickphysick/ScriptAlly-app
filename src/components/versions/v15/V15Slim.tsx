/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v15 (9 Dec; design-refs/versions-v15 `.w-slim`, screen 08) — THE SLIM PAGE HEADER. 52px, flush at the top
 * of the scrolling area (under the stuck bar, `--wpg-stuck-h`), the sheet's full width with a hairline under it:
 * "Versions" in the typewriter face, "+ New version" on the right. It shows once the page title row has scrolled out of
 * view and hides again when the title row is back. The list sits 12px under it.
 *
 * ⚠️ IT IS A height-0 STICKY BOX: it takes no room in the page, so nothing under it moves when it shows.
 * ⚠️ HIDDEN IT IS INERT (no focus, no pointer), so the page has one "+ New version" to tab to at a time.
 * ⚠️ REDUCED MOTION: no slide, no fade (versionsV15.css).
 */
import React, { useEffect, useState } from "react";
import { V14 } from "../../../lib/versionsV14";
import { V15 } from "../../../lib/versionsV15";

/** true once the page's title row (`[data-vv14="head"]`) has gone above the top of the scrolling area */
export function useSlim(root: React.RefObject<HTMLElement | null>, on: boolean): boolean {
  const [slim, setSlim] = useState(false);
  useEffect(() => {
    if (!on) { setSlim(false); return; }
    let raf = 0;
    const check = () => {
      raf = 0;
      const el = root.current;
      const head = el?.querySelector<HTMLElement>('[data-vv14="head"]');
      if (!el || !head) { setSlim(false); return; }
      let top = 0;
      for (let p = el.parentElement; p; p = p.parentElement) {
        const oy = getComputedStyle(p).overflowY;
        if (oy === "auto" || oy === "scroll") { top = p.getBoundingClientRect().top; break; }
      }
      const stuck = parseFloat(getComputedStyle(el).getPropertyValue("--wpg-stuck-h")) || 0;
      setSlim(head.getBoundingClientRect().bottom <= top + stuck);
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    document.addEventListener("scroll", ask, { capture: true, passive: true });
    window.addEventListener("resize", ask);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      document.removeEventListener("scroll", ask, { capture: true });
      window.removeEventListener("resize", ask);
    };
  }, [root, on]);
  return slim;
}

export const V15Slim: React.FC<{ on: boolean; onNew: () => void }> = ({ on, onNew }) => (
  <div className={`v15-slim${on ? " on" : ""}`} data-vv15="slim" data-on={on ? "true" : "false"}>
    <div inert={!on || undefined} aria-hidden={!on || undefined}>
      <b>{V15.slim}</b>
      <button type="button" className="v15-b1" data-vv15="slim-new" onClick={onNew}>{V14.newVersion}</button>
    </div>
  </div>
);
