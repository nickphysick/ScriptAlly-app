/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v70 — the journey's five icons, the reference's own paths (packages-synopses-v69.html `I`):
 * letter = mail, version = book, synopsis and supplementary = file, the tick and the close cross.
 */
import React from "react";

const P: Record<"let" | "ver" | "syn" | "ext" | "check" | "x", { d: React.ReactNode; w: number }> = {
  let: { d: <><path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z" /><path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10" /></>, w: 1.7 },
  ver: { d: <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />, w: 1.7 },
  syn: { d: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></>, w: 1.7 },
  ext: { d: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></>, w: 1.7 },
  check: { d: <path d="M20 6 9 17l-5-5" />, w: 2.6 },
  x: { d: <path d="M18 6 6 18M6 6l12 12" />, w: 2.4 },
};

export const Ic: React.FC<{ k: keyof typeof P }> = ({ k }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={P[k].w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[k].d}</svg>
);
