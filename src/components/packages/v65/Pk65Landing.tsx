/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v65 (7 Dec; design-refs/submission-packages-v65 `landing()`, "v81", "v84") — THE LANDING PAGE.
 * In the pattern of Versions' day one (versions/v11/V11DayOne, its `v11-lp-*` measures copied, its classes not
 * imported): the hero ("Find which / package lands.", the line, the buttons, the hero picture), three sections on
 * alternating sides ("Bundle it.", "Attach it.", "See what gets results."), and the closing sand band.
 *
 * Two modes:
 *   "day-one" — the manuscript has no package at all. "+ Create your first package" and "How it works" (which scrolls to
 *               "Bundle it."; no smooth scroll under reduced motion).
 *   "how"     — How it works once there are packages, shown in place of the workspace (`?how=1`). A "← Back to your
 *               packages" button stays in view at the top left; the hero has one button, "+ New package"; the band reads
 *               "Trying a different combination? Save it as a new package."
 *
 * ⚠️ THE HERO'S HEADING IS THE PAGE'S h1 HERE (P2); the sections' are h2s.
 * ⚠️ THE PICTURES ARE DRAWN (Pk65Pictures), inert and aria-hidden.
 */
import React from "react";
import { BACK_BUTTON, HERO_LINE_1, HERO_LINE_2, HERO_TEXT, HOW_BUTTON, SECTIONS, endBand, heroButtons, type LandingMode } from "../../../lib/packagesV65";
import { AttachPicture, BundlePicture, HeroPicture, ResultsPicture } from "./Pk65Pictures";
import { BACK } from "./Pk65Icons";

const PICTURES = { bundle: BundlePicture, attach: AttachPicture, results: ResultsPicture } as const;

export const Pk65Landing: React.FC<{
  mode: LandingMode;
  onNew: () => void;
  /** How it works: back to the workspace */
  onBack?: () => void;
  backRef?: React.Ref<HTMLButtonElement>;
  disabled?: boolean;
}> = ({ mode, onNew, onBack, backRef, disabled }) => {
  const hero = heroButtons(mode);
  const end = endBand(mode);
  /* day one: "How it works" goes down to "Bundle it." */
  const toBundle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const root = e.currentTarget.closest<HTMLElement>('[data-pk65="landing"]');
    const to = root?.querySelector<HTMLElement>('[data-pk65-section="bundle"]');
    const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    to?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
  };
  return (
    <div className={`pk65-lp${mode === "how" ? " is-how" : ""}`} data-pk65="landing" data-mode={mode}>
      {mode === "how" ? (
        <div className="pk65-lp-back">
          <button ref={backRef} type="button" data-pk65="back" onClick={onBack}>{BACK}{BACK_BUTTON}</button>
        </div>
      ) : null}
      <section className="pk65-lp-hero" aria-labelledby="pk65-lp-h">
        <div className="pk65-lp-t">
          <h1 id="pk65-lp-h" data-pk65="hero-h">{HERO_LINE_1}<br />{HERO_LINE_2}</h1>
          <p>{HERO_TEXT}</p>
          <div className="pk65-lp-a">
            <button type="button" className="pk65-lp-b is-p" data-pk65="hero-new" disabled={disabled} onClick={onNew}>{hero.primary}</button>
            {hero.how ? <button type="button" className="pk65-lp-b is-o" data-pk65="hero-how" onClick={toBundle}>{HOW_BUTTON}</button> : null}
          </div>
        </div>
        <HeroPicture />
      </section>
      {SECTIONS.map((s) => {
        const P = PICTURES[s.picture];
        const words = (
          <div className="pk65-lp-t">
            <h2 id={`pk65-lp-${s.id}`}>{s.heading}</h2>
            <p>{s.text}</p>
          </div>
        );
        return (
          <section key={s.id} className={`pk65-lp-s${s.flip ? " flip" : ""}`} aria-labelledby={`pk65-lp-${s.id}`} data-pk65-section={s.id}>
            {s.flip ? <><P />{words}</> : <>{words}<P /></>}
          </section>
        );
      })}
      <section className="pk65-lp-end" aria-labelledby="pk65-lp-end" data-pk65="end">
        <h2 id="pk65-lp-end">{end.heading}</h2>
        <button type="button" className="pk65-lp-b is-p" data-pk65="end-new" disabled={disabled} onClick={onNew}>{end.button}</button>
      </section>
    </div>
  );
};
