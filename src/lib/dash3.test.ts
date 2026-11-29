/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DB3 (unit half) — Dashboard v3's derivations (lib/dash3). Layout is measured on the running page.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { QueryStatus, type Query } from "../types";
import { STAGE_COLOURS } from "./stageColours";
import { goingHeading, goingSub, howItsGoing, stageMarks, withoutContradictions } from "./dash3";
import type { ListItem, ListPlan } from "./dashList";

const q = (id: string, status: QueryStatus, agentId = `ag-${id}`): Query => ({ id, status, agentId, manuscriptId: "ms-1", dateSent: "2026-09-01" } as unknown as Query);

describe("DB3-1 · the header's stage marks", () => {
  it("counts the current stage, partial and full each covering requested and sent, closed last, zeros dropped", () => {
    const qs = [
      q("a", QueryStatus.QUERIED), q("b", QueryStatus.QUERIED), q("c", QueryStatus.PARTIAL_REQUESTED), q("d", QueryStatus.PARTIAL_SENT),
      q("e", QueryStatus.FULL_SENT), q("f", QueryStatus.REVISE_RESUBMIT), q("g", QueryStatus.REJECTED), q("h", QueryStatus.NO_RESPONSE),
    ];
    expect(stageMarks(qs)).toEqual([{ stage: "queried", n: 2 }, { stage: "partial", n: 2 }, { stage: "full", n: 2 }, { stage: "closed", n: 2 }]);
  });
  it("day one draws no marks", () => expect(stageMarks([])).toEqual([]));
});

describe("DB3-3 · card heads read the one stage table", () => {
  it("every stage hex dash3.css restates is the table's", () => {
    const css = readFileSync(new URL("../components/dashboard/v3/dash3.css", import.meta.url), "utf8");
    const hexes = new Set((css.match(/#[0-9a-f]{6}\b/gi) ?? []).map((h) => h.toLowerCase()));
    const table = new Set(Object.values(STAGE_COLOURS).flatMap((c) => [c.band, c.tint, c.edge, c.mark]));
    /* page tokens the sheet may use besides the table: navy, paper, ink and the existing hairline */
    /* ⚠️ no navy hex: the sheet reads `var(--d2-navy)`, the page's one navy (Consistency roll-out v1 repoints it) */
    const page = new Set(["#fffaf3", "#1c130f", "#e3d5c9", "#ebe4da", "#ffffff", "#7d7067", "#5d5850", "#a0675a", "#ece6dc", "#f1ece4",
      /* Plumage colours v1: the nudge-email ask (.d3-mail) keeps its rose, the old ladder's offer tint and edge; it is
         not a query's stage, so it did not move with the offer to navy (named in reports/plumage-colours-v1) */
      "#f8e8e5", "#dfb1ac",
      /* the paper: words on the offer's navy head (lib/stageColours OFFER_INK) */
      "#f4eee5"]);
    for (const h of hexes) expect(table.has(h) || page.has(h), h).toBe(true);
  });
});

const NOW = new Date(2026, 10, 18, 12).getTime(); // Wed 18 Nov 2026

describe("DB3-4a · How it's going", () => {
  it("counts history rungs: sent, ever asked for more, ever an offer", () => {
    const qs = [
      q("a", QueryStatus.QUERIED), q("b", QueryStatus.PARTIAL_SENT), q("c", QueryStatus.FULL_REQUESTED), q("d", QueryStatus.REJECTED),
      { ...q("e", QueryStatus.REJECTED), fullRequestedDate: "2026-09-20" } as unknown as Query,
    ];
    const g = howItsGoing(qs, [], [], NOW);
    expect(g.sent).toBe(5);
    expect(g.offers).toBe(0);
    expect(g.asked).toBeGreaterThanOrEqual(2);
    expect(goingHeading({ sent: 23, asked: 2, full: 1, offers: 0, closedNoRequest: 3 })).toBe("2 of 23 agents asked to read more.");
    expect(goingSub({ sent: 23, asked: 2, full: 1, offers: 0, closedNoRequest: 3 })).toBe("One full and one partial. 3 queries closed without a request.");
    expect(goingSub({ sent: 6, asked: 1, full: 0, offers: 0, closedNoRequest: 0 })).toBe("One partial. Nothing closed yet.");
    expect(goingSub({ sent: 52, asked: 22, full: 15, offers: 1, closedNoRequest: 11 })).toBe("15 fulls and 7 partials. 11 queries closed without a request.");
  });
});

describe("DB3-2 · Next up never contradicts itself for one agent", () => {
  const item = (key: string, group: ListItem["group"], qid: string) => ({ key, group, action: { kind: "drawer", request: { mode: "x", queryId: qid } } } as unknown as ListItem);
  it("an agent who asked for materials is never also a nudge or a close", () => {
    const items = [item("r1", "req", "q1"), item("n1", "nudge", "q2"), item("n2", "nudge", "q3"), item("c1", "quiet", "q4")];
    const plan = { groups: [{ key: "req", label: "", items: [items[0]] }, { key: "nudge", label: "", items: [items[1], items[2]] }, { key: "quiet", label: "", items: [items[3]] }], items, thenLabel: "Then", all: { label: "All", tab: "todo" } } as unknown as ListPlan;
    const queries = [{ id: "q1", agentId: "A" }, { id: "q2", agentId: "A" }, { id: "q3", agentId: "B" }, { id: "q4", agentId: "A" }];
    const out = withoutContradictions(plan, queries);
    expect(out.items.map((i) => i.key)).toEqual(["r1", "n2"]);
    expect(out.groups.map((g) => g.key)).toEqual(["req", "nudge"]);
    expect(withoutContradictions(plan, [{ id: "q1", agentId: "Z" }, ...queries.slice(1)])).toBe(plan);
  });
});
