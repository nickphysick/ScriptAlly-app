/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Synopses v1 — Synopsis performance (brief E; ref `yPerf`): Package performance's table (packages/v67/Pk67Perf, its
 * classes and pk67.css) with one row per synopsis. Shown when two or more synopses have gone out (`perfShown`).
 * ⚠️ NOTHING NEW IS RULED HERE: the figures are lib/synopsesV1 rows (countsOf / verdictOf), the order is v63's
 *    `chartOrder`, the leader is versionsV11's `mostAskedForMore` (`leaderOf`), the line under the heading is
 *    `perfLine`, the bar and its hover box are Package performance's. Every name opens that synopsis above.
 */
import React, { useMemo, useState } from "react";
import { NOT_SENT, chartOrder, segmentTip, type ChartSort } from "../../lib/packagesV63";
import { LEADER_PILL, PERF_COLUMNS, PERF_DEFAULT_SORT, barShare } from "../../lib/packagesV67";
import { RESULT_GROUPS, RESULT_LABEL, resultBarLabel, resultGroupOf, type ResultGroup } from "../../lib/queryLetters";
import { STAGE_COLOURS, STAGE_INK } from "../../lib/stageColours";
import { agentPrimary } from "../../lib/agentDisplay";
import type { Agent } from "../../types";
import { I6 } from "../letters/v6/LettersV6";
import { GROUP_STAGE } from "../packages/v63/Pk63Chart";
import { RETIRED, VERDICT_GROUP } from "../../lib/packagesV68";
import * as Y from "../../lib/synopsesV1";

export const Syn1Perf: React.FC<{
  rows: readonly Y.SynRow[];
  rowsById: Parameters<typeof resultGroupOf>[1];
  agents: ReadonlyMap<string, Agent>;
  openId: string | null;
  onOpen: (id: string) => void;
}> = ({ rows, rowsById, agents, openId, onOpen }) => {
  const [sort, setSort] = useState<ChartSort>(PERF_DEFAULT_SORT);
  const lines = useMemo(() => rows.map((r) => {
    const n: Record<ResultGroup, number> = { full: 0, partial: 0, waiting: 0, closed: 0 };
    const who: Record<ResultGroup, string[]> = { full: [], partial: [], waiting: [], closed: [] };
    for (const q of r.queries) {
      const g = resultGroupOf(q, rowsById);
      n[g] += 1;
      who[g].push(agentPrimary(agents.get(q.agentId)) || "An agent no longer on file");
    }
    return { r, n, who, f: { sent: r.counts.sent, replied: r.counts.replied, asked: r.counts.asked } };
  }), [rows, rowsById, agents]);
  if (!Y.perfShown(rows)) return null;

  const order = chartOrder(lines, sort, (l) => l.f);
  const tot = Y.perfTotals(rows);
  const lead = Y.leaderOf(rows.filter((r) => r.counts.sent > 0));
  const max = Math.max(0, ...lines.map((l) => l.f.sent));
  const cols = PERF_COLUMNS.map((c, i) => (i === 0 ? { ...c, label: Y.PERF_FIRST_COLUMN } : c));

  return (
    <section className="pk67-pf" aria-labelledby="syn1-pf-h" data-syn1="perf" data-sort={sort}>
      <div className="pk67-pf-h">
        <h2 id="syn1-pf-h" data-syn1="perf-h">{Y.PERF_HEADING}</h2>
        <p data-syn1="perf-line">{Y.perfLine(tot.sent, tot.asked)}</p>
      </div>
      <div className="pk67-pf-c">
        <table className="pk67-pft" data-syn1="perf-table">
          <thead>
            <tr>
              {cols.map((c) => {
                if (!c.sort) return <th key={c.label} scope="col">{c.label}</th>;
                const on = sort === c.sort;
                return (
                  <th key={c.label} scope="col" className="num" aria-sort={on ? "descending" : "none"} data-k={c.sort}>
                    <button type="button" aria-pressed={on} data-syn1="sort" data-k={c.sort} onClick={() => setSort(c.sort!)}>{c.label}{I6.down}</button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {order.map(({ r, n, who, f }) => {
              const segs = RESULT_GROUPS.filter((g) => n[g] > 0);
              return (
                <tr key={r.id} className={`${f.sent ? "" : "is-unsent"}${r.retired ? " is-ret" : ""}${r.id === openId ? " is-on" : ""}`.trim() || undefined}
                  data-syn1="perf-row" data-id={r.id} data-sent={f.sent} data-asked={f.asked}>
                  <th scope="row">
                    <span className="pk67-pf-p">
                      <span className="pk67-pf-n">
                        <button type="button" data-syn1="perf-name" onClick={() => onOpen(r.id)}>{r.name}</button>
                        {r.retired ? <span className="pk68-badge is-r">{RETIRED}</span> : null}
                        <em>{Y.cardLine(r.words, r.pkgs.length)}</em>
                      </span>
                    </span>
                  </th>
                  {f.sent ? (
                    <>
                      <td className="num">{f.sent}</td>
                      <td className="num">{f.replied}</td>
                      <td className="num"><b>{f.asked}</b> of {f.sent}</td>
                      <td>
                        <span className="pk67-bar" role="group" aria-label={resultBarLabel(n)} style={{ "--share": barShare(f.sent, max) } as React.CSSProperties}>
                          {segs.map((g) => {
                            const st = STAGE_COLOURS[GROUP_STAGE[g]];
                            const tip = `${segmentTip(RESULT_LABEL[g], n[g], f.sent)}\n${who[g].join(", ")}`;
                            return (
                              <span key={g} className="pk65-sg" data-g={g} tabIndex={0} role="img" aria-label={tip.replace("\n", ". ")}
                                data-tip={tip} style={{ flex: n[g], "--sg-bg": st.band, "--sg-edge": st.edge, "--sg-ink": STAGE_INK } as React.CSSProperties}>
                                <b>{n[g]}</b>
                              </span>
                            );
                          })}
                        </span>
                      </td>
                      <td className="pk67-pf-v">
                        {r.verdict ? (() => {
                          const vc = STAGE_COLOURS[GROUP_STAGE[VERDICT_GROUP[r.verdict.kind]]];
                          return <span className="pk68-vd" data-kind={r.verdict.kind} style={{ background: vc.tint, boxShadow: `inset 0 0 0 1px ${vc.edge}` }}>{r.verdict.heading}</span>;
                        })() : null}
                        {lead === r.id ? <span className="pk63-vd" data-syn1="leader">{I6.check}{LEADER_PILL}</span> : null}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="num">0</td>
                      <td className="num">–</td>
                      <td className="num">–</td>
                      <td colSpan={2} className="pk67-pf-no">{r.written ? NOT_SENT : Y.NOT_WRITTEN}</td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
