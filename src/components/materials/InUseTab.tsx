/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * "✓ In use" as a tab on a list tile's top-right edge (Submission packages v64; design-refs/submission-packages-v64:
 * the ref's `.utab`). It sits 11px above the tile and 14px in from its right, ringed in the page's ground, so it reads
 * as a tab and not as a word in the name; the name keeps the tile's full width.
 *
 * Built beside the tile (Query letters' `.ql6-vr`) as a shared part, but only Submission packages uses it so far:
 * Query letters and Versions keep their in-use pill.
 *
 * ⚠️ THE TILE MUST BE `position: relative` AND NO ANCESTOR MAY CLIP IT — the tab stands 11px outside the tile, so a
 *    scrolling tray (`.ql7-sized .ql6-tray`) would cut the first tile's tab. Lock: pk64.measure PK64-U.
 */
import React from "react";
import { I6 } from "../letters/v6/LettersV6";
import "./inUseTab.css";

export const IN_USE_TAB = "In use";

/** `cls`: a page's own extra class (Packages adds its "stamp" for 600ms after "Use for new queries") */
export const InUseTab: React.FC<{ cls?: string }> = ({ cls }) => (
  <span className={`mut-tab${cls ? ` ${cls}` : ""}`} data-mut="in-use-tab">{I6.check}{IN_USE_TAB}</span>
);
