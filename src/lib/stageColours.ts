/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Plumage colours v3 (design-refs/plumage-colours-v3/plumage-colours-v3.json, over v2's and v1's packs) — THE
 * ONE TABLE of a query's colours, written once in TypeScript and taken from the mentor hawk's plumage: Queried the
 * paper, the partial his breast, the full a slate blue, closed its own grey; the offer is navy (Query card v169).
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
 * ⚠️ Text and marks are ink on every band but the offer's, where they are cream (`bandInk`, `stageInk`).
 * ⚠️ STRIPES MEAN REVISE & RESUBMIT (`RR_STRIPES`, through `bandBackground`), on two card bands only: the grid card's
 *    band and the slide-in card's strip. Everywhere else R&R is flat Full requested (`statusBand`). The offer is flat
 *    navy on every surface (the pale navy, its tint, wherever it needs a light shade): no stripes, sheen, foil or animation (stageColours.test.ts sweeps `src/`).
 * ⚠️ Offer and Signed share the Offer stage.
 * ⚠️ Where a stylesheet must restate one of these hexes, stageColours.test.ts asserts it equals this table.
 */
import { QueryStatus } from "../types";
import { PHONE_OFFER, phoneView } from "./phoneOffer";

export type Stage = "queried" | "partial" | "full" | "offer" | "closed";
export interface StageColour { band: string; bandRequested: string; tint: string; edge: string; mark: string; rim: string; rimHi: string }

export const STAGE_COLOURS: Record<Stage, StageColour> = {
  queried: { band: "#efe6d6", bandRequested: "#efe6d6", tint: "#f8f4ed", edge: "#e0d2bb", mark: "#dccdb3", rim: "#bfa87e", rimHi: "#f3ead9" },
  partial: { band: "#ebb0ae", bandRequested: "#f1d9cf", tint: "#f9f0ec", edge: "#e2b09c", mark: "#d1805f", rim: "#d1805f", rimHi: "#f1d9cf" },
  full: { band: "#b9c9da", bandRequested: "#d3deea", tint: "#eff3f7", edge: "#9fb3c8", mark: "#6f8fb0", rim: "#6f8fb0", rimHi: "#d3deea" },
  offer: { band: "#2a3a52", bandRequested: "#2a3a52", tint: "#e4e8ee", edge: "#c9d0da", mark: "#2a3a52", rim: "#2a3a52", rimHi: "#e4e8ee" },
  closed: { band: "#eceae6", bandRequested: "#eceae6", tint: "#f6f5f3", edge: "#dedbd5", mark: "#a8a199", rim: "#857e74", rimHi: "#e6e3de" },
};

/* ⚠️ Below 768px the Offer is what it was (lib/phoneOffer): read at the moment of use, so a surface that draws on both
   sides of the line is right on each. */
for (const k of Object.keys(PHONE_OFFER) as (keyof StageColour)[]) {
  const navy = STAGE_COLOURS.offer[k];
  Object.defineProperty(STAGE_COLOURS.offer, k, { enumerable: true, configurable: true, get: () => (phoneView() ? PHONE_OFFER[k] : navy) });
}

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

/** Partial sent rose v1 (design-refs/partial-sent-rose-v1) — Partial sent's band is rose, and the two colours drawn beside
 *  it follow for Partial sent only: a deeper rose for the hairline or hatched edge beside its band, and a deeper one again
 *  for the ring round its stage mark. Partial requested keeps the stage's own. */
export const PARTIAL_SENT_EDGE = "#d98f93";
export const PARTIAL_SENT_RING = "#c9767d";
/** the edge drawn beside a status's band (a hairline round a band or bubble, Birds-eye's edges): the stage's edge, but
 *  the deeper rose for Partial sent */
export const statusEdge = (status: QueryStatus | string | null | undefined): string =>
  status === QueryStatus.PARTIAL_SENT ? PARTIAL_SENT_EDGE : STAGE_COLOURS[stageOf(status ?? QueryStatus.QUERIED)].edge;
/** the ring round a status's stage mark (the query card's current step, Birds-eye's status disc): the stage's edge, as it
 *  was, but the deepest rose for Partial sent */
