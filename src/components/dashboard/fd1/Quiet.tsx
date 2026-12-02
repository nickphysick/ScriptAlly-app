/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD FIRST DAYS v1 · PHASE 2 — THE CARDS BEFORE THE FIRST QUERY, IN WORDS (ref design-refs/dashboard-first-days-v1.html).
 *
 * Every card is in its real place before the first query and says in a plain sentence what it will hold. No faded
 * examples and no "Example" tags. Each is the app's own card frame (`Frame`), with the probe the live card uses, so the
 * start card's rings land on it.
 */
import React from "react";
import { WY_TITLE } from "../../../lib/withYou";
import { Frame } from "../v2/Frame";

export const WY_QUIET = {
  title: "Nothing for you to do yet.",
  line: "Once you're querying, we'll put whatever needs you here: a nudge to send, pages an agent has asked for, a query to close.",
} as const;
export const CHART_QUIET = {
  title: "No queries out yet.",
  line: "When you start sending, this is where we'll keep a tally of every query you have out with agents.",
  axis: ["This week", "+1", "+2", "+3", "+4"],
} as const;

/** With you before the first query. */
export const WithYouQuiet: React.FC<{ loading: boolean }> = ({ loading }) => (
  <Frame tone="paper" title={WY_TITLE} label={WY_TITLE} probe="next" loading={loading} data={{ fd1: "with-you" }}>
    <div className="fd1-w" data-fd1="wy-quiet">
      <p className="fd1-wh" data-fd1="wy-title">{WY_QUIET.title}</p>
      <p data-fd1="wy-line">{WY_QUIET.line}</p>
    </div>
  </Frame>
);

/**
 * Active queries before the first query: the words, then a short empty axis (This week, +1 … +4) with a hollow point at
 * this week on a faint dotted baseline. The lines are an SVG stretched to the card; the labels and the point are HTML, so
 * neither is stretched with it.
 */
export const ChartQuiet: React.FC<{ loading: boolean }> = ({ loading }) => (
  <Frame tone="navy" title="Active queries" label="Active queries" probe="active" loading={loading} className="d22-chart" data={{ fd1: "chart" }}>
    <div className="fd1-chart" data-fd1="chart-quiet">
      <p className="fd1-wh" data-fd1="chart-title">{CHART_QUIET.title}</p>
      <p data-fd1="chart-line">{CHART_QUIET.line}</p>
      <div className="fd1-axis" aria-hidden="true">
        <svg viewBox="0 0 100 60" preserveAspectRatio="none">
          <line x1="0" x2="100" y1="44" y2="44" stroke="#d9d0c3" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="5" x2="92" y1="43" y2="43" stroke="var(--sp-anthracite)" strokeWidth="2" strokeDasharray="2 7" opacity=".45" vectorEffect="non-scaling-stroke" />
        </svg>
        <i className="fd1-pt" data-fd1="chart-point" />
        {CHART_QUIET.axis.map((l, i) => <span key={l} style={{ left: `${5 + i * 21.75}%` }}>{l}</span>)}
      </div>
    </div>
  </Frame>
);
