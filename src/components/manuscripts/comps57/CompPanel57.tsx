/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v57, Phase 3 (design-refs/comps-v57/comparable-titles-v57.html: `desk(c, true)`, `head()`, `tabComp()`,
 * `tabRes()`, `.cpn`) — THE COMP, IN THE APP'S RIGHT-HAND SLIDE-IN PANEL (shell/HalfDrawer), 760 wide, drawn with the
 * Query letters v7 parts. It replaces v46's detail drawer's layout (comps46/CompDetail46, deleted) and keeps its data and
 * its actions.
 *
 *   - the band: v7's navy band (`.ql7-band`), the disc (or the photo, 48 × 64), the title with author · year, the verdict
 *     as a pill (cream with a tick when recommended, outlined otherwise), v7's two-tab segmented control (`.ql7-tog`:
 *     "The comp" and "Results"), then Edit, Remove and Close as v7's round icon buttons (`.ql7-ia`);
 *   - "The comp": v7's banded inner cards (`.ql7-dab` › `.ql6-pn.ql7-card`, the first pale blue, the others sand) — what it
 *     shares (the checked details, then the five "only you can say" toggles), the key checks, the letters that mention
 *     it with the writer's note — then v7.1's results line (ResultsLineV7);
 *   - "Results": v7's hero (HeroV7: "x of y asked for more." with the bar and the four counts, grouped as Query letters
 *     groups them, `resultGroupOf`), then v7's sand band "Queries it's gone with" and the queries in v6's table rows:
 *     Agent, Status, Sent, Letter. A row opens the query.
 *
 * ⚠️ PORTALLED: the head and the body each sit in a `.ql5s.ql6p.ql7p.cp57-layer` wrapper so the v5–v7 rules reach them.
 * ⚠️ A TOGGLE IS A WRITE (`onToggle` → the page's `commit`): it shows at once on the figure here and on the card behind,
 *    and the panel stays open.
 * ⚠️ NOTHING HERE COUNTS. The figures are compMatch's and the row's; the four groups are the page's (`results`).
 */
import React from "react";
import type { CompShares } from "../../../types";
import type { CompRow, RowQuery } from "../../../lib/compsLibrary";
import { JUDGED, verdictWords, type CompMatch } from "../../../lib/compMatch";
import { RESULT_GROUPS, type ResultGroup } from "../../../lib/queryLetters";
import { dayMonth } from "../../../lib/dates";
import { dayOfStored } from "../../../lib/versionsV2";
import { HalfDrawer } from "../../shell/HalfDrawer";
import { HeroV7, ResultsLineV7 } from "../../letters/v7/ResultsV7";
import { StagePill } from "../../letters/v5/LettersV5";
import { Disc57, I57 } from "./marks57";
import { byLine57 } from "./CompCard57";

export type CompTab57 = "comp" | "results";
export const TAB_LABEL57: Record<CompTab57, string> = { comp: "The comp", results: "Results" };
const TABS57: readonly CompTab57[] = ["comp", "results"];
export const PANEL_WIDTH57 = "min(760px, calc(100vw - 48px))";

export const NOT_FILLED57 = "Not filled in yet";
export const OWN_Q57 = "Does it share any of these with your book? Only you can say.";
export const WHY_LINK57 = "What makes a comp recommended?";
export const NO_LETTERS57 = "It hasn’t gone in a letter yet.";
export const NOT_SENT57 = "Not sent with a query yet";
export const NOT_SENT_LINE57 = "Once a letter that mentions it goes out, you’ll see here how many agents asked for more.";

/** a letter that names the comp, and whether it is the letter in use */
export interface PanelLetter57 { id: string; name: string; inUse: boolean }
/** one query the comp has gone with, with its group (how far it got) and its letter's name */
export interface PanelQuery57 { q: RowQuery; group: ResultGroup; letter: string }
export interface PanelResults57 { sent: number; more: number; groups: Record<ResultGroup, number>; rows: PanelQuery57[]; letters: number }

export const CompPanel57: React.FC<{
  row: CompRow | null;
  m: CompMatch | null;
  bookTitle: string;
  tab: CompTab57;
  letters: PanelLetter57[];
  results: PanelResults57 | null;
  onTab: (t: CompTab57) => void;
  onClose: () => void;
  onToggle: (k: keyof CompShares) => void;
  onEdit: (focus?: "note" | "details") => void;
  onRemove: () => void;
  onAddToLetter: () => void;
  onWhy: () => void;
  onOpenQuery: (id: string) => void;
  /** Materials shelves v1 (11 Dec): drawn in place on the Materials page's shelf — the same head and body, in a card
   *  instead of the half drawer */
  inline?: boolean;
}> = (p) => {
  const { row, m } = p;
  const open = !!row && !!m;
  const c = row?.comp;
  const rec = m?.status === "rec";

  const head = row && m && c ? (
    <div className="ql5s ql6p ql7p cp57-layer cp57-pnh">
      <div className="ql7-band cp57-band" data-cp="detail-head">
        <Disc57 url={c.coverUrl} kind={row.kind} size="lg" />
        <div className="cp57-dh-t">
          <h2 className="ql7-name" data-cp="detail-title">{c.title}</h2>
          <em data-cp="detail-sub">{byLine57(c.author, c.year)}</em>
        </div>
        <span className={`cp57-vpill${rec ? " is-rec" : ""}`} data-cp="detail-verdict" data-status={m.status}>{rec ? I57.check : null}{verdictWords(m)}</span>
        <span className="ql7-sp" />
        <span className="ql7-tog" role="tablist" aria-label={c.title} data-cp="detail-tabs">
          {TABS57.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={p.tab === t} data-cp="detail-tab" data-t={t} onClick={() => p.onTab(t)}>{TAB_LABEL57[t]}</button>
          ))}
        </span>
        <button type="button" className="ql7-ia" data-cp="detail-edit" data-tip="Edit" aria-label="Edit" onClick={() => p.onEdit()}>{I57.pen}</button>
        <button type="button" className="ql7-ia" data-cp="detail-remove" data-tip="Remove this comp" aria-label="Remove this comp" onClick={p.onRemove}>{I57.bin}</button>
        <button type="button" className="ql7-ia" data-cp="detail-close" data-tip="Close" aria-label="Close" onClick={p.onClose}>{I57.x}</button>
      </div>
    </div>
  ) : null;

  if (p.inline) {
    return row && m && c ? (
      <section className="cp57-inline" data-cp="comp-detail" data-inline="1" aria-label={c.title}>
        {head}
        <div className="ql5s ql6p ql7p cp57-layer cp57-pnb" data-cp="detail-body" data-tab={p.tab}>
          {p.tab === "comp" ? <TheComp {...p} row={row} m={m} /> : <Results results={p.results} onOpenQuery={p.onOpenQuery} />}
        </div>
      </section>
    ) : null;
  }
  return (
    <HalfDrawer probe="comp-detail" open={open} onClose={p.onClose} onDim={p.onClose} label={c ? c.title : "A comp"} width={PANEL_WIDTH57} head={head}>
      {row && m && c ? (
        <div className="ql5s ql6p ql7p cp57-layer cp57-pnb" data-cp="detail-body" data-tab={p.tab}>
          {p.tab === "comp" ? <TheComp {...p} row={row} m={m} /> : <Results results={p.results} onOpenQuery={p.onOpenQuery} />}
        </div>
      ) : null}
    </HalfDrawer>
  );
};

