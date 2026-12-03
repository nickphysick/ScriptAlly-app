/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD CHART: FIRST POINT v1.1, Phase 3 — EVERY SET-UP BUTTON'S "{label} →", one element for all of them (the
 * start card's button, With you's set-up focus and rows, the To-do pile's chips and desk button).
 *
 * The arrow is its own inline-block span so it can move: it steps 4px right over 200ms (`ease`) when the button is
 * hovered or keyboard-focused — the motion With you's head arrow had (dash59.css `.d2-ar`) before v1 folded the arrow
 * into a string and lost it. None under `prefers-reduced-motion: reduce` (setUpGoLabel.css).
 *
 * ⚠️ THE SPACE SITS OUTSIDE THE SPAN, AS A NO-BREAK SPACE AT THE END OF THE LABEL. A space at the start of an
 * inline-block collapses (With you once read "Add materials→"), and an ordinary trailing space can be trimmed where
 * the button lays out as flex; U+00A0 is never collapsed, and it keeps the arrow on the label's line. Locked by
 * fd1SetUpLocks L6.
 */
import React from "react";
import "./setUpGoLabel.css";

export const SETUP_GO_ARROW = "→";

export const SetUpGoLabel: React.FC<{ label: string }> = ({ label }) => (
  <>{`${label} `}<span className="su-ar" aria-hidden="true">{SETUP_GO_ARROW}</span></>
);
