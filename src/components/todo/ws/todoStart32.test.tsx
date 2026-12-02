/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3.2 (Nick's rulings, 2 Dec) — the pure locks: one count, the order it gives, the line's pills,
 * and a node for every computed date on a desk's timeline. The page's own measurements are tests/e2e/todoStart32.measure.ts.
 */
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { QueryStatus, type Query, type Agent } from "../../../types";
import { byWaited, wsSections, type WsTask } from "../../../lib/todoWs";
import { cappedLine, groupOldest } from "../../../lib/todoStart3";
import { deskCount, offerCameMs, startFigure, type DeskDayFacts } from "./wsStartDays";
import { DeskTimeline, nodeStage, type TlShape } from "./WsDeskParts";
import { STAGE_COLOURS } from "../../../lib/stageColours";

vi.mock("../../../lib/firebase", () => ({ db: {}, auth: {}, OperationType: { GET: "GET", WRITE: "WRITE", DELETE: "DELETE" }, handleFirestoreError: () => {} }));
vi.mock("firebase/firestore", () => ({
  collection: () => ({}), onSnapshot: () => () => {}, orderBy: () => ({}), query: () => ({}), doc: () => ({}), setDoc: async () => undefined,
  deleteField: () => ({}), getDocs: async () => ({ docs: [] }), where: () => ({}), deleteDoc: async () => undefined, writeBatch: () => ({ set() {}, update() {}, delete() {}, commit: async () => undefined }),
}));

const TODAY = new Date(2026, 11, 2), NOW = TODAY.getTime() + 9 * 3600e3;
const F: DeskDayFacts = { today: TODAY, nowMs: NOW, logOf: () => [], quietFacts: () => ({ nudgedOn: null, nrmn: false, windowWeeks: null }) };
const T = (key: string, extra: Partial<WsTask>) => ({ key, group: "nudge", kind: "nudge", title: key, first: key, agentName: key, agency: "", item: { card: {} }, ...extra } as unknown as WsTask);

describe("one count: a nudge never loses its count", () => {
  const q = (o: Partial<Query>) => ({ id: "q", status: QueryStatus.QUERIED, dateSent: "2026-10-01", ...o } as Query);
  it("with no reply time stored, the days since what it chases was sent: \"{n} days since you sent it\"", () => {
    const t = T("Ann", { query: q({}), agent: { id: "a", name: "Ann" } as Agent });
    expect(deskCount(t, F)).toEqual({ days: 62, words: "since you sent it" });
    expect(startFigure(t, deskCount(t, F), NOW)).toMatchObject({ n: "62", words: "days since you sent it" });
  });
  it("past its expected date, the days past it", () => {
    const t = T("Bo", { query: q({}), agent: { id: "b", name: "Bo", responseTimeWeeks: 4 } as Agent });
    const c = deskCount(t, F);
    expect(c?.words).toBe("past expected");
    expect(c?.days).toBe(62 - 28);
  });
});

describe("one count: an offer with no offer date is counted from when its status moved, never from today", () => {
  it("102 days since it came in, on the desk's timeline and the count alike", () => {
    const q = { id: "o", status: QueryStatus.OFFER, dateSent: "2026-06-01", lastStatusChange: new Date(2026, 7, 22).toISOString() } as Query;
    const t = T("Tom", { group: "wait", kind: "offer", query: q });
    expect(offerCameMs({ q, log: [], nowMs: NOW })).toBe(new Date(2026, 7, 22).getTime());
    expect(deskCount(t, F)).toEqual({ days: 102, words: "since it came in" });
  });
});

describe("the order follows the count: longest-waited first in each group", () => {
  const D = (m: Record<string, number | null>) => (t: WsTask) => m[t.key] ?? null;
  it("by the count, a task with none last, ties in byDue's order", () => {
    const days = D({ a: 4, b: 145, c: null, d: 30 });
    const s = wsSections([T("a", { group: "wait", kind: "send", dueDays: -200 }), T("b", { group: "wait", kind: "send" }), T("c", { group: "wait", kind: "send" }), T("d", { group: "wait", kind: "send" })], "category", days);
    expect(s.find((x) => x.id === "wait")?.tasks.map((t) => t.key)).toEqual(["b", "d", "a", "c"]);
    expect(groupOldest("wait", s.find((x) => x.id === "wait")!.tasks, days)?.who).toBe("b");
    expect([...s[0].tasks].sort(byWaited(days))).toEqual(s[0].tasks);
  });
});

describe("the waiting line: every task past 120 days is pinned past its end", () => {
  const P = (key: string, days: number) => ({ task: T(key, {}), days, group: "nudge" as const });
  it("two pills, then \"and {n} more\"", () => {
    const r = cappedLine([P("a", 3), P("b", 121), P("c", 799), P("d", 300), P("e", 200)]);
    expect(r.pills.map((p) => p.task.key)).toEqual(["c", "d"]);
    expect(r.more).toBe(2);
    expect(r.on.map((p) => p.task.key)).toEqual(["a"]);
  });
  it("the heading", () => {
    expect(readFileSync("src/components/todo/ws/WsStart.tsx", "utf8")).toContain(">How long each has waited</h5>");
  });
});

describe("a computed date on a desk's timeline is a node in the stage colour", () => {
  const shape: TlShape = {
    title: "t",
    points: [
      { key: "queried", x: 0, glyph: { k: "status", status: QueryStatus.PARTIAL_SENT } },
      { key: "up", x: 30, glyph: { k: "ring" }, label: "12 weeks up" },
      { key: "reply", x: 96, glyph: { k: "ring" }, label: "Reply expected" },
    ],
    segs: [{ key: "a", from: 0, to: 30, kind: "solid", stage: "queried" }, { key: "b", from: 30, to: 60, kind: "hatch", stage: "partial" }, { key: "c", from: 60, to: 96, kind: "dash" }],
  };
  it("its stage is the stretch leading to it; a dashed stretch reads the one before", () => {
    expect(nodeStage(30, shape.segs)).toBe("queried");
    expect(nodeStage(96, shape.segs)).toBe("partial");
  });
  it("every ring is drawn with its colour", () => {
    const h = renderToStaticMarkup(<DeskTimeline shape={shape} updKey="" />);
    const rings = h.match(/<span class="twn-p tjt-node"[^>]*>/g) ?? [];
    expect(rings).toHaveLength(2);
    expect(rings[0]).toContain(`--tjt-node:${STAGE_COLOURS.queried.edge}`);
    expect(rings[1]).toContain(`--tjt-node:${STAGE_COLOURS.partial.edge}`);
  });
  it("the node's ring reads that colour; no token it reads is undefined", () => {
    const css = readFileSync("src/components/todo/ws/todoJourneys.css", "utf8");
    expect(css).toMatch(/\.tws \.tjt \.tjt-node \{[^}]*box-shadow: inset 0 0 0 2px var\(--tjt-node/);
  });
});
void React;
