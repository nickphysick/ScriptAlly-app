/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The wider side margins on Materials pages (Query letters v7.1). A page turns them on by adding this class to its root
 * element; the rule is in materialsMargins.css. Query letters is the first page to use it.
 */
import "./materialsMargins.css";
import "./materialsMarginsWide.css";

export const MATERIALS_MARGINS = "mat-margins";

/**
 * Versions v12 (7 Dec): the 160px margins, as a second switch beside the first. A page adds BOTH classes to its root
 * (`${MATERIALS_MARGINS} ${MATERIALS_MARGINS_WIDE}`). The easing is Comparable titles v61's (comps57.css), written once
 * here so another page can take it without a page-local copy: clamp(24px, 12.4vw, 160px) at 768 and up — 160 from
 * about 1290 wide, 158.7 at 1280, 136.4 at 1100. Comparable titles keeps its own rule (it renders exactly as before).
 */
export const MATERIALS_MARGINS_WIDE = "mat-margins-wide";
