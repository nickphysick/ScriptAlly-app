/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query Centre v172 — lib/smart172: the List's groups and their Next date sort (query list default v1), the date fields'
 * either-side rule, and the remembered panel made safe.
 * The rendered half (the same keys in the same order on both views) is tests/e2e/qc172.measure.ts L4.
 */
import { describe, expect, it } from "vitest";
import { QueryStatus } from "../types";
import { row154 } from "../components/queries/centre/qc154.fixture";
import { EMPTY172, REPLY172, SENDBY172, group172, listWhy172, pass172, sanitiseSmart172, sortNext172, undated172, type Ctx172 } from "./smart172";
import type { QcRow } from "./qcSummary";

const DAY = 86_400_000;
const NOW = new Date("2026-11-27T12:00:00Z").getTime();
const at = (id: string, status: QueryStatus, court: string, extra: Record<string, unknown> = {}): QcRow =>
  ({ ...row154(status, court, { stageStartMs: NOW - 5 * DAY, furthest: "queried", ...extra }), id } as QcRow);
const ctx: Ctx172 = { nowMs: NOW, pkg: () => "Nothing recorded", stars: () => 0, country: () => "" };

describe("query list default v1 · the List's groups and its Next date sort", () => {
  const rows = [
    at("closed-old", QueryStatus.REJECTED, "closed", { stageStartMs: NOW - 40 * DAY }),
    at("w2", QueryStatus.QUERIED, "agent", { expectedMs: NOW + 20 * DAY }),
    at("ask", QueryStatus.FULL_REQUESTED, "you", { expectedMs: NOW + 6 * DAY }),
    at("ask0", QueryStatus.FULL_REQUESTED, "you", { expectedMs: null }),
    at("nd-new", QueryStatus.QUERIED, "agent", { expectedMs: null, sentMs: NOW - 5 * DAY }),
    at("late", QueryStatus.PARTIAL_REQUESTED, "you", { expectedMs: NOW - 2 * DAY }),
    at("nd-old", QueryStatus.QUERIED, "agent", { expectedMs: null, sentMs: NOW - 9 * DAY }),
    at("offer", QueryStatus.OFFER, "offer", { expectedMs: null }),
    at("n2", QueryStatus.QUERIED, "agent", { expectedMs: NOW - 15 * DAY }), at("n1", QueryStatus.QUERIED, "agent", { expectedMs: NOW - 20 * DAY }),
    at("c1", QueryStatus.QUERIED, "agent", { expectedMs: NOW - 60 * DAY }),
    at("w1", QueryStatus.QUERIED, "agent", { expectedMs: NOW + 2 * DAY }),
    at("closed-new", QueryStatus.REJECTED, "closed", { stageStartMs: NOW - 4 * DAY }),
  ];
  const ids = (desc = false) => group172(sortNext172(rows, NOW, desc), NOW).map((g) => [g.key, g.rows.map((r) => r.id).join(" ")]);
  it("the order: Needs action's five, No action needed, Closed; earliest (or most passed) first inside each", () => {
    expect(ids()).toEqual([["offer", "offer"], ["req", "late ask ask0"], ["nodate", "nd-old nd-new"], ["nudge", "n1 n2"], ["close", "c1"], ["window", "w1 w2"], ["closed", "closed-new closed-old"]]);
  });
  it("turned round: the dated and the closed turn, the undated stay last and oldest first", () => {
    expect(ids(true)).toEqual([["offer", "offer"], ["req", "ask late ask0"], ["nodate", "nd-old nd-new"], ["nudge", "n2 n1"], ["close", "c1"], ["window", "w2 w1"], ["closed", "closed-old closed-new"]]);
  });
  it("the labels; ties keep the order they came in; an empty group is not drawn", () => {
    expect(group172(rows, NOW).map((g) => g.label)).toEqual(["Offer to answer", "Materials requested", "Reply date needed", "Nudge due", "Consider closing", "No action needed", "Closed"]);
    expect(group172([rows[2], rows[5]], NOW)[0].rows.map((r) => r.id)).toEqual(["ask", "late"]);
    expect(group172([rows[1]], NOW).map((g) => g.key)).toEqual(["window"]);
    expect(group172([], NOW)).toEqual([]);
  });
  it("the reason lines; Consider closing says the setting", () => {
    expect(listWhy172("close", 6)).toBe("gone quiet for 6 weeks or more");
    expect(listWhy172("closed", 4)).toBe("");
  });
});

