/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v65 (7 Dec; design-refs/submission-packages-v65 "v82 · day-one feature pictures drawn for the
 * job") — THE LANDING PAGE'S FOUR PICTURES. Each is its own small part, drawn at full size from the app's own pieces
 * (the package disc `.ql6-li`, the navy piece square `.ql6-lf-i`, the In use pill `UsePill`, the agent disc `.ql5-qi`,
 * the stage colours) with the reference's fixed example content. None is a screenshot or a scaled copy of the page.
 *
 * ⚠️ EVERY PICTURE IS `inert` AND `aria-hidden`: nothing in one can be focused, clicked or read out.
 * ⚠️ NOTHING IN THEM IS CROPPED OR SCALED DOWN (no `zoom`, no `transform: scale`, no clipping wrapper).
 * ⚠️ THE EXAMPLE PACKAGE IS "Standard submission" (P3).
 */
import React from "react";
import type { PackageIcon } from "../../../types";
import { STAGE_COLOURS, type Stage } from "../../../lib/stageColours";
import { I6, UsePill } from "../../letters/v6/LettersV6";
import { Pic } from "../v26/icons";
import { MAIL } from "./Pk65Icons";

export type PictureKey = "hero" | "bundle" | "attach" | "results";

const Picture: React.FC<{ k: PictureKey; children: React.ReactNode }> = ({ k, children }) => (
  <div className="pk65-lp-v" inert aria-hidden="true" data-pk65="picture" data-picture={k}>{children}</div>
);

/** the package's icon in the app's disc (`.on`: the package in use, navy) */
const Disc: React.FC<{ ic: PackageIcon; on?: boolean; big?: boolean; small?: boolean }> = ({ ic, on, big, small }) => (
  <span className={`ql6-li pk65-fk${on ? " on" : ""}${big ? " big" : ""}${small ? " small" : ""}`}><Pic ic={ic} cls="k62-pic" /></span>
);

/** one piece of a package: the navy square, its label and its name (dashed: only if the agent asks) */
const Doc: React.FC<{ icon: React.ReactNode; label: string; name: string; dash?: boolean }> = ({ icon, label, name, dash }) => (
  <div className={`pk65-fd${dash ? " dash" : ""}`}>
    <span className="ql6-lf-i">{icon}</span>
    <span><em>{label}</em><b>{name}</b></span>
  </div>
);

type Seg = readonly [Stage, number];
/** a results bar in the stage colours, a count in each segment */
const Bar: React.FC<{ segs: readonly Seg[] }> = ({ segs }) => (
  <span className="pk65-fb">
    {segs.map(([s, n], at) => (
      <i key={at} data-stage={s} style={{ flex: n, background: STAGE_COLOURS[s].band, boxShadow: `inset 0 0 0 1px ${STAGE_COLOURS[s].edge}` }}>{n}</i>
    ))}
  </span>
);
const FIVE: readonly Seg[] = [["full", 1], ["partial", 1], ["queried", 1], ["closed", 2]];

/** the hero: "Standard submission" in use, with "With the new letter" behind it */
export const HeroPicture: React.FC = () => (
  <Picture k="hero">
    <div className="pk65-f1">
      <div className="pk65-f1-back">
        <Disc ic="flask" small />
        <b>With the new letter</b>
        <em>1 of 3 asked for more</em>
      </div>
      <div className="pk65-f1-card">
        <div className="pk65-f1-h">
          <Disc ic="crown" on />
          <b>Standard submission</b>
          <UsePill />
        </div>
        <div className="pk65-f1-d">
          <Doc icon={I6.book} label="Sample taken from" name="Prologue cut" />
          <Doc icon={MAIL} label="Query letter" name="Hook-first" />
          <Doc icon={I6.file} label="If the agent asks" name="One-page synopsis" dash />
        </div>
        <div className="pk65-f1-r">
          <span className="pk65-f1-n"><b>2</b> of 5</span>
          <span className="pk65-f1-t">asked for more<Bar segs={FIVE} /></span>
        </div>
      </div>
    </div>
  </Picture>
);

/** "Bundle it.": three pieces joined into one package */
export const BundlePicture: React.FC = () => (
  <Picture k="bundle">
    <div className="pk65-f2">
      <div className="pk65-f2-l">
        <Doc icon={I6.book} label="Sample taken from" name="Prologue cut" />
        <Doc icon={MAIL} label="Query letter" name="Hook-first" />
        <Doc icon={I6.file} label="If the agent asks" name="Synopsis" dash />
      </div>
      <svg className="pk65-f2-j" viewBox="0 0 60 240" preserveAspectRatio="none" fill="none" stroke="#b9ad9d" strokeWidth={1.5}>
        <path d="M0 36C34 36 26 120 60 120" /><path d="M0 120h60" /><path d="M0 204C34 204 26 120 60 120" strokeDasharray="4 4" />
      </svg>
      <div className="pk65-f2-p">
        <Disc ic="crown" on big />
        <b>Standard submission</b>
        <em>Ready to send</em>
      </div>
    </div>
  </Picture>
);

const ROWS: readonly { ini: string; name: string; agency: string; pkg: string; ic: PackageIcon; picked?: boolean }[] = [
  { ini: "FD", name: "Freya Dalgleish", agency: "Tideway Literary", pkg: "Standard submission", ic: "crown", picked: true },
  { ini: "AF", name: "Alba Ferreira", agency: "Marlow Quay", pkg: "With the new letter", ic: "flask" },
  { ini: "TE", name: "Tom Ellery", agency: "Ellery & Finch", pkg: "Standard submission", ic: "crown" },
];

/** "Attach it.": three queries, each with the package it went with */
export const AttachPicture: React.FC = () => (
  <Picture k="attach">
    <div className="pk65-f3">
      {ROWS.map((r) => (
        <div key={r.ini} className={`pk65-f3-r${r.picked ? " new" : ""}`}>
          <span className="ql5-qi pk65-qi">{r.ini}</span>
          <span className="pk65-f3-n"><b>{r.name}</b><em>{r.agency}</em></span>
          <span className="pk65-fc"><span className="pk65-fc-i"><Pic ic={r.ic} cls="k62-pic" /></span>{r.pkg}</span>
        </div>
      ))}
    </div>
  </Picture>
);

const RESULTS: readonly { name: string; ic: PackageIcon; on?: boolean; lead?: boolean; width: number; segs: readonly Seg[]; asked: number; sent: number }[] = [
  { name: "Standard submission", ic: "crown", on: true, lead: true, width: 100, segs: FIVE, asked: 2, sent: 5 },
  { name: "With the new letter", ic: "flask", width: 60, segs: [["partial", 1], ["queried", 1], ["closed", 1]], asked: 1, sent: 3 },
  { name: "For US agents", ic: "globe", width: 40, segs: [["queried", 2]], asked: 0, sent: 2 },
];

/** "See what gets results.": three packages compared, each bar as long as its queries */
export const ResultsPicture: React.FC = () => (
  <Picture k="results">
    <div className="pk65-f4">
      {RESULTS.map((r) => (
        <div key={r.name} className="pk65-f4-r">
          <Disc ic={r.ic} on={r.on} />
          <div className="pk65-f4-m">
            <div className="pk65-f4-t"><b>{r.name}</b>{r.lead ? <span className="pk65-f4-l">Most asked for more</span> : null}</div>
            <div className="pk65-f4-b" style={{ width: `calc(${r.width} * 1cqw)` }}><Bar segs={r.segs} /></div>
          </div>
          <span className="pk65-f4-n"><b>{r.asked}</b> of {r.sent}</span>
        </div>
      ))}
    </div>
  </Picture>
);
