/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68 (8 Dec; design-refs/submission-packages-v68 `zDetail`, "v96"–"v99") — THE OPEN PACKAGE, the
 * right of the workspace card. Replaces v65's Pk65Open (its round icon buttons, document tiles, "then" divider and bar
 * are gone); every piece list, write and word is the same.
 *
 * The header: the Dashboard's sand, always 96px and two rows for every package — the name (one line) with In use or
 * Retired, then labelled buttons: Edit, Make a copy, Retire, then "Use for new queries" (filled, last); a retired package
 * shows Bring back in its place. Which show is v62's / v64's rule, unchanged. It sticks to the top of the scroll area.
 * Then, white, in sections divided by hairlines:
 *   1. "What's in it" — a row per part (an icon tile, a label over the value, "Open" once sent or "Change" before), then
 *      the lock line. "Change" and "+ Add" open v62's pickers (Options / AddExtra) in place, unchanged.
 *   2. "What came back" — a ring in the stage colours with "{asked}" over "of {sent}", the headline, "{r} replied, {w}
 *      still to reply", the verdict as a chip, then a legend counting the four results. Before anything: today's sentence.
 *   3. "Queries it's gone with" — v63's sortable table, each row opening its query.
 * The hawk is NOT here: it belongs to the workspace card (SubmissionPackages.tsx), so nothing in this component moves it.
 * v69 (9 Dec; design-refs/packages-synopses-v69 "v102", "v104"): the name is Special Elite 26px and the header exactly
 *   112px (pk68.css); the header no longer sticks. "What's in it" is two groups: "Core materials" (Query letter, Sample
 *   taken from, then Synopsis when there is one, "Sent when the agent asks for one") and "Supplementary materials" (one
 *   row, "Sent if an agent asks": the extras by name, or "Nothing yet"), then Copied from. The synopsis is no longer
 *   among the extras; its picker is still "+ Add"'s and its ✕ still takes it out. Every link, picker and write is as before.
 *
 * ⚠️ EVERY WRITE IS v62's (usePk62Actions, usePk26Model), exactly as v65 called them. Nothing new is stored.
 * ⚠️ RETIRE IS v62's RULE: only a package that has gone out, is not in use and is not retired.
 * ⚠️ EVERY "x of y" IS ASKED ÷ SENT. NO PERCENTAGES. `data-pk62-step` hooks stay on every Change.
 */
import React, { useEffect, useMemo, useState } from "react";
import type { Agent, Query, SubmissionPackage } from "../../../types";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { agentPrimary, agentSecondary } from "../../../lib/agentDisplay";
import { dayMonth } from "../../../lib/dates";
import { dayOfStored } from "../../../lib/versionsV2";
import { RESULT_GROUPS, RESULT_LABEL, resultBarLabel, resultGroupOf, sortQueries, type ResultGroup, type SortKey } from "../../../lib/queryLetters";
import { LOCK_COPY, LOCK_OPEN, LOCK_SENT, NO_LETTER, NO_LETTER_LINE, NOT_READY_HINT, askedOfSent, mentionsLine, segmentTip, versionLine } from "../../../lib/packagesV63";
import { CAME_HEADING, NOTHING_BACK, QUERIES_HEADING, agentsLine, copiedLine, repliedLine } from "../../../lib/packagesV65";
import {
  BRING_BACK, CHANGE, COPIED_LABEL, COPY, EDIT, IN_IT_HEADING, IN_USE, LETTER_LABEL, OPEN, RETIRE, RETIRED, SAMPLE_LABEL,
  USE_FOR_NEW, VERDICT_GROUP,
} from "../../../lib/packagesV68";
import { CORE_GROUP, NOTHING_YET, SUPP_GROUP, SUPP_LABEL, SYNOPSIS_LABEL, SYNOPSIS_LINE } from "../../../lib/packagesV69";
import { STAGE_COLOURS } from "../../../lib/stageColours";
import { I6 } from "../../letters/v6/LettersV6";
import { AgentDisc, StagePill } from "../../letters/v5/LettersV5";
import type { Pk26Model } from "../v26/usePk26Model";
import { M62 } from "../v62/Pk62Icons";
import { AddExtra, Options, type StepKey } from "../v62/Pk62Pieces";
import type { Pk62, PkInfo } from "../v62/usePk62";
import type { usePk62Actions } from "../v62/usePk62Actions";
import { GROUP_STAGE } from "../v63/Pk63Chart";
import { MAIL } from "../v65/Pk65Icons";

