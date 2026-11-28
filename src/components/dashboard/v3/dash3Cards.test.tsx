/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DB3 (cards) — Dashboard v3's card heads (Phase 3): a head takes the colour of the stage it is about.
 */
import { describe, it, expect } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryStatus } from "../../../types";
import { STAGE_COLOURS, statusBand } from "../../../lib/stageColours";
import { Dash2Next } from "../v2/Dash2Next";
import type { ListItem, ListPlan } from "../../../lib/dashList";
import type { TaskCtx } from "../../../lib/dashTaskCard";

const item = (status: QueryStatus | null): ListItem => ({
  key: "k1", group: "req", tone: "house", pre: "Send your full to ", who: "Jonathan Marsh", post: "", initials: "JM", fact: "", agency: "",
  status, when: "", foot: "", actLabel: "", action: { kind: "route", tab: "todo" }, stages: null, note: null, date: null,
} as unknown as ListItem);
const plan = (it: ListItem): ListPlan => ({ groups: [{ key: "req", label: "Agents are waiting", items: [it] }], items: [it], thenLabel: "Then", all: { label: "All", tab: "todo" } });
const ctx = { queries: [], agents: [], qcRows: [], nowMs: 0 } as unknown as TaskCtx;
const html = (s: QueryStatus | null) => renderToStaticMarkup(<Dash2Next loading={false} plan={plan(item(s))} ctx={ctx} onView={() => {}} onSeeAll={() => {}} />);

describe("DB3-3 · Next up's head is the lead task's stage", () => {
  it("a full request: the full band on the head, the full tint on the lead card", () => {
    const h = html(QueryStatus.FULL_REQUESTED);
    expect(h).toContain('data-stage="full"');
    expect(h).toContain(`style="background:${statusBand(QueryStatus.FULL_REQUESTED)}"`); /* Plumage colours v1: the status's band; v2: no outline */
    expect(h).not.toContain("inset 0 0 0 3px");
    expect(h).toContain(`style="background:${STAGE_COLOURS.full.tint}"`);
  });
  it("a task not about a query: a plain paper head, no stage fill", () => {
    const h = html(null);
    expect(h).toContain('data-stage="none"');
    expect(h).toContain("d2-tone--paper");
    expect(h).not.toMatch(/os-band[^"]*" style=/);
  });
  it("one filled button on the card: Open task", () => {
    expect(html(QueryStatus.FULL_REQUESTED).match(/d2-open/g)?.length).toBe(1);
  });
});

import { Dash2Active, Going, GOING_TITLE } from "../v2/Dash2Active";
import { statusBand as offerBand } from "../../../lib/stageColours";

describe("DB3-4a · the chart's third view", () => {
  it("the toggle offers Active, Sent and How it's going", () => {
    const h = renderToStaticMarkup(<Dash2Active loading={false} queries={[]} activities={[]} activeCount={0} undatedCount={0} now={new Date(2026, 10, 18)}
      going={{ sent: 0, asked: 0, full: 0, offers: 0, closedNoRequest: 0 }} />);
    expect(h).toContain(">Active<");
    expect(h).toContain(">Sent<");
    expect(h).toContain(`>${GOING_TITLE}<`);
  });
  it("three bars from the counts; a dashed empty bar at zero offers; facts only", () => {
    const h = renderToStaticMarkup(<Going g={{ sent: 23, asked: 2, full: 1, offers: 0, closedNoRequest: 3 }} />);
    expect(h).toContain("2 of 23 agents asked to read more.");
    expect(h).toContain("One full and one partial. 3 queries closed without a request.");
    expect(h.match(/data-d3="going-row"/g)?.length).toBe(3);
    expect(h).toMatch(/data-key="offers" data-n="0">[\s\S]*d3-none/);
    expect(h).toContain(`background:${STAGE_COLOURS.queried.band}`);
    const text = h.replace(/<[^>]*>/g, " ");
    for (const w of [/\bgood\b/i, /\bgreat\b/i, /\bstrong\b/i, /\bweak\b/i, /\baverage\b/i, /\bbenchmark/i, /%/]) expect(text, String(w)).not.toMatch(w);
    const one = renderToStaticMarkup(<Going g={{ sent: 2, asked: 1, full: 0, offers: 1, closedNoRequest: 0 }} />);
    expect(one).toContain(offerBand("Offer")); /* Plumage colours v2: the chart's offer bar is flat duck egg, never the stripes */
    expect(one).not.toContain("repeating-linear-gradient");
  });
});
