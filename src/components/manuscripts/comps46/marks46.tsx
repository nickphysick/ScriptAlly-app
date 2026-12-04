/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46: the ref's marks (design-refs/comps-v46/comparable-titles-v46.html — `I`, `TICK`, `BAR`, `DOTS`,
 * `CK`, `NOK`, `CHEV`, `mark()`, `cover()`), drawn as the ref draws them. Book, film and TV are an icon, never a colour.
 *
 * ⚠️ THE COVER IS AN UPLOADED THUMBNAIL OR, FROM v51, THE TYPED JACKET (below). The refs' drawn placeholder covers
 *    (v46's `art()`, v51's `JKP` and `L0`–`L5`) are stand-ins for uploaded covers and are not ported.
 */
import React from "react";
import type { CompKind } from "../../../lib/compsLibrary";
import type { MatchStatus } from "../../../lib/compMatch";

const P: Record<string, React.ReactNode> = {
  book: <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />,
  tv: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="m8 3 4 4 4-4" /></>,
  film: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
};
export type IconName = keyof typeof P | CompKind;

export const Ic46: React.FC<{ n: IconName; size?: number }> = ({ n, size }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    width={size} height={size} data-icon={n}>{P[n]}</svg>
);

export const Find46 = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><circle cx="7" cy="7" r="4.6" /><path d="m10.6 10.6 3.2 3.2" /></svg>
);

