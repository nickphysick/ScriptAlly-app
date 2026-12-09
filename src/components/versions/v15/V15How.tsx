/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v15 (9 Dec; design-refs/versions-v15 `hwOpen()`, `.hwp`, screen 14) — HOW IT WORKS AS A SLIDE-IN PANEL, for a
 * writer with at least one version. It is the app's own right-hand panel (shell/SidePanel, imported, unchanged): the dimmed
 * page behind, focus in on open and back to the button that opened it on close; the cross, a press outside and Escape
 * close it. Day one (the landing page) and the Free plan's lock card are unchanged.
 *
 * ⚠️ Comparable titles has no slide-in "How it works" to reuse (its link swaps the landing page in, as Versions' did):
 *    this panel follows the reference.
 */
import React from "react";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { SidePanel } from "../../shell/SidePanel";
import { I } from "../../letters/v5/LettersV5";

export const HOW15 = {
  title: "How versions work",
  lead: "A version is your manuscript after a change to how it opens, such as a cut prologue or a new first chapter. Saving each one shows which opening agents ask to read more of.",
  steps: [
    ["Save it", "Give the version a name and note what you changed. It stays joined to the version it started from."],
    ["Pick it when you log a query", "Every query records the version that went with it. The one marked In use is picked for you."],
    ["See what agents have seen", "Each version shows how much of the manuscript has gone out, and to how many agents."],
    ["See which one works", "Each version keeps count of who replied and who asked to read more."],
  ] as const,
  help: "Read the full guide in the Help centre",
} as const;

export const V15How: React.FC<{ onClose: () => void; onHelp: () => void }> = ({ onClose, onHelp }) => {
  useEscapeLayer(true, onClose, ESC_LEVEL.drawer);
  return (
    <SidePanel label={HOW15.title} className="v15-hwp" attrs={{ "data-vv15": "how-panel" }} onScrim={onClose}>
      <div className="v15-hwp-in">
        <button type="button" className="v15-hwp-x" aria-label="Close" data-vv15="how-close" onClick={onClose}>{I.x}</button>
        <h2 id="vv15-hwp-t">{HOW15.title}</h2>
        <p className="v15-hwp-l">{HOW15.lead}</p>
        <ol className="v15-hwp-o">
          {HOW15.steps.map(([h, p], i) => <li key={h}><i aria-hidden="true">{i + 1}</i><b>{h}</b><span>{p}</span></li>)}
        </ol>
        <button type="button" className="v15-hwp-k" data-vv15="how-help" onClick={onHelp}>{HOW15.help}</button>
      </div>
    </SidePanel>
  );
};
