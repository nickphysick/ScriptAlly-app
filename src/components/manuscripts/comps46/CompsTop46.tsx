/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 §2: the page's header — the shared navy header (shell/WorkspaceNavyHeader), unchanged, with this
 * page's words in its slots: "N comparable titles" (one: "1 comparable title"; day one: "No comparable titles yet"),
 * the ruled "for <manuscript>" by-line, "+ Add a comp" and "How it works".
 *
 * ⚠️ NO RIGHT-HAND BLOCK (v43 retired "In your current letter" from the header): `right` is never passed, so the
 *    header lays out in its two-track form (`wsnh-hd--two`). The slim bar shows the headline and "Add a comp" only.
 * ⚠️ COPY SAYS "comparable titles" IN THE HEADER, never "comps", except the button labels the ref gives.
 */
import React from "react";
import { WorkspaceNavyHeader } from "../../shell/WorkspaceNavyHeader";

export type TopState46 =
  | { kind: "loading" }
  | { kind: "nobook" }
  | { kind: "empty"; book: string }
  | { kind: "listed"; book: string; total: number; full: boolean };

export const compsTitle46 = (n: number): string => `${n} comparable ${n === 1 ? "title" : "titles"}`;
export const COMPS_EMPTY_TITLE46 = "No comparable titles yet";
export const COMPS_NO_BOOK_TITLE46 = "No manuscript yet";

export const CompsTop46: React.FC<{
  state: TopState46;
  addRef?: React.Ref<HTMLButtonElement>;
  onAdd: () => void;
  onHow: () => void;
  onExplain: () => void;
}> = ({ state, addRef, onAdd, onHow, onExplain }) => {
  const title = state.kind === "listed" ? compsTitle46(state.total) : state.kind === "empty" ? COMPS_EMPTY_TITLE46
    : state.kind === "nobook" ? COMPS_NO_BOOK_TITLE46 : " ";
  return (
    <WorkspaceNavyHeader page="comps" art="comps-header" loading={state.kind === "loading"} className="cp46-hdr"
      title={title}
      forLine={state.kind === "listed" || state.kind === "empty" ? { lead: "for", text: state.book } : null}
      actions={state.kind === "listed" ? <>
        <button ref={addRef} type="button" className="qc1531-b qc1531-b--n" data-cp="add" data-cx-key="add" disabled={state.full} onClick={onAdd}>+ Add a comp</button>
        <button type="button" className="qc1531-b qc1531-b--g" data-cp="how" data-cx-key="how" onClick={onHow}>How it works</button>
      </> : state.kind === "empty" ? <>
        <button ref={addRef} type="button" className="qc1531-b qc1531-b--n" data-cp="add" data-cx-key="add" onClick={onAdd}>+ Add your first comp</button>
        <button type="button" className="qc1531-b qc1531-b--g" data-cp="explain" data-cx-key="explain" onClick={onExplain}>What makes a good comp?</button>
      </> : state.kind === "loading" ? <>
        <button type="button" className="qc1531-b qc1531-b--n" disabled>+ Add a comp</button>
        <button type="button" className="qc1531-b qc1531-b--g" disabled>How it works</button>
      </> : null}
      bar={state.kind === "nobook" || state.kind === "loading" ? null : {
        title,
        aside: null,
        button: state.kind === "listed"
          ? { label: "Add a comp", onClick: onAdd, disabled: state.full }
          : { label: "Add your first comp", onClick: onAdd },
      }} />
  );
};
