/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v15 (9 Dec; design-refs/versions-v15 `seenHtml()` / `seenLow()` "steps", screens 16, 16b) — WHAT AGENTS
 * HAVE SEEN, in place of v14's "Samples sent": the sentence, the whole-manuscript bar (Page 1 to the end, shaded darker
 * where more agents have read), then one row per sample, shortest first, the full manuscript last.
 *
 * ⚠️ EVERY FIGURE IS lib/versionsV15 `seenOf` over the version's counted queries. Nothing is stored or counted anew.
 * ⚠️ v15.2 (Nick, 9 Dec): ALWAYS THREE PARTS — the sentence, the whole-manuscript bar, the rows. The total is the
 *    version's word count, else the manuscript's (`seenTotal`). With neither, the bar is an empty track and a line under
 *    it offers "Add a word count" (this version's Edit, on the word count; Original has no Edit, so no link). The shading
 *    is capped at the end of the bar.
 */
import React from "react";
import type { Seen } from "../../../lib/versionsV15";
import { THE_END, V15, lenWords, nothingSeenLine, seenSentence, sentToLine } from "../../../lib/versionsV15";

export const V15Seen: React.FC<{ s: Seen; total: number | null; name: string; onAddWords?: (() => void) | null }> = ({ s, total, name, onAddWords }) => {
  if (!s.rows.length) return <p className="v14-none" data-vv15="seen-none">{nothingSeenLine(name)}</p>;
  const line = seenSentence(s, total);
  const maxP = s.maxP?.words ?? 0;
  const hasFull = s.rows.some((r) => r.full);
  /* partial bars are scaled to the longest partial; with a full row they stop at 76% so the full one stays longest */
  const scale = hasFull ? 76 : 100;
  let prev = 0;
  return (
    <div className="v15-sn" data-vv15="seen">
      {line ? <p className="v15-sn-h" data-vv15="seen-line" data-max={maxP || undefined}><b>{line.bold}</b>{line.rest}</p> : null}
      {total != null ? (
        <div className={`v15-sn-w${s.fullN ? " all" : ""}`} data-vv15="seen-bar" data-total={total}>
          <div className="v15-sn-t" role="img" aria-label={line ? `${line.bold}${line.rest}` : V15.seen}>
            {s.segs.map((g) => {
              const to = Math.min(g.to, total);
              const w = (Math.max(0, to - prev) / total) * 100;
              prev = to;
              return w > 0 ? <i key={g.to} className={`t${g.tone}`} style={{ width: `${w}%` }} data-k={g.k} /> : null;
            })}
          </div>
          <div className="v15-sn-e"><span>{V15.page1}</span><span>{THE_END(total)}</span></div>
        </div>
      ) : (
        <div className="v15-sn-w" data-vv15="seen-bar" data-total="">
          <div className="v15-sn-t" aria-hidden="true" />
          <p className="v15-sn-add" data-vv15="add-words">
            {onAddWords ? <button type="button" className="v14-lnk" data-vv15="add-words-link" onClick={onAddWords}>{V15.addWords}</button> : V15.addWords}
            {V15.addWordsRest}
          </p>
        </div>
      )}
      <ul className="v15-sq" aria-label={`Samples sent with ${name}`} data-vv8="samples">
        {s.rows.map((r) => (
          <li key={r.label} className={r.full ? "fu" : undefined} data-vv8="sample" data-vv15="seen-row" data-words={r.len?.words}>
            <b data-vv8="sample-label">{r.full ? "Full manuscript" : r.label}</b>
            <span className="v15-sq-b">{r.len ? <i style={{ width: `${r.full ? 100 : Math.max(1.2, maxP ? (r.len.words / maxP) * scale : 0)}%` }} /> : null}</span>
            <em>{r.len ? lenWords(r.len) : ""}</em>
            <u data-vv8="sample-n" data-n={r.n}>{sentToLine(r.n)}</u>
          </li>
        ))}
      </ul>
    </div>
  );
};
