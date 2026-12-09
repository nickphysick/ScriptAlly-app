/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v69 (9 Dec; design-refs/packages-synopses-v69 "v104" `.z-slim`, `slimCheck`) — THE SLIM HEADING
 * BAR. Once the page heading (Pk68Head's `[data-pk68="top"]`) has scrolled out of view, a slim bar shows at the top of
 * the scroll area: "Submission packages" on the left, a compact "+ New package" on the right (the heading's own drawer).
 * The look is pk68.css (`.pk69-slim`). It is the first child of the workspace, so it sticks for the page's whole length.
 *
 * ⚠️ WHILE HIDDEN IT IS `inert` AND aria-hidden: nothing in it can be focused or pressed (the CSS also drops its pointer).
 * ⚠️ The scroller is the nearest ancestor that really scrolls (as SubmissionPackages' `scroller`), never `.wpg-scroll`
 *    by class: on this route the stage above it scrolls.
 * ⚠️ The title is a `<b>`, not a heading: the page keeps its one h1.
 */
import React, { useEffect, useRef, useState } from "react";
import { PAGE_TITLE } from "../../../lib/packagesV63";
import { NEW_BUTTON } from "../../../lib/packagesV65";

/* Synopses v1: the same bar on the Synopses page, with its own title and button words (the defaults are this page's) */
export const Pk69Slim: React.FC<{ onNew: () => void; title?: string; newLabel?: string }> = ({ onNew, title = PAGE_TITLE, newLabel = NEW_BUTTON }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const me = ref.current;
    if (!me) return undefined;
    let sc = me.parentElement;
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    const target: HTMLElement | Window = sc ?? window;
    let raf = 0;
    const check = () => {
      raf = 0;
      const top = me.parentElement?.querySelector<HTMLElement>('[data-pk68="top"]');
      if (!top || !top.getClientRects().length) { setOn(false); return; }
      const edge = sc ? sc.getBoundingClientRect().top : 0;
      /* the reference's test: the heading's bottom above the scroll area's top (+4px) */
      setOn(top.getBoundingClientRect().bottom < edge + 4);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { target.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return (
    <div ref={ref} className={`pk69-slim${on ? " is-on" : ""}`} data-pk69="slim" data-on={on ? "true" : "false"} aria-hidden={!on} inert={!on}>
      <div>
        <b>{title}</b>
        <button type="button" className="pk68-btn is-p" data-pk69="slim-new" onClick={onNew}>{newLabel}</button>
      </div>
    </div>
  );
};
