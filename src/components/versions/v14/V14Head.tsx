/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v14 (8 Dec; design-refs/versions-v14 `leadCard()`) — THE HEADING ROW AND THE TABS ROW.
 *
 * Manuscript v30 (11 Dec; design-refs/materials-four-tabs-v1 `.vhd`, BRIEF-1 Phase 4 and Nick's ruling): Versions is a
 * view of the Manuscript page, under its navy header and switch, so v14's h1, subheading and "My versions" are gone.
 * One row instead: "Versions" (an h2; the page's h1 is the book's title), the live count in a navy circle, and on the
 * right "+ New version". Then a real tablist on a hairline: Live and
 * Archived (Archived only while something is archived), each with its count in a chip; at the right end the tree toggle
 * (Live, two or more versions) and "How it works" as a quiet link with a question mark.
 *
 * ⚠️ THE PROBES MOVE WITH THE CONTROLS: "+ New version" keeps `data-mph="new"` (the guide and older locks press it) and
 *    "How it works" `data-vv12="how"` (the page returns focus to it on leaving the landing page).
 * ⚠️ THE TAB IS NOT SAVED: the page holds it in plain state and opens on Live every visit.
 * ⚠️ NOTHING HERE WRITES.
 */
import React, { useRef } from "react";
import { V14 } from "../../../lib/versionsV14";

export type ListTab = "live" | "archived";
const TABS: readonly ListTab[] = ["live", "archived"];
/** the tab's id and its panel's (prefixed: every workspace page stays mounted) */
export const tabId14 = (t: ListTab): string => `vv14-tab-${t}`;
export const PANEL_ID14 = "vv14-panel";

const HELP = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" /><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8v.1" />
  </svg>
);

/* the ref's plus (`.b2 svg`, 13px) — the label is "+ New version" with the plus drawn */
const PLUS = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
);

export const V14Head: React.FC<{
  tab: ListTab;
  live: number;
  archived: number;
  connect: boolean;
  onTab: (t: ListTab) => void;
  onConnect: () => void;
  onHow: () => void;
  onNew: () => void;
  howRef: React.Ref<HTMLButtonElement>;
}> = ({ tab, live, archived, connect, onTab, onConnect, onHow, onNew, howRef }) => {
  const shown = archived > 0 ? TABS : TABS.slice(0, 1);
  const refs = useRef<Record<ListTab, HTMLButtonElement | null>>({ live: null, archived: null });
  const move = (e: React.KeyboardEvent, from: ListTab) => {
    const i = shown.indexOf(from);
    const to = e.key === "ArrowRight" ? shown[(i + 1) % shown.length] : e.key === "ArrowLeft" ? shown[(i + shown.length - 1) % shown.length]
      : e.key === "Home" ? shown[0] : e.key === "End" ? shown[shown.length - 1] : null;
    if (!to) return;
    e.preventDefault();
    onTab(to);
    refs.current[to]?.focus();
  };
  return (
    <>
      {/* the ref's `.vhd`: v15's pinned bar still reads this row (`data-vv14="head"`) */}
      <div className="v30-vhd" data-vv14="head" data-vv2="header">
        <h2 data-vv14="h2">{V14.title}</h2>
        <span className="v30-cnt" data-vv14="count" aria-label={`${live} live`}>{live}</span>
        <span className="v30-sp" aria-hidden="true" />
        <button type="button" className="v30-b2" data-mph="new" data-vv14="new" onClick={onNew}>{PLUS}New version</button>
      </div>
      <div className="v14-pt" data-vv14="tabs-row">
        <div role="tablist" aria-label={V14.title} data-vv14="tabs">
          {shown.map((t) => (
            <button key={t} ref={(el) => { refs.current[t] = el; }} type="button" role="tab" id={tabId14(t)} aria-controls={PANEL_ID14}
              aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} data-vv14="tab" data-t={t}
              onClick={() => onTab(t)} onKeyDown={(e) => move(e, t)}>
              {t === "live" ? V14.live : V14.archived}<span data-vv14="tab-n">{t === "live" ? live : archived}</span>
            </button>
          ))}
        </div>
        <div className="v14-pt-r">
          {tab === "live" && live > 1 ? (
            <button type="button" className="v14-pt-t" data-vv11="connect" aria-pressed={connect} onClick={onConnect}>{connect ? V14.plain : V14.connect}</button>
          ) : null}
          <button ref={howRef} type="button" className="v14-pt-how" data-vv12="how" onClick={onHow}>{HELP}{V14.how}</button>
        </div>
      </div>
    </>
  );
};
