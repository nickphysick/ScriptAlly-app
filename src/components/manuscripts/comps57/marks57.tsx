/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v57 (design-refs/comps-v57/comparable-titles-v57.html: `disc()`, `ring()`, `I`) — the page's two
 * marks: the comp's disc and the shares ring.
 *
 * ⚠️ NO COVER IS DRAWN. A comp shows its kind's icon (book, film or TV) in Query letters' round blush disc (`.ql6-li`),
 *    unless the writer has uploaded a photo, which takes the disc's place, cropped to fill. The ref's grey block with a
 *    picture glyph stands in for that photo and is not ported.
 * ⚠️ THE RING SAYS WHAT THE WORDS SAY: its arc is n / of of the circle, its label "Shares n of of". Every figure is the
 *    caller's (compMatch's, or a fixed sample's); nothing here counts.
 */
import React from "react";
import type { CompKind } from "../../../lib/compsLibrary";
import { Ic46 } from "../comps46/marks46";
import { pct78, ringPctLabel78 } from "../comps78/compsCopy78";

/** The comp's disc: the uploaded photo (44 × 44, radius 10; `lg` 48 × 64 in the panel's band), or its kind's icon. */
export const Disc57: React.FC<{ url?: string | null; kind: CompKind; size?: "md" | "lg" }> = ({ url, kind, size = "md" }) =>
  url
    ? <img className={`cp57-ph${size === "lg" ? " is-lg" : ""}`} src={url} alt="" loading="lazy" data-cp="disc" data-photo="1" data-kind={kind} />
    : <span className={`ql6-li cp57-li${size === "lg" ? " is-lg" : ""}`} aria-hidden="true" data-cp="disc" data-photo="0" data-kind={kind}><Ic46 n={kind} /></span>;

/** v61 (the ref's `ring()` under `x-tidy`): a comp that needs details has not been checked, so its card shows a dashed
 *  ring with a dash, never "0 of 10". The panel keeps Ring57. */
export const NOT_CHECKED61 = "Not checked yet";
export const RingNeeds61: React.FC<{ size?: number }> = ({ size = 48 }) => (
  <span className="cp57-rg cp61-rg-nd" style={{ width: size, height: size }} role="img" aria-label={NOT_CHECKED61} data-cp="ring" data-needs="1">
    <b aria-hidden="true">{"\u2013"}</b>
  </span>
);

/** The shares ring (the ref's `ring(m, sz)`): a navy arc over a pale track, the count large, "of y" small beneath.
 *  Comps v78 (`.rg b.rgp`): `pct` shows the same figures as a percentage, `Math.round(n / of * 100)` with a small %,
 *  slightly smaller at 100; the accessible name says both. The cards and the Scout's picture pass it; the panel does not. */
export const Ring57: React.FC<{ n: number; of: number; size?: number; probe?: string; pct?: boolean }> = ({ n, of, size = 56, probe = "ring", pct = false }) => {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const f = of ? Math.min(1, n / of) : 0;
  const mid = size / 2;
  return (
    <span className="cp57-rg" style={{ width: size, height: size }} role="img" aria-label={pct ? ringPctLabel78(n, of) : `Shares ${n} of ${of}`} data-cp={probe} data-n={n} data-of={of}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="cp57-rg-t" cx={mid} cy={mid} r={r} fill="none" strokeWidth={5} />
        <circle className="cp57-rg-a" cx={mid} cy={mid} r={r} fill="none" strokeWidth={5} strokeLinecap="round"
          strokeDasharray={`${(c * f).toFixed(1)} ${c.toFixed(1)}`} transform={`rotate(-90 ${mid} ${mid})`} />
      </svg>
      {pct
        ? <b className={`cp78-rgp${pct78(n, of) >= 100 ? " is-100" : ""}`} aria-hidden="true">{pct78(n, of)}<small>%</small></b>
        : <><b aria-hidden="true">{n}</b><i aria-hidden="true">of {of}</i></>}
    </span>
  );
};

/* the ref's line icons (its `I`), for the panel's band, the Scout and the podium */
const Sv: React.FC<{ d: React.ReactNode; w?: number }> = ({ d, w = 2 }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
export const I57 = {
  check: <Sv w={2.6} d={<path d="M20 6 9 17l-5-5" />} />,
  dash: <Sv w={2.4} d={<path d="M6 12h12" />} />,
  down: <Sv w={2.4} d={<path d="m6 9 6 6 6-6" />} />,
  search: <Sv d={<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>} />,
  pen: <Sv d={<><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></>} />,
  bin: <Sv d={<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />} />,
  x: <Sv w={2.4} d={<path d="M18 6 6 18M6 6l12 12" />} />,
  plus: <Sv w={2.4} d={<path d="M12 5v14M5 12h14" />} />,
  left: <Sv d={<path d="m15 18-6-6 6-6" />} />,
  right: <Sv d={<path d="m9 18 6-6-6-6" />} />,
  shield: <Sv w={1.8} d={<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></>} />,
  mail: <Sv w={1.7} d={<><path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z" /><path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10" /></>} />,
};
