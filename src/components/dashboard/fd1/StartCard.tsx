/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD FIRST DAYS v1 · PHASE 1 — THE START CARD (ref design-refs/dashboard-first-days-v1.html, "Day one").
 *
 * Before the first query on this manuscript the set-up card and the Getting started sheet are ONE card across the left
 * two columns: the navy band ("Let's get you set up", "{n} of 5 done"); on the left the Mentor's blush bubble with its
 * tail pointing down to the Mentor and chick on the card's floor, and beside them the step's filled button, its link,
 * and "You said … Change it"; on the right the five steps.
 *
 * ⚠️ THE ROWS ARE `lib/setUp`'s, the same derivation the To-do list's Setting up pile reads. Nothing here is stored.
 * ⚠️ NOTHING HERE WRITES BUT THE ANSWER. Every button opens the flow that does the thing (`onGo`); "Change it" writes the
 * sign-up fields through the page's `onChoose` (`answerWrite`), as the set-up card it replaces did.
 * ⚠️ RADIO SEMANTICS for the question: one tab stop for the group, arrows move the choice (WAI-ARIA radio group).
 */
import React, { useEffect, useId, useRef, useState } from "react";
import { choiceOf, gsCopy, type AnswerChoice, type GsLink, type StartPath } from "../../../lib/dashFirstVisit";
import { SETUP_FOOT, SETUP_TITLE, bubbleHi, bubbleLine, doneOfFive, setUpAlt, setUpFills, type SetUpCardKey, type SetUpRow } from "../../../lib/setUp";
import { AgentDisc } from "../../shared/AgentDisc";
import { SetUpGoLabel } from "../../shared/SetUpGoLabel";
import { Frame } from "../v2/Frame";
/* ⚠️ fd1.css IS IMPORTED BY Dash58, LAST OF ALL its sheets: the bundle orders sheets by first import, and these rules win ties */

/** The Mentor and chick (the existing dashboard art), drawn flipped so the Mentor faces the bubble. */
export const START_ART = "/images/dash/mentor-pointing.png";
export const CHANGE_IT = "Change it";
export const DONE = "Done";

export const SETUP_CHOICES: readonly { key: AnswerChoice; label: string; sub: string }[] = [
  { key: "querying", label: "I'm already querying", sub: "Bring what you've sent so far" },
  { key: "ready", label: "It's ready, I haven't started", sub: "Start with the agents you'd like to query" },
  { key: "writing", label: "I'm still writing or revising", sub: "Get things ready for when it's done" },
];

/** "You said …" — the sign-up answer as a sentence (the ref's words); the title is set in italics. */
export const answerSentence = (path: StartPath, title: React.ReactNode): React.ReactNode => {
  switch (path) {
    case "querying": return <>You said you've already sent some queries for {title}.</>;
    case "ready": return <>You said you haven't sent any queries for {title} yet.</>;
    case "writing": return <>You said {title} is still being written.</>;
    case "revising": return <>You said {title} is in revision.</>;
    default: { const unhandled: never = path; return unhandled; }
  }
};

