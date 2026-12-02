/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v7 — the small parts (design-refs/versions-v7). Where the app already has the part it is used, not redrawn:
 *   · the version disc is v2Bits' `Num` (Original's book, the rest their number) in the page's disc;
 *   · StatusDot, StagePill, Postmark and the `.ql5-*` looks are Query letters v5's (letters/v5, imported, never edited);
 *   · the bands funnel is lib/versionsV6's `funnelGeometry`, filled with the three stage BAND colours of Plumage colours
 *     v3 read from lib/stageColours (Queried, Partial, Full), not restated here.
 * Page-local parts COPIED beside this page, each naming its source:
 *   · V7Founding ← versions/v6/V6Parts `V6Founding` (unchanged copy and behaviour; v6's file is deleted by this pass).
 *   · V7Notice   ← letters/v5 `UnpickedBand` (its look; the words are this page's).
 *   · V7Shelf    ← letters/v5 `RetiredShelf` (its look; the words are this page's).
 *   · V7DayOne   ← letters/v5 `DayOne`'s three step cards (the words are this page's).
 */
import React from "react";
import { openFeedback } from "../../../lib/feedbackStore";
import { funnelGeometry, type FunnelCounts } from "../../../lib/versionsV6";
import { STAGE_COLOURS } from "../../../lib/stageColours";
import type { V2Version } from "../../../lib/bookVersions";
import { askedLine } from "../../../lib/versionsV7";
import { Num } from "../v2Bits";

/** The version disc: Original's book, the rest their number. `on` is the in-use (navy) disc. */
export const Disc: React.FC<{ v: Pick<V2Version, "original" | "num">; on?: boolean; size?: "xs" | "s" | "m" | "l" }> = ({ v, on, size = "l" }) => (
  <span className={`v7-vn v7-vn--${size}${on ? " on" : ""}`} aria-hidden="true" data-vv7="disc"><Num v={v} /></span>
);

/** The three band fills, Queried → Partial → Full: Plumage colours v3's stage bands, read from code. */
export const FUNNEL_FILLS: readonly [string, string, string] = [STAGE_COLOURS.queried.band, STAGE_COLOURS.partial.band, STAGE_COLOURS.full.band];
/** The shape an unsent version shows, faded (the ref's ghost: 6 / 4 / 2 / 1). */
const GHOST: FunnelCounts = { sent: 6, replied: 4, more: 2, full: 1 };

/**
 * The bands funnel in a W × H viewBox stretched to its box, as v6's: three pieces, sent → replied → more → full, the
 * gaps drawn in `gap` at `gapW`. `base` is the count drawn full height (the tree draws every card to one base).
 */
export const VFunnel: React.FC<{ c: FunnelCounts; W: number; H: number; base?: number; gap: string; gapW: number; ghost?: boolean; probe: string }> = ({ c, W, H, base, gap, gapW, ghost, probe }) => {
  const g = funnelGeometry(ghost ? GHOST : c, W, H, ghost ? GHOST.sent : base ?? c.sent);
  return (
    <svg className={`v7-fun${ghost ? " is-ghost" : ""}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" data-vv7={probe}
      data-base={ghost ? 0 : base ?? c.sent} data-counts={`${c.sent},${c.replied},${c.more},${c.full}`}
      aria-label={ghost ? "Not sent yet" : `Sent ${c.sent}, replied ${c.replied}, asked for more ${c.more}, asked for the full ${c.full}`}>
      {g.pieces.map((p, i) => <path key={i} d={p.d} fill={FUNNEL_FILLS[i]} data-piece={i} data-h0={p.h0} data-h1={p.h1} />)}
      <path d={`M${g.gaps[0]} 0V${H}M${g.gaps[1]} 0V${H}`} stroke={gap} strokeWidth={gapW} vectorEffect="non-scaling-stroke" fill="none" />
    </svg>
  );
};

/** The founding writer band — v6's, unchanged (copy, button and the FeedbackDock it opens). */
export const V7Founding: React.FC = () => (
  <aside className="v7-fb" aria-label="Founding writer note" data-vv7="founding">
    <div className="v7-fb-in">
      <span className="v7-fb-egg" aria-hidden="true"><img src="/images/founding/founding-fledgling.png" alt="" /></span>
      <span className="v7-fb-t">Founding writer</span>
      <i aria-hidden="true" />
      <p><b>Versions is a QueryHawk Pro feature.</b> You have full access as a founding writer. Use it and let us know what you think.</p>
      <button type="button" className="v7-fb-go" data-vv7="founding-ask" onClick={() => openFeedback()}>Tell us what you think</button>
    </div>
  </aside>
);

/** Queries with no version recorded (the Query letters band). Hidden by the page when there are none. */
export const V7Notice: React.FC<{ n: number; onPick: () => void }> = ({ n, onPick }) => (
  <div className="ql5-band v7-notice" data-vv7="notice">
    <p><b>{n === 1 ? "1 query has" : `${n} queries have`} no version recorded.</b> Say which version each one went with, so it counts.</p>
    <button type="button" className="sp-btn sp-btn--line ql5-b2" data-vv7="pick" onClick={onPick}>Pick them</button>
  </div>
);

/** The Archived shelf (the Query letters retired shelf). */
export const V7Shelf: React.FC<{ items: readonly { v: V2Version; more: number; sent: number }[]; fresh?: ReadonlySet<string>; onBack: (id: string) => void }> = ({ items, fresh, onBack }) => (
  <div className="ql5-shelf v7-shelf" data-vv7="shelf">
    <div className="ql5-shelf-h"><h3 className="ql5-h ql5-shelf-t">Archived</h3><span>Versions you've stopped sending. Their results stay.</span></div>
    <div className="ql5-ret">
      {items.map(({ v, more, sent }) => (
        <span key={v.id} className={`ql5-rt${fresh?.has(v.id) ? " is-fresh" : ""}`} data-vv7="archived" data-id={v.id}>
          <b>{v.name}</b>{sent ? askedLine(more, sent) : "Not sent"}
          <button type="button" className="ql5-lnk" data-vv7="back" onClick={() => onBack(v.id)}>Bring back</button>
        </span>
      ))}
    </div>
  </div>
);

/** Day one: the three step cards. */
export const V7DayOne: React.FC = () => (
  <div className="ql5-empty1 v7-dayone" data-vv7="day-one">
    <div className="ql5-st3"><i>1</i><b>Save a version.</b><span>Name it and note what you changed in the manuscript.</span></div>
    <div className="ql5-st3"><i>2</i><b>Pick it when you log a query.</b><span>The query records which version you sent.</span></div>
    <div className="ql5-st3"><i>3</i><b>See which version lands.</b><span>Each one shows how many agents asked for more.</span></div>
  </div>
);
