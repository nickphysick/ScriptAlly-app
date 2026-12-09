/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v78, Phase 2 (design-refs/comps-v78: `.hw`, `.hw-s`) — HOW IT WORKS AS A SHORT PANEL FROM THE RIGHT.
 * 440 wide, white, over a light scrim; the close button (focused on open), the heading, one paragraph and four numbered
 * steps. It replaces v67's landing page in place of the page (CompsLanding67 and this page's `useHowItWorks`, retired).
 *
 * ⚠️ ON THE ESCAPE STACK LIKE THE PAGE'S OTHER LAYERS (`ESC_LEVEL.pageModal`, as the letter picker and the "why" pop-up):
 *    Escape and the scrim close it. Focus goes in to the close button and back to "How it works" (useDrawerFocus, modal:
 *    Tab stays inside and the page behind is inert).
 * ⚠️ NO "Read the full guide in the Help centre": the Help centre has no guide for this page (lib/pageChecklist
 *    `GUIDE_PAGES` names only the Query Centre and the Contact list), so the link is left out rather than pointing nowhere.
 * ⚠️ IT PORTALS TO `document.body`: it reads no page token, so its sheet (comps78.css) states the page's values.
 */
import React, { useRef } from "react";
import { createPortal } from "react-dom";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { useDrawerFocus } from "../../shell/useDrawerFocus";
import { I57 } from "../comps57/marks57";
import { HOW_H78, HOW_LINE78, HOW_STEPS78 } from "./compsCopy78";
import "./comps78.css";

export const CompsHow78: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  useEscapeLayer(open, onClose, ESC_LEVEL.pageModal);
  if (!open || typeof document === "undefined") return null;
  return createPortal(<HowPanel onClose={onClose} />, document.body);
};

const HowPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const ref = useRef<HTMLElement>(null);
  useDrawerFocus(ref, true, { modal: true });
  return (
    <>
      <div className="cp78-hw-s" data-cp="how-scrim" aria-hidden="true" onClick={onClose} />
      <aside ref={ref} className="cp78-hw" role="dialog" aria-modal="true" aria-labelledby="cp78-hw-h" data-cp="how-panel">
        <button type="button" className="cp78-hw-x" aria-label="Close" data-cp="how-close" onClick={onClose}>{I57.x}</button>
        <h2 id="cp78-hw-h" className="cp78-hw-h">{HOW_H78}</h2>
        <p className="cp78-hw-l">{HOW_LINE78}</p>
        <ol className="cp78-hw-o">
          {HOW_STEPS78.map((s) => <li key={s.h}><b>{s.h}</b><span>{s.p}</span></li>)}
        </ol>
      </aside>
    </>
  );
};
