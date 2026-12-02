/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v6 — the page's pure helpers, additive to lib/versionsV2 (whose semantics do not change):
 *   · `funnelGeometry` — the bands funnel, ported from design-refs/versions-v6's `fsvg` at style 2 (three smooth
 *     pieces, sent → replied → asked for more → asked for the full, a gap between pieces);
 *   · `factsCounts` / `ofSent` — a version's four counts and "{x}% of sent".
 * Versions v7 (2 Dec) reads the funnel from here and DELETED the rest with the pages that used it: the comparison's
 * `compareOrder` / `leaderFor` / `toRank` / `MEASURES`, the list's `listOrder`, and `stageBandOf`.
 */
import type { VersionFacts } from "./versionsV2";

/* ══ the bands funnel ══════════════════════════════════════════════════════════════════════════════════════════ */

export interface FunnelCounts { sent: number; replied: number; more: number; full: number }
export interface FunnelPiece { d: string; x0: number; x1: number; h0: number; h1: number }
export interface FunnelGeometry {
  /** the four stage heights, sent first, in viewBox units */
  heights: [number, number, number, number];
  /** three pieces: sent→replied, replied→asked for more, asked for more→asked for the full */
  pieces: [FunnelPiece, FunnelPiece, FunnelPiece];
  /** the x of the two gaps between pieces */
  gaps: [number, number];
}

/** The smallest a stage is drawn, so a zero still shows as a thin line (the ref's `Math.max(4, …)`). */
export const FUNNEL_MIN = 4;
/** Head-room the ref keeps above and below the tallest stage. */
export const FUNNEL_PAD = 6;

export const factsCounts = (f: Pick<VersionFacts, "n" | "replied" | "more" | "full">): FunnelCounts =>
  ({ sent: f.n, replied: f.replied.length, more: f.more.length, full: f.full });

/** One stage's height: its share of `base` across H − 6, never under FUNNEL_MIN. `base` ≤ 0 draws the minimum. */
export const stageHeight = (count: number, base: number, H: number): number =>
  Math.max(FUNNEL_MIN, base > 0 ? (count / base) * (H - FUNNEL_PAD) : 0);

/**
 * The ref's `fsvg` (style 2) in a W × H box. `base` is the count drawn full height: the version's own sent ("Each to
 * its own scale") or the largest sent across the cards ("Same scale").
 */
export function funnelGeometry(c: FunnelCounts, W: number, H: number, base: number = c.sent): FunnelGeometry {
  const n = [c.sent, c.replied, c.more, c.full];
  const h = n.map((q) => stageHeight(q, base, H)) as [number, number, number, number];
  const x = [0, W / 3, (2 * W) / 3, W];
  const mid = H / 2;
  const r = (v: number) => Math.round(v * 100) / 100;
  const piece = (i: number): FunnelPiece => {
    const m = (x[i] + x[i + 1]) / 2;
    const a = h[i] / 2, b = h[i + 1] / 2;
    const d = `M${r(x[i])} ${r(mid - a)}C${r(m)} ${r(mid - a)} ${r(m)} ${r(mid - b)} ${r(x[i + 1])} ${r(mid - b)}`
      + `V${r(mid + b)}C${r(m)} ${r(mid + b)} ${r(m)} ${r(mid + a)} ${r(x[i])} ${r(mid + a)}Z`;
    return { d, x0: x[i], x1: x[i + 1], h0: h[i], h1: h[i + 1] };
  };
  return { heights: h, pieces: [piece(0), piece(1), piece(2)], gaps: [x[1], x[2]] };
}

/** "{x}% of sent" — whole per cent; null for the sent column itself or when nothing was sent. */
export const ofSent = (count: number, sent: number): number | null => (sent > 0 ? Math.round((count / sent) * 100) : null);