export const statusRing = (status: QueryStatus | string | null | undefined): string =>
  status === QueryStatus.PARTIAL_SENT ? PARTIAL_SENT_RING : STAGE_COLOURS[stageOf(status ?? QueryStatus.QUERIED)].edge;

/** text and marks on the Offer's navy */
export const CREAM_INK = "#f4eee5";
/** text and marks on a status's band: ink, and cream on the Offer's navy (Query card v169) */
export const bandInk = (status?: QueryStatus | string | null): string => stageInk(status ? stageOf(status) : undefined);
/** the same, for a surface that only knows the stage */
export const stageInk = (s?: Stage): string => (s === "offer" && !phoneView() ? CREAM_INK : STAGE_INK);
/** Query card v169 — the light shade of a status: its band, but the pale navy for an Offer (a small disc behind an ink mark,
 *  an agent's bubble on a card that is not the slide-in one: anywhere the strip's navy would be too heavy or hide the ink) */
export const lightBand = (status: QueryStatus | string | null | undefined): string =>
  status && stageOf(status) === "offer" ? STAGE_COLOURS.offer.tint : statusBand(status);

/** Thread lifecycle v2 (design-refs/thread-lifecycle-v2, L3) — the colours a thread step is drawn in while it is the latest
 *  ("live") and once something newer arrives ("settled"), every one read from STAGE_COLOURS by token. Ink, paper and white
 *  are the app's: `var(--sp-ink)`, `var(--sp-cream)` (the nearest paper token) and the card's white.
 *   tile   live: the glyph-and-date tile's fill (yours: the status's band, the Queried stage's edge for a query or a nudge;
 *          the agent's: the stage's edge; an offer: the Offer tint, so the navy nib shows)
 *   block  live: the offset block's colour before it is mixed 75% with white (the tile's, but the Offer band for an offer)
 *   inside live: the bubble's fill (yours: paper; the agent's: the stage tint; an offer: white; a pass: the Closed band)
 *   rest   settled: the fill (yours: white; the agent's: its stage's bandRequested, mixed 50% with white by the CSS; an
 *          offer: the Offer tint; a pass: the Closed tint)
 *   edge   settled: the border (yours: the hairline; the agent's: the stage edge, mixed 75% with white by the CSS; an
 *          offer: the Offer edge; a pass: the Closed edge, live too)
 *   path   the dotted path into the live step (none into a pass: it stays grey) */
export interface LifeColours { tile: string; block: string; inside: string; rest: string; edge: string; path: string | null; look: "me" | "them" | "offer" | "pass" }
export const PAPER_VAR = "var(--sp-cream)";
export const WHITE = "#fff";
/** your settled bubble's hairline, as built (thread v1) */
export const ME_HAIRLINE = "#e6ddd0";
/** `paper` is the surface's own paper token (the landing card passes its own) */
export function lifeColours(status: QueryStatus | string | null, side: "me" | "them", kind: string | null, paper: string = PAPER_VAR): LifeColours {
  if (side === "them" && status === QueryStatus.REJECTED) {
    const c = STAGE_COLOURS.closed;
    return { look: "pass", tile: c.band, block: c.band, inside: c.band, rest: c.tint, edge: c.edge, path: null };
  }
  if (side === "them" && status === QueryStatus.OFFER) {
    const c = STAGE_COLOURS.offer;
    return { look: "offer", tile: c.tint, block: c.band, inside: WHITE, rest: c.tint, edge: c.edge, path: c.band };
  }
  if (side === "them") {
    const c = STAGE_COLOURS[stageOf(status ?? QueryStatus.QUERIED)];
    return { look: "them", tile: c.edge, block: c.edge, inside: c.tint, rest: c.bandRequested, edge: c.edge, path: c.edge };
  }
  /* yours: a query, or a nudge (which follows one), is the Queried stage's edge; every other send its status's band (the
     Offer stage's light shade for Signed or telling others, so no navy sits under an ink mark) */
  const tile = kind === "nudge" || !status || status === QueryStatus.QUERIED ? STAGE_COLOURS.queried.edge : lightBand(status);
  return { look: "me", tile, block: tile, inside: paper, rest: WHITE, edge: ME_HAIRLINE, path: tile };
}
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
export const ACCENT_INK: Readonly<Record<"partial" | "full" | "offer", string>> = { partial: "#7a4532", full: "#3d5673", offer: "#2a3a52" };
