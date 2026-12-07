/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v65 (7 Dec; design-refs/submission-packages-v65 "v75 · the open package as one view", "v77",
 * "v79") — THE OPEN PACKAGE, on the right. Replaces v63's Pk63Open (its tabs are gone).
 *
 * A sand header: the disc, the name, the "In use" pill or "Use for new queries", then Edit / Make a copy / Retire as
 * round icon buttons with their labels on hover. A retired package shows Retired and Bring back, as v64. Then one view,
 * top to bottom:
 *   1. "Goes with every query" — two document tiles, "Sample taken from" and "Query letter" ("Open" once sent,
 *      "Change" before; a missing letter is the tile "Choose a query letter" / "It can't go out without one")
 *   2. a dashed divider marked "then"
 *   3. "If the agent asks" — a dashed tile listing the extras, "+ Add" before it has been sent, "Nothing extra" when empty
 *   4. the copied-from line, only for a copied package
 *   5. the lock line, with "Make a copy to try something different" once sent
 *   6. "What came back" — "{asked} of {sent}" / "asked for more", one bar in the stage colours (a count in each segment,
 *      the detail on hover and focus), the verdict, "{r} replied, {w} still to reply"; before anything has gone out, a
 *      plain sentence
 *   7. "Queries it's gone with" — v63's sortable table (Agent, Status, Sent), each row opening its query
 * "Change" and "+ Add" open v62's pickers (Options / AddExtra) in place under the tiles.
 *
 * ⚠️ EVERY WRITE IS v62's (usePk62Actions, usePk26Model), exactly as v63 called them. Nothing new is stored.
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
import { LOCK_COPY, LOCK_OPEN, LOCK_SENT, NO_LETTER, NO_LETTER_LINE, NOT_READY_HINT, mentionsLine, segmentTip, versionLine } from "../../../lib/packagesV63";
import {
  ASKS_HEADING, ASKS_TIP, CAME_HEADING, GOES_HEADING, GOES_TIP, NOTHING_BACK, NOTHING_EXTRA, QUERIES_HEADING, THEN, TIP_LABEL,
  agentsLine, copiedLine, repliedLine,
} from "../../../lib/packagesV65";
import { STAGE_COLOURS, STAGE_INK } from "../../../lib/stageColours";
import { I6, UsePill } from "../../letters/v6/LettersV6";
import { AgentDisc, StagePill } from "../../letters/v5/LettersV5";
import type { Pk26Model } from "../v26/usePk26Model";
import { M62 } from "../v62/Pk62Icons";
import { AddExtra, Options, type StepKey } from "../v62/Pk62Pieces";
import type { Pk62, PkInfo } from "../v62/usePk62";
import type { usePk62Actions } from "../v62/usePk62Actions";
import { GROUP_STAGE } from "../v63/Pk63Chart";
import { PkgDisc } from "./Pk65List";
import { MAIL } from "./Pk65Icons";

/** the small "i" beside a group's heading: its words on hover and on focus */
const Info: React.FC<{ id: string; tip: string }> = ({ id, tip }) => (
  <button type="button" className="pk65-inf" aria-label={TIP_LABEL} aria-describedby={id} data-tip={tip} data-pk65="info">
    i<span id={id} className="pk65-sr" role="tooltip">{tip}</span>
  </button>
);

/** a document tile ("Sample taken from" / "Query letter"): the navy square, the label, Open or Change, the name, a line */
const DocTile: React.FC<{ k: StepKey; icon: React.ReactNode; label: string; name: string; line: string | null; link: "Open" | "Change" | null; open?: boolean; onLink?: () => void }> =
  ({ k, icon, label, name, line, link, open, onLink }) => (
    <div className="pk65-dt" data-pk63="piece" data-k={k}>
      <div className="pk65-dt-top">
        <span className="ql6-lf-i" aria-hidden="true">{icon}</span>
        <em>{label}</em>
        {link ? <button type="button" className="ql6-lnk" data-pk63="piece-link" data-pk62-step={k} aria-expanded={link === "Change" ? !!open : undefined} onClick={onLink}>{link}</button> : null}
      </div>
      <b data-pk63="piece-name">{name}</b>
      {line ? <span data-pk63="piece-line">{line}</span> : null}
    </div>
  );

