/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v30 (11 Dec; design-refs/materials-four-tabs-v1, the Manuscript tab, The book) — THE BOOK under the tabs.
 * Since Manuscript v31 (12 Dec; design-refs/materials-four-tabs-v5, B4–B6; sheet v31/msv31.css):
 *   0. the jacket band (cover, title, author, genres);
 *   1. two columns: the Logline and Elevator pitch sections on the left, the Book details panel on the right;
 *   2. the synopses strip, full width (v30's, unchanged; msv30.css).
 * v31 replaced v30's logline row and its Elevator pitch and Details cards, deleted in the same commit.
 *
 * ⚠️ EVERY VALUE IS THE STORED ONE, and every edit is the page's one Edit details drawer opened on a field (the page
 *    passes `onEdit`); Copy writes the writer's own words verbatim, as v29's did (the page passes `onCopy`, which toasts).
 * ⚠️ THE STORED PITCH SYNOPSIS IS NOT DRAWN, deleted or migrated (BRIEF-1 Phase 3): the drawer still edits it.
 * ⚠️ THE DRAWING IS A STAND-IN (the brief's): Query letters' header drawing, until the Manuscript page has its own.
 */
import React, { useEffect, useRef, useState } from "react";
import type { Manuscript } from "../../../types";
import {
  PITCH, countWords, unquoted, splitLastWord, sinceShown, queryFoot, mainGenre, alsoGenres, seriesWord, statusWord, ageDisplay,
  type PitchKey,
} from "../../../lib/manuscriptV29";
import { wordsOf, wordsText } from "../../../lib/manuscriptV27";
import { BOOK, pitchFootLine, synopsesLine } from "../../../lib/manuscriptV30";
/* The book's own sheet (the column, Copy, the links, the synopses strip, the flash). It was imported by v30's MsSwitch
   until v31 deleted it, which left The book unstyled while every source gate stayed green; it lives here, with the parts
   that use it. Locked in v31/msv31.test.tsx. */
import "./msv30.css";

/** BRIEF-1: Query letters' header drawing stands in for the logline's own */
export const LOGLINE_ART = "/images/letters/query-letters-header.webp";

/* the reference's icons (24-box, 1.8 stroke) */
const sv = (d: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const CopyIcon = () => sv(<><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>);
const TickIcon = () => sv(<path d="m5 12.5 4.5 4.5L19 7" />);
const SynIcon = () => sv(<><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h7M9 16h5" /></>);

type OnCopy = (k: PitchKey, text: string) => Promise<boolean>;

/** Copy, with v29's "Copied" for 1.8s after a write the browser accepted */
const CopyButton: React.FC<{ k: PitchKey; text: string; onCopy: OnCopy }> = ({ k, text, onCopy }) => {
  const [done, setDone] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const h = PITCH.find((p) => p.k === k)!.h.toLowerCase();
  return (
    <button type="button" className={`ms30-cpy${done ? " is-done" : ""}`} data-ms30="copy" data-k={k} aria-label={`Copy the ${h}`}
      onClick={async () => {
        if (!(await onCopy(k, text))) return;
        setDone(true);
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setDone(false), 1800);
      }}>
      {done ? <><TickIcon /><span>Copied</span></> : <><CopyIcon /><span>Copy</span></>}
    </button>
  );
};
const EditLink: React.FC<{ k: PitchKey | "basics"; label: string; onEdit: () => void; text?: string }> = ({ k, label, onEdit, text = "Edit" }) => (
  <button type="button" className="ms30-lnk" data-ms30="edit" data-k={k} aria-label={label} onClick={onEdit}>{text}</button>
);

/* ══ 0 · the jacket band (Manuscript v31, B4) ══════════════════════════════════════════════════════════════════════
   The ref's `.jb`: a sand panel holding a navy book (2:3, a darker 10px spine, the title in the typewriter face at its
   top left, a rule and the author in italic at its foot) and beside it the title at 44px, "by {author}" in italic, and
   the genres as chips — the main one filled navy, the others it fits as white outlines. NOTHING ELSE: no word count,
   age, series, dates or counts (the Book details panel holds those). */
export const JacketBand: React.FC<{ ms: Manuscript; author: string | null }> = ({ ms, author }) => {
  const genre = mainGenre(ms), also = alsoGenres(ms);
  return (
    <section className="ms31-jb" aria-label="The book" data-ms31="jacket">
      <div className="ms31-bcv" aria-hidden="true" data-ms31="cover">
        <span className="ms31-bcv-t">{ms.title}</span>
        <span className="ms31-bcv-r" />
        {author ? <span className="ms31-bcv-a">{author}</span> : null}
      </div>
      <div className="ms31-jb-m">
        <h2 className="ms31-jb-t" data-ms31="jacket-title">{ms.title}</h2>
        {author ? <p className="ms31-jb-by" data-ms31="jacket-by">by {author}</p> : null}
        {genre || also.length ? (
          <ul className="ms31-chips" aria-label="Genres" data-ms31="genres">
            {genre ? <li className="ms31-ch is-m" data-ms31="genre-main">{genre}</li> : null}
            {also.map((g) => <li key={g} className="ms31-ch" data-ms31="genre-also">{g}</li>)}
          </ul>
        ) : null}
      </div>
    </section>
  );
};

/* ══ 1 · the two columns (Manuscript v31, B5) ═══════════════════════════════════════════════════════════════════════
   Under the band, 7 : 4 with a 48px gap. Left, two sections, each with a heading row (the name in serif 600 at 20px,
   Copy, Edit, then a hairline): the Logline (Query letters' drawing at 150px to the left of the line in italic serif at
   28px) and the Elevator pitch (the text at 19/1.65, then v30's "{n} words · about {s} seconds read aloud"). Right,
   "Book details": a white panel on a hairline ring with its own heading row and a list, the label 120px left of the
   value, hairlines between. The ref's `.jb2`, `.bsec`, `.bsec-h`, `.jbl`, `.gr-q`, `.gr-p`, `.bside`, `.bdl`.
   v30's LoglineRow, PitchCard and DetailsCard (the logline row and the banded cards) are replaced by these. */

const SecHead: React.FC<{ id: string; name: string; children?: React.ReactNode }> = ({ id, name, children }) => (
  <div className="ms31-bsec-h" data-ms31="sec-head">
    <h2 id={id}>{name}</h2>
    {children}
  </div>
);

export const LoglineSection: React.FC<{ ms: Manuscript; flash: boolean; onEdit: (k: PitchKey) => void; onCopy: OnCopy }> = ({ ms, flash, onEdit, onCopy }) => {
  const text = (ms.logline ?? "").trim();
  const { head, last } = splitLastWord(unquoted(text));
  return (
    <section className={`ms31-bsec${flash ? " is-flash" : ""}`} aria-labelledby="ms31-logH" data-ms31="logline" data-state={text ? "written" : "none"}>
      <SecHead id="ms31-logH" name={BOOK.logline}>
        {text ? <><CopyButton k="logline" text={text} onCopy={onCopy} /><EditLink k="logline" label="Edit the logline" onEdit={() => onEdit("logline")} /></> : null}
      </SecHead>
      <div className="ms31-jbl">
        <img className="ms31-jbl-i" src={LOGLINE_ART} alt="" aria-hidden="true" draggable={false} data-ms31="logline-art" />
        {text ? (
          <p className="ms31-q" data-ms31="logline-text">“{head}<span className="ms31-qend">{last}”</span></p>
        ) : (
          <p className="ms31-q is-none">
            <button type="button" className="ms30-lnk ms30-add" data-ms30="add" data-k="logline" onClick={() => onEdit("logline")}>{BOOK.addLogline}</button>
          </p>
        )}
      </div>
    </section>
  );
};

export const PitchSection: React.FC<{ ms: Manuscript; flash: boolean; onEdit: (k: PitchKey) => void; onCopy: OnCopy }> = ({ ms, flash, onEdit, onCopy }) => {
  const text = (ms.elevatorPitch ?? "").trim();
  return (
    <section className={`ms31-bsec${flash ? " is-flash" : ""}`} aria-labelledby="ms31-epH" data-ms31="pitch" data-state={text ? "written" : "none"}>
      <SecHead id="ms31-epH" name={BOOK.pitch}>
        {text ? <><CopyButton k="elevatorPitch" text={text} onCopy={onCopy} /><EditLink k="elevatorPitch" label="Edit the elevator pitch" onEdit={() => onEdit("elevatorPitch")} /></> : null}
      </SecHead>
      {text ? (
        <>
          <p className="ms31-p" data-ms31="pitch-text">{text}</p>
          <p className="ms31-pf" data-ms31="pitch-foot">{pitchFootLine(countWords(text))}</p>
        </>
      ) : (
        <p className="ms31-p is-none">
          <button type="button" className="ms30-lnk ms30-add" data-ms30="add" data-k="elevatorPitch" onClick={() => onEdit("elevatorPitch")}>{BOOK.addPitch}</button>
        </p>
      )}
    </section>
  );
};

const Row: React.FC<{ k: string; label: string; children: React.ReactNode; muted?: boolean; sub?: string | null }> = ({ k, label, children, muted, sub }) => (
  <div data-ms31="row" data-k={k}>
    <dt>{label}</dt>
    <dd className={muted ? "is-mu" : undefined}>{children}{sub ? <em>{sub}</em> : null}</dd>
  </div>
);

export const BookDetails: React.FC<{
  ms: Manuscript; since: string | null; queries: number;
  onEdit: () => void; onSeeQueries: () => void; onLogQuery: () => void;
}> = ({ ms, since, queries, onEdit, onSeeQueries, onLogQuery }) => {
  const status = statusWord(ms);
  const day = sinceShown(ms, since, true);
  const genre = mainGenre(ms), also = alsoGenres(ms), age = ageDisplay(ms.ageCategory);
  const w = wordsOf(ms);
  const foot = queryFoot(queries);
  return (
    <section className="ms31-bsec is-side" aria-labelledby="ms31-bdH" data-ms31="details">
      <SecHead id="ms31-bdH" name={BOOK.bookDetails}>
        <EditLink k="basics" label="Edit the book details" onEdit={onEdit} />
      </SecHead>
      <dl className="ms31-bdl" data-ms31="list">
        <Row k="status" label="Where it stands" sub={day ? `since ${day}` : null}><i aria-hidden="true" />{status}</Row>
        <Row k="genre" label="Genre" muted={!genre} sub={also.length ? `also fits ${also.join(", ")}` : null}>{genre || NOT_SET}</Row>
        <Row k="age" label="Age category" muted={!age}>{age || NOT_SET}</Row>
        <Row k="words" label="Word count" muted={w <= 0}>{w > 0 ? wordsText(w) : NOT_SET}</Row>
        <Row k="series" label="Series">{seriesWord(ms)}</Row>
        <Row k="queries" label="Queries sent">
          <span data-ms31="queries-n">{queries}</span>
          <button type="button" className="ms30-lnk" data-ms31="queries-link" onClick={foot.n !== null ? onSeeQueries : onLogQuery}>{foot.link}</button>
        </Row>
      </dl>
    </section>
  );
};
export const NOT_SET = "Not set";

/* ══ 2 · the synopses strip ════════════════════════════════════════════════════════════════════════════════════════ */

export const SynopsesStrip: React.FC<{ n: number; onOpen: () => void }> = ({ n, onOpen }) => (
  <div className="ms30-synr" data-ms30="synopses">
    <SynIcon />
    <span>{synopsesLine(n)}</span>
    <button type="button" className="ms30-lnk" data-ms30="open-synopses" onClick={onOpen}>{BOOK.openSynopses}</button>
  </div>
);
