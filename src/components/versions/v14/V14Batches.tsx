/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v14 (8 Dec; design-refs/versions-v14 `beGrid()`, screens 11, 12) — BATCH TRACKING. Replaces "When they went
 * and where they're at" (V11Batches, deleted in the same commit). Shown with two or more live versions.
 *
 * The month grid in a white card with a sand head row: one row per live version in number order; a batch (lib/versionsV11
 * `batchesOf`, the 6-day rule, unchanged) is one block in the month of its first query. A month with no version saved and
 * no batch sent is a narrow column, and a run of them is one column ("Aug–Sep", lib/versionsV14 `batchColumns`); the
 * current month is always full and says "This month".
 *
 * Pressing a block opens a panel under that version's row (one at a time): the batch's queries, each opening the query
 * card. The same block, the panel's close button or Escape closes it. "See all of {name}'s results" opens the version in
 * the workspace and scrolls there.
 *
 * ⚠️ PRESSING A BLOCK NO LONGER SELECTS THE VERSION OR SWITCHES ANYTHING: the open version is unchanged (check 4).
 * ⚠️ A BLOCK'S FIGURES ARE ITS QUERIES' `versionFacts`: replied = in `f.replied`, to reply = the rest.
 * ⚠️ NOTHING HERE WRITES.
 */
import React, { useMemo, useState } from "react";
import type { Agent, Query } from "../../../types";
import type { AnalyticsRow } from "../../../lib/analytics";
import type { V2Version } from "../../../lib/bookVersions";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import type { VersionFacts } from "../../../lib/versionsV2";
import { batchRange, monthKey, sentDayOf, type Batch, type MonthCol } from "../../../lib/versionsV11";
import {
  V14, batchColumns, batchTrackingLine, blockMore, blockWait, panelHead, panelLine, rowBatchesLine, seeResultsLine, stillLine,
} from "../../../lib/versionsV14";
import { I, StagePill } from "../../letters/v5/LettersV5";
import { agentLine, shortDay } from "../v2Bits";
import { ResultBar, groupsOf } from "./V14Work";

export interface BatchRow14 { v: V2Version; n: number; f: VersionFacts; batches: Batch[] }
interface Tally { b: Batch; qs: Query[]; replied: number; wait: number }

const tallyOf = (b: Batch, f: VersionFacts): Tally => {
  const by = new Map(f.qs.map((q) => [q.id, q]));
  const replied = new Set(f.replied.map((q) => q.id));
  const qs = b.ids.map((id) => by.get(id)).filter((q): q is Query => !!q);
  const r = qs.filter((q) => replied.has(q.id)).length;
  return { b, qs, replied: r, wait: qs.length - r };
};