/** a labelled header button: its icon (dropped below 1400px, pk68.css) and its words */
const HeadBtn: React.FC<{ probe: Record<string, string>; icon?: React.ReactNode; label: string; primary?: boolean; onClick: () => void }> = ({ probe, icon, label, primary, onClick }) => (
  <button type="button" className={`pk68-btn${primary ? " is-p" : ""}`} {...probe} onClick={onClick}>{icon}{label}</button>
);

/** one row of "What's in it": the icon tile, the label over the value, the link on the right */
export const Kv: React.FC<{ k: string; icon: React.ReactNode; opt?: boolean; label: string; children: React.ReactNode; link?: React.ReactNode }> =
  ({ k, icon, opt, label, children, link }) => (
    <div className={`pk68-kv${opt ? " is-opt" : ""}`} data-pk63="piece" data-k={k}>
      <span className="pk68-ki" aria-hidden="true">{icon}</span>
      <div className="pk68-kt"><dt>{label}</dt><dd>{children}</dd></div>
      {link ?? <span />}
    </div>
  );

/** the ring: one arc per result group (Synopses v1 draws it too, for a synopsis's queries), in STAGE_COLOURS' bands, "{asked}" over "of {sent}" in its centre */
export const Ring: React.FC<{ groups: Record<ResultGroup, number>; sent: number; asked: number }> = ({ groups, sent, asked }) => {
  const R = 38, C = 2 * Math.PI * R;
  const on = RESULT_GROUPS.filter((g) => groups[g] > 0);
  const gap = sent > 1 && on.length > 1 ? 3 : 0;
  let off = 0;
  return (
    <div className="pk68-ring" role="img" aria-label={`${askedOfSent(asked, sent)}. ${resultBarLabel(groups)}`} data-pk68="ring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g transform="rotate(-90 50 50)">
          {on.map((g) => {
            const len = (groups[g] / sent) * C, dash = Math.max(0, len - gap);
            const el = <circle key={g} cx="50" cy="50" r={R} fill="none" stroke={STAGE_COLOURS[GROUP_STAGE[g]].band} strokeWidth="11"
              strokeDasharray={`${dash.toFixed(2)} ${(C - dash).toFixed(2)}`} strokeDashoffset={(-off).toFixed(2)} data-g={g}>
              <title>{segmentTip(RESULT_LABEL[g], groups[g], sent)}</title></circle>;
            off += len;
            return el;
          })}
        </g>
      </svg>
      <span><b>{asked}</b><em>of {sent}</em></span>
    </div>
  );
};

export interface Pk68OpenProps {
  model: Pk26Model;
  d: Pk62;
  act: ReturnType<typeof usePk62Actions>;
  i: PkInfo;
  firstStep: StepKey | null;
  onScreen: boolean;
  numOf: (versionId: string) => number | null;
  wordsOf: (versionId: string) => number | null;
  agents: ReadonlyMap<string, Agent>;
  onUse: (p: SubmissionPackage) => void;
  onBringBack: (p: SubmissionPackage) => void;
  onEdit: (p: SubmissionPackage) => void;
  onCopy: (p: SubmissionPackage) => void;
  onRetire: (p: SubmissionPackage) => void;
  onNewPiece: (k: StepKey) => void;
  onOpenMaterial: (k: "let" | "syn", id: string) => void;
  onGo: (k: "let" | "ver") => void;
  /** Synopses v1: the Synopsis row's "Open" — that synopsis on the Synopses page */
  onOpenSyn?: (id: string) => void;
  onOpenQuery: (q: Query) => void;
}

