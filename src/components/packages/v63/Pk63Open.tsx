/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 (7 Dec; design-refs/submission-packages-v63 `desk()`, `actions()`, `always()`, `asked()`,
 * `came()`, `lockLine()`, `rline()`, `results()`) — THE OPEN PACKAGE, on the right. Query letters v7's open-letter card,
 * part for part: the frame (`.ql7-desk.sp-rc` › `.ql7-in.sp-rc-in`), the navy band (`.ql7-band`: the disc, the name, the
 * in-use pill or "Use for new queries", the segmented control, round `.ql7-ia` buttons with `data-tip`s), "What's in it"
 * as `.ql7-dab`'s three banded cards (blue-grey first, then sand) with the lock line and the results line under them,
 * and "Results" as Query letters' hero card, sand band and table.
 *
 * ⚠️ EVERY WRITE IS v62's (usePk62Actions, usePk26Model): choosing a piece, taking out the synopsis, ticking an extra,
 *    making one, Use for new queries, Make a copy, Retire. Edit opens v62's Edit drawer. Nothing new is stored.
 * ⚠️ RETIRE IS v62's RULE: only a package that has gone out, is not in use and is not retired (v62 offered it in the
 *    Edit drawer on exactly those). It is undone from its toast (usePackagesModel's restore), as v62's was.
 * ⚠️ EVERY "x of y" IS ASKED ÷ SENT; the four groups are Query letters' `resultGroupOf`, unchanged.
 * ⚠️ NO PERCENTAGES.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Agent, Query, SubmissionPackage } from "../../../types";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { agentPrimary, agentSecondary } from "../../../lib/agentDisplay";
import { dayMonth } from "../../../lib/dates";
import { dayOfStored } from "../../../lib/versionsV2";
import { RESULT_GROUPS, RESULT_LABEL, earlyDaysLine, resultBarLabel, resultGroupOf, sortQueries, type ResultGroup, type SortKey } from "../../../lib/queryLetters";
import { waitingOf } from "../../../lib/packagesV62";
import {
  LOCK_COPY, LOCK_OPEN, LOCK_SENT, NOTHING_EXTRA_SENT, NOTHING_EXTRA_YET, NO_LETTER, NO_LETTER_LINE, NOT_READY, NOT_READY_HINT,
  NOT_SENT, NOT_SENT_HINT, copiedFromLine, goneWithLine, mentionsLine, scratchLine, versionLine,
} from "../../../lib/packagesV63";
import { StatusDot } from "../../StatusDot";
import { I6, UsePill } from "../../letters/v6/LettersV6";
import { AgentDisc, StagePill } from "../../letters/v5/LettersV5";
import { GROUP_MARK } from "../../letters/v7/ResultsV7";
import type { Pk26Model } from "../v26/usePk26Model";
import { M62 } from "../v62/Pk62Icons";
import { AddExtra, Options, type StepKey } from "../v62/Pk62Pieces";
import type { Pk62, PkInfo } from "../v62/usePk62";
import type { usePk62Actions } from "../v62/usePk62Actions";
import { PkgDisc } from "./Pk63List";

export type PkTab = "in" | "results";
const TABS: readonly PkTab[] = ["in", "results"];
const TAB_LABEL: Record<PkTab, string> = { in: "What’s in it", results: "Results" };

/** the segmented control (Query letters' `.ql7-tog`), a real tablist: ←/→ move and select */
const Seg: React.FC<{ name: string; tab: PkTab; onTab: (t: PkTab) => void }> = ({ name, tab, onTab }) => {
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = TABS[(TABS.indexOf(tab) + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length];
    onTab(next);
    requestAnimationFrame(() => (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>(`[data-t="${next}"]`)?.focus());
  };
  return (
    <span className="ql7-tog" role="tablist" aria-label={name} data-pk63="seg" onKeyDown={onKey}>
      {TABS.map((t) => (
        <button key={t} type="button" role="tab" aria-selected={tab === t} tabIndex={tab === t ? 0 : -1} data-pk63="seg-b" data-t={t} onClick={() => onTab(t)}>{TAB_LABEL[t]}</button>
      ))}
    </span>
  );
};

const BOOK = I6.book;
const MAIL = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z" /><path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10" />
  </svg>
);

