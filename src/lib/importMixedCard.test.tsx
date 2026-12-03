/**
 * IT1 · M1 — the active-queries card mentions every live query with no sent date.
 * None dated: the title says so ("2 active queries have no sent date yet."). Some dated: the title counts the dated
 * ones. All dated: nothing about dates.
 *
 * RE-POINTED (Dashboard chart: first point v1.1, Phase 4): OneScreenChart is retired, so the card read here is the
 * live one, v2/Dash2Active, whose title is the same `activeTitle`. OneScreenChart's line under the axis ("1 more has
 * no sent date yet.", `undatedMoreLine`) went with it — the live chart never drew it; its Sent view names undated
 * queries instead ("… no sent date, so they aren't in the weeks above.").
 */
import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Dash2Active } from "../components/dashboard/v2/Dash2Active";
import { liveCount, undatedLiveCount } from "./dashBreakdown";
import { Query, QueryStatus } from "../types";

const NOW = new Date(2026, 8, 17, 12, 0, 0);
const ago = (n: number) => new Date(NOW.getTime() - n * 86400000).toISOString();
let seq = 0;
const q = (status: QueryStatus, dateSent?: string): Query =>
  ({ id: `m${++seq}`, userId: "u", agentId: "a1", manuscriptId: "m1", status, ...(dateSent ? { dateSent } : {}) } as unknown as Query);

const card = (queries: Query[]) => {
  const html = renderToStaticMarkup(
    <Dash2Active loading={false} queries={queries} activities={[]} activeCount={liveCount(queries)} undatedCount={undatedLiveCount(queries)} now={NOW} />,
  );
  const title = /data-d2="chart-count"[^>]*>([\s\S]*?)<\/span>/.exec(html)?.[1]?.replace(/<[^>]+>/g, "") ?? null;
  return { html, title };
};
const NONE_DATED = /active quer(y has|ies have) no sent date yet\./;

describe("M1 · the title names live queries with no sent date", () => {
  it("some dated, some not: the title counts the dated ones and does not claim none are dated", () => {
    const mixed = [q(QueryStatus.QUERIED, ago(20)), q(QueryStatus.PARTIAL_REQUESTED, ago(6)), q(QueryStatus.FULL_REQUESTED)];
    expect(liveCount(mixed)).toBe(2);
    expect(undatedLiveCount(mixed)).toBe(1);
    const c = card(mixed);
    expect(c.title).toBe("2 active queries");
    expect(c.html).not.toMatch(NONE_DATED);
  });
  it("none dated: the title says so", () => {
    const c = card([q(QueryStatus.PARTIAL_REQUESTED), q(QueryStatus.FULL_REQUESTED)]);
    expect(c.title).toBe("2 active queries have no sent date yet.");
  });
  it("all dated: nothing about dates", () => {
    const c = card([q(QueryStatus.QUERIED, ago(20)), q(QueryStatus.QUERIED, ago(6))]);
    expect(c.title).toBe("2 active queries");
    expect(c.html).not.toMatch(/no sent date/);
  });
});
