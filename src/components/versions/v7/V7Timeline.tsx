/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v7 — "When each version went out" (design-refs/versions-v7 `timeline`, screen 01), on its own sheet. One row
 * per live version in save order; a month axis from the first version saved or the first query sent, whichever is
 * earlier (ruling 10, 3 Dec), to today, today's line in the app's rust.
 * Each row: the disc (navy when in use) and name; a pin on the day it was saved; a pale span from its first query to its
 * latest; one StatusDot mark per counted query (Withdrawn left off) on its queried day, stacked in up to three lanes when close; "Not sent yet" beside
 * the pin when it has none. Clicking a row selects that version without scrolling (the page's `onSelect`).
 *
 * ⚠️ A MARK IS THE APP'S StatusDot on the Query letters stage fill (`fillOf`), never a drawn dot.
 */
import React from "react";
import { QueryStatus } from "../../../types";
import type { VersionsModel } from "../../../lib/versionsV2";
import { counts, dayOfStored } from "../../../lib/versionsV2";
import { axisFrom, markLanes, monthTicks, timelinePct } from "../../../lib/versionsV7";
import { STAGE_NAME } from "../../../lib/qcSummary";
import { StatusDot } from "../../StatusDot";
import { fillOf } from "../../letters/v5/LettersV5";
import { shortDay } from "../v2Bits";
import { Disc } from "./V7Parts";

const LANE_TOP = [22, 3, 41];
const KEY: readonly [QueryStatus, string][] = [
  [QueryStatus.FULL_REQUESTED, "Full requested"], [QueryStatus.PARTIAL_REQUESTED, "Partial requested"],
  [QueryStatus.REJECTED, "Passed"], [QueryStatus.QUERIED, "No reply yet"],
];

/** `head` (Versions v8): the section head drawn in place of the small heading. */
export const V7Timeline: React.FC<{ m: VersionsModel; sel: string | null; today: string; onSelect: (id: string) => void; head?: React.ReactNode }> = ({ m, sel, today, onSelect, head }) => {
  const rows = [...m.live].sort((a, b) => (a.createdDate < b.createdDate ? -1 : a.createdDate > b.createdDate ? 1 : a.num - b.num));
  if (!rows.length) return null;
  /* every counted query on the book: each version's (archived too) and the ones with no version recorded; Withdrawn is
     left off, as on the card and the open sheet (follow-up, 3 Dec) */
  const sentDays = [...[...m.facts.values()].flatMap((f) => f.all), ...m.unrecorded].filter(counts).map((q) => dayOfStored(q.dateSent));
  const { start, ticks } = monthTicks(axisFrom(rows[0].createdDate, sentDays), today);
  const pct = (day: string) => timelinePct(day, start, today);
  return (
    <section className="v7-tl" aria-label="When each version went out" data-vv7="timeline">
      {head ?? <h3 className="ql5-h v7-tl-t">When each version went out</h3>}
      <div className="v7-tl-g">
        <div className="v7-tl-ax" aria-hidden="true">
          <span />
          <div>{ticks.filter((t) => t.pct <= 94).map((t) => <span key={`${t.label}${t.pct}`} style={{ left: `${t.pct}%` }}>{t.label}</span>)}<span className="today">Today</span></div>
          <span />
        </div>
        {rows.map((v) => {
          const f = m.facts.get(v.id)!;
          const qs = f.all.filter(counts).map((q) => ({ q, day: dayOfStored(q.dateSent) })).filter((x): x is { q: typeof x.q; day: string } => !!x.day)
            .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
          const ps = qs.map((x) => pct(x.day));
          const lanes = markLanes(ps);
          const saved = pct(v.createdDate);
          const use = v.id === m.inUse;
          return (
            <button key={v.id} type="button" className="v7-tl-r" aria-pressed={v.id === sel} data-vv7="tl-row" data-id={v.id} onClick={() => onSelect(v.id)}>
              <span className="v7-tl-n"><Disc v={v} on={use} size="s" /><b>{v.name}</b></span>
              <span className="v7-tl-tk">
                {ticks.filter((t) => t.pct > 0).map((t) => <i key={`${t.label}${t.pct}`} className="mo" style={{ left: `${t.pct}%` }} />)}
                {qs.length ? <i className="sp" data-vv7="tl-span" style={{ left: `${ps[0]}%`, width: `${Math.max(1.2, ps[ps.length - 1] - ps[0])}%` }} /> : null}
                <i className="sv" data-vv7="tl-pin" style={{ left: `${saved}%` }} title={`Saved ${shortDay(v.createdDate)}`} />
                {qs.map(({ q, day }, i) => (
                  <i key={q.id} className={`ql5-mk st-${fillOf(q.status)} v7-tl-mk`} data-vv7="tl-mark" data-id={q.id}
                    title={`${STAGE_NAME[q.status as QueryStatus] ?? q.status} · queried ${shortDay(day)}`} style={{ left: `${ps[i]}%`, top: LANE_TOP[lanes[i]] }}>
                    <StatusDot status={q.status} overrideSize={12} decorative />
                  </i>
                ))}
                {qs.length ? null : saved > 80
                  ? <span className="ns" data-vv7="tl-unsent" style={{ right: `${100 - saved}%`, padding: "0 14px 0 0" }}>Not sent yet</span>
                  : <span className="ns" data-vv7="tl-unsent" style={{ left: `${saved}%` }}>Not sent yet</span>}
              </span>
              <span />
            </button>
          );
        })}
      </div>
      <div className="v7-key" data-vv7="tl-key">
        {KEY.map(([s, w]) => <span key={s}><i className={`ql5-mk st-${fillOf(s)}`}><StatusDot status={s} overrideSize={12} decorative /></i>{w}</span>)}
        <span><i className="svk" aria-hidden="true" />The day you saved it</span>
        <span><i className="spk" aria-hidden="true" />First query to latest</span>
      </div>
    </section>
  );
};