export const Pk68Open: React.FC<Pk68OpenProps> = (props) => {
  const { model, d, act, i, firstStep, onScreen } = props;
  const { p, ro } = i;
  const c = i.counts;

  /* ── v62's piece lists, opened by "Change" / "+ Add" (a sent or retired package has none) — as v65 ── */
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
  const ticked = model.extras.filter((e) => ids.has(e.id));
  /* v69: the synopsis is its own row under Core materials, no longer among the extras */
  const extras: { key: string; name: string; onRm?: () => void }[] = ro ? i.extras.map((x) => ({ key: `x:${x}`, name: x }))
    : ticked.map((e) => ({ key: e.id, name: e.name, onRm: () => void act.toggleExtra(p, e.id) }));
  const cmp = d.compare(i);
  const parentCounts = i.parent ? d.info(i.parent).counts : null;

  /* ── what came back ── */
  const groups = useMemo(() => {
    const g: Record<ResultGroup, number> = { full: 0, partial: 0, waiting: 0, closed: 0 };
    for (const q of i.queries) g[resultGroupOf(q, model.rowsById)] += 1;
    return g;
  }, [i.queries, model.rowsById]);
  const [sort, setSort] = useState<{ k: SortKey; d: 1 | -1 }>({ k: "status", d: 1 });
  const onSort = (k: SortKey) => setSort((s) => (s.k === k ? { k, d: (s.d === 1 ? -1 : 1) } : { k, d: 1 }));
  const rows = sortQueries(i.queries, sort.k, sort.d, (q) => agentPrimary(props.agents.get(q.agentId)));

  /* ── the header: which buttons show is today's rule; only their form is new ── */
  const header = (
    <header className="pk68-dh" data-pk63="band" data-pk68="head">
      <div className="pk68-dh-1">
        <h2 className="pk68-name" data-pk63="name" id={`pk68-name-${p.id}`}>{p.packageName}</h2>
        {i.inUse ? <span className="pk68-badge" data-pk62="in-use">{IN_USE}</span> : null}
        {i.retired ? <span className="pk68-badge is-r" data-pk62="retired-pill">{RETIRED}</span> : null}
      </div>
      <div className="pk68-da" data-pk68="buttons">
        <HeadBtn probe={{ "data-pk62": "edit" }} icon={I6.pen} label={EDIT} onClick={() => props.onEdit(p)} />
        <HeadBtn probe={{ "data-pk62": "copy" }} icon={<M62 k="copy" />} label={COPY} onClick={() => props.onCopy(p)} />
        {i.sent && !i.inUse && !i.retired ? <HeadBtn probe={{ "data-pk62": "retire" }} icon={I6.box} label={RETIRE} onClick={() => props.onRetire(p)} /> : null}
        {i.retired ? <HeadBtn probe={{ "data-pk64": "bring-back" }} label={BRING_BACK} primary onClick={() => props.onBringBack(p)} />
          : !i.inUse && i.finished ? <HeadBtn probe={{ "data-pk62": "use" }} label={USE_FOR_NEW} primary onClick={() => props.onUse(p)} /> : null}
      </div>
    </header>
  );

  const link = (k: "ver" | "let") => (ro
    ? (i.sent ? <button type="button" className="pk68-a" data-pk63="piece-link" data-pk62-step={k} onClick={() => props.onGo(k)}>{OPEN}</button> : <span />)
    : <button type="button" className="pk68-a" data-pk63="piece-link" data-pk62-step={k} aria-expanded={step === k} onClick={() => toggle(k)}>{CHANGE}</button>);

  const inIt = (
    <section className="pk68-sec" data-pk65="section" data-s="goes" aria-labelledby={`pk68-in-${p.id}`}>
      <h3 id={`pk68-in-${p.id}`}>{IN_IT_HEADING}</h3>
      {/* v69: two groups — Core materials (letter, sample, synopsis), then Supplementary materials (the extras), then Copied from */}
      <p className="pk68-grp" data-pk69="grp-core">{CORE_GROUP}</p>
      <dl className="pk68-dl" data-pk65="goes" data-pk69="core">
        <Kv k="let" icon={MAIL} label={LETTER_LABEL} link={i.letter ? link("let") : <span />}>
          {i.letter ? <>
            <b data-pk63="piece-name">{i.letter.name}</b>
            {mentionsLine(comps) ? <em data-pk63="piece-line">{mentionsLine(comps)}</em> : null}
          </> : ro ? <b data-pk63="piece-name">Not recorded</b>
            : <>
              <button type="button" className="pk68-miss" data-pk62-step="let" data-pk63="choose-let" aria-expanded={step === "let"} onClick={() => toggle("let")}>{NO_LETTER}</button>
              <em data-pk68="no-letter-line">{NO_LETTER_LINE}</em>
            </>}
        </Kv>
        <Kv k="ver" icon={I6.book} label={SAMPLE_LABEL}
          link={i.version ? link("ver") : <span />}>
          {i.version ? <>
            <b data-pk63="piece-name">{i.version.name}</b>
            {versionLine(props.numOf(i.version.id), props.wordsOf(i.version.id)) ? <em data-pk63="piece-line">{versionLine(props.numOf(i.version.id), props.wordsOf(i.version.id))}</em> : null}
          </> : ro ? <b data-pk63="piece-name">Not recorded</b>
            : <button type="button" className="pk68-miss" data-pk62-step="ver" data-pk63="choose-ver" aria-expanded={step === "ver"} onClick={() => toggle("ver")}>Choose a version</button>}
        </Kv>
        {i.synopsis ? (
          /* its picker is still "+ Add"'s (the Synopsis list there, with its None); its remove is still the ✕ beside its name */
          <Kv k="syn" icon={I6.file} label={SYNOPSIS_LABEL}
            link={props.onOpenSyn ? <button type="button" className="pk68-a" data-syn1="pkg-syn-open" data-id={i.synopsis.id} onClick={() => props.onOpenSyn?.(i.synopsis!.id)}>{OPEN}</button> : undefined}>
            <span className="pk68-xi" data-pk63="chip" data-pk69="synopsis">
              <b data-pk63="piece-name">{i.synopsis.name}</b>
              {ro ? null : <button type="button" className="ql6-rm" aria-label={`Remove ${i.synopsis.name}`} data-pk63="chip-rm" onClick={() => void act.take(p, "syn")}>{I6.x}</button>}
            </span>
            <em data-pk69="synopsis-line">{SYNOPSIS_LINE}</em>
          </Kv>
        ) : null}
      </dl>
      <p className="pk68-grp" data-pk69="grp-supp">{SUPP_GROUP}</p>
      <dl className="pk68-dl" data-pk69="supp">
        <Kv k="asks" icon={I6.file} opt label={SUPP_LABEL}
          link={ro ? <span /> : <button type="button" className="pk68-a" data-pk63="extra-add" aria-expanded={step === "add"} onClick={() => toggle("add")}>+ Add</button>}>
          {extras.length ? extras.map((x) => (
            <span key={x.key} className="pk68-xi" data-pk63="chip">
              <b className="n">{x.name}</b>
              {x.onRm ? <button type="button" className="ql6-rm" aria-label={`Remove ${x.name}`} data-pk63="chip-rm" onClick={x.onRm}>{I6.x}</button> : null}
            </span>
          )) : <em data-pk63="asks-none">{NOTHING_YET}</em>}
        </Kv>
        {cmp && parentCounts ? (
          <Kv k="from" icon={<M62 k="copy" />} opt label={COPIED_LABEL}>
            {/* the words are copiedLine's, after the parent's name */}
            <b className="n" data-pk63="from">{cmp.name}</b>
            {copiedLine(cmp.name, parentCounts.asked, parentCounts.sent, cmp.chips).slice(`Copied from ${cmp.name}`.length).replace(/^[\s.,;:—-]+/, "") ? (
              <em>{copiedLine(cmp.name, parentCounts.asked, parentCounts.sent, cmp.chips).slice(`Copied from ${cmp.name}`.length).replace(/^[\s.,;:—-]+/, "")}</em>
            ) : null}
          </Kv>
        ) : null}
      </dl>
      {step === "ver" ? <Options k="ver" items={d.versions} chosen={p.bookVersionId || null} onPick={(id) => void pick("ver", id)} onNew={() => props.onNewPiece("ver")} /> : null}
      {step === "let" ? <Options k="let" items={d.letters} chosen={p.queryLetterVersionId || null} onPick={(id) => void pick("let", id)} onNew={() => props.onNewPiece("let")}
        away={d.lettersAway} onOpenAway={(id) => props.onOpenMaterial("let", id)} /> : null}
      {step === "add" && !ro ? (
        <div className="pk63-add pk68-add" data-pk63="add-panel">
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
      {i.sent ? (
        <p className="pk68-note" data-pk62="lock-line"><M62 k="lock" /><span>{LOCK_SENT}</span>
          {i.retired ? null : <button type="button" className="pk68-a" data-pk63="lock-copy" onClick={() => props.onCopy(p)}>{LOCK_COPY}</button>}</p>
      ) : i.retired ? null : <p className="pk68-note" data-pk62="lock-line">{I6.pen}<span>{LOCK_OPEN}</span></p>}
    </section>
  );

  const vg = i.verdict ? STAGE_COLOURS[GROUP_STAGE[VERDICT_GROUP[i.verdict.kind]]] : null;
  const came = (
    <section className="pk68-sec" data-pk65="section" data-s="came" aria-labelledby={`pk68-came-${p.id}`}>
      <h3 id={`pk68-came-${p.id}`}>{CAME_HEADING}</h3>
      {c.sent ? (
        <div className="pk68-res" data-pk63="hero" data-sent={c.sent} data-more={c.asked}>
          <Ring groups={groups} sent={c.sent} asked={c.asked} />
          <div className="pk68-rm">
            <p className="pk68-hl" data-pk63="stmt"><b>{c.asked} of {c.sent}</b> asked for more</p>
            <p className="pk68-hs" data-pk65="replied">{repliedLine(c.replied, c.waiting)}</p>
            {i.verdict && vg ? <span className="pk68-vd" data-pk63="verdict" data-rule={i.verdict.rule} data-kind={i.verdict.kind}
              style={{ background: vg.tint, boxShadow: `inset 0 0 0 1px ${vg.edge}` }}>{i.verdict.heading}</span> : null}
          </div>
          <ul className="pk68-lg" data-pk68="legend">
            {RESULT_GROUPS.map((g) => (
              <li key={g} className={groups[g] ? undefined : "z0"} data-g={g} data-n={groups[g]}>
                <i style={{ background: STAGE_COLOURS[GROUP_STAGE[g]].band }} /><b>{groups[g]}</b><span>{RESULT_LABEL[g]}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="pk68-none" data-pk63="unsent"><span data-pk63="unsent-line">{i.finished ? NOTHING_BACK : NOT_READY_HINT}</span></p>
      )}
    </section>
  );

  const table = c.sent ? (
    <section className="pk68-sec" data-pk65="queries" data-s="queries" aria-labelledby={`pk68-q-${p.id}`}>
      <div className="pk68-sh"><h3 id={`pk68-q-${p.id}`}>{QUERIES_HEADING}</h3><span data-pk63="qband-line">{agentsLine(c.sent)}</span></div>
      <div className="pk68-qt" data-pk63="queries">
        <div className="pk68-qrow pk68-th" data-pk63="thead">
          {([["agent", "Agent", ""], ["status", "Status", ""], ["sent", "Sent", "r"]] as const).map(([k, label, cls]) => {
            const on = sort.k === k;
            return (
              <button key={k} type="button" className={`pk68-thb${cls ? ` ${cls}` : ""}`} data-pk63="sort" data-k={k} data-on={on ? (sort.d > 0 ? "asc" : "desc") : undefined}
                aria-label={`Sort by ${label.toLowerCase()}`} onClick={() => onSort(k)}>
                {label}<i className={`ql6-ar${on ? " on" : ""}${on && sort.d < 0 ? " up" : ""}`} aria-hidden="true">{I6.down}</i>
              </button>
            );
          })}
        </div>
        <div data-pk63="tbody">
          {rows.map((q) => {
            const a = props.agents.get(q.agentId);
            const day = dayOfStored(q.dateSent);
            return (
              <div key={q.id} className="pk68-qrow" data-pk63="qrow" data-id={q.id} data-status={q.status}>
                <button type="button" className="pk68-ag" data-pk63="qrow-name" onClick={() => props.onOpenQuery(q)}>
                  <AgentDisc agent={a} size={28} />
                  <b>{agentPrimary(a) || "An agent no longer on file"}</b>{agentSecondary(a) ? <em>{agentSecondary(a)}</em> : null}
                </button>
                <span className="pk68-st"><StagePill status={q.status} /></span>
                <span className="pk68-qd" data-pk63="qrow-sent">{day ? dayMonth(`${day}T12:00:00Z`) : ""}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  ) : null;

  return (
    <article className="pk68-op" data-pk62="open" data-pk62-id={p.id} aria-labelledby={`pk68-name-${p.id}`}>
      {header}
      {inIt}
      {came}
      {table}
    </article>
  );
};
