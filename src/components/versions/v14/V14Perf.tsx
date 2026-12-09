/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v14 (8 Dec; design-refs/versions-v14 `perfHtml()`, screens 10, 10b) — VERSION PERFORMANCE, one table. Shown
 * only when two or more versions have gone out. One row per version, live and archived.
 *
 * Columns: Version · Sent · Replied · Asked for more · What came back · So far. Sort by Sent (the default), Replied or
 * Asked for more (by share, unsent last); ties by more sent, then lower number (lib/versionsV14 `perfOrder`). Not saved.
 *
 * ⚠️ EVERY FIGURE IS `versionFacts` (via `factsCounts`); the bar is the list card's (the same result groups), its length
 *    in proportion to the most-sent version, as a custom property — no percentage in the markup.
 * ⚠️ A LIVE NAME IS A BUTTON (it opens the version in the workspace and scrolls there); an archived name is plain text.
 * ⚠️ NOTHING HERE WRITES.
 */
import React, { useMemo, useState } from "react";
import type { AnalyticsRow } from "../../../lib/analytics";
import type { V2Version } from "../../../lib/bookVersions";
import type { VersionFacts } from "../../../lib/versionsV2";
import { factsCounts } from "../../../lib/versionsV6";
import { V14, perfLine, perfOrder, perfVersionLine, type PerfSort } from "../../../lib/versionsV14";
import { UsePill } from "../../letters/v6/LettersV6";
import { ArchivedPill, MostMark, ResultBar, VerdictChip, groupsOf } from "./V14Work";

const DOWN = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;
const SORTS: readonly (PerfSort | null)[] = [null, "sent", "replied", "more", null, null];

/** two or more versions have gone out */
export const perfShown = (versions: readonly V2Version[], facts: ReadonlyMap<string, VersionFacts>): boolean =>
  versions.filter((v) => (facts.get(v.id)?.n ?? 0) > 0).length >= 2;

export const V14Perf: React.FC<{
  versions: readonly V2Version[];
  facts: ReadonlyMap<string, VersionFacts>;
  rows: ReadonlyMap<string, AnalyticsRow>;
  nums: ReadonlyMap<string, number>;
  inUse: string | null;
  most: string | null;
  onOpen: (id: string) => void;
}> = ({ versions, facts, rows, nums, inUse, most, onOpen }) => {
  const [sort, setSort] = useState<PerfSort>("sent");
  const by = useMemo(() => new Map(versions.map((v) => [v.id, v])), [versions]);
  const list = useMemo(() => versions.map((v) => {
    const f = facts.get(v.id)!;
    const c = factsCounts(f);
    return { v, f, c, fig: { n: nums.get(v.id) ?? 0, sent: c.sent, replied: c.replied, more: c.more } };
  }), [versions, facts, nums]);
  const order = perfOrder(list, sort, (r) => r.fig);
  const T = list.reduce((s, r) => s + r.c.sent, 0);
  const M = list.reduce((s, r) => s + r.c.more, 0);
  const max = Math.max(1, ...list.map((r) => r.c.sent));

  return (
    <section className="v14-pf" aria-labelledby="vv14-pf-h" data-vv14="perf" data-sort={sort}>
      <div className="v14-sec-h">
        <h2 id="vv14-pf-h">{V14.perf}</h2>
        <p data-vv14="perf-line">{perfLine(T, M)}</p>
      </div>
      <div className="v14-box">
        <table className="v14-pft" data-vv14="perf-table">
          <thead>
            <tr>
              {V14.perfCols.map((label, i) => {
                const k = SORTS[i];
                if (!k) return <th key={label} scope="col">{label}</th>;
                const on = sort === k;
                return (
                  <th key={label} scope="col" className="num" aria-sort={on ? "descending" : "none"} data-vv14="th" data-k={k}>
                    <button type="button" aria-pressed={on} data-vv14="sort" data-k={k} onClick={() => setSort(k)}>{label}{DOWN}</button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {order.map(({ v, f, c, fig }) => {
              const parent = v.parentId ? by.get(v.parentId) ?? null : null;
              return (
                <tr key={v.id} className={c.sent ? undefined : "unsent"} data-vv14="perf-row" data-id={v.id}
                  data-sent={c.sent} data-replied={c.replied} data-more={c.more} data-archived={v.archived ? "true" : undefined}>
                  <th scope="row">
                    <span className="v14-pf-n">
                      {v.archived ? <b data-vv14="perf-name">{v.name}</b>
                        : <button type="button" data-vv14="perf-name" onClick={() => onOpen(v.id)}>{v.name}</button>}
                      {!v.archived && v.id === inUse ? <UsePill /> : null}
                      {v.archived ? <ArchivedPill /> : null}
                      <em>{perfVersionLine(fig.n, v.changes.length, parent ? parent.name : null)}</em>
                    </span>
                  </th>
                  {c.sent ? (<>
                    <td className="num" data-vv14="perf-sent">{c.sent}</td>
                    <td className="num" data-vv14="perf-replied">{c.replied}</td>
                    <td className="num" data-vv14="perf-more"><b>{c.more}</b> of {c.sent}</td>
                    <td><span className="v14-pfb" style={{ "--share": c.sent / max } as React.CSSProperties}><ResultBar g={groupsOf(f.qs, rows)} className="v14-bar" probe="perf-bar" /></span></td>
                    <td className="v14-pf-v" data-vv14="so-far"><VerdictChip c={c} />{most === v.id ? <MostMark /> : null}</td>
                  </>) : (<>
                    <td className="num" data-vv14="perf-sent">0</td>
                    <td className="num" data-vv14="perf-replied">–</td>
                    <td className="num" data-vv14="perf-more">–</td>
                    <td className="v14-pf-no" colSpan={2} data-vv14="so-far">{V14.notSent}</td>
                  </>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
