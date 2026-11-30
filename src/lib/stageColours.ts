/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Plumage colours v3 (design-refs/plumage-colours-v3/plumage-colours-v3.json, over v2's and v1's packs) — THE
 * ONE TABLE of a query's colours, written once in TypeScript and taken from the mentor hawk's plumage: Queried the
 * paper, the partial his breast, the full a slate blue, the offer duck egg, closed its own grey.
 *
 * ⚠️ THE BAND IS THE STATUS'S SHADE. Partial and Full each have two shades: lighter while requested, deeper once sent
 *    (`statusBand`). Revise & Resubmit sits on the Full requested band, Resubmitted on Full sent. Nothing draws an outline round a band
 *    (v2 removed v1's with-you outline): the grid card names its status on a label instead.
 *
 * THE USES: `band` is the stage's band where only the stage is known — the SENT shade for partial and full
 * (`bandRequested` is the lighter one); `tint` fills a label or a heading wash; `edge` is the 1px line round a
 * band-filled shape; `mark` is a chart's line or dot; `rim` and `rimHi` (Query card v163) are the slide-in card's
 * border only, its breath and its landing light (qcMotion160). A status MARK is never a stage colour: it is ink.
 *
 * ⚠️ Text and marks are ink on every band, the offer's included (`bandInk`).
 * ⚠️ STRIPES MEAN REVISE & RESUBMIT (`RR_STRIPES`, through `bandBackground`), on two card bands only: the grid card's
 *    band and the slide-in card's strip. Everywhere else R&R is flat Full requested (`statusBand`). The offer is flat
 *    duck egg on every surface: no stripes, sheen, foil or animation (stageColours.test.ts sweeps `src/`).
 * ⚠️ Offer and Signed share the Offer stage.
 * ⚠️ Where a stylesheet must restate one of these hexes, stageColours.test.ts asserts it equals this table.
 */
import { QueryStatus } from "../types";

export type Stage = "queried" | "partial" | "full" | "offer" | "closed";
export interface StageColour { band: string; bandRequested: string; tint: string; edge: string; mark: string; rim: string; rimHi: string }

export const STAGE_COLOURS: Record<Stage, StageColour> = {
  queried: { band: "#efe6d6", bandRequested: "#efe6d6", tint: "#f8f4ed", edge: "#e0d2bb", mark: "#dccdb3", rim: "#bfa87e", rimHi: "#f3ead9" },
  partial: { band: "#e8c0af", bandRequested: "#f1d9cf", tint: "#f9f0ec", edge: "#e2b09c", mark: "#d1805f", rim: "#d1805f", rimHi: "#f1d9cf" },
  full: { band: "#b9c9da", bandRequested: "#d3deea", tint: "#eff3f7", edge: "#9fb3c8", mark: "#6f8fb0", rim: "#6f8fb0", rimHi: "#d3deea" },
  offer: { band: "#c5e0d8", bandRequested: "#c5e0d8", tint: "#eef6f3", edge: "#a9cdc2", mark: "#7fb3a5", rim: "#7fb3a5", rimHi: "#e2f0ec" },
  closed: { band: "#eceae6", bandRequested: "#eceae6", tint: "#f6f5f3", edge: "#dedbd5", mark: "#a8a199", rim: "#857e74", rimHi: "#e6e3de" },
};

/** Query card v169 — the slide-in card's Tracking tab only, per stage: a reply's postmark, the big mark behind the thread,
 *  and that mark's day count. One entry beside the table; the table itself is unchanged. */
export const STAGE_TRACKING: Record<Stage, { postmark: string; behind: string; behindInk: string }> = {
  queried: { postmark: "#8a7a5c", behind: "#f1e9dc", behindInk: "#b3a180" },
  partial: { postmark: "#8a6a5c", behind: "#f4e6de", behindInk: "#b98f7c" },
  full: { postmark: "#5d7391", behind: "#e6ecf3", behindInk: "#7f96b3" },
  offer: { postmark: "#5a6779", behind: "#e7eaef", behindInk: "#8b97a8" },
  closed: { postmark: "#8a8580", behind: "#efede9", behindInk: "#a39d93" },
};

/** Agent card v2.1 — the agent card's border with no query to follow: slate (the card's band), and its light's bright end.
 *  One entry beside the table; the table itself is unchanged. */
export const NO_QUERY_RIM: Pick<StageColour, "rim" | "rimHi"> = { rim: "#5e7189", rimHi: "#c3cedb" };

/** text and marks on every band */
export const STAGE_INK = "#1c130f";

/** every status, in exactly one stage (locked in stageColours.test.ts) */
export const STAGE_STATUSES: Record<Stage, readonly QueryStatus[]> = {
  queried: [QueryStatus.QUERIED],
  partial: [QueryStatus.PARTIAL_REQUESTED, QueryStatus.PARTIAL_SENT],
  full: [QueryStatus.FULL_REQUESTED, QueryStatus.FULL_SENT, QueryStatus.REVISE_RESUBMIT, QueryStatus.RESUBMITTED],
  offer: [QueryStatus.OFFER, QueryStatus.SIGNED],
  closed: [QueryStatus.REJECTED, QueryStatus.NO_RESPONSE, QueryStatus.WITHDRAWN],
};
const BY_STATUS = new Map<string, Stage>(
  (Object.entries(STAGE_STATUSES) as [Stage, readonly QueryStatus[]][]).flatMap(([s, list]) => list.map((st) => [st, s] as [string, Stage])),
);

/** a status's stage; anything unknown reads as Queried, the first stage */
export const stageOf = (status: QueryStatus | string): Stage => BY_STATUS.get(status) ?? "queried";

/** the statuses whose band is the lighter, requested shade (v3: Revise & Resubmit too — a revision is asked for) */
const REQUESTED: ReadonlySet<string> = new Set([QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED, QueryStatus.REVISE_RESUBMIT]);

/** a status's band: the requested shade while partial, full or revised pages are asked for, otherwise its stage's band */
export const statusBand = (status: QueryStatus | string | null | undefined): string => {
  const c = STAGE_COLOURS[stageOf(status ?? QueryStatus.QUERIED)];
  return status && REQUESTED.has(status) ? c.bandRequested : c.band;
};

/** text and marks on a status's band: ink, on every band */
export const bandInk = (_status?: QueryStatus | string | null): string => STAGE_INK;
/** the same, for a surface that only knows the stage */
export const stageInk = (_s?: Stage): string => STAGE_INK;

/** Revise & Resubmit's stripes (plumage-colours-v3.json `reviseResubmit.stripes`): the table's two Full shades, requested
 *  then sent, 22px each at 118°. They follow the table. Card bands only (`bandBackground`). */
export const RR_STRIPES =
  `repeating-linear-gradient(118deg,${STAGE_COLOURS.full.bandRequested} 0 22px,${STAGE_COLOURS.full.band} 22px 44px)`;

/** a CARD BAND's CSS `background` — the grid card's band and the slide-in card's strip, and nothing else: the stripes
 *  for Revise & Resubmit, the flat status band for every other status (the offer's included). Every other surface reads
 *  `statusBand`. */
export const bandBackground = (status: QueryStatus | string | null | undefined): string =>
  status === QueryStatus.REVISE_RESUBMIT ? RR_STRIPES : statusBand(status);
/** gone quiet: the status's band fading to white (the grid card's v157 stops). A requested query is never quiet;
 *  nor is an offer. */
export const quietBackground = (status: QueryStatus | string | null | undefined): string => {
  const b = statusBand(status);
  return `linear-gradient(90deg, ${b} 0, ${b} 26%, #fff 82%)`;
};

/** the paperclip tab's and pop-up's ink, on the stage's edge colour (plumage-colours-v2.json `accentInk`) */
export const ACCENT_INK: Readonly<Record<"partial" | "full" | "offer", string>> = { partial: "#7a4532", full: "#3d5673", offer: "#2f5a4e" };