/* ══ "The comp" ═════════════════════════════════════════════════════════════════════════════════════════════════════ */
const Mark: React.FC<{ ok: boolean; un: boolean }> = ({ ok, un }) => (
  <span className={`cp57-fm${ok ? " is-y" : un ? " is-u" : " is-n"}`} aria-hidden="true">{ok ? I57.check : un ? null : I57.dash}</span>
);

const TheComp: React.FC<React.ComponentProps<typeof CompPanel57> & { row: CompRow; m: CompMatch }> = (p) => {
  const { row, m } = p;
  const c = row.comp;
  const res = p.results;
  return (
    <div className="ql7-dab cp57-cq" data-cp="detail-comp">
      <div className="ql6-pn ql7-card cp57-bx" data-ql7="card" data-band="blue" data-cp="detail-shares-card">
        <div className="ql6-ph ql7-ph"><h3 className="ql6-h ql6-pn-t" data-cp="detail-shares-h">What it shares with {p.bookTitle}</h3>
          <span data-cp="detail-shares"><b>{m.n}</b> of <b>{m.of}</b></span></div>
        <ul className="cp57-fx" data-cp="detail-items">
          {m.items.filter((i) => i.auto).map((i) => (
            <li key={i.k} data-cp="detail-item" data-k={i.k} data-ok={i.ok ? "1" : i.empty ? "un" : "0"}>
              <Mark ok={i.ok} un={!i.ok && i.empty} />
              <b>{i.label}</b>
              <em>{!i.ok && i.empty ? NOT_FILLED57 : i.text}</em>
              {!i.ok && i.empty ? <button type="button" className="ql6-lnk" data-cp="detail-add-it" data-k={i.k} onClick={() => p.onEdit("details")}>Add it</button> : null}
            </li>
          ))}
        </ul>
        <p className="cp57-own-q">{OWN_Q57}</p>
        <div className="cp57-chs" data-cp="detail-judged">
          {JUDGED.map((j) => {
            const on = c.shares?.[j.k] === true;
            return <button key={j.k} type="button" className="cp57-tgb" aria-pressed={on} data-cp="judge" data-k={j.k} onClick={() => p.onToggle(j.k)}>{on ? I57.check : null}{j.label}</button>;
          })}
        </div>
      </div>

      <div className="ql6-pn ql7-card cp57-bx" data-ql7="card" data-band="sand" data-cp="detail-keys-card">
        <div className="ql6-ph ql7-ph"><h3 className="ql6-h ql6-pn-t" data-cp="detail-keys-h">Key checks</h3></div>
        <ul className="cp57-kc" data-cp="detail-keys">
          {m.keys.map((k) => (
            <li key={k.k} data-cp="detail-key" data-k={k.k} data-ok={k.ok ? "1" : k.un ? "un" : "0"}>
              <Mark ok={k.ok} un={k.un} />
              <span><b>{k.label}</b>{k.text ? <em>{k.text}</em> : null}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="ql6-lnk" data-cp="detail-why" data-cx-key="detail-why" onClick={p.onWhy}>{WHY_LINK57}</button>
      </div>

      <div className="ql6-pn ql7-card cp57-bx" data-ql7="card" data-band="sand" data-cp="detail-letters-card">
        <div className="ql6-ph ql7-ph"><h3 className="ql6-h ql6-pn-t">Letters that mention it</h3><span data-cp="detail-letters-n">{p.letters.length}</span></div>
        {p.letters.length ? (
          <div className="ql6-chs" data-cp="detail-letters">
            {p.letters.map((l) => (
              <span key={l.id} className="ql6-ch" data-cp="detail-letter" data-letter={l.id}>
                {I57.mail}<span>{l.name}</span>{l.inUse ? <i className="cp57-cur" data-cp="detail-letter-use">In use</i> : null}
              </span>
            ))}
          </div>
        ) : <p className="ql6-none" data-cp="detail-no-letters">{NO_LETTERS57}</p>}
        <button type="button" className="ql6-lnk cp57-lnk-b" data-cp="detail-add" data-cx-key="detail-add" onClick={p.onAddToLetter}>+ Add to a letter</button>
        {c.note?.trim()
          ? <p className="cp57-whyq" data-cp="detail-note">{c.note}</p>
          : <button type="button" className="ql6-lnk cp57-lnk-b" data-cp="detail-add-note" onClick={() => p.onEdit("note")}>+ Say why it compares</button>}
      </div>

      {res && res.sent ? (
        <ResultsLineV7 sent={res.sent} more={res.more} groups={res.groups} onSee={() => p.onTab("results")} />
      ) : (
        <div className="ql7-rln" data-ql7="rln" data-sent="0">
          <p data-ql7="rln-stmt">{NOT_SENT57}</p><span className="ql7-rln-sp" />
          <button type="button" className="ql7-sea" data-ql7="see" onClick={() => p.onTab("results")}>See results &rarr;</button>
        </div>
      )}
    </div>
  );
};

/* ══ "Results" ══════════════════════════════════════════════════════════════════════════════════════════════════════ */
const Results: React.FC<{ results: PanelResults57 | null; onOpenQuery: (id: string) => void }> = ({ results: r, onOpenQuery }) => {
  if (!r || !r.sent) {
    return (
      <div className="ql7-res" data-cp="detail-results" data-sent="0">
        <div className="ql7-unsent cp57-unsent" data-cp="results-none">
          <p className="ql7-stmt">{NOT_SENT57}.</p>
          <p className="ql6-none">{NOT_SENT_LINE57}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="ql7-res" data-cp="detail-results" data-sent={r.sent}>
      <HeroV7 sent={r.sent} more={r.more} groups={r.groups} />
      <div className="ql7-qband" data-cp="results-band">
        <h3 className="ql6-h">Queries it&rsquo;s gone with</h3>
        <span data-cp="results-letters">{`In ${r.letters} ${r.letters === 1 ? "letter" : "letters"}`}</span>
      </div>
      <div className="ql7-qpad">
        <div className="ql6-pn ql6-qpn cp57-qt" data-cp="results-table">
          <div className="ql6-qrow ql6-th" data-cp="results-head">
            <span className="cp57-th">Agent</span><span />
            <span className="cp57-th">Status</span>
            <span className="cp57-th ql6-qd">Sent</span>
            <span className="cp57-th cp57-ql">Letter</span>
          </div>
          <div className="ql6-qs" data-cp="results-rows">
            {r.rows.map(({ q, group, letter }) => {
              const day = dayOfStored(q.dateSent ?? undefined);
              return (
                <div key={q.id} className="ql6-qrow" data-cp="result-row" data-id={q.id} data-group={group} data-status={q.status}>
                  <span className="ql5-qi" style={{ width: 38, height: 38 }} aria-hidden="true">{q.initials}</span>
                  <button type="button" className="ql6-qn" data-cp="result-open" onClick={() => onOpenQuery(q.id)}>
                    <b>{q.agentName}</b>{q.agency ? <em>{q.agency}</em> : null}
                  </button>
                  <span className="ql6-qst"><StagePill status={q.status} /></span>
                  <span className="ql6-qd" data-cp="result-sent">{day ? dayMonth(`${day}T12:00:00Z`) : ""}</span>
                  <span className="cp57-ql" data-cp="result-letter">{letter}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/** The four groups' order, for the table (furthest first, as the ref sorts it). */
export const GROUP_ORDER57: readonly ResultGroup[] = RESULT_GROUPS;
