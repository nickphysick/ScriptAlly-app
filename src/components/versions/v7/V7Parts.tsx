/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v7 — the small parts (design-refs/versions-v7). Where the app already has the part it is used, not redrawn:
 *   · the version disc is v2Bits' `Num` (Original's book, the rest their number) in the page's disc;
 *   · StatusDot, StagePill, Postmark and the `.ql5-*` looks are Query letters v5's (letters/v5, imported, never edited);
 * Page-local parts COPIED beside this page, each naming its source:
 *   · V7DayOne   ← letters/v5 `DayOne`'s three step cards (the words are this page's).
 * Versions v11 (6 Dec) deleted V7Shelf (→ v11/V11Archived). Versions v9 deleted VFunnel and FUNNEL_FILLS (→ v9/V9Steps, the three steps). Versions v8 (5 Dec) deleted V7Founding (this page has no founding band now) and V7Notice (→ v8/V8Parts `V8Notice`).
 */
import React from "react";
import type { V2Version } from "../../../lib/bookVersions";
import { Num } from "../v2Bits";

/** The version disc: Original's book, the rest their number. `on` is the in-use (navy) disc. */
export const Disc: React.FC<{ v: Pick<V2Version, "original" | "num">; on?: boolean; size?: "xs" | "s" | "m" | "l" }> = ({ v, on, size = "l" }) => (
  <span className={`v7-vn v7-vn--${size}${on ? " on" : ""}`} aria-hidden="true" data-vv7="disc"><Num v={v} /></span>
);

/** Day one: the three step cards. */
export const V7DayOne: React.FC = () => (
  <div className="ql5-empty1 v7-dayone" data-vv7="day-one">
    <div className="ql5-st3"><i>1</i><b>Save a version.</b><span>Name it and note what you changed in the manuscript.</span></div>
    <div className="ql5-st3"><i>2</i><b>Pick it when you log a query.</b><span>The query records which version you sent.</span></div>
    <div className="ql5-st3"><i>3</i><b>See which version lands.</b><span>Each one shows how many agents asked for more.</span></div>
  </div>
);
