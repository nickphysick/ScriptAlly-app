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