/** The question, asked when the writer never answered at sign-up, or after "Change it". */
const AnswerQuestion: React.FC<{ book: React.ReactNode; path: StartPath | null; loading: boolean; onChoose: (c: AnswerChoice) => void; onDone: (() => void) | null }> = ({ book, path, loading, onChoose, onDone }) => {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const qid = `fd1-q-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const chosen = choiceOf(path);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const j = (i + d + SETUP_CHOICES.length) % SETUP_CHOICES.length;
    onChoose(SETUP_CHOICES[j].key);
    refs.current[j]?.focus();
  };
  return (
    <div className="fd1-q" data-fv1="question-box">
      <p className="fd1-qh" id={qid} data-fv1="question">Where are you with {book}?</p>
      <div className="fd1-ch" role="radiogroup" aria-labelledby={qid}>
        {SETUP_CHOICES.map((c, i) => {
          const on = c.key === chosen;
          return (
            <button key={c.key} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={on}
              tabIndex={on || (chosen === null && i === 0) ? 0 : -1} className={on ? "fd1-choice is-on" : "fd1-choice"}
              data-fv1={`choice-${c.key}`} disabled={loading} onClick={() => onChoose(c.key)} onKeyDown={(e) => onKey(e, i)}>
              <i aria-hidden="true" /><span><b>{c.label}</b><span>{c.sub}</span></span>
            </button>
          );
        })}
      </div>
      {onDone && <button type="button" className="fv1-lnk fd1-done" data-fv1="change-done" onClick={onDone}>{DONE}</button>}
    </div>
  );
};

export interface StartCardProps {
  loading: boolean;
  title: string;
  /** the writer's first name, for the bubble */
  first: string;
  path: StartPath | null;
  rows: readonly SetUpRow[];
  onChoose: (c: AnswerChoice) => void;
  onGo: (go: GsLink) => void;
  /** the agent on the contact list with no query for this book, most recently added (the "Log your first query" step) */
  waiting: { name: string; initials: string } | null;
  /** the cards a pointed-at step fills, for the page to ring; null when nothing is pointed at */
  onLight: (keys: readonly SetUpCardKey[] | null) => void;
  /** a half-done import: it takes the left part while its draft is waiting */
  resume?: React.ReactNode;
}

export const StartCard: React.FC<StartCardProps> = ({ loading, title, first, path, rows, onChoose, onGo, waiting, onLight, resume = null }) => {
  const done = rows.filter((r) => r.done).length;
  const cur = rows.findIndex((r) => !r.done);
  const [lead, setLead] = useState<number | null>(null);
  const li = lead !== null && rows[lead] && !rows[lead].done ? lead : cur;
  const row = li >= 0 ? rows[li] : null;
  const c = row ? gsCopy(row.key, path) : null;
  const alt = row ? setUpAlt(row.key, path) : null;
  const [changing, setChanging] = useState(false);
  const asking = changing || path === null;
  const btnRef = useRef<HTMLButtonElement>(null);
  const focusBtn = useRef(false);
  useEffect(() => { if (focusBtn.current) { focusBtn.current = false; btnRef.current?.focus({ preventScroll: true }); } }, [lead]);
  const book = title ? <em>{title}</em> : "your manuscript";
  const have = row?.key === "query" && path !== "querying" && waiting;

  return (
    <Frame tone="navy" title={SETUP_TITLE} label="Getting started" probe="start" loading={loading} className="fd1-start"
      meta={<span className="fd1-meta" data-fd1="count">{loading ? " " : doneOfFive(done, rows.length)}</span>}
      data={{ fd1: "start", done, path: path ?? "none" }}>
      <div className="fd1-body">
        <div className="fd1-left" data-fd1="left">
          {resume ?? (
            <>
              {c && (
                <div className="fd1-bubble" data-fd1="bubble">
                  <b data-fd1="hi">{bubbleHi(done, first)}</b>
                  <span data-fd1="line">{bubbleLine(done, c.deed, c.note)}</span>
                </div>
              )}
              <div className="fd1-art" aria-hidden="true"><img src={START_ART} alt="" draggable={false} data-fd1="art" /></div>
              <div className="fd1-do" data-fd1="do">
                {have && (
                  <p className="fd1-have" data-fd1="have">
                    <AgentDisc initials={waiting.initials} standing="none" size={36} />
                    <span><b>{waiting.name}</b> is on your contact list.</span>
                  </p>
                )}
                {c && row && (
                  <div className="fd1-acts">
                    <button ref={btnRef} type="button" className="fv1-btn fd1-btn" data-fd1="go" data-go={c.go} disabled={loading} onClick={() => onGo(c.go)}>
                      <SetUpGoLabel label={c.link} />
                    </button>
                    {alt && <button type="button" className="fv1-lnk" data-fd1="alt" data-go={alt.go} disabled={loading} onClick={() => onGo(alt.go)}>{alt.label}</button>}
                  </div>
                )}
                {asking ? (
                  <AnswerQuestion book={book} path={path} loading={loading} onChoose={onChoose} onDone={path !== null ? () => setChanging(false) : null} />
                ) : path !== null ? (
                  <p className="fd1-said" data-fv1="answer">
                    {answerSentence(path, book)}{" "}
                    <button type="button" className="fv1-lnk" data-fv1="change" disabled={loading} onClick={() => setChanging(true)}>{CHANGE_IT}</button>
                  </p>
                ) : null}
              </div>
            </>
          )}
        </div>
        <div className="fd1-steps" data-fd1="steps">
          <span className="fd1-segs" role="img" aria-label={doneOfFive(done, rows.length)} data-fd1="bar">
            {rows.map((r) => <i key={r.key} className={r.done ? "is-on" : undefined} />)}
          </span>
          <ul>
            {rows.map((r, i) => {
              const st = r.done ? "done" : i === li ? "cur" : "todo";
              const fills = setUpFills(r.key, path);
              return (
                <li key={r.key}>
                  <button type="button" className={`fd1-st is-${st}`} data-fd1="step" data-key={r.key} data-state={st} data-fills={fills.join(" ")}
                    aria-disabled={r.done ? true : undefined} tabIndex={r.done ? -1 : 0} aria-current={st === "cur" ? "step" : undefined}
                    onClick={() => { if (r.done || loading) return; focusBtn.current = true; setLead(i); if (i === li) btnRef.current?.focus({ preventScroll: true }); }}
                    onPointerEnter={() => onLight(fills.length ? fills : null)} onPointerLeave={() => onLight(null)}
                    onFocus={() => onLight(fills.length ? fills : null)} onBlur={() => onLight(null)}>
                    <i aria-hidden="true" /><span>{gsCopy(r.key, path).deed}</span>{r.done && <span className="fd1-sr"> (done)</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="fd1-ft" data-fd1="foot">{SETUP_FOOT}</p>
        </div>
      </div>
    </Frame>
  );
};
