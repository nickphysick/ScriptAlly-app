/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do nudge or close v1 (design-refs/todo-nudge-close-v1/) — the desks' pure locks: the agent's policy on the timeline
 * at the reply date and nowhere else (Phase 2), the headlines by the policy as saved, and the other way out under the
 * headline (Phase 3). The page's own measurements are tests/e2e/todoNudgeClose.measure.ts.
 */
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { QueryStatus, type Agent, type Query } from "../../../types";
import type { WsTask } from "../../../lib/todoWs";
import { nudgeFacts } from "../../../lib/todoNudgeDesk";
import { WsCloseDesk, closeHead, type CloseAnswers } from "./WsCloseDesk";
import { WsNudgeDesk } from "./WsNudgeDesk";
import type { NudgeDesk } from "./wsFlows";

vi.mock("../../../lib/firebase", () => ({ db: {}, auth: {}, OperationType: { GET: "GET", WRITE: "WRITE", DELETE: "DELETE" }, handleFirestoreError: () => {} }));
vi.mock("firebase/firestore", () => ({
  collection: () => ({}), onSnapshot: () => () => {}, orderBy: () => ({}), query: () => ({}), doc: () => ({}), setDoc: async () => undefined,
  deleteField: () => ({}), getDocs: async () => ({ docs: [] }), where: () => ({}), deleteDoc: async () => undefined, writeBatch: () => ({ set() {}, update() {}, delete() {}, commit: async () => undefined }),
}));

const TODAY = new Date(2026, 11, 2);
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;|&#39;/g, "'");
const agent = (nrmn: boolean | undefined): Agent => ({ id: "a", name: "Aisha Kapoor", agency: "The Lantern Agency", responseTimeWeeks: 7, ...(nrmn === undefined ? {} : { noResponseMeansNo: nrmn }) } as unknown as Agent);
const query = (o: Partial<Query> = {}): Query => ({ id: "q", agentId: "a", status: QueryStatus.QUERIED, dateSent: "2026-08-25", ...o } as Query);
const task = (q: Query, a: Agent, kind: "quiet" | "nudge"): WsTask => ({ key: `k-${kind}`, group: "nudge", kind, title: "", first: "Aisha", agentName: a.name, agency: "The Lantern Agency", query: q, agent: a, item: { card: {} } } as unknown as WsTask);
const NONE: CloseAnswers = { act: null, weeks: 4, wkOk: false };

function closeDesk(nrmn: boolean | undefined, q = query(), ways?: { k: string; label: string; go: () => void }[]) {
  const a = agent(nrmn);
  const policy = typeof q.nrmnOverride === "boolean" ? q.nrmnOverride : nrmn ?? null;
  return renderToStaticMarkup(<WsCloseDesk t={task(q, a, "quiet")} q={q} a={NONE} set={() => {}} today={TODAY} maxWeeks={8} ways={ways}
    facts={{ nudgedOn: null, nrmn: policy === true, windowWeeks: 7, policy }} />);
}
function nudgeDesk(nrmn: boolean | undefined, q: Query, ways?: { k: string; label: string; go: () => void }[]) {
  const a = agent(nrmn);
  const nd: NudgeDesk = { facts: nudgeFacts(q, a, "Aisha"), sent: false, when: null, picked: null, then: TODAY, confirm: () => {}, pick: () => {} };
  return renderToStaticMarkup(<WsNudgeDesk t={task(q, a, "nudge")} nd={nd} today={TODAY} stage={null} otherOpen={false} setOtherOpen={() => {}} ways={ways} />);
}
const policyOf = (html: string) => /data-tj="policy"[^>]*>([^<]*)</.exec(html)?.[1] ?? null;
const ringNo = (html: string, key: string) => new RegExp(`data-tj-pt="${key}"[^>]*data-tj-no=""`).test(html);

