/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The explainer card under a plain Materials header (Query letters v7; design-refs/query-letters-v7: the ref's `.ex`).
 * A white card: a drawing on the left, a heading and a line, an optional navy "How it works", and a close cross at the
 * top right. Used on Query letters only for now.
 *
 * Comparable titles v61 opts in to three things, each off by default so every other page renders exactly as before:
 * `actions` (buttons under the line, inside the words' column), `closeLabel` (the close cross's name; "Close" unless
 * given) and `onClose: null` (no close cross at all, for a card that cannot be put away). `className` adds to `.mex`.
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
  /** the close cross; `null` leaves it out (Comparable titles v61's day one) */
  onClose: (() => void) | null;
  label: string;
  /** opt-in (v61): buttons under the line, in `.mex-a` inside the words' column */
  actions?: React.ReactNode;
  /** opt-in (v61): the close cross's accessible name; "Close" when left out */
  closeLabel?: string;
  /** opt-in (v61): added to `.mex` */
  className?: string;
}

export const ExplainerCard: React.FC<ExplainerCardProps> = ({ heading, line, art, onHow, onClose, label, actions, closeLabel, className }) => (
  <section className={className ? `mex ${className}` : "mex"} data-mex="card" aria-label={label}>
    {art ? <img className={`mex-img${art.mirrored ? " is-mirrored" : ""}`} data-mex="art" src={art.src} alt="" width={150} height={150} draggable={false} /> : null}
    <div className="mex-t">
      <h2 className="mex-h" data-mex="heading">{heading}</h2>
      <p className="mex-p" data-mex="line">{line}</p>
      {actions ? <div className="mex-a" data-mex="actions">{actions}</div> : null}
    </div>
    {onHow ? <button type="button" className="mph-b mph-b--p" data-mex="how" onClick={onHow}>How it works</button> : null}
    {onClose ? (
      <button type="button" className="mex-x" data-mex="close" aria-label={closeLabel ?? "Close"} onClick={onClose}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>
    ) : null}
  </section>
);
