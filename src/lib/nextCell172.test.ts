/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query list default v1 — the one classifier's boundaries (lib/smart172 `stand172` over the stamped row, as the desktop
 * page stamps it) and the Next cell worded from it.
 */
import { describe, expect, it } from "vitest";
import { QueryStatus } from "../types";
import type { QcRow } from "./qcSummary";
import { stampRows, type Stamped } from "./queryState";
import { firstDue172, nextMs172, stand172 } from "./smart172";
import { nextCell172, span172 } from "./nextCell172";

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 29, 12).getTime();
const iso = (ms: number) => new Date(ms).toISOString();
type X = { weeks?: number; nrmn?: boolean; q?: Record<string, unknown> } & Record<string, unknown>;
const mk = (status: QueryStatus, court: string, x: X = {}): QcRow => {
  const { weeks = 4, nrmn = false, q = {}, ...rest } = x;
  const start = (rest.stageStartMs as number) ?? NOW - 60 * DAY;
  const base = { id: "q", agentName: "Harriet Vance", status, court, withYou: court === "you", expectedMs: null, stageStartMs: start, sentMs: NOW - 200 * DAY,
    history: { spans: [{ status: QueryStatus.QUERIED, startMs: NOW - 200 * DAY, endMs: start, current: false }, { status, startMs: start, endMs: null, current: true }], currentStartMs: start, dated: true },
    ...rest, query: { id: "q", agentId: "a", ...q } };
  return stampRows([base as never], [{ id: "a", noResponseMeansNo: nrmn }], { quietWeeks: weeks, nowMs: NOW, reminders: false })[0] as unknown as QcRow;
};
const waiting = (over: number, x: X = {}) => mk(QueryStatus.QUERIED, "agent", { expectedMs: NOW - over * DAY, ...x });
const st = (r: QcRow) => stand172(r, NOW);
const cell = (r: QcRow) => { const c = nextCell172(r, NOW); return `${c.value} / ${c.line ?? "-"}${c.you ? " *" : ""}`; };

describe("the panel's boundaries", () => {
  it("a day ahead, today and 13 days over wait; 14 days over is a nudge", () => {
    expect([-1, 0, 13, 14].map((n) => st(waiting(n)))).toEqual(["window", "window", "window", "nudge"]);
  });
  it("the Gone quiet setting's edge: the last day is a nudge, the day after is worth closing — 4 weeks and 6", () => {
    expect([28, 29].map((n) => st(waiting(n)))).toEqual(["nudge", "close"]);
    expect([29, 41, 42, 43].map((n) => st(waiting(n, { weeks: 6 })))).toEqual(["nudge", "nudge", "nudge", "close"]);
  });
  it("no reply date: 84 days in the stage needs a date, 85 is worth closing", () => {
    expect([0, 84, 85].map((n) => st(mk(QueryStatus.QUERIED, "agent", { stageStartMs: NOW - n * DAY })))).toEqual(["nodate", "nodate", "close"]);
  });
  it("a logged nudge restarts the clock, at the setting's own edge", () => {
    const nudged = (n: number, weeks = 4) => st(waiting(50, { weeks, q: { lastNudgeSentDate: iso(NOW - n * DAY), dateSent: iso(NOW - 200 * DAY) } }));
    expect([nudged(1), nudged(28), nudged(29), nudged(29, 6)]).toEqual(["window", "window", "close", "window"]);
  });
  it("a reminder is never a pile: it stays in its window and reads as the timing line", () => {
    const r = waiting(-20, { q: { nudgeDate: "2026-11-26" } });
    expect([st(r), cell(r)]).toEqual(["window", "Expect reply by 19 Dec / your reminder, 26 Nov"]);
  });
  it("no reply means no: worth closing from 14 days, and no nudge is offered", () => {
    expect([13, 14].map((n) => st(waiting(n, { nrmn: true })))).toEqual(["window", "close"]);
    expect(cell(waiting(14, { nrmn: true }))).toBe("Consider closing / 2 wks over · close it *");
  });
  it("an offer is an offer, whatever was asked for before it and however late", () => {
    const r = mk(QueryStatus.OFFER, "offer", { expectedMs: NOW - 10 * DAY, stageStartMs: NOW - 3 * DAY });
    expect(st(r)).toBe("offer");
    expect(nextMs172(r, NOW)).toBe(NOW - 3 * DAY);
  });
  it("yours to send however late, dated or not; closed is closed", () => {
    expect([NOW - 90 * DAY, NOW, null].map((e) => st(mk(QueryStatus.FULL_REQUESTED, "you", { expectedMs: e })))).toEqual(["req", "req", "req"]);
    expect([QueryStatus.REJECTED, QueryStatus.NO_RESPONSE, QueryStatus.WITHDRAWN].map((s) => st(mk(s, "closed")))).toEqual(["closed", "closed", "closed"]);
  });
  it("an unstamped row reads the same rule on the default 4 weeks", () => {
    const bare = (over: number) => { const r = { ...waiting(over) } as QcRow & Stamped; delete r.qs; delete r.replyMs; return st(r); };
    expect([13, 14, 28, 29].map(bare)).toEqual(["window", "nudge", "nudge", "close"]);
  });
});

describe("the Next cell never contradicts its pile", () => {
  it.each([
    ["offer", mk(QueryStatus.OFFER, "offer", { stageStartMs: NOW - 3 * DAY }), "Answer the offer / received 26 Nov *"],
    ["offer, no history", mk(QueryStatus.OFFER, "offer", { expectedMs: NOW + 9 * DAY, history: { spans: [], dated: false, currentStartMs: null } }), "Answer by 8 Dec / - *"],
    ["send by", mk(QueryStatus.PARTIAL_REQUESTED, "you", { expectedMs: NOW + 1 * DAY }), "Send by 30 Nov / in 1 day *"],
    ["send by, over", mk(QueryStatus.PARTIAL_REQUESTED, "you", { expectedMs: NOW - 1 * DAY }), "Send by 28 Nov / 1 day over *"],
    ["send, no date", mk(QueryStatus.FULL_REQUESTED, "you", { stageStartMs: NOW - 3 * DAY }), "Send your full / asked 3 days ago *"],
    ["no date", mk(QueryStatus.QUERIED, "agent", { stageStartMs: NOW - 5 * DAY, sentMs: NOW - 5 * DAY }), "Add a reply date / sent 24 Nov *"],
    ["nudge", waiting(20), "Nudge / 3 wks over *"],
    ["close", waiting(64), "Consider closing / 9 wks over · nudge or close *"],
    ["window", waiting(-20), "Expect reply by 19 Dec / -"],
    ["grace", waiting(3), "Reply was due 26 Nov / 3 days over"],
    ["closed", mk(QueryStatus.REJECTED, "closed", { stageStartMs: NOW - 5 * DAY }), "Closed / 24 Nov"],
  ] as const)("%s", (_n, r, want) => expect(cell(r)).toBe(want));
  it("durations are Birds-eye's", () => expect([0, 1, 13, 14, 20, 64].map(span172)).toEqual(["0 days", "1 day", "13 days", "2 wks", "3 wks", "9 wks"]));
  it("the first date due; none when nothing open has one", () => {
    const a = waiting(-20), b = waiting(-5);
    expect(firstDue172([a, b, mk(QueryStatus.REJECTED, "closed")], NOW)).toBe(b);
    expect(firstDue172([mk(QueryStatus.REJECTED, "closed")], NOW)).toBeNull();
  });
});
