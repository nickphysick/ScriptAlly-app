/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v15 (9 Dec; design-refs/versions-v15 `seenHtml()` / `seenLow()` "steps", screens 16, 16b) — WHAT AGENTS
 * HAVE SEEN, in place of v14's "Samples sent": the sentence, the whole-manuscript bar (Page 1 to the end, shaded darker
 * where more agents have read), then one row per sample, shortest first, the full manuscript last.
 *
 * ⚠️ EVERY FIGURE IS lib/versionsV15 `seenOf` over the version's counted queries. Nothing is stored or counted anew.
 */
import React from "react";
import type { Seen } from "../../../lib/versionsV15";
import { THE_END, V15, lenWords, nothingSeenLine, seenSentence, sentToLine } from "../../../lib/versionsV15";

export const V15Seen: React.FC<{ s: Seen; total: number | null; name: string }> = ({ s, total, name }) => {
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
      {total != null && (s.segs.length || s.fullN) ? (
        <div className={`v15-sn-w${s.fullN ? " all" : ""}`} data-vv15="seen-bar">
          <div className="v15-sn-t" role="img" aria-label={line ? `${line.bold}${line.rest}` : V15.seen}>
            {s.segs.map((g) => {
              const w = ((g.to - prev) / total) * 100;
              prev = g.to;
              return <i key={g.to} className={`t${g.tone}`} style={{ width: `${w}%` }} data-k={g.k} />;
            })}
          </div>
          <div className="v15-sn-e"><span>{V15.page1}</span><span>{THE_END(total)}</span></div>
        </div>
      ) : null}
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
