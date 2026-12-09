/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v15 (9 Dec; design-refs/versions-v15 `beLane()` / `bqFit()`, screens 11, 12) — BATCH TRACKING AS A TIMELINE.
 * Replaces Versions v14's month grid (V14Batches, deleted in the same commit). Shown with two or more live versions.
 *
 * One card: a sand head row ("Version", the months on one continuous line, a dashed Today), then one slim row per live
 * version in number order. On its line: a hollow dot where it was saved, a thin line from there to today, and each batch
 * (lib/versionsV11 `batchesOf`, the 6-day rule, unchanged) as a stack of squares standing on the line at the day it
 * went — one square per query, three across, in the query's status colour (full, partial, still to reply, passed), the
 * count above. The key along the bottom.
 *
 * Pressing a stack opens that batch's queries under the row, as v14's month grid did (the same content, the same close
 * button, Escape closes). "See all results for {name}" opens the version in the workspace.
 *
 * ⚠️ STACKS NEVER OVERLAP: after render and on every resize, a stack that would touch the one before is nudged right just
 *    enough to clear (`fit`, measured, as the reference's `bqFit`).
 * ⚠️ PRESSING A STACK DOES NOT SELECT THE VERSION OR SWITCH ANYTHING.
 * ⚠️ NOTHING HERE WRITES.
 */
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Agent, Query } from "../../../types";
import type { AnalyticsRow } from "../../../lib/analytics";
import type { V2Version } from "../../../lib/bookVersions";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import type { VersionFacts } from "../../../lib/versionsV2";
import { batchRange, sentDayOf, type Batch } from "../../../lib/versionsV11";
import { V14, batchTrackingLine, panelHead, panelLine, rowBatchesLine, stillLine } from "../../../lib/versionsV14";
import { V15, axisOf, stackTip } from "../../../lib/versionsV15";
import { RESULT_GROUPS, resultGroupOf, type ResultGroup } from "../../../lib/queryLetters";
import { STAGE_COLOURS } from "../../../lib/stageColours";
import { GROUP_STAGE } from "../../packages/v63/Pk63Chart";
import { I, StagePill } from "../../letters/v5/LettersV5";
import { agentLine, shortDay } from "../v2Bits";

export interface BatchRow15 { v: V2Version; n: number; f: VersionFacts; batches: Batch[] }
interface Tally { b: Batch; qs: Query[]; replied: number; wait: number }

/** the key's words, in the squares' order */
export const KEY15: Record<ResultGroup, string> = { full: "Asked for the full", partial: "Asked for a partial", waiting: "Still to reply", closed: "Passed" };
const colour = (g: ResultGroup) => STAGE_COLOURS[GROUP_STAGE[g]].band;
export const seeAllResultsLine = (name: string): string => `See all results for ${name}`;

const tallyOf = (b: Batch, f: VersionFacts): Tally => {
  const by = new Map(f.qs.map((q) => [q.id, q]));
  const replied = new Set(f.replied.map((q) => q.id));
  const qs = b.ids.map((id) => by.get(id)).filter((q): q is Query => !!q);
  const r = qs.filter((q) => replied.has(q.id)).length;
  return { b, qs, replied: r, wait: qs.length - r };
};

/** nudge each stack on a line right just enough to clear the one before it (measured) */
function fit(root: HTMLElement | null) {
  if (!root) return;
  for (const lane of root.querySelectorAll<HTMLElement>(".v15-lt")) {
    let end = -1e9;
    for (const m of lane.querySelectorAll<HTMLElement>(".v15-m")) {
      m.style.transform = "";
      const r = m.getBoundingClientRect();
      const d = end + 2 - r.left;
      if (d > 0) { m.style.transform = `translateX(${d}px)`; m.dataset.nudged = String(Math.round(d)); end = r.right + d; }
      else { delete m.dataset.nudged; end = r.right; }
    }
  }
}

