/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 Phase 3 (7 Dec; design-refs/submission-packages-v63 `sideBySide()`, the columns) — "ALL YOUR
 * PACKAGES, SIDE BY SIDE" as a stacked column chart. Replaces v62's table (Pk62Table, deleted).
 *
 * One column per package: every live one, and every retired one that went out. A shared baseline; a column's height is
 * its queries sent ÷ the most any package sent; its stack, bottom to top, is Query letters' four groups (`resultGroupOf`,
 * unchanged): asked for the full, asked for a partial, waiting to hear, closed with no request.
 *
 * ⚠️ THE SEGMENTS' COLOURS ARE lib/stageColours': fill = the stage's `band`, the 1px inner edge = its `edge`, the count
 *    in STAGE_INK. full → full, partial → partial, waiting → queried, closed → closed. Passed in as custom properties so
 *    the hover outline (CSS) can replace the edge. NO LEGEND: each segment names itself on hover and focus.
 * ⚠️ EVERY "x of y" IS ASKED ÷ SENT. No percentages.
 * ⚠️ UNSENT PACKAGES ALWAYS COME LAST (lib/packagesV63 `chartOrder`). The sort is not remembered.
 * ⚠️ `data-pk62="table"` stays on the section: `?tab=tracking` scrolls to it (SubmissionPackages' deep links).
 */
import React, { useMemo, useState } from "react";
import { needsOf } from "../../../lib/packagesV62";
import {
  CHART_HEADING, CHART_SORTS, NOT_SENT, axisStep, chartBandLine, chartContents, chartOrder, ifAskedLine, segmentTip,
  type ChartSort,
} from "../../../lib/packagesV63";
import { RESULT_GROUPS, RESULT_LABEL, resultGroupOf, type ResultGroup } from "../../../lib/queryLetters";
import { STAGE_COLOURS, STAGE_INK, type Stage } from "../../../lib/stageColours";
import { mostAskedForMore } from "../../../lib/versionsV11";
import { plotHeight } from "../../../lib/packagesV65";
import type { SubmissionPackage } from "../../../types";
import { I6, UsePill } from "../../letters/v6/LettersV6";
import type { Pk26Model } from "../v26/usePk26Model";
import type { Pk62 } from "../v62/usePk62";
import { PkgDisc } from "../v65/Pk65List";

/** a group's stage colour (the brief's mapping) */
export const GROUP_STAGE: Record<ResultGroup, Stage> = { full: "full", partial: "partial", waiting: "queried", closed: "closed" };

/** a segment's least height (px) — the ref's `.vstk .sg2` min-height. v65: the plot's height follows the data
    (lib/packagesV65 `plotHeight`: 40px a query, 120 to 220), as the v65 reference's `--ph` does. */
export const SEG_MIN = 24;
const SEG_GAP = 2;
/** px to two places (in px, not %, so the page carries no "%" even in its markup) */
const px = (n: number): number => Math.round(n * 100) / 100;

export const Pk63Chart: React.FC<{
  d: Pk62;
  model: Pick<Pk26Model, "rowsById">;
  /** live packages, then the retired ones that went out — the "original order" a tie falls back on */
  pkgs: SubmissionPackage[];
  onOpen: (p: SubmissionPackage) => void;
}> = ({ d, model, pkgs, onOpen }) => {
  const [sort, setSort] = useState<ChartSort>("sent");
  const cols = useMemo(() => pkgs.map((p, at) => {
    const i = d.info(p);
    const names = new Map(d.whoGot(i).map((w) => [w.id, w.name]));
    const n: Record<ResultGroup, number> = { full: 0, partial: 0, waiting: 0, closed: 0 };
    const who: Record<ResultGroup, string[]> = { full: [], partial: [], waiting: [], closed: [] };
    for (const q of i.queries) {
      const g = resultGroupOf(q, model.rowsById);
      n[g] += 1;
      who[g].push(names.get(q.id) ?? "An agent no longer on file");
    }
    return { p, at, i, n, who, f: { sent: i.counts.sent, replied: i.counts.replied, asked: i.counts.asked } };
  }), [pkgs, d, model.rowsById]);

  const order = chartOrder(cols, sort, (c) => c.f);
  const sentAll = cols.reduce((s, c) => s + c.f.sent, 0);
  const askedAll = cols.reduce((s, c) => s + c.f.asked, 0);
  const lead = mostAskedForMore(cols.filter((c) => c.f.sent > 0).map((c) => ({ id: c.p.id, more: c.f.asked, sent: c.f.sent })));
  const max = Math.max(1, ...cols.map((c) => c.f.sent));
  const plotH = plotHeight(max);
  const step = axisStep(max, plotH);
  const ticks: number[] = [];
  for (let t = 0; t <= max; t += step) ticks.push(t);
  /* a faint line at each whole number while they stand 6px apart, else at each label */
  const lineEvery = plotH / max >= 6 ? 1 : step;

  return (
    <section className="pk63-sbs" aria-labelledby="pk63-sbs-h" data-pk62="table" data-pk63="chart" data-sort={sort}>
      <h2 id="pk63-sbs-h" className="pk63-sbs-h">{CHART_HEADING}</h2>
      <div className="pk63-sbt">
        <div className="pk63-sbt-in">
          <div className="pk63-chh" data-pk63="chart-band">
            <span data-pk63="chart-line">{chartBandLine(sentAll, askedAll)}</span>
            {sentAll ? (
              <span className="pk63-sob">
                <span id="pk63-sob-l">Sort by</span>
                <span className="ql7-tog pk63-sgc" role="group" aria-labelledby="pk63-sob-l" data-pk63="sort">
                  {CHART_SORTS.map((s) => (
                    <button key={s.k} type="button" aria-pressed={sort === s.k} data-k={s.k} onClick={() => setSort(s.k)}>{s.label}</button>
                  ))}
                </span>
              </span>
            ) : null}
          </div>
          <div className="pk63-vscroll" data-pk63="chart-scroll">
            <div className="pk63-vch" data-none={sentAll ? undefined : "1"}
              style={{ "--n": order.length, "--pk63-plot": `${plotH}px`, "--pk63-gl": `${px((plotH * lineEvery) / max)}px` } as React.CSSProperties}>
              <div className="pk63-vax" aria-hidden="true">
                {sentAll ? ticks.map((t) => <span key={t} style={{ bottom: `${px((plotH * t) / max)}px` }}>{t}</span>) : null}
              </div>
              {order.map((c) => {
                const { p, at, i, n, who, f } = c;
                const segs = RESULT_GROUPS.filter((g) => n[g] > 0);
                const least = segs.length * SEG_MIN + Math.max(0, segs.length - 1) * SEG_GAP;
                const extras = [...(i.synopsis ? [i.synopsis.name] : []), ...i.extras];
                const asked = ifAskedLine(extras);
                return (
                  <div key={p.id} className="pk63-vc" data-pk63="col" data-id={p.id} data-i={at} data-sent={f.sent} data-replied={f.replied} data-asked={f.asked} onClick={() => onOpen(p)}>
                    <span className="pk63-vtop">
                      {f.sent
                        ? <span className="pk63-cres" data-pk63="col-fig"><b>{f.asked}</b> of <b>{f.sent}</b> asked for more</span>
                        : <span className="pk63-cno" data-pk63="col-none">{needsOf(p) ?? NOT_SENT}</span>}
                      {lead === p.id ? <span className="pk63-vd" data-pk63="leader">{I6.check}Most asked for more</span> : null}
                    </span>
                    <span className="pk63-vplot" data-pk63="plot">
                      {f.sent ? (
                        <span className="pk63-vstk" data-pk63="stack" style={{ height: `${px(Math.max((plotH * f.sent) / max, least))}px` }}>
                          {segs.map((g) => {
                            const st = STAGE_COLOURS[GROUP_STAGE[g]];
                            const tip = `${segmentTip(RESULT_LABEL[g], n[g], f.sent)}\n${who[g].join(", ")}`;
                            return (
                              <span key={g} className="pk63-sg" data-pk63="chart-seg" data-g={g} tabIndex={0} role="img" aria-label={tip.replace("\n", ". ")}
                                data-tip={tip} style={{ flex: n[g], "--sg-bg": st.band, "--sg-edge": st.edge, "--sg-ink": STAGE_INK } as React.CSSProperties}>
                                <b>{n[g]}</b>
                              </span>
                            );
                          })}
                        </span>
                      ) : <span className="pk63-vnone" data-pk63="stub" />}
                    </span>
                    <span className="pk63-vlab">
                      <PkgDisc p={p} on={i.inUse} />
                      <button type="button" className="pk63-vname" data-pk63="col-name">{p.packageName}</button>
                      {i.inUse ? <span className="pk63-tgs"><UsePill /></span>
                        : i.retired ? <span className="pk63-tgs"><span className="pk63-rtd" data-pk63="col-retired">Retired</span></span> : null}
                      <span className="pk63-init">{chartContents(i.letter?.name ?? null, i.version?.name ?? null)}{asked ? <><br />{asked}</> : null}</span>
                      {i.verdict ? <span className="pk63-cvd" data-pk63="col-verdict">{i.verdict.heading}</span> : null}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