export const Chevron46 = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** a check that passes: a navy disc with a white tick */
export const Tick46 = () => (
  <svg viewBox="0 0 18 18" aria-hidden="true" data-mark="tick"><circle cx="9" cy="9" r="9" fill="#2a3a52" /><path d="m5 9.3 2.7 2.7L13 6.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
/** a check that fails: a quiet ring with a bar */
export const Bar46 = () => (
  <svg viewBox="0 0 18 18" aria-hidden="true" data-mark="bar"><circle cx="9" cy="9" r="7.8" fill="none" stroke="rgba(28,19,15,.5)" strokeWidth="1.6" /><path d="M5.5 9h7" stroke="rgba(28,19,15,.5)" strokeWidth="1.6" strokeLinecap="round" /></svg>
);
/** a detail not filled in: a dashed navy ring */
export const Dots46 = () => (
  <svg viewBox="0 0 18 18" aria-hidden="true" data-mark="dots"><circle cx="9" cy="9" r="7.8" fill="none" stroke="#2a3a52" strokeWidth="1.6" strokeDasharray="2.6 2.2" /></svg>
);
export const StatusMark46: React.FC<{ status: MatchStatus }> = ({ status }) => (status === "rec" ? <Tick46 /> : status === "needs" ? <Dots46 /> : <Bar46 />);

/** the pill's tick box (the key row's is white on navy, the share pills' navy on white: `--ckc` is the tick) */
export const CheckBox46 = () => (
  <svg className="cp46-ck" viewBox="0 0 14 14" aria-hidden="true"><rect width="14" height="14" rx="3.5" fill="currentColor" /><path d="m3.5 7.3 2.3 2.3 4.7-5.1" fill="none" stroke="var(--ckc,#fff)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
/** a key check that fails, in the key row: an outlined box with a dash */
export const NoBox46 = () => (
  <svg className="cp46-ck is-no" viewBox="0 0 14 14" aria-hidden="true"><rect x=".8" y=".8" width="12.4" height="12.4" rx="3" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M4.2 7h5.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
);

/** The navy postmark with the asked-for-more percentage (the podium's and, smaller, a ranked card's). */
export const Postmark46: React.FC<{ pct: number; className?: string }> = ({ pct, className }) => (
  <span className={`cp46-pmark${className ? ` ${className}` : ""}`} aria-hidden="true" data-cp="postmark">
    <svg viewBox="0 0 96 96">
      <circle cx="48" cy="48" r="45" fill="#fff" stroke="currentColor" strokeWidth="2.6" />
      <circle cx="48" cy="48" r="38.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 3.4" />
      <text x="48" y="59" textAnchor="middle" fontSize="33">{pct}%</text>
    </svg>
  </span>
);

/* ══ comps v51 (design-refs/comps-v51/comparable-titles-v51.html): proper covers, the typed jacket, the wash, the meter ══
 * ⚠️ A COVER IS UPRIGHT AND FLAT, as a book site shows it: no tilt, no spine shading, no sheen (the ref's v51 block,
 *    `body.cs-plain`). Its size is the place's (card 84 × 126, the Scout's example 120 × 180, the drawer head 48 × 72,
 *    the podium 52 × 78, the add/edit drawer's preview unchanged at 64 × 96), set in comps46.css.
 * ⚠️ A COMP WITH NO COVER SHOWS THE TYPED JACKET (the ref's `jacket()`, its `c.art == null` branch): a cloth colour
 *    picked from `CLOTH51` by `hsh51` of the title, a thin inset frame, the title in the typewriter face, a short rule,
 *    the author, the kind's icon in a ring. Its type is sized from the cover's width (`100cqw / 12`). It is decoration:
 *    `aria-hidden`; the real title and author are the text beside it. The ref's drawn sample covers (`JKP`, `L0`–`L5`)
 *    are stand-ins for uploaded covers and are not ported.
 */

/** The ref's five cloth colours, in its order. */
export const CLOTH51 = ["#e9dfcb", "#edd3c8", "#d5dfe9", "#e6e1d9", "#f0e3c4"] as const;
/** The ref's `hsh()`, exactly: a stable hash of a string (by code point, first UTF-16 unit of each). */
export const hsh51 = (s: string): number => {
  let h = 7;
  for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};
/** A title's cloth colour: the same title always gets the same one of the five. */
export const clothFor = (title: string): string => CLOTH51[hsh51(title) % CLOTH51.length];
/** The jacket's author line: a film's "dir. " is dropped (the ref's `by`). */
export const jacketBy = (author?: string): string => (author ?? "").trim().replace(/^dir\. /, "");

/** The typed jacket a comp shows when it has no cover. */
export const Jacket51: React.FC<{ title: string; author?: string; kind: CompKind }> = ({ title, author, kind }) => (
  <span className="cp51-jk" aria-hidden="true" data-cp="jacket" style={{ "--jk-bg": clothFor(title) } as React.CSSProperties}>
    <span className="cp51-jk-f" />
    <span className="cp51-jk-t">{title}</span>
    <span className="cp51-jk-r" />
    <span className="cp51-jk-a">{jacketBy(author)}</span>
    <span className="cp51-jk-k"><Ic46 n={kind} /></span>
  </span>
);

/** The cover: the uploaded thumbnail, or the typed jacket. */
export const Cover46: React.FC<{ url?: string | null; kind: CompKind; title: string; author?: string; className?: string }> = ({ url, kind, title, author, className }) => (
  <span className={`cp46-cvi${url ? "" : " is-jk"}${className ? ` ${className}` : ""}`} data-cp="cover" data-has={url ? "1" : "0"}>
    {url ? <img className="cp46-cv" alt="" src={url} loading="lazy" /> : <Jacket51 title={title} author={author} kind={kind} />}
  </span>
);

/**
 * The wash a cover casts over the top of its card: a second, enlarged, heavily blurred copy of the cover. Decoration:
 * `aria-hidden`, takes no clicks, and sits under the card's content (comps46.css). ⚠️ THE SAME URL AS THE COVER, loaded
 * lazily, so the picture is not fetched twice.
 */
export const Wash51: React.FC<{ url?: string | null; kind: CompKind; title: string; author?: string }> = ({ url, kind, title, author }) => (
  <span className="cp51-wash" aria-hidden="true" data-cp="wash">
    <span>{url ? <img alt="" src={url} loading="lazy" /> : <Jacket51 title={title} author={author} kind={kind} />}</span>
  </span>
);

/** The share meter: one segment per thing compared, in the compare order, navy when shared. The words already say it. */
export const Meter51: React.FC<{ items: readonly { k: string; ok: boolean }[] }> = ({ items }) => (
  <span className="cp51-pips" aria-hidden="true" data-cp="meter">
    {items.map((i) => <i key={i.k} className={i.ok ? "is-on" : undefined} data-k={i.k} />)}
  </span>
);