describe("v172 · the two date fields", () => {
  const agentLate = at("al", QueryStatus.QUERIED, "agent", { expectedMs: NOW - 3 * DAY, stageStartMs: NOW - 60 * DAY });
  const youLate = at("yl", QueryStatus.PARTIAL_REQUESTED, "you", { expectedMs: NOW - 3 * DAY });
  const overdue = { lo: -56, hi: 0, nd: false };
  it("the reply date keeps to the agent's side, the send-by date to yours", () => {
    expect(pass172(youLate, { ...EMPTY172, date: overdue }, ctx)).toBe(false);
    expect(pass172(youLate, { ...EMPTY172, sendby: { lo: SENDBY172.min, hi: 0, nd: false } }, ctx)).toBe(true);
  });
  it("both set: a query passes on either", () => {
    const both = { ...EMPTY172, date: { lo: REPLY172.min, hi: 0, nd: false }, sendby: { lo: SENDBY172.min, hi: 0, nd: false } };
    expect(pass172(youLate, both, ctx)).toBe(true);
    expect(pass172(agentLate, both, ctx)).toBe(true);
    expect(pass172(agentLate, { ...EMPTY172, sendby: both.sendby }, ctx)).toBe(false);
  });
});

describe("v172 · the reply date's Not dated is Birds-eye's Waiting, no reply date (in the list's Action needed from v172.5)", () => {
  const waiting = at("w", QueryStatus.QUERIED, "agent", { expectedMs: null, stageStartMs: NOW - 5 * DAY });
  const chase = at("c", QueryStatus.QUERIED, "agent", { expectedMs: null, stageStartMs: NOW - 120 * DAY });
  it("an undated query simply waiting counts; one gone quiet (Needs chasing) does not", () => {
    expect(group172([waiting], NOW)[0].key).toBe("nodate");
    expect(undated172(waiting, NOW, "agent")).toBe(true);
    expect(group172([chase], NOW)[0].key).toBe("close");
    expect(undated172(chase, NOW, "agent")).toBe(false);
  });
  it("with the reply date set and Not dated ticked, the waiting one passes and the chase does not", () => {
    const s = { ...EMPTY172, date: { lo: REPLY172.min, hi: 0, nd: true } };
    expect(pass172(waiting, s, ctx)).toBe(true);
    expect(pass172(chase, s, ctx)).toBe(false);
  });
});

describe("v172 · sanitiseSmart172: the remembered panel made safe", () => {
  it("nothing stored is the untouched panel", () => {
    expect(sanitiseSmart172(undefined)).toEqual(EMPTY172);
    expect(sanitiseSmart172("x")).toEqual(EMPTY172);
  });
  it("a good value comes back whole; a bad field falls back on its own", () => {
    const good = { ...EMPTY172, hide: ["window", "close"], stage: [0, 2], pkgs: ["Spring round"], fit: 3, mats: "no", date: { lo: -28, hi: 14, nd: false } };
    expect(sanitiseSmart172(JSON.parse(JSON.stringify(good)))).toEqual(good);
    const bad = sanitiseSmart172({ ...good, hide: ["boss", "close"], stage: [0, 9, "1"], fit: 7, date: { lo: 40, hi: 10, nd: true } });
    expect(bad).toEqual({ ...good, hide: ["close"], stage: [0], fit: 0, date: EMPTY172.date });
  });
});
