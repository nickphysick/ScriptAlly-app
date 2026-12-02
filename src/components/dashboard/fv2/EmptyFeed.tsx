/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * THE FEED BEFORE THE FIRST QUERY — rebuilt by Dashboard first days v1, Phase 2 (ref design-refs/dashboard-first-days-v1.html).
 *
 * "Your activity", opening with what has already happened, newest first: "You added {manuscript}" (Your first manuscript ·
 * {date}) and "You joined QueryHawk" (Founding writer · {date}), then the line saying what will land here. No faded
 * example, no "Example" tag, no link to a busy dashboard.
 *
 * ⚠️ BOTH ENTRIES ARE DERIVED, NEVER STORED: the manuscript's own `createdDate` (else its MANUSCRIPT_ADDED activity), and
 * the account's `trialStartDate`, which the profile is created with. An entry with no date is drawn without one.
 */
import React from "react";

export const EMPTY_FEED = {
  title: "Your activity",
  line: "Queries, replies, requests and passes will land here, newest first.",
  added: (title: string) => `You added ${title}`,
  addedSub: "Your first manuscript",
  joined: "You joined QueryHawk",
  joinedSub: "Founding writer",
} as const;

const Plus = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
);

export interface EmptyFeedProps {
  /** the manuscript's title, and when it was added (null when not known) */
  manuscript: { title: string; date: string | null } | null;
  /** when the account was made (null when not known) */
  joined: string | null;
}

export const EmptyFeed: React.FC<EmptyFeedProps> = ({ manuscript, joined }) => {
  const entries = [
    ...(manuscript ? [{ key: "ms", head: EMPTY_FEED.added(manuscript.title), sub: [EMPTY_FEED.addedSub, manuscript.date].filter(Boolean).join(" · ") }] : []),
    { key: "joined", head: EMPTY_FEED.joined, sub: [EMPTY_FEED.joinedSub, joined].filter(Boolean).join(" · ") },
  ];
  return (
    <section className="fv2-empty fd1-feed" data-fv2="empty-feed" aria-label="Activity feed">
      <h2 className="fv2-et" data-fv2="empty-title">{EMPTY_FEED.title}</h2>
      {entries.map((e) => (
        <div key={e.key} className="fd1-fc" data-fd1="feed-entry" data-key={e.key}>
          <span className="fd1-fg"><Plus /></span>
          <span className="fd1-fw"><b>{e.head}</b><small>{e.sub}</small></span>
        </div>
      ))}
      <p className="fv2-ep fd1-feedq" data-fd1="feed-line">{EMPTY_FEED.line}</p>
    </section>
  );
};