export const V14Batches: React.FC<{
  rows: readonly BatchRow14[];
  months: readonly MonthCol[];
  today: string;
  inUse: string | null;
  sel: string | null;
  analytics: ReadonlyMap<string, AnalyticsRow>;
  agents: Map<string, Agent>;
  onRow: (id: string) => void;
  onResults: (id: string) => void;
  onOpenQuery: (q: Query) => void;
}> = ({ rows, months, today, inUse, sel, analytics, agents, onRow, onResults, onOpenQuery }) => {
  const [open, setOpen] = useState<{ id: string; first: string } | null>(null);
  useEscapeLayer(!!open, () => setOpen(null), ESC_LEVEL.page);
  const tallies = useMemo(() => new Map(rows.map((r) => [r.v.id, r.batches.map((b) => tallyOf(b, r.f))])), [rows]);
  const nowKey = monthKey(today);
  const cols = useMemo(() => {
    const active = new Set<number>();
    for (const r of rows) {
      active.add(monthKey(r.v.createdDate.slice(0, 10)));
      for (const b of r.batches) active.add(monthKey(b.first));
    }
    return batchColumns(months, active, nowKey);
  }, [rows, months, nowKey]);
  const all = [...tallies.values()].flat();
  const B = all.length;
  const W = all.filter((t) => t.wait > 0).length;
  const grid = { gridTemplateColumns: `var(--v14-ac) ${cols.map((c) => (c.quiet ? "64px" : "minmax(var(--v14-mc), 1fr)")).join(" ")}` } as React.CSSProperties;

  return (
    <section className="v14-bt" aria-labelledby="vv14-bt-h" data-vv14="batches" data-vv11="batches-sec">
      <div className="v14-sec-h">
        <h2 id="vv14-bt-h">{V14.batches}</h2>
        {B ? <p data-vv14="batches-line" data-b={B} data-w={W}>{batchTrackingLine(B, W)}</p> : null}
      </div>
      <div className="v14-box v14-bgw" data-vv11="batches-scroll">
        <div className="v14-bg" role="table" aria-label={V14.batches} data-vv11="batches">
          <div className="v14-bg-h" role="row" style={grid}>
            <span role="columnheader">Version</span>
            {cols.map((c) => (
              <span key={c.key} role="columnheader" className={`${c.quiet ? "qt" : ""}${c.now ? " now" : ""}`.trim() || undefined}
                data-vv11="month" data-key={c.key} data-quiet={c.quiet ? "true" : undefined}>
                {c.label}{c.now ? <i>{V14.thisMonth}</i> : null}
              </span>
            ))}
          </div>
          {rows.map(({ v, n }) => {
            const ts = tallies.get(v.id) ?? [];
            const savedKey = monthKey(v.createdDate.slice(0, 10));
            const sent = ts.reduce((s, t) => s + t.qs.length, 0);
            const wait = ts.reduce((s, t) => s + t.wait, 0);
            const here = open && open.id === v.id ? ts.find((t) => t.b.first === open.first) ?? null : null;
            return (
              <React.Fragment key={v.id}>
                <div className={`v14-bg-r${v.id === sel ? " sel" : ""}`} role="row" style={grid} data-vv11="batch-row" data-id={v.id} data-selected={v.id === sel ? "true" : undefined}>
                  <span role="rowheader" className="v14-bg-vc">
                    <button type="button" className="v14-bg-v" data-vv11="batch-version" onClick={() => onRow(v.id)}>
                      <span className={`v14-i${v.id === inUse ? " on" : ""}`} aria-hidden="true">{n}</span>
                      <span>
                        <b>{v.name}</b>
                        <em data-vv11="batch-line">{sent ? rowBatchesLine(sent, ts.length) : V14.notSent}</em>
                        {wait ? <em data-vv14="row-wait">{stillLine(wait)}</em> : null}
                      </span>
                    </button>
                  </span>
                  {cols.map((c) => {
                    if (c.quiet) return <span key={c.key} role="cell" className={`v14-bg-c qt${c.to < savedKey ? " pre" : ""}`} data-vv11="cell" data-key={c.key} />;
                    const blocks = ts.filter((t) => monthKey(t.b.first) === c.key);
                    return (
                      <span key={c.key} role="cell" className={`v14-bg-c${c.key < savedKey ? " pre" : ""}`} data-vv11="cell" data-key={c.key}>
                        {c.key === savedKey ? <span className="v14-bg-s" data-vv11="saved">Saved {shortDay(v.createdDate.slice(0, 10))}</span> : null}
                        {blocks.map((t) => {
                          const on = here === t;
                          return (
                            <button key={t.b.first} type="button" className={`v14-bg-b${on ? " on" : ""}`} aria-expanded={on} aria-controls={on ? "vv14-bgd" : undefined}
                              data-vv11="block" data-id={v.id} data-first={t.b.first} data-n={t.b.n} data-more={t.b.more} data-wait={t.wait}
                              onClick={() => setOpen(on ? null : { id: v.id, first: t.b.first })}>
                              <b>{t.b.n} sent</b>
                              <span>{batchRange(t.b.first, t.b.last)}</span>
                              <ResultBar g={groupsOf(t.qs, analytics)} className="v14-bg-bar" probe="block-bar" />
                              {t.b.more ? <em data-vv11="block-more">{blockMore(t.b.more)}</em> : null}
                              {t.wait ? <span className="v14-bg-w" data-vv14="block-wait">{blockWait(t.wait)}</span> : null}
                            </button>
                          );
                        })}
                      </span>
                    );
                  })}
                </div>
                {here ? (
                  <div className="v14-bg-d" id="vv14-bgd" data-vv14="batch-panel" data-id={v.id} data-first={here.b.first}>
                    <div className="v14-bg-dh">
                      <div>
                        <b>{panelHead(here.b.n, batchRange(here.b.first, here.b.last), v.name)}</b>
                        <span>{panelLine(here.replied, here.b.more, here.wait)}</span>
                      </div>
                      <button type="button" className="v14-lnk" data-vv14="batch-results" onClick={() => { setOpen(null); onResults(v.id); }}>{seeResultsLine(v.name)}</button>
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
        </div>
      </div>
    </section>
  );
};
