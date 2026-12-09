/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v67 (8 Dec; design-refs/submission-packages-v67 `perfTable()`, "v92") — PACKAGE PERFORMANCE, one
 * table. Replaces v63's column chart ("All your packages, side by side", Pk63Chart's component, deleted).
 *
 * One row per package: every live one and every retired one (R1: whichever tab is showing). Columns: Package · Sent ·
 * Replied · Asked for more · What came back · So far.
 * v68 (8 Dec; design-refs/submission-packages-v68 `zPerf`): restyled — no disc, In use / Retired as v68's badges, a slim
 *   bar, the verdict as a chip (lib/packagesV68 VERDICT_GROUP → STAGE_COLOURS). Columns, sorts, rules and words unchanged.
 *
 * ⚠️ EVERY RULE IS AN OLDER ONE: the counts and the verdict are v62's (usePk62 `info`), the order is v63's `chartOrder`
 *    (Sent = Most sent, the default; Replied = Most replied; Asked for more = Most successful; one direction; packages that
 *    went out always above those that have not), the line under the heading is v63's `chartBandLine`, the leader is
 *    versionsV11's `mostAskedForMore`, and the bar is the open package's (lib/stageColours through GROUP_STAGE).
 * ⚠️ NO PERCENTAGES, not even in the markup: the bar's length is a custom property (`--share`, 0–1) that pk67.css turns
 *    into a width, floored at 28px.
 * ⚠️ `data-pk62="table"` is on the section: `?tab=tracking` scrolls to it (SubmissionPackages' deep links).
 * v69 (9 Dec; design-refs/packages-synopses-v69 "v102"): EVERY NAME IS A BUTTON, a retired one too. Pressing it opens
 *   the package in the workspace (on the Retired tab if retired) with "My packages" at the top (SubmissionPackages
 *   `toMine`). Hovering a row underlines its name; only the name is the control. The hover box sits above its segment,
 *   centred, over everything (pk67.css).
 */
import React, { useMemo, useState } from "react";
import { NOT_SENT, chartBandLine, chartOrder, segmentTip, type ChartSort } from "../../../lib/packagesV63";
import { LEADER_PILL, NEEDS_LETTER_OUT, PERF_COLUMNS, PERF_DEFAULT_SORT, PERF_HEADING, barShare, perfContents } from "../../../lib/packagesV67";
import { RESULT_GROUPS, RESULT_LABEL, resultBarLabel, resultGroupOf, type ResultGroup } from "../../../lib/queryLetters";
import { STAGE_COLOURS, STAGE_INK } from "../../../lib/stageColours";
import { mostAskedForMore } from "../../../lib/versionsV11";
import type { SubmissionPackage } from "../../../types";
import { I6 } from "../../letters/v6/LettersV6";
import type { Pk26Model } from "../v26/usePk26Model";
import type { Pk62 } from "../v62/usePk62";
import { GROUP_STAGE } from "../v63/Pk63Chart";
import { IN_USE, RETIRED, VERDICT_GROUP } from "../../../lib/packagesV68";

export const Pk67Perf: React.FC<{
  d: Pk62;
  model: Pick<Pk26Model, "rowsById">;
  /** every live package, then every retired one — the "original order" a tie falls back on */
  pkgs: SubmissionPackage[];
  openId: string | null;
  onOpen: (p: SubmissionPackage) => void;
}> = ({ d, model, pkgs, openId, onOpen }) => {
  const [sort, setSort] = useState<ChartSort>(PERF_DEFAULT_SORT);
  const rows = useMemo(() => pkgs.map((p) => {
    const i = d.info(p);
    const names = new Map(d.whoGot(i).map((w) => [w.id, w.name]));
    const n: Record<ResultGroup, number> = { full: 0, partial: 0, waiting: 0, closed: 0 };
    const who: Record<ResultGroup, string[]> = { full: [], partial: [], waiting: [], closed: [] };
    for (const q of i.queries) {
      const g = resultGroupOf(q, model.rowsById);
      n[g] += 1;
      who[g].push(names.get(q.id) ?? "An agent no longer on file");
    }
    return { p, i, n, who, f: { sent: i.counts.sent, replied: i.counts.replied, asked: i.counts.asked } };
  }), [pkgs, d, model.rowsById]);

  const order = chartOrder(rows, sort, (r) => r.f);
  const sentAll = rows.reduce((s, r) => s + r.f.sent, 0);
  const askedAll = rows.reduce((s, r) => s + r.f.asked, 0);
  const lead = mostAskedForMore(rows.filter((r) => r.f.sent > 0).map((r) => ({ id: r.p.id, more: r.f.asked, sent: r.f.sent })));
  const max = Math.max(0, ...rows.map((r) => r.f.sent));

  return (
    <section className="pk67-pf" aria-labelledby="pk67-pf-h" data-pk62="table" data-pk67="perf" data-sort={sort}>
      <div className="pk67-pf-h">
        <h2 id="pk67-pf-h">{PERF_HEADING}</h2>
        <p data-pk67="perf-line">{chartBandLine(sentAll, askedAll)}</p>
      </div>
      <div className="pk67-pf-c" data-pk67="perf-card">
        <table className="pk67-pft" data-pk67="perf-table">
          <thead>
            <tr>
              {PERF_COLUMNS.map((c) => {
                if (!c.sort) return <th key={c.label} scope="col" data-pk67="th">{c.label}</th>;
                const on = sort === c.sort;
                return (
                  <th key={c.label} scope="col" className="num" aria-sort={on ? "descending" : "none"} data-pk67="th" data-k={c.sort}>
                    <button type="button" aria-pressed={on} data-pk67="sort" data-k={c.sort} onClick={() => setSort(c.sort!)}>{c.label}{I6.down}</button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {order.map(({ p, i, n, who, f }) => {
              const segs = RESULT_GROUPS.filter((g) => n[g] > 0);
              return (
                <tr key={p.id} className={`${f.sent ? "" : "is-unsent"}${i.retired ? " is-ret" : ""}${p.id === openId ? " is-on" : ""}`.trim() || undefined}
                  data-pk67="row" data-id={p.id} data-sent={f.sent} data-replied={f.replied} data-asked={f.asked} data-retired={i.retired ? "true" : undefined}>
                  <th scope="row">
                    <span className="pk67-pf-p">
                      <span className="pk67-pf-n">
                        <button type="button" data-pk67="name" onClick={() => onOpen(p)}>{p.packageName}</button>
                        {i.inUse ? <span className="pk68-badge" data-pk67="in-use">{IN_USE}</span> : null}
                        {i.retired ? <span className="pk68-badge is-r" data-pk67="retired">{RETIRED}</span> : null}
                        <em data-pk67="contents">{perfContents(i.letter?.name ?? null, i.version?.name ?? null)}</em>
                      </span>
                    </span>
                  </th>
                  {f.sent ? (
                    <>
                      <td className="num" data-pk67="sent">{f.sent}</td>
                      <td className="num" data-pk67="replied">{f.replied}</td>
                      <td className="num" data-pk67="asked"><b>{f.asked}</b> of {f.sent}</td>
                      <td>
                        <span className="pk67-bar" role="group" aria-label={resultBarLabel(n)} data-pk67="bar" style={{ "--share": barShare(f.sent, max) } as React.CSSProperties}>
                          {segs.map((g) => {
                            const st = STAGE_COLOURS[GROUP_STAGE[g]];
                            const tip = `${segmentTip(RESULT_LABEL[g], n[g], f.sent)}\n${who[g].join(", ")}`;
                            return (
                              <span key={g} className="pk65-sg" data-pk67="seg" data-g={g} data-n={n[g]} tabIndex={0} role="img" aria-label={tip.replace("\n", ". ")}
                                data-tip={tip} style={{ flex: n[g], "--sg-bg": st.band, "--sg-edge": st.edge, "--sg-ink": STAGE_INK } as React.CSSProperties}>
                                <b>{n[g]}</b>
                              </span>
                            );
                          })}
                        </span>
                      </td>
                      <td className="pk67-pf-v" data-pk67="so-far">
                        {i.verdict ? (() => {
                          /* v68: the verdict as a chip in the colour of the result it reads like (STAGE_COLOURS) */
                          const vc = STAGE_COLOURS[GROUP_STAGE[VERDICT_GROUP[i.verdict.kind]]];
                          return <span className="pk68-vd" data-pk67="verdict" data-kind={i.verdict.kind} style={{ background: vc.tint, boxShadow: `inset 0 0 0 1px ${vc.edge}` }}>{i.verdict.heading}</span>;
                        })() : null}
                        {lead === p.id ? <span className="pk63-vd" data-pk67="leader">{I6.check}{LEADER_PILL}</span> : null}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="num" data-pk67="sent">0</td>
                      <td className="num" data-pk67="replied">–</td>
                      <td className="num" data-pk67="asked">–</td>
                      <td colSpan={2} className="pk67-pf-no" data-pk67="unsent">{p.queryLetterVersionId ? NOT_SENT : NEEDS_LETTER_OUT}</td>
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
