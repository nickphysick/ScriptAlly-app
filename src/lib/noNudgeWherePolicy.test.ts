/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2.1, Phase 2 — WHERE NO REPLY MEANS NO, NO NUDGE IS OFFERED. When the one rule (lib/taskPrecedence
 * `policyCloses`) makes a query's close, the secondary nudge actions go: With you's "Log a nudge" (`nextButtons`), the
 * query card's and the phone sheet's "Nudge" / "Nudge again" link (`footer1522`), and the phone To-do's "Nudge them once
 * more" tile (wsFlows `quietFlow`). "Give it longer" / "Keep waiting" and "They replied" stay. A close for any other
 * reason (an ignored nudge, 8 weeks quiet) keeps its nudge, as before.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { QueryStatus, type Agent, type Query } from "../types";
import { nextButtons, taskPolicyCloses } from "./nextUp";
import { footer1522, type FootCtx } from "./qcFoot1522";
import type { ListItem } from "./dashList";

const NOW = new Date(2026, 10, 29, 15).getTime();
const item = (queryId: string): ListItem => ({ key: `k-${queryId}`, action: { kind: "drawer", request: { mode: "close", queryId } } } as unknown as ListItem);
const ctx = {
  queries: [
    { id: "q-no", agentId: "a-no", status: QueryStatus.QUERIED },
    /* To-do nudge or close v1 (Nick, 2 Dec): at a stage with pages they asked for, the policy no longer closes */
    { id: "q-pages", agentId: "a-no", status: QueryStatus.PARTIAL_SENT },
    { id: "q-over", agentId: "a-all", status: QueryStatus.QUERIED, nrmnOverride: true },
    { id: "q-all", agentId: "a-all", status: QueryStatus.QUERIED },
    { id: "q-back", agentId: "a-no", status: QueryStatus.QUERIED, nrmnOverride: false },
  ] as unknown as Query[],
  agents: [{ id: "a-no", noResponseMeansNo: true }, { id: "a-all", noResponseMeansNo: false }] as unknown as Agent[],
};
const foot = (o: Partial<FootCtx>) => footer1522({ state: "quiet", status: QueryStatus.QUERIED, first: "Ana", fullName: "Ana Duarte", nowMs: NOW, phase: null,
  dueMs: null, replyMs: NOW - 14 * 86_400_000, nudgeMs: null, quietWeeks: 4, closeLeads: true, toTell: 0, askedFor: null, closedMs: null, closedHow: null, ...o });

describe("v2.1 — no nudge offered where no reply means no", () => {
  it("the task's policy, through the one rule: the query's override first, at query stage only", () => {
    expect(["q-no", "q-over", "q-all", "q-back", "q-pages"].map((id) => taskPolicyCloses(item(id), ctx))).toEqual([true, true, false, false, false]);
  });
  it("With you: Close it alone where the policy closes; Close it + Log a nudge otherwise", () => {
    expect(nextButtons(item("q-no"), "quiet", true).map((b) => b.label)).toEqual(["Close it"]);
    expect(nextButtons(item("q-all"), "quiet", false).map((b) => b.label)).toEqual(["Close it", "Log a nudge"]);
    expect(nextButtons(item("q-all"), "quiet").map((b) => b.label)).toEqual(["Close it", "Log a nudge"]);
  });
  it("the query card and the phone sheet: no Nudge link beside Close it; '{first} replied' stays", () => {
    const f = foot({ policyClose: true });
    expect([f.button?.label, f.link, f.replied?.label]).toEqual(["Close it", null, "Ana replied"]);
    const fNudged = foot({ policyClose: true, nudgeMs: NOW - 40 * 86_400_000 });
    expect([fNudged.button?.label, fNudged.link]).toEqual(["Close it", null]);
    /* any other close keeps its nudge */
    expect(foot({}).link?.label).toBe("Nudge");
    expect(foot({ nudgeMs: NOW - 40 * 86_400_000 }).link?.label).toBe("Nudge again");
  });
  it("the phone To-do: the nudge tile is dropped where the policy closes; Keep waiting, They did reply, Close it stay", () => {
    const src = readFileSync(new URL("../components/todo/ws/wsFlows.tsx", import.meta.url), "utf8");
    expect(src).toContain('const ACTS = ctx.policyClose ? ACTS0.filter((o) => o.k !== "nudge") : ACTS0;');
    for (const k of ['k: "wait"', 'k: "replied"', 'k: "close"']) expect(src).toContain(k);
    expect(readFileSync(new URL("../components/todo/ws/useWsCore.ts", import.meta.url), "utf8"))
      .toContain('policyClose: sel.kind === "quiet" && !!sel.query && policyCloses(sel.query.status, facts.nrmn),');
  });
  it("the desktop To-do close desk never offered a nudge: Close it, Give it longer, … replied", () => {
    const src = readFileSync(new URL("../components/todo/ws/WsCloseDesk.tsx", import.meta.url), "utf8");
    const opts = src.slice(src.indexOf("opts={["), src.indexOf("]} />", src.indexOf("opts={[")));
    expect(opts).toContain('k: "close", title: "Close it"');
    expect(opts).toContain('k: "wait", title: "Give it longer"');
    expect(opts).not.toMatch(/nudge/i);
  });
});
