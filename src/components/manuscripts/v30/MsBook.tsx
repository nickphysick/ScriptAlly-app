/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v30 (11 Dec; design-refs/materials-four-tabs-v1, the Manuscript tab, The book) — THE BOOK under the tabs.
 * Since Manuscript v32 (12 Dec; design-refs/materials-four-tabs-v10; sheet v32/msv32.css), The book is:
 *   1. five tiles on a 12-column grid: Identity, Status, Logline, Elevator pitch, Book details;
 *   2. the synopses strip, full width (v30's, unchanged; msv30.css).
 * v32 replaced v31's jacket band, two-column sections and Book details panel (which had replaced v30's logline row and
 * cards), deleted in the same commit.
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
/* the tiles' sheet (Manuscript v32), imported here with the parts that use it */
import "../v32/msv32.css";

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

/* ══ 1 · The book as tiles (Manuscript v32, 12 Dec; design-refs/materials-four-tabs-v10, the Manuscript tab, The book,
   its `.bn` layout; sheet v32/msv32.css) ══════════════════════════════════════════════════════════════════════════
   A 12-column grid, 20px gaps, five tiles in this order: Identity (8), Status (4), Logline (12), Elevator pitch (8),
   Book details (4, top-aligned, its own height). Below 1280px every tile takes the full row, in the same order.
   v31's jacket band, its two-column Logline / Elevator pitch sections and its white Book details panel are replaced by
   these, deleted in the same commit. Every value is the one v31 read, from the same helpers. */

const EditIcon = () => sv(<><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>);

