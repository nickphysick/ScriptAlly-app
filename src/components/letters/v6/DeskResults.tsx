/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v6, Phase 3 — the desk's right-hand side (design-refs/query-letters-v6: `right()`, `thead()`, `qrow()`):
 * the results block, then "Queries it's gone with" as a table.
 *
 * ⚠️ THE FOUR GROUPS ARE HOW FAR EACH QUERY GOT (Nick, 6 Dec), never its current status: `resultGroups` in lib/queryLetters,
 *    so "Asked for the full" plus "Asked for a partial" is exactly the "asked for more" figure above them. The bar is a
 *    navy ladder, not the status colours. The table still shows each query's CURRENT status pill.
 * ⚠️ NOTHING HERE WRITES. Opening a query, sorting and attaching are the page's.
 */
import React from "react";
import type { Agent, Query } from "../../../types";
import { agentPrimary, agentSecondary } from "../../../lib/agentDisplay";
import { dayMonth } from "../../../lib/dates";
import { dayOfStored } from "../../../lib/versionsV2";
import { RESULT_GROUPS, RESULT_LABEL, attachedOfLine, earlyDaysLine, pctOf, resultBarLabel, type ResultGroup, type SortKey } from "../../../lib/queryLetters";
import { AgentDisc, StagePill } from "../v5/LettersV5";
import { I6 } from "./LettersV6";

export const NOT_SENT_LINE = "Once queries go out with this letter, you’ll see here how many got a reply and how many asked for more.";
export const NO_QUERIES = "No queries yet. When you log a query and pick this letter, it’ll be listed here with its status.";

