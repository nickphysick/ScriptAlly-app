/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v30 (11 Dec; design-refs/materials-four-tabs-v1, the Manuscript tab, The book) — THE BOOK under the switch,
 * ported from the reference (`.logp`, `.pd`, `.ep`, `.dc`, `.bh`, `.dg2`, `.synr`; sheet msv30.css):
 *   1. the logline written straight on the page, a drawing to its left, Copy and Edit at the top right, a hairline;
 *   2. the Elevator pitch card (7 of 12) and the Details card (5 of 12), banded in sand, ending level;
 *   3. the synopses strip.
 * It replaces Manuscripts v29's three frames (The pitch, Details, Your manuscripts), deleted in the same commit.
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

/* ══ 1 · the logline, on the page ══════════════════════════════════════════════════════════════════════════════════ */

export const LoglineRow: React.FC<{ ms: Manuscript; flash: boolean; onEdit: (k: PitchKey) => void; onCopy: OnCopy }> = ({ ms, flash, onEdit, onCopy }) => {
  const text = (ms.logline ?? "").trim();
  const { head, last } = splitLastWord(unquoted(text));
  return (
    <section className={`ms30-logp${flash ? " is-flash" : ""}`} aria-label="Logline" data-ms30="logline" data-state={text ? "written" : "none"}>
      <img className="ms30-logp-i" src={LOGLINE_ART} alt="" aria-hidden="true" draggable={false} data-ms30="logline-art" />
      {text ? (
        <>
          <p className="ms30-logq" data-ms30="logline-text">“{head}<span className="ms30-qend">{last}”</span></p>
          <div className="ms30-logp-a">
            <CopyButton k="logline" text={text} onCopy={onCopy} />
            <EditLink k="logline" label="Edit the logline" onEdit={() => onEdit("logline")} />
          </div>
        </>
      ) : (
        <p className="ms30-logq is-none">
          <button type="button" className="ms30-lnk ms30-add" data-ms30="add" data-k="logline" onClick={() => onEdit("logline")}>{BOOK.addLogline}</button>
        </p>
      )}
    </section>
  );
};

/* ══ 2 · the elevator pitch and the details ════════════════════════════════════════════════════════════════════════ */

export const PitchCard: React.FC<{ ms: Manuscript; flash: boolean; onEdit: (k: PitchKey) => void; onCopy: OnCopy }> = ({ ms, flash, onEdit, onCopy }) => {
  const text = (ms.elevatorPitch ?? "").trim();
  return (
    <section className={`ms30-card ms30-ep${flash ? " is-flash" : ""}`} aria-labelledby="ms30-epH" data-ms30="pitch" data-state={text ? "written" : "none"}>
      <div className="ms30-bh" data-ms30="band">
        <h2 id="ms30-epH">{BOOK.pitch}</h2>
        {text ? <><CopyButton k="elevatorPitch" text={text} onCopy={onCopy} /><EditLink k="elevatorPitch" label="Edit the elevator pitch" onEdit={() => onEdit("elevatorPitch")} /></> : null}
      </div>
      {text ? (
        <>
          <p className="ms30-ep-t" data-ms30="pitch-text">{text}</p>
          <p className="ms30-ep-f" data-ms30="pitch-foot">{pitchFootLine(countWords(text))}</p>
        </>
      ) : (
        <div className="ms30-ep-t is-none">
          <button type="button" className="ms30-lnk ms30-add" data-ms30="add" data-k="elevatorPitch" onClick={() => onEdit("elevatorPitch")}>{BOOK.addPitch}</button>
        </div>
      )}
    </section>
  );
};

const Cell: React.FC<{ k: string; label: string; value: React.ReactNode; sub?: string | null; muted?: boolean }> = ({ k, label, value, sub, muted }) => (
  <div data-ms30="cell" data-k={k}>
    <span>{label}</span>
    <b className={muted ? "is-mu" : undefined}>{value}</b>
    {sub ? <em>{sub}</em> : null}
  </div>
);

export const DetailsCard: React.FC<{
  ms: Manuscript; since: string | null; queries: number;
  onEdit: () => void; onSeeQueries: () => void; onLogQuery: () => void;
}> = ({ ms, since, queries, onEdit, onSeeQueries, onLogQuery }) => {
  const status = statusWord(ms);
  const day = sinceShown(ms, since, true);
  const genre = mainGenre(ms), also = alsoGenres(ms), age = ageDisplay(ms.ageCategory);
  const w = wordsOf(ms);
  const foot = queryFoot(queries);
  return (
    <section className="ms30-card ms30-dc" aria-labelledby="ms30-dcH" data-ms30="details">
      <div className="ms30-bh" data-ms30="band">
        <h2 id="ms30-dcH">{BOOK.details}</h2>
        <EditLink k="basics" label="Edit the details" onEdit={onEdit} />
      </div>
      <div className="ms30-dg2" data-ms30="grid">
        <Cell k="status" label="Where it stands" value={<><i aria-hidden="true" />{status}</>} sub={day ? `since ${day}` : null} />
        <Cell k="genre" label="Genre" value={genre || "Not set"} muted={!genre} sub={also.length ? `also fits ${also.join(", ")}` : null} />
        <Cell k="age" label="Age category" value={age || "Not set"} muted={!age} />
        <Cell k="words" label="Word count" value={w > 0 ? wordsText(w) : "Not set"} muted={w <= 0} />
        <Cell k="series" label="Series" value={seriesWord(ms)} />
        <div className="ms30-q" data-ms30="cell" data-k="queries">
          <span>Queries sent for this book</span>
          <b data-ms30="queries-n">{queries}</b>
          <button type="button" className="ms30-lnk" data-ms30="queries-link" onClick={foot.n !== null ? onSeeQueries : onLogQuery}>{foot.link}</button>
        </div>
      </div>
    </section>
  );
};

/* ══ 3 · the synopses strip ════════════════════════════════════════════════════════════════════════════════════════ */

export const SynopsesStrip: React.FC<{ n: number; onOpen: () => void }> = ({ n, onOpen }) => (
  <div className="ms30-synr" data-ms30="synopses">
    <SynIcon />
    <span>{synopsesLine(n)}</span>
    <button type="button" className="ms30-lnk" data-ms30="open-synopses" onClick={onOpen}>{BOOK.openSynopses}</button>
  </div>
);
