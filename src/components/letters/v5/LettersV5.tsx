/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v5 (2 Dec; design-refs/query-letters-v5/query-letters-v5.html) — LETTERS YOU TRACK, NOT WRITE. The page's
 * parts, ported from the reference's `card`, `open`, `kvDesc`/`kvComps`, the band, the retired shelf and day one. Every
 * figure is read from `lib/queryLetters` (`letterFacts`, `letterMarks`, `earlyDaysLine`, `attachedLine`); nothing here
 * derives one, and nothing here writes: the page hands every action in as a callback.
 *
 * ⚠️ NAVY MEANS "IN USE" AND NOTHING ELSE. The in-use card's band and its pill, and the open letter's "In use for new
 *    queries" pill, are the only navy surfaces; the open letter's bar is white and selection is a lift and a WHITE pointer.
 * ⚠️ THE "IN USE" PILL IS NOT INSIDE THE CARD'S BUTTON. The card's select button is a sibling laid over the card; the pill
 *    is its own button above it (the reference nests a role=button span inside the card button, which this does not).
 * ⚠️ NO TEXT IS SHOWN OR EDITED. A letter is a name, how it's structured (`notes`), the comps it names (`compIds`) and the
 *    queries it went with; a stored `contentDraft` is left in the database and never read here.
 */
import React from "react";
import type { Agent, CompTitle, ManuscriptVersion, Query } from "../../../types";
import { QueryStatus } from "../../../types";
import type { AnalyticsRow } from "../../../lib/analytics";
import { attachedLine, earlyDaysLine, letterMarks, type LetterFacts, type MarkKind } from "../../../lib/queryLetters";
import { STAGE_NAME } from "../../../lib/qcSummary";
import { agentInitials, agentPrimary, agentSecondary } from "../../../lib/agentDisplay";
import { StatusDot } from "../../StatusDot";
import { MaterialIcon } from "../../shared/MaterialIcon";

