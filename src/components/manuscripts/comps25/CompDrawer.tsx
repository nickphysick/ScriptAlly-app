/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v25, Part E: the comp drawer. "+ Add a comp" opens it on the empty form; Edit opens it on a comp's
 * form. It floats on the right (HalfDrawer: 8px in, 12px corners) and sits on the escape stack.
 *
 * Comps v26: add and edit are ONE form (`../CompForm`). The drawer calls its hook once, so the head
 * (the chosen type's disc, the drawer's only heading), the scrolling body and the pinned foot all
 * read the same state.
 *
 * ⚠️ PORTALLED, so everything in it hangs off `.cv-layer` (literals and `:root` tokens).
 *
 * Comps v30 §E: the drawer wears v30's dress (comps30/comps30.css, `.cp30-layer`): a navy head with the cream
 * media disc and the light ✕.
 * Comps v32: its detail view is retired — a comp's details live on the page, in the open comp beside the shelf. The
 * drawer adds and edits, nothing else (tests/e2e/RETIRED-comps-v32.md).
 * Comps v78: adding is a journey (comps78/CompAddJourney78), so the drawer only EDITS: its add mode, "Add and add
 * another" and the first-comp explainer are retired (tests/e2e/RETIRED-comps-v69.md).
 */
import React, { useRef } from "react";
import type { CompTitle } from "../../../types";
import type { CompDraft } from "../../../lib/comps";
import type { CompRow } from "../../../lib/compsLibrary";
import { HalfDrawer } from "../../shell/HalfDrawer";
import { CompFormBody, CompFormFoot, useCompForm, type CoverChange } from "../CompForm";
import type { MatchBook } from "../../../lib/compMatch";
import { Close30, Media30 } from "../comps30/marks30";

export const DRAWER_WIDTH = "min(640px, 54vw)";

export type DrawerState = { mode: "edit"; key: string; focusNote?: boolean; focusDetails?: boolean };

export const CompDrawer: React.FC<{
  state: DrawerState | null;
  /** the comp being edited */
  row: CompRow | null;
  comps: readonly CompTitle[];
  /** why Remove is not offered, or null when it is */
  removeBlocked: string | null;
  /** ✕, Escape, Cancel and the dim */
  onClose: () => void;
  /** `cover`: comps v46 §5, the cover's change (undefined unchanged, null removed, a Blob the new thumbnail) */
  onSave: (draft: CompDraft, o: { cover?: CoverChange }) => void;
  onRemove: () => void;
  onShowExisting: (index: number) => void;
  /** comps v46: the manuscript the form's live line matches against */
  match?: { book: MatchBook; now: number };
}> = (p) => {
  const { state, row } = p;
  const open = !!state && !!row;
  const c = row?.comp;
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const form = useCompForm({
    /* a new key whenever the drawer opens on another comp, so the form starts from that comp */
    resetKey: !state ? "closed" : `edit:${state.key}`,
    mode: "edit",
    initial: c,
    focusNote: !!state?.focusNote,
    focusDetails: !!state?.focusDetails,
    existing: p.comps.map((x, index) => ({ title: x.title, index })),
    onSave: (d, o) => p.onSave(d, { cover: o.cover }),
    onShowExisting: p.onShowExisting,
  });

  const head = row ? (
    <div className="cp30-layer cp30-dh" data-cv="drawer-head">
      <span className="cp30-md" data-cv="drawer-disc"><Media30 kind={row.kind} /></span>
      <div className="cp30-dhx">
        <h3 className="cp30-dtl" data-cv="drawer-title">{`Edit ${c!.title}`}</h3>
        <span className="cp30-dby" data-cv="drawer-sub">Update its details.</span>
      </div>
      <Close30 data-cv="drawer-close" onClick={p.onClose} />
    </div>
  ) : null;

  const foot = open ? <CompFormFoot form={form} onCancel={p.onClose} onRemove={p.onRemove} removeBlocked={p.removeBlocked} /> : undefined;

  return (
    <HalfDrawer probe="comp" open={open} onClose={p.onClose} onDim={p.onClose} label="Edit a comp" width={DRAWER_WIDTH} head={head} foot={foot} bodyRef={bodyRef}>
      {open ? <CompFormBody form={form} match={p.match} /> : null}
    </HalfDrawer>
  );
};
