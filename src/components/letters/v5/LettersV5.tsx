/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v5 (2 Dec; design-refs/query-letters-v5/query-letters-v5.html) — the parts that outlived v5's layout.
 * Query letters v6 (5–6 Dec) retired the card row, the open letter, the pencil sections, the band, the retired shelf, the
 * "Trying a different letter?" card and the skeleton (the page is now the list and the desk, `../v6/LettersV6.tsx`).
 * What stays: the line icons (`I`), the postmark, the status pill the Queries list draws (`StagePill`, `fillOf`), the
 * agent's initials disc, and day one. The Versions pages import `I`, `Postmark`, `StagePill` and `fillOf` from here.
 */
import React from "react";
import type { Agent } from "../../../types";
import { QueryStatus } from "../../../types";
import { STAGE_NAME } from "../../../lib/qcSummary";
import { agentInitials } from "../../../lib/agentDisplay";
import { dayMonth } from "../../../lib/dates";
import { StatusDot } from "../../StatusDot";

/* ── the reference's line icons (tick, cross, pen, swap, bin, book, clip, chevron) ── */
const Ic: React.FC<{ d: React.ReactNode; w?: number; className?: string }> = ({ d, w = 1.9, className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
export const I = {
  tick: <Ic w={2.4} d={<path d="m5 12 5 5 9-10" />} />,
  x: <Ic w={2.2} d={<path d="M6 6l12 12M18 6 6 18" />} />,
  clip: <Ic d={<path d="m21 12-8.6 8.6a5 5 0 0 1-7-7L14 5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L15.5 8" />} />,
  book: <Ic d={<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />} />,
  pen: <Ic d={<><path d="M12 20h9" /><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.86.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.86z" /></>} />,
  swap: <Ic d={<><path d="M7 4 3 8l4 4" /><path d="M3 8h14" /><path d="m17 20 4-4-4-4" /><path d="M21 16H7" /></>} />,
  bin: <Ic d={<><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M6 6l1 14h10l1-14" /></>} />,
  chev: <Ic w={2.6} className="ql5-chev" d={<path d="m6 9 6 6 6-6" />} />,
};

/** The rust postmark ("In use", "Saved", "Back"): stamped on its target for a moment, then it fades (the ref's `.post`). */
export const Postmark: React.FC<{ word: string; className?: string }> = ({ word, className }) => {
  const day = dayMonth(new Date()).toUpperCase();
  return <span className={`ql5-post${className ? ` ${className}` : ""}`} data-ql5="postmark" aria-hidden="true">{word}<small>{day}</small></span>;
};

/* ── stages: the Queries list's words and StatusDot, on the reference's stage fill ── */
type Fill = "q" | "p" | "f" | "c";
const CLOSED = new Set<string>([QueryStatus.REJECTED, QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE]);
const PARTIAL = new Set<string>([QueryStatus.PARTIAL_REQUESTED, QueryStatus.PARTIAL_SENT]);
export const fillOf = (status: string): Fill => (status === QueryStatus.QUERIED ? "q" : PARTIAL.has(status) ? "p" : CLOSED.has(status) ? "c" : "f");
/** the status pill the Queries list draws: StatusDot and the stage's name */
export const StagePill: React.FC<{ status: string }> = ({ status }) => (
  <span className={`ql5-stp st-${fillOf(status)}`} data-ql5="pill"><StatusDot status={status} overrideSize={14} decorative /><span>{STAGE_NAME[status as QueryStatus] ?? status}</span></span>
);

/** the agent's initials disc (the Query Centre's) */
export const AgentDisc: React.FC<{ agent: Agent | null | undefined; size?: number }> = ({ agent, size = 36 }) => (
  <span className="ql5-qi" style={{ width: size, height: size }} aria-hidden="true">{agentInitials(agent)}</span>
);

export const DayOne: React.FC = () => (
  <>
    <div className="ql5-sec"><h2 className="ql5-h ql5-sec-t">How it works</h2></div>
    <div className="ql5-empty1" data-ql5="day-one">
      <div className="ql5-st3"><i>1</i><b>Name your letter.</b><span>Call it by how it's structured, like "Hook-first", and say in a line what makes it that.</span></div>
      <div className="ql5-st3"><i>2</i><b>Pick it when you log a query.</b><span>You'll tailor it for each agent, and that's fine: it still counts as the same letter. Attach the one you sent if you like.</span></div>
      <div className="ql5-st3"><i>3</i><b>See which letter lands.</b><span>Each one shows how many agents asked for more.</span></div>
    </div>
    <p className="ql5-note1">You write your letters wherever you already write. QueryHawk keeps track of which one went where.</p>
  </>
);