/** a piece it has not got yet: the whole tile is the button that opens its list */
const MissTile: React.FC<{ k: StepKey; icon: React.ReactNode; label: string; name: string; open: boolean; probe: string; onClick: () => void }> =
  ({ k, icon, label, name, open, probe, onClick }) => (
    <button type="button" className="pk65-dt is-miss" data-pk62-step={k} data-pk63={probe} aria-expanded={open} onClick={onClick}>
      <span className="pk65-dt-top"><span className="ql6-lf-i" aria-hidden="true">{icon}</span><em>{label}</em></span>
      <b>{name}</b>
      <span>{NO_LETTER_LINE}</span>
    </button>
  );

export interface Pk65OpenProps {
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
  onOpenQuery: (q: Query) => void;
}

export const Pk65Open: React.FC<Pk65OpenProps> = (props) => {
  const { model, d, act, i, firstStep, onScreen } = props;
  const { p, ro } = i;
  const c = i.counts;

  /* ── v62's piece lists, opened by "Change" / "+ Add" (a sent or retired package has none) — as v63 ── */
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

  /* ── what goes with it ── */
  const letterRow = model.lettersAll.find((m) => m.id === p.queryLetterVersionId);
  const comps = (letterRow?.compIds ?? []).map((id) => model.comps.find((x) => x.id === id)?.title).filter((t): t is string => !!t);
  const ids = new Set(p.extraIds ?? []);
  const ticked = model.extras.filter((e) => ids.has(e.id));
  const extras: { key: string; name: string; onRm?: () => void }[] = [
    ...(i.synopsis ? [{ key: "syn", name: i.synopsis.name, onRm: ro ? undefined : () => void act.take(p, "syn") }] : []),
    ...(ro ? i.extras.map((x) => ({ key: `x:${x}`, name: x }))
      : ticked.map((e) => ({ key: e.id, name: e.name, onRm: () => void act.toggleExtra(p, e.id) }))),
  ];
  const cmp = d.compare(i);
  const parentCounts = i.parent ? d.info(i.parent).counts : null;

  /* ── what came back ── */
  const names = useMemo(() => new Map(d.whoGot(i).map((w) => [w.id, w.name])), [d, i]);
  const { groups, who } = useMemo(() => {
    const g: Record<ResultGroup, number> = { full: 0, partial: 0, waiting: 0, closed: 0 };
    const w: Record<ResultGroup, string[]> = { full: [], partial: [], waiting: [], closed: [] };
    for (const q of i.queries) {
      const k = resultGroupOf(q, model.rowsById);
      g[k] += 1;
      w[k].push(names.get(q.id) ?? "An agent no longer on file");
    }
    return { groups: g, who: w };
  }, [i.queries, model.rowsById, names]);
  const [sort, setSort] = useState<{ k: SortKey; d: 1 | -1 }>({ k: "status", d: 1 });
  const onSort = (k: SortKey) => setSort((s) => (s.k === k ? { k, d: (s.d === 1 ? -1 : 1) } : { k, d: 1 }));
  const rows = sortQueries(i.queries, sort.k, sort.d, (q) => agentPrimary(props.agents.get(q.agentId)));

  const header = (
    <div className="pk65-dh" data-pk63="band">
      <PkgDisc p={p} on={i.inUse} />
      <h2 className="pk65-name" data-pk63="name" id={`pk65-name-${p.id}`}>{p.packageName}</h2>
      {i.retired ? <>
        <span className="pk65-rtd" data-pk62="retired-pill">Retired</span>
        <button type="button" className="pk65-b1" data-pk64="bring-back" onClick={() => props.onBringBack(p)}>Bring back</button>
      </>
        : i.inUse ? <span data-pk62="in-use"><UsePill /></span>
          : i.finished ? <button type="button" className="pk65-b1" data-pk62="use" onClick={() => props.onUse(p)}>Use for new queries</button> : null}
      <span className="pk65-sp" />
      <span className="pk65-ctl">
        <button type="button" className="pk65-ia" data-tip="Edit" aria-label="Edit" data-pk62="edit" onClick={() => props.onEdit(p)}>{I6.pen}</button>
        <button type="button" className="pk65-ia" data-tip="Make a copy" aria-label="Make a copy" data-pk62="copy" onClick={() => props.onCopy(p)}><M62 k="copy" /></button>
        {i.sent && !i.inUse && !i.retired
          ? <button type="button" className="pk65-ia" data-tip="Retire this package" aria-label="Retire this package" data-pk62="retire" onClick={() => props.onRetire(p)}>{I6.box}</button> : null}
      </span>
    </div>
  );

  const goes = (
    <div className="pk65-ob-a" data-pk65="goes">
      <h3 data-pk65="group-h">{GOES_HEADING}<Info id={`pk65-tip-goes-${p.id}`} tip={GOES_TIP} /></h3>
      <div className="pk65-dts">
        {i.version ? (
          <DocTile k="ver" icon={I6.book} label="Sample taken from" name={i.version.name}
            line={versionLine(props.numOf(i.version.id), props.wordsOf(i.version.id)) || null}
            link={ro ? (i.sent ? "Open" : null) : "Change"} open={step === "ver"} onLink={() => (ro ? props.onGo("ver") : toggle("ver"))} />
        ) : ro ? (
          <DocTile k="ver" icon={I6.book} label="Sample taken from" name="Not recorded" line={null} link={null} />
        ) : (
          <MissTile k="ver" icon={I6.book} label="Sample taken from" name="Choose a version" open={step === "ver"} probe="choose-ver" onClick={() => toggle("ver")} />
        )}
        {i.letter ? (
          <DocTile k="let" icon={MAIL} label="Query letter" name={i.letter.name} line={mentionsLine(comps)}
            link={ro ? (i.sent ? "Open" : null) : "Change"} open={step === "let"} onLink={() => (ro ? props.onGo("let") : toggle("let"))} />
        ) : ro ? (
          <DocTile k="let" icon={MAIL} label="Query letter" name="Not recorded" line={null} link={null} />
        ) : (
          <MissTile k="let" icon={MAIL} label="Query letter" name={NO_LETTER} open={step === "let"} probe="choose-let" onClick={() => toggle("let")} />
        )}
      </div>
      {step === "ver" ? <Options k="ver" items={d.versions} chosen={p.bookVersionId || null} onPick={(id) => void pick("ver", id)} onNew={() => props.onNewPiece("ver")} /> : null}
      {step === "let" ? <Options k="let" items={d.letters} chosen={p.queryLetterVersionId || null} onPick={(id) => void pick("let", id)} onNew={() => props.onNewPiece("let")}
        away={d.lettersAway} onOpenAway={(id) => props.onOpenMaterial("let", id)} /> : null}
    </div>
  );

  const asks = (
    <div className="pk65-ob-b" data-pk65="asks">
      <h3 data-pk65="group-h">{ASKS_HEADING}<Info id={`pk65-tip-asks-${p.id}`} tip={ASKS_TIP} /></h3>
      <div className="pk65-dt is-opt" data-pk63="chips">
        {extras.map((x) => (
          <p key={x.key} className="pk65-xi" data-pk63="chip">
            {I6.file}<span>{x.name}</span>
            {x.onRm ? <button type="button" className="ql6-rm" aria-label={`Remove ${x.name}`} data-pk63="chip-rm" onClick={x.onRm}>{I6.x}</button> : null}
          </p>
        ))}
        {extras.length ? null : <p className="pk65-xn" data-pk63="asks-none">{NOTHING_EXTRA}</p>}
        {ro ? null : <button type="button" className="ql6-lnk" data-pk63="extra-add" aria-expanded={step === "add"} onClick={() => toggle("add")}>+ Add</button>}
      </div>
      {step === "add" && !ro ? (
        <div className="pk63-add pk65-add" data-pk63="add-panel">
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

  const copied = cmp && parentCounts ? (
    /* the words are copiedLine's; the parent's name is drawn bold, as the reference does */
    <p className="pk65-cfrom" data-pk63="from">Copied from <b>{cmp.name}</b>{copiedLine(cmp.name, parentCounts.asked, parentCounts.sent, cmp.chips).slice(`Copied from ${cmp.name}`.length)}</p>
  ) : null;

  const lock = i.sent ? (
    <p className="pk65-lk" data-pk62="lock-line"><M62 k="lock" /><span>{LOCK_SENT}</span>
      {i.retired ? null : <button type="button" className="ql6-lnk" data-pk63="lock-copy" onClick={() => props.onCopy(p)}>{LOCK_COPY}</button>}</p>
  ) : i.retired ? null : <p className="pk65-lk" data-pk62="lock-line">{I6.pen}<span>{LOCK_OPEN}</span></p>;

  const segs = RESULT_GROUPS.filter((g) => groups[g] > 0);
  const came = c.sent ? (
    <div className="pk65-rh" data-pk63="hero" data-sent={c.sent} data-more={c.asked}>
      <div className="pk65-rh-f">
        <p data-pk63="stmt"><b>{c.asked}</b> of <b>{c.sent}</b></p>
        <span>asked for more</span>
      </div>
      <div className="pk65-rh-b">
        <div className="pk65-rh-bar" role="group" aria-label={resultBarLabel(groups)} data-pk63="hero-bar">
          {segs.map((g) => {
            const st = STAGE_COLOURS[GROUP_STAGE[g]];
            const tip = `${segmentTip(RESULT_LABEL[g], groups[g], c.sent)}\n${who[g].join(", ")}`;
            return (
              <span key={g} className="pk65-sg" data-pk65="seg" data-g={g} data-n={groups[g]} tabIndex={0} role="img" aria-label={tip.replace("\n", ". ")}
                data-tip={tip} style={{ flex: groups[g], "--sg-bg": st.band, "--sg-edge": st.edge, "--sg-ink": STAGE_INK } as React.CSSProperties}>
                <b>{groups[g]}</b>
              </span>
            );
          })}
        </div>
        <p data-pk65="came-line">
          {i.verdict ? <i className="pk65-vd" data-pk63="verdict" data-rule={i.verdict.rule}>{I6.check}{i.verdict.heading}</i> : null}
          <span data-pk65="replied">{repliedLine(c.replied, c.waiting)}</span>
        </p>
      </div>
    </div>
  ) : (
    <div className="pk65-rh is-none" data-pk63="unsent">
      <p data-pk63="unsent-line">{i.finished ? NOTHING_BACK : NOT_READY_HINT}</p>
    </div>
  );

  const table = c.sent ? (
    <div className="pk65-ob-q" data-pk65="queries">
      <div className="pk65-ob-qh"><h4>{QUERIES_HEADING}</h4><span data-pk63="qband-line">{agentsLine(c.sent)}</span></div>
      <div className="ql6-pn ql6-qpn pk63-qt pk65-qt" data-pk63="queries">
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
  ) : null;

  return (
    <section className="pk65-desk" data-pk62="open" data-pk62-id={p.id} aria-labelledby={`pk65-name-${p.id}`}>
      {header}
      <div className="pk65-ob" data-pk65="view">
        <section className="pk65-ob-s" data-pk65="section" data-s="goes" aria-label={GOES_HEADING}>
          <div className="pk65-ob-g">
            {goes}
            <div className="pk65-ob-div" aria-hidden="true" data-pk65="then"><span>{THEN}</span></div>
            {asks}
          </div>
          {copied}
          {lock}
        </section>
        <section className="pk65-ob-s" data-pk65="section" data-s="came" aria-labelledby={`pk65-came-${p.id}`}>
          <h3 id={`pk65-came-${p.id}`}>{CAME_HEADING}</h3>
          {came}
          {table}
        </section>
      </div>
    </section>
  );
};