/* ══ the results block ════════════════════════════════════════════════════════════════════════════════════════════ */
export const ResultsBlock: React.FC<{ sent: number; more: number; groups: Record<ResultGroup, number> }> = ({ sent, more, groups: g }) => {
  if (!sent) {
    return (
      <div className="ql6-st" data-ql6="results" data-sent="0">
        <div><p className="ql6-fig" data-ql6="fig">Not sent yet</p><span className="ql6-early" data-ql6="not-sent">{NOT_SENT_LINE}</span></div>
      </div>
    );
  }
  const early = earlyDaysLine(sent);
  return (
    <div className="ql6-st" data-ql6="results" data-sent={sent} data-more={more}>
      <div className="ql6-pg-h">
        <p className="ql6-fig" data-ql6="fig"><b>{more}</b> of <b>{sent}</b> asked for more</p>
        {early ? <span className="ql6-early" data-ql6="early">{early}</span> : null}
      </div>
      <div className="ql6-sbar" role="img" aria-label={resultBarLabel(g)} data-ql6="bar">
        {RESULT_GROUPS.map((k) => (g[k] ? <i key={k} className={`ql6-k-${k}`} style={{ flex: g[k] }} data-ql6="bar-part" data-k={k} data-n={g[k]} /> : null))}
      </div>
      <div className="ql6-lg" data-ql6="legend">
        {RESULT_GROUPS.map((k) => (
          <div key={k} data-ql6="legend-item" data-k={k} data-n={g[k]}>
            <i className={`ql6-k-${k}`} /><b>{g[k]}</b><em>{pctOf(g[k], sent)}%</em><span>{RESULT_LABEL[k]}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ══ the queries table ════════════════════════════════════════════════════════════════════════════════════════════ */
export interface TableProps {
  /** the letter's queries, already in order (`sortQueries`) */
  rows: readonly Query[];
  sent: number;
  agents: ReadonlyMap<string, Agent>;
  sort: { k: SortKey; d: 1 | -1 };
  bodyRef: React.RefObject<HTMLDivElement | null>;
  fileOf: (q: Query) => string | null;
  attPopFor: string | null;
  onSort: (k: SortKey) => void;
  onOpenQuery: (q: Query) => void;
  onAttach: (q: Query) => void;
  onAttPop: (q: Query, anchor: HTMLElement) => void;
}
const COLS: { k: SortKey; label: string; cls: string }[] = [
  { k: "agent", label: "Agent", cls: "ql6-c12" },
  { k: "status", label: "Status", cls: "" },
  { k: "sent", label: "Sent", cls: "ql6-qd" },
];
export const QueriesTable: React.FC<TableProps> = (p) => {
  const attached = p.rows.filter((q) => !!p.fileOf(q)).length;
  return (
    <div className="ql6-pn ql6-qpn" data-ql6="queries">
      <div className="ql6-ph">
        <h3 className="ql6-h ql6-pn-t">Queries it&rsquo;s gone with</h3>
        {p.sent ? <span data-ql6="attached-line">{attachedOfLine(attached, p.sent)}</span> : null}
      </div>
      {!p.sent ? <p className="ql6-none" data-ql6="no-queries">{NO_QUERIES}</p> : (<>
        <div className="ql6-qrow ql6-th" data-ql6="thead">
          {COLS.map((c) => {
            const on = p.sort.k === c.k;
            return (
              <button key={c.k} type="button" className={`ql6-th-b${c.cls ? ` ${c.cls}` : ""}`} data-ql6="sort" data-k={c.k} data-on={on ? (p.sort.d > 0 ? "asc" : "desc") : undefined}
                aria-label={`Sort by ${c.label.toLowerCase()}`} onClick={() => p.onSort(c.k)}>
                {c.label}<i className={`ql6-ar${on ? " on" : ""}${on && p.sort.d < 0 ? " up" : ""}`} aria-hidden="true">{I6.down}</i>
              </button>
            );
          })}
          <span className="ql6-qa2 ql6-thl" data-ql6="th-file">Letter you sent</span>
          <span className="ql6-qa3" />
        </div>
        <div ref={p.bodyRef} className="ql6-qs" data-ql6="tbody">
          {p.rows.map((q) => {
            const a = p.agents.get(q.agentId);
            const file = p.fileOf(q);
            const day = dayOfStored(q.dateSent);
            return (
              <div key={q.id} className="ql6-qrow" data-ql6="qrow" data-id={q.id} data-status={q.status}>
                <AgentDisc agent={a} size={38} />
                <button type="button" className="ql6-qn" data-ql6="qrow-name" onClick={() => p.onOpenQuery(q)}>
                  <b>{agentPrimary(a)}</b>{agentSecondary(a) ? <em>{agentSecondary(a)}</em> : null}
                </button>
                <span className="ql6-qst"><StagePill status={q.status} /></span>
                <span className="ql6-qd" data-ql6="qrow-sent">{day ? dayMonth(`${day}T12:00:00Z`) : ""}</span>
                {file ? (<>
                  <button type="button" className="ql6-qa2 has" data-ql6="file" aria-haspopup="dialog" aria-expanded={p.attPopFor === q.id}
                    onClick={(e) => p.onAttPop(q, e.currentTarget)}>{I6.clip}<span>{file}</span></button>
                  <button type="button" className="ql6-ia ql6-qa3 on" data-ql6="clip" data-tip={file} aria-label={`The letter you sent: ${file}`}
                    aria-haspopup="dialog" aria-expanded={p.attPopFor === q.id} onClick={(e) => p.onAttPop(q, e.currentTarget)}>{I6.clip}</button>
                </>) : (<>
                  <button type="button" className="ql6-lnk ql6-qa2" data-ql6="attach" onClick={() => p.onAttach(q)}>+ Attach the letter you sent</button>
                  <button type="button" className="ql6-ia ql6-qa3" data-ql6="clip" data-tip="Attach the letter you sent" aria-label="Attach the letter you sent"
                    onClick={() => p.onAttach(q)}>{I6.clip}</button>
                </>)}
              </div>
            );
          })}
        </div>
      </>)}
    </div>
  );
};
