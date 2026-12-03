/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD CHART: FIRST POINT v1 — the locks (the rendered band is tests/e2e/dashChartFirstPoint.measure.ts, C1).
 *   CFP-1 Active draws the first point exactly when `chartEmpty` says "first" — never for "between", never for an
 *         ordinary chart; "between" draws Between rounds over the line
 *   CFP11-1..3 (first point v1.1) one open query, however old, is "first"; a second send ends it; one closed query
 *         reads "Your query is closed."
 *   CFP-2 the band decides the pill's line by measuring (a ResizeObserver on the band row), never by a breakpoint, and
 *         the "under" layout puts the pill on its own line beneath the title
 */
import { describe, expect, it } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryStatus, type Agent, type Query } from "../../../types";
import { Dash2Active } from "./Dash2Active";
import { chartEmpty } from "../../../lib/dashFirstVisit";

const now = new Date(2026, 11, 3, 12);
const agent = { id: "a1", userId: "u1", name: "Rosalind Achebe", agency: "Achebe & Lowe" } as unknown as Agent;
const q = (id: string, dateSent: string, status = QueryStatus.QUERIED, closed?: string) =>
  ({ id, userId: "u1", agentId: "a1", manuscriptId: "m1", status, dateSent, ...(closed ? { lastStatusChange: closed } : {}) } as unknown as Query);
const draw = (queries: Query[], activeCount: number) => renderToStaticMarkup(
  <Dash2Active loading={false} queries={queries} activities={[]} agents={[agent]} activeCount={activeCount} undatedCount={0} now={now} />,
);
const kindOf = (queries: Query[], activeCount: number) =>
  chartEmpty({ queries, agents: [agent], activeCount, undatedCount: 0 })?.kind ?? null;

const TODAY = [q("q1", "2026-12-03")];
/* v1.1: one query, sent ten days ago and still open — still the first point (time is not a factor) */
const TEN_DAYS = [q("q1", "2026-11-23")];
const TWO = [q("q1", "2026-11-23"), q("q2", "2026-12-01")];
const ONE_CLOSED = [q("q1", "2026-10-01", QueryStatus.REJECTED, "2026-11-20T10:00:00.000Z")];
const CLOSED = [q("q1", "2026-10-01", QueryStatus.REJECTED, "2026-11-20T10:00:00.000Z"), q("q2", "2026-10-08", QueryStatus.REJECTED, "2026-11-25T10:00:00.000Z")];

describe("CFP-1 · the first point shows exactly when chartEmpty says first", () => {
  it("the populations: one of each kind", () => {
    expect(kindOf(TODAY, 1)).toBe("first");
    expect(kindOf(TEN_DAYS, 1)).toBe("first");
    expect(kindOf(TWO, 2)).toBe(null);
    expect(kindOf(ONE_CLOSED, 0)).toBe("between");
    expect(kindOf(CLOSED, 0)).toBe("between");
  });
  it("first: the headline, the line, the point and its label; the title stays", () => {
    const h = draw(TODAY, 1);
    expect(h).toContain('data-d2="first"');
    expect(h).toContain('data-d2="chart-head" data-kind="first"');
    expect(h).toContain("Your first query is out.");
    expect(h).toContain("We&#x27;ll keep the tally here as you send more.");
    expect(h).toMatch(/data-d2="first-label"[^>]*><b>Queried Rosalind Achebe<\/b><span>Achebe &amp; Lowe · 3 Dec<\/span>/);
    expect(h).toContain(">1 active query<");
  });
  it("CFP11-1 · first, ten days on: one query sent and still open keeps the first point, dated the day it went", () => {
    const h = draw(TEN_DAYS, 1);
    expect(h).toContain('data-d2="first"');
    expect(h).toMatch(/data-d2="first-label"[^>]*><b>Queried Rosalind Achebe<\/b><span>Achebe &amp; Lowe · 23 Nov<\/span>/);
  });
  it("CFP11-2 · a second query hands the chart back to the ordinary line", () => {
    const h = draw(TWO, 2);
    expect(h).not.toContain('data-d2="first"');
    expect(h).not.toContain('data-d2="chart-head"');
  });
  it("between: Between rounds, and no first point", () => {
    const h = draw(CLOSED, 0);
    expect(h).toContain('data-d2="chart-head" data-kind="between"');
    expect(h).toContain("Between rounds.");
    expect(h).toContain("All 2 queries are closed. Log a query when you&#x27;re ready to start the next round.");
    expect(h).not.toContain('data-d2="first"');
  });
  it("CFP11-3 · between with one query: \"Your query is closed.\"", () => {
    const h = draw(ONE_CLOSED, 0);
    expect(h).toContain("Between rounds.");
    expect(h).toContain("Your query is closed. Log a query when you&#x27;re ready to start the next round.");
    expect(h).not.toContain("All 1");
    expect(h).not.toContain('data-d2="first"');
  });
});

describe("CFP-2 · the band measures, never a breakpoint", () => {
  const src = readFileSync(resolve(__dirname, "./Dash2Active.tsx"), "utf8");
  const css = readFileSync(resolve(__dirname, "./dash2Active.css"), "utf8");
  it("a ResizeObserver on the band row decides `data-pill`", () => {
    expect(src).toMatch(/closest<HTMLElement>\(".os-bandrow"\)/);
    expect(src).toMatch(/ro\?\.observe\(row\)/);
    expect(src).toContain('pill: change ? (under ? "under" : "beside") : undefined');
  });
  it("'under' wraps the row: the toggle on the first line, a full-width break, then the pill", () => {
    const rule = css.slice(css.indexOf("Dashboard chart: first point v1"));
    expect(rule).toMatch(/\[data-pill="under"\] \.os-bandrow \{ flex-wrap: wrap;/);
    expect(rule).toMatch(/\[data-pill="under"\] \.os-bandrow > \.d22-brk \{ order: 2; flex: 0 0 100%;/);
    expect(rule).toMatch(/\[data-pill="under"\] \.os-bandrow > \.d2-bpill \{ order: 3; \}/);
    /* no breakpoint touches the pill */
    expect(css).not.toMatch(/@media[^{]*\{[^}]*d2-bpill/);
  });
});