/* ── the reference's line icons (tick, cross, pen, swap, bin, book, clip, chevron) ── */
const Ic: React.FC<{ d: React.ReactNode; w?: number; className?: string }> = ({ d, w = 1.9, className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
export const I = {
  tick: <Ic w={2.4} d={<path d="m5 12 5 5 9-10" />} />,
  x: <Ic w={2.2} d={<path d="M6 6l12 12M18 6 6 18" />} />,
  clip: <Ic d={<path d="m21 12-8.6 8.6a5 5 0 0 1-7-7L14 5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L15.5 8" />} />,
  book: <Ic d={<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />} />,
  pen: <Ic d={<><path d="M12 20h9" /><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.86.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.86z" /></>} />,
  swap: <Ic d={<><path d="M7 4 3 8l4 4" /><path d="M3 8h14" /><path d="m17 20 4-4-4-4" /><path d="M21 16H7" /></>} />,
  bin: <Ic d={<><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M6 6l1 14h10l1-14" /></>} />,
  chev: <Ic w={2.6} className="ql5-chev" d={<path d="m6 9 6 6 6-6" />} />,
};

/** the query-letter material icon in its disc (the reference's `.ap-ic`) */
export const LetterDisc: React.FC<{ small?: boolean }> = ({ small }) => (
  <span className={`ql5-ic${small ? " is-sm" : ""}`} aria-hidden="true"><MaterialIcon kind="letter" size={small ? 17 : 19} /></span>
);

/** soft bars where words would be (the reference's `ghost`) */
export const Ghost: React.FC<{ n?: number }> = ({ n = 2 }) => (
  <span className="ql5-gh" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>
);

/** The rust postmark ("In use", "Saved", "Back"): stamped on its target for a moment, then it fades (the ref's `.post`). */
export const Postmark: React.FC<{ word: string; className?: string }> = ({ word, className }) => {
  const day = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase();
  return <span className={`ql5-post${className ? ` ${className}` : ""}`} data-ql5="postmark" aria-hidden="true">{word}<small>{day}</small></span>;
};

/* ── stages: the Queries list's words and StatusDot, on the reference's stage fill ── */
type Fill = "q" | "p" | "f" | "c";
const CLOSED = new Set<string>([QueryStatus.REJECTED, QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE]);
const PARTIAL = new Set<string>([QueryStatus.PARTIAL_REQUESTED, QueryStatus.PARTIAL_SENT]);
export const fillOf = (status: string): Fill => (status === QueryStatus.QUERIED ? "q" : PARTIAL.has(status) ? "p" : CLOSED.has(status) ? "c" : "f");
const MARK_WORD: Record<MarkKind, string> = { more: "Asked for more", passed: "Passed", wait: "No reply yet" };
const markFill = (kind: MarkKind, status: string): Fill => (kind === "wait" ? "q" : kind === "passed" ? "c" : PARTIAL.has(status) ? "p" : "f");

/** the status pill the Queries list draws: StatusDot and the stage's name */
export const StagePill: React.FC<{ status: string }> = ({ status }) => (
  <span className={`ql5-stp st-${fillOf(status)}`} data-ql5="pill"><StatusDot status={status} overrideSize={14} decorative /><span>{STAGE_NAME[status as QueryStatus] ?? status}</span></span>
);

/** the agent's initials disc (the Query Centre's) */
export const AgentDisc: React.FC<{ agent: Agent | null | undefined; size?: number }> = ({ agent, size = 36 }) => (
  <span className="ql5-qi" style={{ width: size, height: size }} aria-hidden="true">{agentInitials(agent)}</span>
);

const compsWord = (n: number) => `${n} ${n === 1 ? "comp named" : "comps named"}`;

/* ══ the letter card ══════════════════════════════════════════════════════════════════════════════════════════════ */
export interface CardProps {
  letter: ManuscriptVersion;
  facts: LetterFacts;
  rows: Map<string, AnalyticsRow>;
  /** comps the letter names that the manuscript still has */
  comps: number;
  inUse: boolean;
  selected: boolean;
  /** two or more live letters: the card selects, and the In use pill opens the switcher */
  multi: boolean;
  /** a copy that cannot be acted on (the New letter done screen) */
  still?: boolean;
  fresh?: boolean;
  stamp?: string | null;
  popOpen?: boolean;
  onSelect?: () => void;
  onUsePop?: (anchor: HTMLElement) => void;
}
export const LetterCard: React.FC<CardProps> = ({ letter: l, facts: f, rows, comps, inUse, selected, multi, still, fresh, stamp, popOpen, onSelect, onUsePop }) => {
  const desc = (l.notes ?? "").trim();
  const early = earlyDaysLine(f.sent);
  const marks = letterMarks(f, rows);
  const livePill = inUse && multi && !still;
  return (
    <div className={`ql5-ap${inUse ? " use" : ""}${selected ? " is-sel" : ""}${fresh ? " is-fresh" : ""}`} data-ql5="card" data-id={l.id}
      data-selected={selected ? "true" : undefined} data-in-use={inUse ? "true" : undefined}>
      {!still && multi
        ? <button type="button" className="ql5-ap-hit" data-ql5="card-select" aria-pressed={selected} aria-label={`Show ${l.versionName}`} onClick={onSelect} />
        : null}
      <span className="ql5-ap-h">
        <LetterDisc />
        <span className="ql5-ap-n" data-ql5="card-name">{l.versionName}</span>
        {inUse && (livePill
          ? <button type="button" className="ql5-ap-u is-live" data-ql5="in-use" aria-haspopup="dialog" aria-expanded={!!popOpen} title="Change which letter new queries use"
              onClick={(e) => onUsePop?.(e.currentTarget)}>{I.tick}In use{I.chev}</button>
          : <span className="ql5-ap-u" data-ql5="in-use">{I.tick}In use</span>)}
        {stamp ? <Postmark word={stamp} /> : null}
      </span>
      <span className="ql5-ap-b">
        <span className="ql5-ap-d" data-ql5="card-desc">{desc || <Ghost />}</span>
        {f.sent ? (<>
          <span className="ql5-ap-fig" data-ql5="card-fig"><b>{f.more}</b> of <b>{f.sent}</b> asked for more</span>
          {early ? <span className="ql5-ap-early" data-ql5="early">{early}</span> : null}
          <span className="ql5-mk-row" data-ql5="marks">
            {marks.map(({ q, kind }) => (
              <i key={q.id} className={`ql5-mk st-${markFill(kind, q.status)}`} title={MARK_WORD[kind]} data-ql5="mark" data-kind={kind}>
                <StatusDot status={q.status} overrideSize={14} decorative />
              </i>
            ))}
          </span>
        </>) : (<>
          <span className="ql5-ap-fig" data-ql5="card-fig">Not sent yet</span>
          <span className="ql5-mk-row ql5-gh-m" aria-hidden="true" data-ql5="marks"><i /><i /><i /><i /><i /></span>
        </>)}
        <span className="ql5-ap-ft">{comps ? <span className="ql5-tag" data-ql5="comps-tag">{I.book}{compsWord(comps)}</span> : null}</span>
      </span>
    </div>
  );
};

/* ══ the open letter ══════════════════════════════════════════════════════════════════════════════════════════════ */
export const QUERIES_SHOWN = 6;
export interface OpenProps {
  letter: ManuscriptVersion;
  facts: LetterFacts;
  agents: readonly Agent[];
  named: readonly CompTitle[];
  inUse: boolean;
  /** the manuscript has one live letter: no bar buttons and no In use pill */
  solo: boolean;
  /** the file a query records it went with (Phase D) */
  fileOf?: (q: Query) => string | null;
  freshRows?: ReadonlySet<string>;
  attPopFor?: string | null;
  onUse?: () => void;
  onRetire?: () => void;
  onOpenQuery?: (q: Query) => void;
  onSeeAll?: () => void;
  onAttach?: (q: Query) => void;
  onAttPop?: (q: Query, anchor: HTMLElement) => void;
  /** the two pencil sections, drawn by the page (they hold its edit state) */
  structured: React.ReactNode;
  compsSection: React.ReactNode;
}
export const OpenLetter: React.FC<OpenProps> = (p) => {
  const { letter: l, facts: f } = p;
  const shown = f.qs.slice(0, QUERIES_SHOWN);
  const kept = p.fileOf ? shown.filter((q) => !!p.fileOf!(q)).length : 0;
  const byId = new Map(p.agents.map((a) => [a.id, a]));
  return (
    <section className="ql5-open" data-ql5="open" data-id={l.id} aria-label={l.versionName}>
      <div className="ql5-ob" data-ql5="open-bar">
        <LetterDisc small />
        <h3 className="ql5-nb-n ql5-h" data-ql5="open-name">{l.versionName}</h3>
        {p.inUse && !p.solo ? <span className="ql5-ob-u" data-ql5="open-in-use">{I.tick}In use for new queries</span> : null}
        {!p.inUse && !p.solo ? (
          <div className="ql5-lt-acts">
            <button type="button" className="sp-btn sp-btn--line ql5-b2" data-ql5="use" onClick={p.onUse}>Use for new queries</button>
            <button type="button" className="sp-btn sp-btn--line ql5-b2" data-ql5="retire" onClick={p.onRetire}>Retire this letter</button>
          </div>
        ) : null}
      </div>
      <div className="ql5-og">
        <div className="ql5-ol" data-ql5="queries">
          <div className="ql5-oh">
            <h4 className="ql5-h ql5-oh-t">Queries sent with this letter</h4>
            {f.sent && p.fileOf ? <span data-ql5="attached-line">{attachedLine(kept, shown.length, f.sent)}</span> : null}
          </div>
          {!f.sent ? (
            <p className="ql5-quiet" data-ql5="not-sent">Not sent yet. Pick {l.versionName} when you log a query and it will be counted here.</p>
          ) : (<>
            {shown.map((q) => {
              const a = byId.get(q.agentId);
              const file = p.fileOf?.(q) ?? null;
              return (
                <div key={q.id} className="ql5-qrow" data-ql5="row" data-id={q.id}>
                  <AgentDisc agent={a} />
                  <button type="button" className="ql5-qn" data-ql5="row-name" onClick={() => p.onOpenQuery?.(q)}>
                    <b>{agentPrimary(a)}</b>{agentSecondary(a) ? <em>{agentSecondary(a)}</em> : null}
                  </button>
                  <StagePill status={q.status} />
                  {p.fileOf ? (file
                    ? <button type="button" className={`ql5-att has${p.freshRows?.has(q.id) ? " is-fresh" : ""}`} data-ql5="file" aria-haspopup="dialog" aria-expanded={p.attPopFor === q.id}
                        onClick={(e) => p.onAttPop?.(q, e.currentTarget)}>{I.clip}<span>{file}</span></button>
                    : <button type="button" className="ql5-att add" data-ql5="attach" onClick={() => p.onAttach?.(q)}>+ Attach the letter you sent</button>) : <span />}
                </div>
              );
            })}
            {f.sent > shown.length ? <button type="button" className="ql5-lnk ql5-more" data-ql5="see-all" onClick={p.onSeeAll}>See all {f.sent} in the Query Centre</button> : null}
          </>)}
        </div>
        <div className="ql5-or" data-ql5="about">
          <section className="ql5-rc">{p.structured}{p.compsSection}</section>
        </div>
      </div>
    </section>
  );
};

/** a pencil section's resting face (the reference's `.kv`) */
export const KvRest: React.FC<{ k: "desc" | "comps"; title: string; label: string; stamp?: boolean; onPen?: () => void; children: React.ReactNode }> = ({ k, title, label, stamp, onPen, children }) => (
  <div className="ql5-kv" data-ql5={`kv-${k}`}>
    <h4 className="ql5-h ql5-kv-t">{title}</h4>
    <button type="button" className="ql5-pen" aria-label={label} title="Edit" data-ql5={`pen-${k}`} onClick={onPen}>{I.pen}</button>
    <div className="ql5-kv-v">{children}</div>
    {stamp ? <Postmark word="Saved" className="is-kv" /> : null}
  </div>
);

/** a pencil section open: tick and cross on the right, Esc cancels (the page's layer) */
export const KvEdit = React.forwardRef<HTMLDivElement, { k: "desc" | "comps"; title: string; err?: string | null; busy?: boolean; onOk: () => void; onNo: () => void; children: React.ReactNode }>(
  ({ k, title, err, busy, onOk, onNo, children }, ref) => (
    <div ref={ref} className="ql5-kv is-edit" data-ql5={`kv-${k}`} data-editing="true">
      <h4 className="ql5-h ql5-kv-t">{title}</h4>
      <span className="ql5-tc">
        <button type="button" className="ok" aria-label="Save" data-ql5="kv-ok" disabled={busy} onClick={onOk}>{I.tick}</button>
        <button type="button" className="no" aria-label="Cancel" data-ql5="kv-no" onClick={onNo}>{I.x}</button>
      </span>
      <div className="ql5-kv-v">{children}</div>
      {err ? <p className="ql5-kv-err" role="alert" data-ql5="kv-err">{err}</p> : null}
    </div>
  ),
);

export const CompChips: React.FC<{ named: readonly CompTitle[] }> = ({ named }) => (
  named.length ? <div>{named.map((c) => <span key={c.id} className="ql5-chip" data-ql5="comp">{I.book}{c.title}</span>)}</div> : <Ghost />
);

/* ══ the band, the shelf, the one-letter panel, day one, loading ═════════════════════════════════════════════════ */
export const UnpickedBand: React.FC<{ n: number; onPick?: () => void }> = ({ n, onPick }) => (
  <div className="ql5-band" data-ql5="band">
    <p><b>{n === 1 ? "1 query doesn't" : `${n} queries don't`} have a letter picked.</b> Say which letter each one went with, so it counts.</p>
    <button type="button" className="sp-btn sp-btn--line ql5-b2" data-ql5="pick" onClick={onPick}>Pick them</button>
  </div>
);

export const RetiredShelf: React.FC<{ letters: readonly { letter: ManuscriptVersion; facts: LetterFacts }[]; fresh?: ReadonlySet<string>; onBack?: (id: string) => void }> = ({ letters, fresh, onBack }) => (
  <div className="ql5-shelf" data-ql5="shelf">
    <div className="ql5-shelf-h"><h3 className="ql5-h ql5-shelf-t">Retired</h3><span>Letters you've stopped sending. Their results stay.</span></div>
    <div className="ql5-ret">
      {letters.map(({ letter: r, facts: f }) => (
        <span key={r.id} className={`ql5-rt${fresh?.has(r.id) ? " is-fresh" : ""}`} data-ql5="retired" data-id={r.id}>
          <b>{r.versionName}</b>{f.sent ? `${f.more} of ${f.sent} asked for more` : "Not sent"}
          <button type="button" className="ql5-lnk" data-ql5="back" onClick={() => onBack?.(r.id)}>Bring back</button>
        </span>
      ))}
    </div>
  </div>
);

export const TryAnother: React.FC<{ onNew?: () => void }> = ({ onNew }) => (
  <div className="ql5-apn" data-ql5="try-another">
    <b>Trying a different letter?</b>
    <span>Add one with a different structure, pick it on your next queries, and see which gets more requests.</span>
    <button type="button" className="sp-btn sp-btn--line ql5-b2" data-ql5="new-2" onClick={onNew}>+ New letter</button>
  </div>
);

export const DayOne: React.FC = () => (
  <>
    <div className="ql5-sec"><h2 className="ql5-h ql5-sec-t">How it works</h2></div>
    <div className="ql5-empty1" data-ql5="day-one">
      <div className="ql5-st3"><i>1</i><b>Name your letter.</b><span>Call it by how it's structured, like "Hook-first", and say in a line what makes it that.</span></div>
      <div className="ql5-st3"><i>2</i><b>Pick it when you log a query.</b><span>You'll tailor it for each agent, and that's fine: it still counts as the same letter. Attach the one you sent if you like.</span></div>
      <div className="ql5-st3"><i>3</i><b>See which letter lands.</b><span>Each one shows how many agents asked for more.</span></div>
    </div>
    <p className="ql5-note1">You write your letters wherever you already write. QueryHawk keeps track of which one went where.</p>
  </>
);

/** loading, at the final sizes: the section head, three cards and the open letter */
export const LettersSkeleton: React.FC = () => (
  <div className="ql5-frame" data-ql5="skeleton" aria-busy="true" aria-label="Loading your letters">
    <div className="ql5-fin">
      <div className="ql5-sec"><div className="ql5-sk-h"><i className="ql5-sk ql5-sk--t" /><i className="ql5-sk ql5-sk--l" /></div></div>
      <div className="ql5-cards">{[0, 1, 2].map((i) => <div key={i} className="ql5-ap ql5-ap--sk"><span className="ql5-ap-h"><span className="ql5-ic" /><i className="ql5-sk ql5-sk--n" /></span><span className="ql5-ap-b"><Ghost /><i className="ql5-sk ql5-sk--fig" /><span className="ql5-mk-row ql5-gh-m"><i /><i /><i /><i /><i /></span></span></div>)}</div>
      <div className="ql5-open ql5-open--sk"><div className="ql5-ob"><span className="ql5-ic is-sm" /><i className="ql5-sk ql5-sk--n" /></div><div className="ql5-og"><div className="ql5-ol"><Ghost n={3} /></div><div className="ql5-or"><Ghost n={2} /></div></div></div>
    </div>
  </div>
);
