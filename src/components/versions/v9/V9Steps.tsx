/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v9 — the three steps (design-refs/versions-v9 `steps`, screens 01–04). They replace v7's bands funnel in the
 * columns and in the tree's cards: "Replied", "Asked for more", "Asked for the full", each a label, a track and a
 * number, under the unchanged "x of y asked for more".
 *
 * ⚠️ EVERY COUNT IS v2's `versionFacts` through `factsCounts` (the same counts the funnel drew).
 * ⚠️ EACH BAR IS ITS OWN VERSION'S SHARE: count ÷ that version's sent. There is no shared scale across versions.
 * ⚠️ NOTHING SENT DRAWS NOTHING: the caller shows "Not sent yet" and leaves this out.
 * The fills: Replied is the brief's #d9ccb6; the other two are Plumage colours v3's stage BANDS, read from code.
 */
import React from "react";
import type { FunnelCounts } from "../../../lib/versionsV6";
import { STAGE_COLOURS } from "../../../lib/stageColours";

/** The three fills, Replied → Asked for more → Asked for the full. */
export const STEP_FILLS: readonly [string, string, string] = ["#d9ccb6", STAGE_COLOURS.partial.band, STAGE_COLOURS.full.band];

/** A bar's share of the track, 0–100: the count over this version's own sent. */
export const stepShare = (n: number, sent: number): number => (sent > 0 ? Math.min(100, Math.max(0, (n / sent) * 100)) : 0);

export const V9Steps: React.FC<{ c: FunnelCounts; probe: string }> = ({ c, probe }) => {
  const rows: [string, number][] = [["Replied", c.replied], ["Asked for more", c.more], ["Asked for the full", c.full]];
  return (
    <span className="v9-stgs" role="img" data-vv9={probe} data-sent={c.sent}
      aria-label={`Replied ${c.replied}, asked for more ${c.more}, asked for the full ${c.full}`}>
      {rows.map(([label, n], i) => (
        <span key={label} className="v9-stg" data-vv9="step" data-n={n}>
          <span>{label}</span>
          <i><u style={{ width: `${stepShare(n, c.sent)}%`, background: STEP_FILLS[i] }} /></i>
          <b>{n}</b>
        </span>
      ))}
    </span>
  );
};
