/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v69 (design-refs/comps-v69/comparable-titles-v69.html: `perf()`, `.v8tb`) — "Comp performance", 48
 * under the workspace card, shown only when two or more comps have gone out with queries. A table in a white card: one
 * row per comp that has gone out — the title (a button that opens the panel) with its "In your letter" pill and "author ·
 * year" under it; Shares "x of y" (a dash for a comp that needs details); Sent; Asked for more "x of y"; the outcomes bar
 * (8 high, at least 90 wide, the panel's four outcomes); and the blush "Most asked for more" chip on the one comp with the
 * highest share (ties: more sent; no chip when nobody asked for more).
 *
 * Sorting: each heading is a real button with `aria-sort` and an arrow when sorted. Opens on Asked for more, highest
 * first; a first press on the title sorts A to Z (a leading "The " or "A " ignored), on a number highest first; a second
 * press reverses. Ties fall back to more sent. Under 1180 the Shares column is not shown; a table that still does not
 * fit scrolls inside its card.
 *
 * ⚠️ EVERY FIGURE IS THE CARD'S AND THE PANEL'S: `results` is compResults69 and the match is the page's compMatch.
 */
import React, { useState } from "react";
import type { Item46 } from "../../../lib/compsLibrary46";
import { byLine57, CURRENT_PILL57, ResultsBar69 } from "../comps57/CompCard57";
import type { PanelResults57 } from "../comps57/CompPanel57";
import { LEAD_CHIP69, PERF_H69, PERF_SUB69 } from "./compsCopy67";

export type PerfKey69 = "name" | "shares" | "sent" | "share";
type Row69 = { i: Item46; r: PanelResults57 };

const KEY69: Record<PerfKey69, (x: Row69) => number | string> = {
  name: (x) => x.i.row.comp.title.replace(/^(The|A) /, ""),
  shares: (x) => (x.i.m.status === "needs" || !x.i.m.of ? -1 : x.i.m.n / x.i.m.of),
  sent: (x) => x.r.sent,
  share: (x) => x.r.more / x.r.sent,
};

/** the rows that have gone out, sorted (d: 1 ascending, -1 descending; ties: more sent first) */
export function perfRows69(items: readonly Item46[], results: Map<string, PanelResults57>, k: PerfKey69, d: 1 | -1): Row69[] {
  const out = items.flatMap((i) => { const r = results.get(i.row.key); return r && r.sent > 0 ? [{ i, r }] : []; });
  return out.sort((a, b) => {
    const x = KEY69[k](a), y = KEY69[k](b);
    return ((x < y ? -1 : x > y ? 1 : 0) * d) || (b.r.sent - a.r.sent);
  });
}

/** the one comp with the highest share asked for more (ties: more sent); none when nobody asked for more */
export function leadKey69(rows: readonly Row69[]): string | null {
  const lead = [...rows].sort((a, b) => (b.r.more / b.r.sent - a.r.more / a.r.sent) || (b.r.sent - a.r.sent))[0];
  return lead && lead.r.more > 0 ? lead.i.row.key : null;
}

export const CompsPerf69: React.FC<{
  items: readonly Item46[];
  results: Map<string, PanelResults57>;
  onOpen: (key: string) => void;
}> = ({ items, results, onOpen }) => {
  const [sortBy, setSortBy] = useState<{ k: PerfKey69; d: 1 | -1 }>({ k: "share", d: -1 });
  const rows = perfRows69(items, results, sortBy.k, sortBy.d);
  if (rows.length < 2) return null;
  const lead = leadKey69(rows);
  const press = (k: PerfKey69) => setSortBy((s) => (s.k === k ? { k, d: s.d === 1 ? -1 : 1 } : { k, d: k === "name" ? 1 : -1 }));
  const th = (k: PerfKey69, label: string, num: boolean) => {
    const on = sortBy.k === k;
    return (
      <th className={num ? "cp69-n" : undefined} aria-sort={on ? (sortBy.d > 0 ? "ascending" : "descending") : "none"} data-cp="perf-th" data-k={k}>
        <button type="button" onClick={() => press(k)}>{label}{on ? <i aria-hidden="true">{sortBy.d > 0 ? "↑" : "↓"}</i> : null}</button>
      </th>
    );
  };
  return (
    <section className="cp69-sec" aria-labelledby="cp69-perf-h" data-cp="perf">
      <h2 className="cp69-s" id="cp69-perf-h">{PERF_H69}</h2>
      <p className="cp69-sl">{PERF_SUB69}</p>
      <div className="cp69-tb" data-cp="perf-card">
        <table>
          <thead>
            <tr>
              {th("name", "Comparable title", false)}
              {th("shares", "Shares", true)}
              {th("sent", "Sent", true)}
              {th("share", "Asked for more", true)}
              <th>Outcomes</th>
              <th aria-label="Note" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ i, r }) => (
              <tr key={i.row.key} data-cp="perf-row" data-key={i.row.key}>
                <td>
                  <button type="button" className="cp69-pn" data-cp="perf-open" data-cx-key={`perf:${i.row.key}`} onClick={() => onOpen(i.row.key)}>
                    <b>{i.row.comp.title}</b>{i.current ? <span className="cp69-kp">{CURRENT_PILL57}</span> : null}
                  </button>
                  <em>{byLine57(i.row.comp.author, i.row.comp.year)}</em>
                </td>
                <td className="cp69-n" data-cp="perf-shares">{i.m.status === "needs" ? "–" : <><b>{i.m.n}</b> of {i.m.of}</>}</td>
                <td className="cp69-n" data-cp="perf-sent">{r.sent}</td>
                <td className="cp69-n" data-cp="perf-more"><b>{r.more}</b> of {r.sent}</td>
                <td><ResultsBar69 r={r} cls="cp69-bar cp69-pb" probe="perf-bar" /></td>
                <td>{i.row.key === lead ? <span className="cp69-vch" data-cp="perf-lead">{LEAD_CHIP69}</span> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
