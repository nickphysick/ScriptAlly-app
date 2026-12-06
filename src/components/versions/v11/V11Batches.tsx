/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v11 (6 Dec; design-refs/versions-v11, screens 02, 08, 12) — "WHEN THEY WENT AND WHERE THEY'RE AT": batches
 * by month. It replaces v7's timeline (V7Timeline) and the "How your versions connect" section (V7Tree), both deleted
 * in the same commit. A white card: a navy head row ("Version", then one column per calendar month), one row per live
 * version in number order. A batch (lib/versionsV11 `batchesOf`: each query sent within 6 days of the one before) is
 * one block in the month of its first query: "{n} sent", its dates, and "{k} asked for more" only when k > 0.
 *
 * ⚠️ NO PER-QUERY BARS, NO COLOUR KEY, NO "TODAY" LINE.
 * ⚠️ NOTHING HERE WRITES. A row selects its version; a block selects it, switches the open version to "Results" and
 *    brings the list and the open version into view (the page does all three).
 */
import React from "react";
import type { V2Version } from "../../../lib/bookVersions";
import { V11, batchRange, batchesLine, monthKey, type Batch, type MonthCol } from "../../../lib/versionsV11";
import { shortDay } from "../v2Bits";
import { SectionHead } from "../v8/V8Parts";
import { NumDisc } from "./V11List";

export interface BatchRow { v: V2Version; n: number; sent: number; batches: Batch[] }

export const V11Batches: React.FC<{
  rows: readonly BatchRow[];
  months: readonly MonthCol[];
  inUse: string | null;
  sel: string | null;
  onRow?: (id: string) => void;
  onBlock?: (id: string) => void;
  /** day one's picture: no section heading */
  picture?: boolean;
}> = ({ rows, months, sel, onRow, onBlock, picture }) => {
  const cols = { gridTemplateColumns: `var(--v11-ac) repeat(${months.length}, minmax(var(--v11-mc), 1fr))` } as React.CSSProperties;
  const card = (
    <div className="v11-bgw" data-vv11="batches-scroll">
      <div className="v11-bg" data-vv11="batches" role="table" aria-label={V11.whenHeading}>
        <div className="v11-bg-h" role="row" style={cols}>
          <span role="columnheader">Version</span>
          {months.map((m) => <span key={m.key} role="columnheader" data-vv11="month" data-key={m.key}>{m.label}</span>)}
        </div>
        {rows.map(({ v, n, sent, batches }) => {
          const savedKey = monthKey(v.createdDate.slice(0, 10));
          return (
            <div key={v.id} className={`v11-bg-r${v.id === sel ? " sel" : ""}`} role="row" style={cols} data-vv11="batch-row" data-id={v.id} data-selected={v.id === sel ? "true" : undefined}>
              <span role="rowheader" className="v11-bg-vc">
                <button type="button" className="v11-bg-v" data-vv11="batch-version" onClick={onRow ? () => onRow(v.id) : undefined}>
                  <NumDisc n={n} on={v.id === sel} />
                  <span><b>{v.name}</b><em data-vv11="batch-line">{batchesLine(sent, batches.length)}</em></span>
                </button>
              </span>
              {months.map((m) => {
                const here = batches.filter((b) => monthKey(b.first) === m.key);
                return (
                  <span key={m.key} role="cell" className={`v11-bg-c${m.key < savedKey ? " pre" : ""}`} data-vv11="cell" data-key={m.key}>
                    {m.key === savedKey ? <span className="v11-bg-s" data-vv11="saved">Saved {shortDay(v.createdDate.slice(0, 10))}</span> : null}
                    {here.map((b) => (
                      <button key={b.first} type="button" className="v11-bg-b" data-vv11="block" data-id={v.id} data-first={b.first} data-n={b.n} data-more={b.more}
                        onClick={onBlock ? () => onBlock(v.id) : undefined}>
                        <b>{b.n} sent</b>
                        <span>{batchRange(b.first, b.last)}</span>
                        {b.more ? <em data-vv11="block-more">{b.more} asked for more</em> : null}
                      </button>
                    ))}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
  if (picture) return card;
  return (
    <section className="v11-sec" data-vv11="batches-sec" aria-label={V11.whenHeading}>
      <SectionHead title={V11.whenHeading} line={V11.whenLine} probe="batches-head" art="versions-batches" />
      {card}
    </section>
  );
};