/** the tiles' quiet text buttons (the ref's `.bk-ia`): Copy (v29's behaviour, "Copied" for 1.8s) and Edit */
const TileCopy: React.FC<{ k: PitchKey; text: string; onCopy: OnCopy }> = ({ k, text, onCopy }) => {
  const [done, setDone] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const h = PITCH.find((p) => p.k === k)!.h.toLowerCase();
  return (
    <button type="button" className={`ms32-b${done ? " is-done" : ""}`} data-ms30="copy" data-k={k} aria-label={`Copy the ${h}`}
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
const TileEdit: React.FC<{ k: PitchKey | "basics"; label: string; onEdit: () => void }> = ({ k, label, onEdit }) => (
  <button type="button" className="ms32-b" data-ms30="edit" data-k={k} aria-label={label} onClick={onEdit}><EditIcon /><span>Edit</span></button>
);
const TileHead: React.FC<{ id: string; name: string; bare?: boolean; children?: React.ReactNode }> = ({ id, name, bare, children }) => (
  <div className={`ms32-sh${bare ? " is-bare" : ""}`} data-ms32="head">
    <h2 id={id}>{name}</h2>
    {children ? <div className="ms32-ia">{children}</div> : null}
  </div>
);

/** 1 · Identity (8 columns): the navy cover at 110px, the title, "by {author}", the genres */
export const IdentityTile: React.FC<{ ms: Manuscript; author: string | null }> = ({ ms, author }) => {
  const genre = mainGenre(ms), also = alsoGenres(ms);
  return (
    <section className="ms32-tl ms32-id" aria-label="The book" data-ms32="identity">
      <div className="ms32-bcv" aria-hidden="true" data-ms32="cover">
        <span className="ms32-bcv-t">{ms.title}</span>
        <span className="ms32-bcv-r" />
        {author ? <span className="ms32-bcv-a">{author}</span> : null}
      </div>
      <div className="ms32-id-m">
        <h2 className="ms32-t" data-ms32="title">{ms.title}</h2>
        {author ? <p className="ms32-by" data-ms32="by">by {author}</p> : null}
        {genre || also.length ? (
          <ul className="ms32-chips" aria-label="Genres" data-ms32="genres">
            {genre ? <li className="ms32-ch is-m" data-ms32="genre-main">{genre}</li> : null}
            {also.map((g) => <li key={g} className="ms32-ch" data-ms32="genre-also">{g}</li>)}
          </ul>
        ) : null}
      </div>
    </section>
  );
};

/** 2 · Status (4 columns): the manuscript's own status with the navy dot, the queries sent for this book, since when,
 *  and See them (the link Book details had: onSeeQueries). None sent: "No queries sent yet" and Log a query. */
export const StatusTile: React.FC<{ ms: Manuscript; since: string | null; queries: number; onSeeQueries: () => void; onLogQuery: () => void }> = ({ ms, since, queries, onSeeQueries, onLogQuery }) => {
  const day = sinceShown(ms, since, true);
  const foot = queryFoot(queries);
  const noun = queries === 1 ? "query" : "queries";
  return (
    <section className="ms32-tl ms32-st" aria-label="Where it stands" data-ms32="status" data-state={foot.n !== null ? "sent" : "none"}>
      <span className="ms32-k" data-ms32="status-word">{statusWord(ms)}</span>
      {foot.n !== null ? (
        <>
          <b data-ms32="queries-n">{queries}</b>
          <span className="ms32-sub" data-ms32="queries-line">{day ? `${noun} sent since ${day}` : foot.text}</span>
          <button type="button" className="ms30-lnk ms32-go" data-ms32="queries-link" onClick={onSeeQueries}>{foot.link}</button>
        </>
      ) : (
        <>
          <span className="ms32-sub is-none" data-ms32="queries-line">{NO_QUERIES}</span>
          <button type="button" className="ms30-lnk ms32-go" data-ms32="queries-link" onClick={onLogQuery}>{foot.link}</button>
        </>
      )}
    </section>
  );
};
export const NO_QUERIES = "No queries sent yet";

/** 3 · Logline (12 columns): the drawing at 130px, then the heading row and the line in italic serif at 27px */
export const LoglineTile: React.FC<{ ms: Manuscript; flash: boolean; onEdit: (k: PitchKey) => void; onCopy: OnCopy }> = ({ ms, flash, onEdit, onCopy }) => {
  const text = (ms.logline ?? "").trim();
  const { head, last } = splitLastWord(unquoted(text));
  return (
    <section className={`ms32-tl ms32-log${flash ? " is-flash" : ""}`} aria-labelledby="ms32-logH" data-ms32="logline" data-state={text ? "written" : "none"}>
      <img className="ms32-log-i" src={LOGLINE_ART} alt="" aria-hidden="true" draggable={false} data-ms32="logline-art" />
      <div className="ms32-log-m">
        <TileHead id="ms32-logH" name={BOOK.logline} bare>
          {text ? <><TileCopy k="logline" text={text} onCopy={onCopy} /><TileEdit k="logline" label="Edit the logline" onEdit={() => onEdit("logline")} /></> : null}
        </TileHead>
        {text ? (
          <p className="ms32-q" data-ms32="logline-text">“{head}<span className="ms32-qend">{last}”</span></p>
        ) : (
          <p className="ms32-q is-none">
            <button type="button" className="ms30-lnk ms30-add" data-ms30="add" data-k="logline" onClick={() => onEdit("logline")}>{BOOK.addLogline}</button>
          </p>
        )}
      </div>
    </section>
  );
};

/** 4 · Elevator pitch (8 columns): the heading row on a hairline, the pitch at 19/1.7, then the words-and-seconds line */
export const PitchTile: React.FC<{ ms: Manuscript; flash: boolean; onEdit: (k: PitchKey) => void; onCopy: OnCopy }> = ({ ms, flash, onEdit, onCopy }) => {
  const text = (ms.elevatorPitch ?? "").trim();
  return (
    <section className={`ms32-tl ms32-p${flash ? " is-flash" : ""}`} aria-labelledby="ms32-epH" data-ms32="pitch" data-state={text ? "written" : "none"}>
      <TileHead id="ms32-epH" name={BOOK.pitch}>
        {text ? <><TileCopy k="elevatorPitch" text={text} onCopy={onCopy} /><TileEdit k="elevatorPitch" label="Edit the elevator pitch" onEdit={() => onEdit("elevatorPitch")} /></> : null}
      </TileHead>
      {text ? (
        <>
          <p className="ms32-rd" data-ms32="pitch-text">{text}</p>
          <p className="ms32-mt" data-ms32="pitch-foot">{pitchFootLine(countWords(text))}</p>
        </>
      ) : (
        <p className="ms32-rd is-none">
          <button type="button" className="ms30-lnk ms30-add" data-ms30="add" data-k="elevatorPitch" onClick={() => onEdit("elevatorPitch")}>{BOOK.addPitch}</button>
        </p>
      )}
    </section>
  );
};

const Row: React.FC<{ k: string; label: string; children: React.ReactNode; muted?: boolean; sub?: string | null }> = ({ k, label, children, muted, sub }) => (
  <div data-ms32="row" data-k={k}>
    <dt>{label}</dt>
    <dd className={muted ? "is-mu" : undefined}>{children}{sub ? <em>{sub}</em> : null}</dd>
  </div>
);

/** 5 · Book details (4 columns, top-aligned, its own height): the heading row on a hairline, then six rows */
export const DetailsTile: React.FC<{
  ms: Manuscript; since: string | null; queries: number;
  onEdit: () => void; onSeeQueries: () => void; onLogQuery: () => void;
}> = ({ ms, since, queries, onEdit, onSeeQueries, onLogQuery }) => {
  const day = sinceShown(ms, since, true);
  const genre = mainGenre(ms), also = alsoGenres(ms), age = ageDisplay(ms.ageCategory);
  const w = wordsOf(ms);
  const foot = queryFoot(queries);
  return (
    <section className="ms32-tl ms32-d" aria-labelledby="ms32-bdH" data-ms32="details">
      <TileHead id="ms32-bdH" name={BOOK.bookDetails}>
        <TileEdit k="basics" label="Edit the book details" onEdit={onEdit} />
      </TileHead>
      <dl className="ms32-dl" data-ms32="list">
        <Row k="status" label="Where it stands" sub={day ? `since ${day}` : null}><i aria-hidden="true" />{statusWord(ms)}</Row>
        <Row k="genre" label="Genre" muted={!genre} sub={also.length ? `also fits ${also.join(", ")}` : null}>{genre || NOT_SET}</Row>
        <Row k="age" label="Age category" muted={!age}>{age || NOT_SET}</Row>
        <Row k="words" label="Word count" muted={w <= 0}>{w > 0 ? wordsText(w) : NOT_SET}</Row>
        <Row k="series" label="Series">{seriesWord(ms)}</Row>
        <Row k="queries" label="Queries sent">
          <span data-ms32="details-queries-n">{queries}</span>
          <button type="button" className="ms30-lnk" data-ms32="details-queries-link" onClick={foot.n !== null ? onSeeQueries : onLogQuery}>{foot.link}</button>
        </Row>
      </dl>
    </section>
  );
};
export const NOT_SET = "Not set";

/** the five tiles, in order */
export const BookTiles: React.FC<{
  ms: Manuscript; author: string | null; since: string | null; queries: number; flash: string[];
  onEdit: (k: PitchKey | "basics") => void; onCopy: OnCopy; onSeeQueries: () => void; onLogQuery: () => void;
}> = ({ ms, author, since, queries, flash, onEdit, onCopy, onSeeQueries, onLogQuery }) => (
  <div className="ms32-bn" data-ms32="tiles">
    <IdentityTile ms={ms} author={author} />
    <StatusTile ms={ms} since={since} queries={queries} onSeeQueries={onSeeQueries} onLogQuery={onLogQuery} />
    <LoglineTile ms={ms} flash={flash.includes("logline")} onEdit={onEdit} onCopy={onCopy} />
    <PitchTile ms={ms} flash={flash.includes("elevatorPitch")} onEdit={onEdit} onCopy={onCopy} />
    <DetailsTile ms={ms} since={since} queries={queries} onEdit={() => onEdit("basics")} onSeeQueries={onSeeQueries} onLogQuery={onLogQuery} />
  </div>
);

/* ══ 2 · the synopses strip ════════════════════════════════════════════════════════════════════════════════════════ */

export const SynopsesStrip: React.FC<{ n: number; onOpen: () => void }> = ({ n, onOpen }) => (
  <div className="ms30-synr" data-ms30="synopses">
    <SynIcon />
    <span>{synopsesLine(n)}</span>
    <button type="button" className="ms30-lnk" data-ms30="open-synopses" onClick={onOpen}>{BOOK.openSynopses}</button>
  </div>
);