/** one piece in "Always sent" (the ref's `.pc`): the navy square, the label, the name, its line, and Open or Change */
const PieceRow: React.FC<{ k: StepKey; icon: React.ReactNode; label: string; name: string; line: string | null; link: "Open" | "Change" | null; open?: boolean; onLink?: () => void }> =
  ({ k, icon, label, name, line, link, open, onLink }) => (
    <div className="pk63-pc" data-pk63="piece" data-k={k}>
      <span className="ql6-lf-i" aria-hidden="true">{icon}</span>
      <div><em>{label}</em><b data-pk63="piece-name">{name}</b>{line ? <span data-pk63="piece-line">{line}</span> : null}</div>
      {link ? <button type="button" className="ql6-lnk" data-pk63="piece-link" data-pk62-step={k} aria-expanded={link === "Change" ? !!open : undefined} onClick={onLink}>{link}</button> : null}
    </div>
  );

/** the four-part bar (Query letters' `.ql7-sbar`, in the same four groups and colours) */
const Bar: React.FC<{ g: Record<ResultGroup, number>; probe: string }> = ({ g, probe }) => (
  <div className="ql7-sbar" role="img" aria-label={resultBarLabel(g)} data-pk63={probe}>
    {RESULT_GROUPS.map((k) => (g[k] ? <i key={k} className={`ql7-k-${k}`} style={{ flex: g[k] }} data-k={k} data-n={g[k]} /> : null))}
  </div>
);

export interface Pk63OpenProps {
  model: Pk26Model;
  d: Pk62;
  act: ReturnType<typeof usePk62Actions>;
  i: PkInfo;
  tab: PkTab;
  firstStep: StepKey | null;
  onScreen: boolean;
  /** a version's number as the Versions page draws it */
  numOf: (versionId: string) => number | null;
  wordsOf: (versionId: string) => number | null;
  agents: ReadonlyMap<string, Agent>;
  onTab: (t: PkTab) => void;
  onUse: (p: SubmissionPackage) => void;
  /** v64: bring a retired package back (the page returns to Live with it open) */
  onBringBack: (p: SubmissionPackage) => void;
  onEdit: (p: SubmissionPackage) => void;
  onCopy: (p: SubmissionPackage) => void;
  onRetire: (p: SubmissionPackage) => void;
  onNewPiece: (k: StepKey) => void;
  onOpenMaterial: (k: "let" | "syn", id: string) => void;
  onGo: (k: "let" | "ver") => void;
  onOpenQuery: (q: Query) => void;
}