describe("Phase 2 — the policy on the timeline, at the reply date", () => {
  it("gone quiet, no reply means no: the line in rust under the date, and its ring rust", () => {
    const h = closeDesk(true);
    expect(policyOf(h)).toBe("No reply means no");
    expect(h).toMatch(/data-tj="policy" data-no=""/);
    expect(ringNo(h, "up")).toBe(true);
    /* the paint itself: the node's own inline colour is rust (a stylesheet rule lost to the inline stage colour) */
    expect(h).toMatch(/data-tj-pt="up"[^>]*style="[^"]*--tjt-node:var\(--sp-rust\)/);
    expect(closeDesk(false)).not.toContain("--tjt-node:var(--sp-rust)");
  });
  it("gone quiet, they reply: 'They reply to every query' at query stage, the ring the stage's", () => {
    const h = closeDesk(false);
    expect(policyOf(h)).toBe("They reply to every query");
    expect(ringNo(h, "up")).toBe(false);
  });
  it("not saved: no line at all", () => {
    const h = closeDesk(undefined);
    expect(policyOf(h)).toBeNull();
    expect(h).not.toContain("data-tj-pol");
  });
  it("the query's own answer wins over the agent's", () => {
    expect(policyOf(closeDesk(true, query({ nrmnOverride: false })))).toBe("They reply to every query");
    expect(policyOf(closeDesk(false, query({ nrmnOverride: true })))).toBe("No reply means no");
  });
  it("a nudge on a full they asked for: 'They reply on pages they asked for' under the due date", () => {
    const q = query({ status: QueryStatus.FULL_SENT, dateSent: "2026-05-12", fullRequestedDate: "2026-05-12", fullSentDate: "2026-07-17" } as Partial<Query>);
    const h = nudgeDesk(false, q);
    expect(policyOf(h)).toBe("They reply on pages they asked for");
    expect(policyOf(nudgeDesk(true, q))).toBe("No reply means no");
    expect(ringNo(nudgeDesk(true, q), "due")).toBe(true);
    expect(policyOf(nudgeDesk(undefined, q))).toBeNull();
  });
  it("nowhere else: the policy is said once on the desk (the headline aside), never in the step", () => {
    const h = closeDesk(true);
    expect(text(h).split("No reply means no").length - 1).toBe(1);
    expect(text(h)).not.toContain("says no reply means no");
  });
});

describe("Phase 2 — the headlines, by the policy as saved", () => {
  it("gone quiet: no reply means no / overdue / not yet; the second line one sentence", () => {
    expect(text(closeDesk(true))).toContain("No reply from Aisha, and no reply means no.Close it, or give it longer.");
    expect(text(closeDesk(false))).toContain("Aisha’s reply is overdue.Close it, or give it longer.");
    expect(text(closeDesk(undefined))).toContain("No reply from Aisha yet.Close it, or give it longer.");
    expect(renderToStaticMarkup(<>{closeHead("Aisha", { policy: true }).head}</>)).toContain("<em>no reply means no</em>");
  });
  it("a nudge: overdue, and send it then log it", () => {
    expect(text(nudgeDesk(true, query()))).toContain("Aisha’s reply is overdue.Send a nudge, then log it below.");
  });
});

describe("Phase 3 — the other way out, under the headline", () => {
  const go = () => {};
  it("a nudge: Or: Close it · Give it longer", () => {
    const h = nudgeDesk(false, query(), [{ k: "close", label: "Close it", go }, { k: "longer", label: "Give it longer", go }]);
    expect(text(/<p class="tjd-alt"[\s\S]*?<\/p>/.exec(h)![0])).toBe("Or: Close it·Give it longer");
  });
  it("gone quiet: Or: Nudge Aisha instead", () => {
    const h = closeDesk(true, query(), [{ k: "nudge", label: "Nudge Aisha instead", go }]);
    expect(text(/<p class="tjd-alt"[\s\S]*?<\/p>/.exec(h)![0])).toBe("Or: Nudge Aisha instead");
  });
});

describe("Phase 3 — the nudge and gone-quiet desks have no Dismiss; Snooze stays (TodoWorkspace, read from source)", () => {
  const src = readFileSync(new URL("./TodoWorkspace.tsx", import.meta.url), "utf8");
  it("noDismiss is the nudge and the gone-quiet task, and it drops the footer's Dismiss and its D key", () => {
    expect(src).toContain('const noDismiss = (x: WsTask | null): boolean => !!x && (x.kind === "nudge" || x.kind === "quiet");');
    expect(src).toContain('noDismiss(t) ? null : <button ref={disRef} type="button" className="tws-sb" aria-label={own ? "Delete" : "Dismiss"}');
    expect(src).toMatch(/todoDismiss, e\) && sel && !held && !adding && !noDismiss\(sel\)/);
    expect(src).toMatch(/<button ref=\{snzRef\} type="button" className="tws-sb" aria-label="Snooze"/);
  });
  it("the switch is the desk's answers: the flow and the close desk are built as the other kind", () => {
    expect(src).toContain("core.makeFlow(reKind(view), reKind(deskT), A, setA");
    expect(src).toContain('const cAns: CloseAnswers | null = reKind(view)?.kind === "quiet"');
  });
});

describe("Phase 3 — the other way out survives compact (todoJourneys.css)", () => {
  it("compact hides the header's second line, never the Or: line", () => {
    const css = readFileSync(new URL("./todoJourneys.css", import.meta.url), "utf8");
    expect(css).toContain(".tws .twn2[data-compact] .twn2-ctx p.tjd-alt { display: block;");
  });
});
