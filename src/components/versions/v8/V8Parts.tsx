/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v8 — the small parts (design-refs/versions-v8).
 *   · Info: the "i" information button (20px), its text on hover and on keyboard focus (the ref's `.inf`).
 *   · IconBtn: a round icon button whose label shows as the ref's dark label on hover and focus (`[data-tip]`), never a
 *     `title` (a title is a second, slower, unstyled label).
 *   · SectionHead: a section's Special Elite heading (32, an agreed exception for this page), its one line, and an
 *     illustration slot on the right.
 *   · V8Notice: queries with no version recorded — a plain white bar with a hairline edge (v7's was the Query letters
 *     band; this page has no hatched pink anywhere).
 */
import React from "react";
import { ArtSlot, type ArtSlotName } from "../../todo/ArtSlot";

/** The ref's two icons the app's `I` set lacks: "New version from this" (a branch) and Archive (a box). */
export const ICON = {
  branch: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M7 12h3c4 0 3-6 7-6M10 12c4 0 3 6 7 6" /><circle cx="5" cy="12" r="2" /><circle cx="19" cy="6" r="2" /><circle cx="19" cy="18" r="2" /></svg>,
  box: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1" /><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4" /></svg>,
  left: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>,
  right: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>,
};

/** The page scroller and the slim bar's published height (`--wpg-stuck-h`). */
export const scrollerOf = (el: Element | null): { sc: HTMLElement | null; stuck: number } => {
  const sc = el?.closest<HTMLElement>(".wpg-scroll") ?? null;
  const wpg = el?.closest<HTMLElement>(".wpg") ?? null;
  const stuck = wpg ? parseFloat(getComputedStyle(wpg).getPropertyValue("--wpg-stuck-h")) || 0 : 0;
  return { sc, stuck };
};

/** Scroll the page (never sideways) just enough to show `el` under the slim bar; `top` puts its top there instead. */
export function pageTo(el: Element | null, how: "show" | "top", smooth = true) {
  const { sc, stuck } = scrollerOf(el);
  if (!el || !sc) return;
  const box = sc.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const topLine = box.top + stuck + 16;
  const bottom = Math.min(box.bottom, window.innerHeight) - 16;
  let by = 0;
  if (how === "top" || r.top < topLine) by = r.top - topLine;
  else if (r.bottom > bottom) by = Math.min(r.bottom - bottom, r.top - topLine);
  if (Math.abs(by) > 1) sc.scrollBy({ top: by, behavior: smooth ? "smooth" : "auto" });
}

export const Info: React.FC<{ tip: string; label: string; probe: string }> = ({ tip, label, probe }) => (
  <button type="button" className="v8-inf" data-tip={tip} aria-label={`${label}: ${tip}`} data-vv8={probe}>i</button>
);

export const IconBtn: React.FC<{ label: string; probe: string; onClick: (e: React.MouseEvent<HTMLButtonElement>) => void; children: React.ReactNode; expanded?: boolean; popup?: boolean }> = ({ label, probe, onClick, children, expanded, popup }) => (
  <button type="button" className="v8-ia" data-tip={label} aria-label={label} data-vv8={probe} onClick={onClick}
    aria-haspopup={popup ? "dialog" : undefined} aria-expanded={popup ? !!expanded : undefined}>{children}</button>
);

export const SectionHead: React.FC<{ title: string; line: string; art?: ArtSlotName; probe: string; children?: React.ReactNode }> = ({ title, line, art, probe, children }) => (
  <div className="v8-sec" data-vv8={probe}>
    <div className="v8-sec-t">
      <h2 className="v8-h" data-vv8="sec-h">{title}</h2>
      <p>{line}</p>
    </div>
    {children}
    {art ? <ArtSlot name={art} className="v8-art" /> : null}
  </div>
);

export const V8Notice: React.FC<{ n: number; onPick: () => void }> = ({ n, onPick }) => (
  <div className="v8-band" data-vv8="notice">
    <p><b>{n === 1 ? "1 query has" : `${n} queries have`} no version recorded.</b> Say which version each one went with, so it counts.</p>
    <button type="button" className="v8-b2" data-vv8="pick" onClick={onPick}>Pick them</button>
  </div>
);