export const Pk63Open: React.FC<Pk63OpenProps> = (props) => {
  const { model, d, act, i, tab, firstStep, onScreen } = props;
  const { p, ro } = i;
  const c = i.counts;

  /* ── v62's piece lists, opened by "Change" (a sent or retired package has none) ── */
  /* `?tab=syn` (v62's synopsis step) opens "+ Add", where the synopsis list now lives */
  const first: StepKey | "add" | null = firstStep === "syn" ? "add" : firstStep;
  const [step, setStep] = useState<StepKey | "add" | null>(ro ? null : first);
  useEffect(() => { setStep(ro ? null : first); }, [p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ro) setStep(null); }, [ro]);
  useEffect(() => { if (first && !ro) setStep(first); }, [firstStep]); // eslint-disable-line react-hooks/exhaustive-deps
  useEscapeLayer(step != null && onScreen, () => {
    const k = step;
    setStep(null);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(k === "add" ? '[data-pk63="extra-add"]' : `[data-pk62-step="${k}"]`)?.focus());
  }, ESC_LEVEL.page);
  const toggle = (k: StepKey | "add") => setStep((s) => (s === k ? null : k));
  const pick = async (k: StepKey, id: string) => {
    const noLetter = !p.queryLetterVersionId;
    setStep(k === "ver" && noLetter ? "let" : null);
    await act.put(p, k, id);
  };

  /* ── what's in it ── */
  const letterRow = model.lettersAll.find((m) => m.id === p.queryLetterVersionId);
  const comps = (letterRow?.compIds ?? []).map((id) => model.comps.find((x) => x.id === id)?.title).filter((t): t is string => !!t);
  const ids = new Set(p.extraIds ?? []);
  /* the extras by id while it can change (each has a ×); a sent one shows the names it went with */
  const ticked = model.extras.filter((e) => ids.has(e.id));
  const askChips: { key: string; name: string; onRm?: () => void }[] = [
    ...(i.synopsis ? [{ key: "syn", name: i.synopsis.name, onRm: ro ? undefined : () => void act.take(p, "syn") }] : []),
    ...(ro ? i.extras.map((x) => ({ key: `x:${x}`, name: x }))
      : ticked.map((e) => ({ key: e.id, name: e.name, onRm: () => void act.toggleExtra(p, e.id) }))),
  ];
  const cmp = d.compare(i);
  const parentCounts = i.parent ? d.info(i.parent).counts : null;

  /* ── results ── */
  const groups = useMemo(() => {
    const g: Record<ResultGroup, number> = { full: 0, partial: 0, waiting: 0, closed: 0 };
    for (const q of i.queries) g[resultGroupOf(q, model.rowsById)] += 1;
    return g;
  }, [i.queries, model.rowsById]);
  const waiting = useMemo(() => i.queries.filter((q) => waitingOf(q, model.rowsById.get(q.id))).length, [i.queries, model.rowsById]);
  const [sort, setSort] = useState<{ k: SortKey; d: 1 | -1 }>({ k: "status", d: 1 });
  const onSort = (k: SortKey) => setSort((s) => (s.k === k ? { k, d: (s.d === 1 ? -1 : 1) } : { k, d: 1 }));
  const rows = sortQueries(i.queries, sort.k, sort.d, (q) => agentPrimary(props.agents.get(q.agentId)));
  const early = earlyDaysLine(c.sent);

  const band = (
    <div className="ql7-band" data-pk63="band">
      <PkgDisc p={p} on={i.inUse} />
      <h2 className="ql7-name" data-pk63="name" id={`pk63-name-${p.id}`}>{p.packageName}</h2>
      {i.retired ? <>
        <span className="ql6-use pk63-off" data-pk62="retired-pill">Retired</span>
        {/* v64: model.restorePkg brings it back (its toast's Undo retires it again) */}
        <button type="button" className="ql7-b1" data-pk64="bring-back" onClick={() => props.onBringBack(p)}>Bring back</button>
      </>
        : i.inUse ? <span data-pk62="in-use"><UsePill long /></span>
          : i.finished ? <button type="button" className="ql7-b1" data-pk62="use" onClick={() => props.onUse(p)}>Use for new queries</button> : null}
      <span className="ql7-sp" />
      <span className="pk63-ctl">
        <Seg name={p.packageName} tab={tab} onTab={props.onTab} />
        <button type="button" className="ql7-ia" data-tip="Edit" aria-label="Edit" data-pk62="edit" onClick={() => props.onEdit(p)}>{I6.pen}</button>
        <button type="button" className="ql7-ia" data-tip="Make a copy" aria-label="Make a copy" data-pk62="copy" onClick={() => props.onCopy(p)}><M62 k="copy" /></button>
        {i.sent && !i.inUse && !i.retired
          ? <button type="button" className="ql7-ia" data-tip="Retire this package" aria-label="Retire this package" data-pk62="retire" onClick={() => props.onRetire(p)}>{I6.box}</button> : null}
      </span>
    </div>
  );

  const always = (
    <div className="ql6-pn ql6-cps" data-pk63="card" data-card="always">
      <div className="ql6-ph"><h3 className="ql6-h ql6-pn-t">Always sent</h3></div>
      {i.version ? (
        <PieceRow k="ver" icon={BOOK} label="Sample taken from" name={i.version.name}
          line={versionLine(props.numOf(i.version.id), props.wordsOf(i.version.id)) || null}
          link={ro ? (i.sent ? "Open" : null) : "Change"} open={step === "ver"} onLink={() => (ro ? props.onGo("ver") : toggle("ver"))} />
      ) : ro ? (
        <PieceRow k="ver" icon={BOOK} label="Sample taken from" name="Not recorded" line={null} link={null} />
      ) : (
        <button type="button" className="ql6-lf ql6-lf-add pk63-need" data-pk62-step="ver" data-pk63="choose-ver" aria-expanded={step === "ver"} onClick={() => toggle("ver")}>
          <span className="ql6-lf-i">{BOOK}</span><span><b>Choose a version</b><em>{NO_LETTER_LINE}</em></span>
        </button>
      )}
      {step === "ver" ? <Options k="ver" items={d.versions} chosen={p.bookVersionId || null} onPick={(id) => void pick("ver", id)} onNew={() => props.onNewPiece("ver")} /> : null}
      {i.letter ? (
        <PieceRow k="let" icon={MAIL} label="Query letter" name={i.letter.name} line={mentionsLine(comps)}
          link={ro ? (i.sent ? "Open" : null) : "Change"} open={step === "let"} onLink={() => (ro ? props.onGo("let") : toggle("let"))} />
      ) : ro ? (
        <PieceRow k="let" icon={MAIL} label="Query letter" name="Not recorded" line={null} link={null} />
      ) : (
        <button type="button" className="ql6-lf ql6-lf-add pk63-need" data-pk62-step="let" data-pk63="choose-let" aria-expanded={step === "let"} onClick={() => toggle("let")}>
          <span className="ql6-lf-i">{MAIL}</span><span><b>{NO_LETTER}</b><em>{NO_LETTER_LINE}</em></span>
        </button>
      )}
      {step === "let" ? <Options k="let" items={d.letters} chosen={p.queryLetterVersionId || null} onPick={(id) => void pick("let", id)} onNew={() => props.onNewPiece("let")}
        away={d.lettersAway} onOpenAway={(id) => props.onOpenMaterial("let", id)} /> : null}
    </div>
  );

  const asked = (
    <div className="ql6-pn ql6-cps" data-pk63="card" data-card="asks">
      <div className="ql6-ph"><h3 className="ql6-h ql6-pn-t">Only if an agent asks</h3>{askChips.length ? <span data-pk63="asks-count">{askChips.length}</span> : null}</div>
      {askChips.length ? null : <p className="ql6-none" data-pk63="asks-none">{ro ? NOTHING_EXTRA_SENT : NOTHING_EXTRA_YET}</p>}
      {askChips.length || !ro ? (
        <div className="ql6-chs" data-pk63="chips">
          {askChips.map((x) => (
            <span key={x.key} className="ql6-ch" data-pk63="chip">
              {I6.file}<span>{x.name}</span>
              {x.onRm ? <button type="button" className="ql6-rm" aria-label={`Remove ${x.name}`} data-pk63="chip-rm" onClick={x.onRm}>{I6.x}</button> : null}
            </span>
          ))}
          {ro ? null : <button type="button" className="ql6-ch ql6-ch-add" data-pk63="extra-add" aria-expanded={step === "add"} onClick={() => toggle("add")}>+ Add</button>}
        </div>
      ) : null}
      {step === "add" && !ro ? (
        <div className="pk63-add" data-pk63="add-panel">
          <p className="pk63-add-h">Synopsis</p>
          <Options k="syn" items={d.synopses} chosen={p.synopsisVersionId || null} onPick={(id) => void pick("syn", id)}
            onNone={i.synopsis ? () => { setStep(null); void act.take(p, "syn"); } : undefined} onNew={() => props.onNewPiece("syn")}
            away={d.synopsesAway} onOpenAway={(id) => props.onOpenMaterial("syn", id)} />
          <p className="pk63-add-h">Other extras</p>
          <div className="k62-tags" data-pk62="extras">
            {model.extras.map((e) => {
              const on = ids.has(e.id);
              return <button key={e.id} type="button" className="k62-tag" aria-pressed={on} data-pk62-extra={e.id} onClick={() => void act.toggleExtra(p, e.id)}>{on ? <M62 k="check" /> : null}{e.name}</button>;
            })}
            <AddExtra onAdd={async (n) => { await act.addExtra(p, n); }} />
          </div>
        </div>
      ) : null}
    </div>
  );

  const came = (
    <div className="ql6-pn" data-pk63="card" data-card="came">
      <div className="ql6-ph"><h3 className="ql6-h ql6-pn-t">Where it came from</h3></div>
      {cmp && parentCounts ? (<>
        <p className="pk63-from" data-pk63="from">{copiedFromLine(cmp.name, parentCounts.asked, parentCounts.sent, cmp.chips.length > 0)}</p>
        {cmp.chips.length ? <ol className="ql6-parts" data-pk63="changes">{cmp.chips.map((x) => <li key={x}><span>{x}</span></li>)}</ol> : null}
      </>) : <p className="pk63-from" data-pk63="from">{scratchLine(dayMonth(p.createdDate))}</p>}
    </div>
  );

  const lock = i.sent ? (
    <p className="pk63-lk" data-pk62="lock-line"><M62 k="lock" /><span>{LOCK_SENT}</span>
      {i.retired ? null : <button type="button" className="ql6-lnk" data-pk63="lock-copy" onClick={() => props.onCopy(p)}>{LOCK_COPY}</button>}</p>
  ) : i.retired ? null : <p className="pk63-lk" data-pk62="lock-line">{I6.pen}<span>{LOCK_OPEN}</span></p>;

  const rline = (
    <div className="ql7-rln" data-pk63="rln" data-sent={c.sent} data-more={c.asked}>
      {c.sent ? (<>
        <p data-pk63="rln-stmt"><b>{c.asked}</b> of <b>{c.sent}</b> asked for more</p>
        <Bar g={groups} probe="rln-bar" />
      </>) : (<>
        <p data-pk63="rln-stmt">{i.finished ? NOT_SENT : NOT_READY}</p><span className="ql7-rln-sp" />
      </>)}
      <button type="button" className="ql7-sea" data-pk63="see" onClick={() => props.onTab("results")}>See results &rarr;</button>
    </div>
  );

  const results = c.sent ? (<>
    <div className="ql7-hero pk63-hero" data-pk63="hero" data-sent={c.sent} data-more={c.asked}>
      <div className="ql7-hero-l">
        {i.verdict ? <span className="pk63-vd" data-pk63="verdict" data-rule={i.verdict.rule}>{I6.check}{i.verdict.heading}</span> : null}
        <p className="ql7-stmt" data-pk63="stmt"><b>{c.asked}</b> of <b>{c.sent}</b> asked for more.</p>
        {early ? <span className="ql6-early" data-pk63="early">{early}</span> : null}
      </div>
      <div className="ql7-hero-r">
        <Bar g={groups} probe="hero-bar" />
        <ul className="ql7-srow pk63-srow" data-pk63="srow">
          {RESULT_GROUPS.map((k) => (
            <li key={k} data-pk63="stat" data-k={k} data-n={groups[k]}>
              <StatusDot status={GROUP_MARK[k]} overrideSize={20} tone="inherit" decorative />
              <b>{groups[k]}</b><small>{RESULT_LABEL[k].toLowerCase()}</small>
            </li>
          ))}
        </ul>
      </div>
    </div>
    <div className="ql7-qband" data-pk63="qband">
      <h3 className="ql6-h">Queries it&rsquo;s gone with</h3>
      <span data-pk63="qband-line">{goneWithLine(c.sent, waiting)}</span>
    </div>
    <div className="ql7-qpad">
      <div className="ql6-pn ql6-qpn pk63-qt" data-pk63="queries">
        <div className="ql6-qrow ql6-th" data-pk63="thead">
          {([["agent", "Agent", "ql6-c12"], ["status", "Status", ""], ["sent", "Sent", "ql6-qd"]] as const).map(([k, label, cls]) => {
            const on = sort.k === k;
            return (
              <button key={k} type="button" className={`ql6-th-b${cls ? ` ${cls}` : ""}`} data-pk63="sort" data-k={k} data-on={on ? (sort.d > 0 ? "asc" : "desc") : undefined}
                aria-label={`Sort by ${label.toLowerCase()}`} onClick={() => onSort(k)}>
                {label}<i className={`ql6-ar${on ? " on" : ""}${on && sort.d < 0 ? " up" : ""}`} aria-hidden="true">{I6.down}</i>
              </button>
            );
          })}
        </div>
        <div className="ql6-qs" data-pk63="tbody">
          {rows.map((q) => {
            const a = props.agents.get(q.agentId);
            const day = dayOfStored(q.dateSent);
            return (
              <div key={q.id} className="ql6-qrow" data-pk63="qrow" data-id={q.id} data-status={q.status}>
                <AgentDisc agent={a} size={38} />
                <button type="button" className="ql6-qn" data-pk63="qrow-name" onClick={() => props.onOpenQuery(q)}>
                  <b>{agentPrimary(a) || "An agent no longer on file"}</b>{agentSecondary(a) ? <em>{agentSecondary(a)}</em> : null}
                </button>
                <span className="ql6-qst"><StagePill status={q.status} /></span>
                <span className="ql6-qd" data-pk63="qrow-sent">{day ? dayMonth(`${day}T12:00:00Z`) : ""}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  </>) : (
    <div className="ql7-unsent" data-pk63="unsent">
      <p className="ql6-fig" data-pk63="unsent-h">{i.finished ? NOT_SENT : NOT_READY}</p>
      <span className="ql6-early" data-pk63="unsent-line">{i.finished ? NOT_SENT_HINT : NOT_READY_HINT}</span>
    </div>
  );

  const dabRef = useRef<HTMLDivElement | null>(null);
  return (
    <section className="ql7-desk sp-rc pk63-desk" data-pk62="open" data-pk62-id={p.id} data-tab={tab} aria-labelledby={`pk63-name-${p.id}`}>
      <div className="ql7-in sp-rc-in">
        {band}
        {tab === "in" ? (
          <div ref={dabRef} className="ql7-dab" role="tabpanel" aria-label={TAB_LABEL.in} data-pk63="in-tab">
            {always}{asked}{came}{lock}{rline}
          </div>
        ) : (
          <div className="ql7-res" role="tabpanel" aria-label={TAB_LABEL.results} data-pk63="results-tab">{results}</div>
        )}
      </div>
    </section>
  );
};