export const V15Timeline: React.FC<{
  rows: readonly BatchRow15[];
  /** the line's first day (the earliest live version's save, or an earlier batch) and today */
  start: string;
  today: string;
  inUse: string | null;
  sel: string | null;
  analytics: ReadonlyMap<string, AnalyticsRow>;
  agents: Map<string, Agent>;
  onRow: (id: string) => void;
  onResults: (id: string) => void;
  onOpenQuery: (q: Query) => void;
}> = ({ rows, start, today, inUse, sel, analytics, agents, onRow, onResults, onOpenQuery }) => {
  const [open, setOpen] = useState<{ id: string; first: string } | null>(null);
  useEscapeLayer(!!open, () => setOpen(null), ESC_LEVEL.page);
  const tallies = useMemo(() => new Map(rows.map((r) => [r.v.id, r.batches.map((b) => tallyOf(b, r.f))])), [rows]);
  const ax = useMemo(() => axisOf(start, today), [start, today]);
  const all = [...tallies.values()].flat();
  const B = all.length;
  const W = all.filter((t) => t.wait > 0).length;
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    fit(box.current);
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => fit(el));
    ro.observe(el);
    return () => ro.disconnect();
  });

  const grid = ax.months.map((m) => (m.first ? null : <i key={m.at} className="gl" style={{ left: `${m.at}%` }} />));

  return (
    <section className="v14-bt" aria-labelledby="vv14-bt-h" data-vv14="batches" data-vv11="batches-sec">
      <div className="v14-sec-h">
        <h2 id="vv14-bt-h">{V14.batches}</h2>
        {B ? <p data-vv14="batches-line" data-b={B} data-w={W}>{batchTrackingLine(B, W)}</p> : null}
      </div>
      <div ref={box} className="v15-bq" data-vv15="timeline" data-vv11="batches" aria-label={V14.batches}>
        <div className="v15-lh" aria-hidden="true">
          <span>{V15.version}</span>
          <div className="v15-ax">
            {ax.months.map((m) => <span key={m.at} style={{ left: `${m.at}%` }} data-vv11="month">{m.label}</span>)}
            <em style={{ left: `${ax.today.at}%` }} data-vv15="today">{ax.today.label}</em>
          </div>
        </div>
        {rows.map(({ v, n }) => {
          const ts = tallies.get(v.id) ?? [];
          const sent = ts.reduce((s, t) => s + t.qs.length, 0);
          const wait = ts.reduce((s, t) => s + t.wait, 0);
          const tall = Math.max(1, ...ts.map((t) => Math.ceil(t.qs.length / 3)));
          const here = open && open.id === v.id ? ts.find((t) => t.b.first === open.first) ?? null : null;
          const saved = v.createdDate.slice(0, 10);
          const sx = ax.x(saved);
          return (
            <React.Fragment key={v.id}>
              <div className={`v15-lr${v.id === sel ? " sel" : ""}`} data-vv11="batch-row" data-id={v.id} data-selected={v.id === sel ? "true" : undefined}>
                <button type="button" className="v15-vl" data-vv11="batch-version" onClick={() => onRow(v.id)}>
                  <span className={`v15-n${v.id === inUse ? " on" : ""}`} aria-hidden="true">{n}</span>
                  <span>
                    <b>{v.name}</b>
                    <em data-vv11="batch-line">{sent ? rowBatchesLine(sent, ts.length) : V14.notSent}</em>
                    {wait ? <em data-vv14="row-wait">{stillLine(wait)}</em> : null}
                  </span>
                </button>
                <div className="v15-lt" style={{ "--rows": tall } as React.CSSProperties}>
                  {grid}
                  <i className="td" style={{ left: `${ax.today.at}%` }} />
                  <i className="ln" style={{ left: `${sx}%`, right: `${100 - ax.today.at}%` }} />
                  <i className="sv" style={{ left: `${sx}%` }} data-tip={`Saved ${shortDay(saved)}`} data-vv11="saved" />
                  {ts.map((t) => {
                    const on = here === t;
                    const range = batchRange(t.b.first, t.b.last);
                    const sq = [...t.qs].map((q) => resultGroupOf(q, analytics as Map<string, AnalyticsRow>))
                      .sort((a, b) => RESULT_GROUPS.indexOf(a) - RESULT_GROUPS.indexOf(b));
                    return (
                      <button key={t.b.first} type="button" className={`v15-m${on ? " on" : ""}`} style={{ left: `${ax.x(t.b.first)}%` }}
                        aria-expanded={on} aria-controls={on ? "vv15-bgd" : undefined} aria-label={stackTip(t.b.n, range)} data-tip={stackTip(t.b.n, range)}
                        data-vv11="block" data-id={v.id} data-first={t.b.first} data-n={t.b.n} data-more={t.b.more} data-wait={t.wait}
                        onClick={() => setOpen(on ? null : { id: v.id, first: t.b.first })}>
                        {sq.map((g, i) => <u key={i} data-g={g} style={{ background: colour(g) }} />)}
                        <b>{t.b.n}</b>
                      </button>
                    );
                  })}
                </div>
              </div>
              {here ? (
                <div className="v14-bg-d" id="vv15-bgd" data-vv14="batch-panel" data-id={v.id} data-first={here.b.first}>
                  <div className="v14-bg-dh">
                    <div>
                      <b>{panelHead(here.b.n, batchRange(here.b.first, here.b.last), v.name)}</b>
                      <span>{panelLine(here.replied, here.b.more, here.wait)}</span>
                    </div>
                    <button type="button" className="v14-lnk" data-vv14="batch-results" onClick={() => { setOpen(null); onResults(v.id); }}>{seeAllResultsLine(v.name)}</button>
                    <button type="button" className="v14-ia" aria-label="Close" data-tip="Close" data-vv14="batch-close" onClick={() => setOpen(null)}>{I.x}</button>
                  </div>
                  <div className="v14-bg-dl">
                    {[...here.qs].sort((a, b) => (sentDayOf(a, analytics) ?? "").localeCompare(sentDayOf(b, analytics) ?? "")).map((q) => {
                      const a = agentLine(q, agents);
                      return (
                        <button key={q.id} type="button" className="v14-qrow" data-vv14="batch-q" data-id={q.id} onClick={() => onOpenQuery(q)}>
                          <span className="v14-qi" aria-hidden="true">{a.initials}</span>
                          <span className="v14-qn"><b>{a.name}</b>{a.agency ? <em>{a.agency}</em> : null}</span>
                          <StagePill status={q.status} />
                          <span className="v14-qd">{shortDay(sentDayOf(q, analytics))}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
        <div className="v15-k" data-vv15="key">
          <span>{V15.squareKey}</span>
          {RESULT_GROUPS.map((g) => <span key={g} data-g={g}><u style={{ background: colour(g) }} />{KEY15[g]}</span>)}
        </div>
      </div>
    </section>
  );
};
