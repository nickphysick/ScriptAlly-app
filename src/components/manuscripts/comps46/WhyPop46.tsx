/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 §3: "What makes a comp recommended?" — the pop-up the Recommended heading's link opens (the
 * ref's `whyPop()`): five checks, one line each, and "Got it". Built as v30's "How it works" pop-up is built (the app
 * has no shared centred dialog): portalled, on the escape stack at `pageModal`, focus to "Got it" as it opens and back
 * to its opener as it closes; the scrim closes on `click`.
 *
 * ⚠️ THE FIVE CHECKS ARE lib/compMatch's: if a check changes there, this copy changes with it.
 */
import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { openerOf, refocus } from "../comps28/refocus";
import { Tick46 } from "./marks46";

export const WHY_CHECKS: readonly [string, string][] = [
  ["Same genre as your book", "Or one of the other genres you’ve given it."],
  ["Same age category", "Adult with adult, young adult with young adult. Films and TV skip this one."],
  ["Came out in the last five years", "Agents want to see where your book fits on today’s shelves."],
  ["Did well, without being a household name", "Known enough to mean something, not so big that every letter mentions it."],
  ["Shares at least half", "Of the things we compare, from setting and period to voice and readership."],
];
export const WHY_FOOT = "A comp has to pass all five. Films and TV pass on four, and work best beside a book.";

export const WhyPop46: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const okRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const opener = openerOf();
    okRef.current?.focus();
    return () => refocus(opener);
  }, [open]);
  useEscapeLayer(open, onClose, ESC_LEVEL.pageModal);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="cp30-layer cp46-layer cp46-dim" data-cp="why-dim" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cp46-pop" role="dialog" aria-modal="true" aria-labelledby="cp46-why-h" data-cp="why-pop">
        <h3 className="cp46-poph" id="cp46-why-h">What makes a comp recommended?</h3>
        <ul className="cp46-mt cp46-why5">
          {WHY_CHECKS.map(([b, em]) => <li key={b} data-cp="why-check"><Tick46 /><span><b>{b}</b><em>{em}</em></span></li>)}
        </ul>
        <div className="cp46-pop-f">
          <em>{WHY_FOOT}</em>
          <button ref={okRef} type="button" className="cp46-btn is-pri" data-cp="why-ok" onClick={onClose}>Got it</button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
