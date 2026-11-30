/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * marketingMarks — the monoline glyphs the public pages draw, traced from the refs.
 *
 * ⚠️ THEY ARE STROKE-ONLY AND TAKE THEIR COLOUR FROM CSS. Every path here is `fill: none` with the
 * stroke set by the plate rule (`.mk-docplate svg`), so a mark cannot carry a hex of its own and a
 * future retint is one stylesheet change. (One exception, noted at `STATUS_GLYPHS`: its discs and
 * the offer's seal fill with `currentColor`, which is still CSS's colour and never a hex.) This is the opposite of
 * `manuscriptMarks.tsx`, whose fills are baked on purpose — those are illustrations that must read
 * identically in three themes; these are chrome inside a single-palette tier.
 *
 * ⚠️ NOT `ArtSlot`. That component's own docblock rejects illustration in page headers and its slot
 * names are a closed union owned by the To-do workspace; a marketing plate is neither.
 */

import { PHONE_SEAL, phoneView } from "../lib/phoneOffer";
import React from "react";

/* ⚠️ `MarketingIllustration` IS DELETED (21 Oct). Its last consumer was About's three vision
   bands, which now draw page-local brush-wash plates in the landing's unframed style; the dashed
   rim and tinted ground it existed to draw are retired with `.mk-illo*`. */

/**
 * The six states a query passes through, in pipeline order: the ring, the half and full centres
 * (dashed while the agent asks, solid once sent), and the star seal for an offer. Drawn for the
 * status band and in the app's footer.
 *
 * ⚠️ THE ONE PLACE IN THIS FILE THAT FILLS ANYTHING — and still no hex: every fill and stroke is
 * `currentColor`, so the colour is set once on the row in CSS.
 *
 * ⚠️ THE SAME DRAWINGS AS `StatusDot`, COPIED RATHER THAN IMPORTED. The public pages load their own
 * bundle (PublicRoot) and do not pull in the app's status component; the paths are the app's own,
 * on its 24 viewBox. The sixth, the offer, is the bare pen nib (Query card v169.1,
 * design-refs/query-card-v169, one path, fill-rule evenodd). statusGlyphSeal.test.tsx holds it to the reference.
 */
/* ⚠️ EXPORTED SO A LOCK CAN RECONCILE `STATUS_GLYPH_COUNT` AGAINST IT (18 Sep). The footer's row
   used to be reconciled against `STATUS_STEPS` — the status band's six descriptions — which was a
   genuine second derivation while the carousel rendered them. The carousel is deleted and that copy
   went with it, so the count is checked against the table that owns it. Nothing renders this array
   directly; `StatusGlyph` is the only way to draw one. */
/* Query card v169 — the offer is the pen nib (the mock's own path), and on a phone what it was (lib/phoneOffer) */
const OfferGlyph: React.FC = () => phoneView()
  ? <path d={PHONE_SEAL.solid} fill="currentColor" fillRule="evenodd" stroke="none" />
  : <path transform="translate(12 11.3) scale(1.55) translate(-12 -11.3)" fillRule="evenodd" d="M12 5.2C14.5 7.9 15.9 10.4 15.9 12.3L13.6 17.4H10.4L8.1 12.3C8.1 10.4 9.5 7.9 12 5.2ZM13.2 11.3a1.2 1.2 0 1 0-2.4 0a1.2 1.2 0 1 0 2.4 0ZM11.62 12.5h.76v4.9h-.76Z" fill="currentColor" stroke="none" />;
export const STATUS_GLYPHS: React.ReactNode[] = [
  <circle cx={12} cy={12} r={10} key="g" />,
  <>
    <circle cx={12} cy={12} r={10} strokeDasharray="6 4" />
    <path d="M12 12L12 5.5A6.5 6.5 0 0 1 12 18.5Z" fill="currentColor" stroke="none" />
  </>,
  <>
    <circle cx={12} cy={12} r={10} />
    <path d="M12 12L12 5.5A6.5 6.5 0 0 1 12 18.5Z" fill="currentColor" stroke="none" />
  </>,
  <>
    <circle cx={12} cy={12} r={10} strokeDasharray="6 4" />
    <circle cx={12} cy={12} r={6.5} fill="currentColor" stroke="none" />
  </>,
  <>
    <circle cx={12} cy={12} r={10} />
    <circle cx={12} cy={12} r={6.5} fill="currentColor" stroke="none" />
  </>,
  <OfferGlyph key="offer" />,
];

/** How many states there are — the carousel and the footer both walk exactly this many. */
export const STATUS_GLYPH_COUNT = STATUS_GLYPHS.length;

/** One state's mark. Decorative everywhere it appears: a label, where one is needed, is the caller's. */
export const StatusGlyph: React.FC<{ index: number }> = ({ index }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    {STATUS_GLYPHS[index]}
  </svg>
);

/** The small paper plane in the footer's base line. Stroke-only; the rule colours it. */
export const PaperPlane: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M21.5 2.5 15 21.5l-3.8-8.7L2.5 9z" />
    <path d="M21.5 2.5 11.2 12.8" />
  </svg>
);

/* ⚠️ `IdeaBulb` and `CommitmentTick` ARE DELETED. The bulb's only consumer was About's turn line;
   the tick's was About's three promises, removed 21 Oct with `.mk-ctick`. */

