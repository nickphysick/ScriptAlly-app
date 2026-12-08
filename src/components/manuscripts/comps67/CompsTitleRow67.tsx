/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v67, Phase 1 (design-refs/comps-v67: `.tr`) — THE TITLE ROW. On the page's ground, not in a
 * container; it scrolls away with the page and never sticks. Left: the hawk (104 tall), 24, then the page's only visible
 * h1, "Your comparable titles" (typewriter, 30, one line). Right: "How it works" as a quiet link with a question-mark
 * icon, 20, then "+ Add a comp" (filled navy, 40 high) — the row's ONE filled button. When they do not fit beside the
 * title they wrap under it together; the title is never covered (it keeps one line and its own width).
 */
import React from "react";
import { HOW67, TITLE67, TITLE_HAWK67 } from "./compsCopy67";
import { ADD_COMP57 } from "../comps57/compsCopy57";

const Q = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" /><path d="M9.2 9.2a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.4-2.8 4" /><path d="M12 17.4h.01" />
  </svg>
);

export const CompsTitleRow67: React.FC<{
  onHow: () => void;
  onAdd: () => void;
  howRef?: React.Ref<HTMLButtonElement>;
}> = ({ onHow, onAdd, howRef }) => (
  <header className="cp67-tr" data-cp="title-row">
    <img className="cp67-tr-h" data-cp="title-hawk" src={TITLE_HAWK67} alt="" width={104} height={104} />
    <h1 className="cp67-tr-t" data-cp="title">{TITLE67}</h1>
    <div className="cp67-tr-a">
      <button ref={howRef} type="button" className="cp67-tr-l" data-cp="how" onClick={onHow}>{Q}{HOW67}</button>
      <button type="button" className="cp67-tr-b" data-cp="add" onClick={onAdd}>{ADD_COMP57}</button>
    </div>
  </header>
);
