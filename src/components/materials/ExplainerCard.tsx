/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The explainer card under a plain Materials header (Query letters v7; design-refs/query-letters-v7: the ref's `.ex`).
 * A white card: a drawing on the left, a heading and a line, an optional navy "How it works", and a close cross at the
 * top right. Used on Query letters only for now.
 *
 * v65 (Submission packages): two optional additions, used by Packages only — no close cross when `onClose` is left out,
 * and `actions`, the page's own buttons, drawn beside the words (they drop beneath when they do not fit). With neither,
 * the markup is byte-for-byte what it was (explainerCardStable.test.tsx holds the other pages' markup from before).
 *
 * ⚠️ THE CARD DOES NOT REMEMBER ITSELF. The page decides whether it shows and stores the dismissal (per writer, per
 *    device), so the header can show its own "How it works" while the card is closed.
 */
import React from "react";
import "./materialsPageHeader.css";

export interface ExplainerCardProps {
  heading: string;
  line: string;
  /** the drawing (decorative); `mirrored` flips it left to right so the figure faces the words */
  art?: { src: string; mirrored?: boolean } | null;
  /** "How it works": left out when there is nothing to open */
  onHow?: (() => void) | null;
  /** v65: left out, the card has no close cross (Packages: the card is the page's header and never closes) */
  onClose?: (() => void) | null;
  label: string;
  /** v65: the page's own buttons, beside the words (Packages: "How it works" and "+ New package") */
  actions?: React.ReactNode;
  /** v65: an extra class on the card, for the page that styles it */
  cls?: string;
}

export const ExplainerCard: React.FC<ExplainerCardProps> = ({ heading, line, art, onHow, onClose, label, actions, cls }) => (
  <section className={`mex${cls ? ` ${cls}` : ""}`} data-mex="card" aria-label={label}>
    {art ? <img className={`mex-img${art.mirrored ? " is-mirrored" : ""}`} data-mex="art" src={art.src} alt="" width={150} height={150} draggable={false} /> : null}
    {actions ? (
      /* v65: the words and the page's buttons share one row and wrap as a pair, so the words never sit under a button */
      <div className="mex-in" data-mex="in">
        <div className="mex-t">
          <h2 className="mex-h" data-mex="heading">{heading}</h2>
          <p className="mex-p" data-mex="line">{line}</p>
        </div>
        <div className="mex-b" data-mex="actions">{actions}</div>
      </div>
    ) : (
      <div className="mex-t">
        <h2 className="mex-h" data-mex="heading">{heading}</h2>
        <p className="mex-p" data-mex="line">{line}</p>
      </div>
    )}
    {onHow ? <button type="button" className="mph-b mph-b--p" data-mex="how" onClick={onHow}>How it works</button> : null}
    {onClose ? (
      <button type="button" className="mex-x" data-mex="close" aria-label="Close" onClick={onClose}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>
    ) : null}
  </section>
);
