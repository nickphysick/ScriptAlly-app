/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do nudge or close v1 · Phase 5 — HOUSEKEEPING'S "I DON'T KNOW", PER GAP ONLY. An agent's one gap settled as not known
 * leaves every count and shows "Not known" on the card, while the agent's other gaps stay; one query's "what you sent" is
 * its own record and a new gap is never hidden; the Done tab's Set aside list has no weekly cut-off and does not list a
 * task that came back on its own.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { Agent, Query, TaskFlag } from "../types";
import { contactPrefsOf, settledPath, unsettledPath } from "./contactPrefs";
import { agentGaps } from "./contactHousekeeping";
import { agentTaskNeeds, groupHousekeeping, taskSurvivesMute, visibleAgentNeeds } from "./todoHousekeeping";
import { bulkToPerQuery, materialsSetAside } from "./queryMaterialsGap";
import { setAsideItems } from "./taskSettings";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
/* an agent with three gaps: a stub reply time, nothing they ask for, no wishlist */
const ag = { id: "a1", name: "Ana Duarte", agency: "Hale", responseTimeWeeks: 0, materialsWanted: [], mswlNotes: "", genres: ["Literary"] } as unknown as Agent;

describe("one gap settled, never the agent's others", () => {
  it("settledPath and unsettledPath touch one '{agentId}:{gap}' key", () => {
    const p = contactPrefsOf(null, new Date(2026, 11, 2));
    expect(settledPath(p, "a1", "materials")).toEqual({ "todoPrefs.contacts.settled": ["a1:materials"] });
    expect(unsettledPath({ ...p, settled: ["a1:materials", "a1:reply"] }, "a1", "materials")).toEqual({ "todoPrefs.contacts.settled": ["a1:reply"] });
  });
  it("the To-do's needs drop only the settled one", () => {
    expect(agentTaskNeeds(ag, [], [])).toEqual(["responseTime", "materials", "mswl"]);
    expect(agentTaskNeeds(ag, [], ["a1:materials"])).toEqual(["responseTime", "mswl"]);
    expect(visibleAgentNeeds(ag, [], ["a1:wishlist", "a1:reply"])).toEqual(["materials"]);
    expect(taskSurvivesMute("data_quality_poor", ag, [], [], ["a1:reply", "a1:materials", "a1:wishlist"])).toBe(false);
    expect(taskSurvivesMute("data_quality_poor", ag, [], [], ["a1:reply", "a1:materials"])).toBe(true);
  });
  it("the groups (every count): the agent leaves the settled gap's group only", () => {
    const card = { key: "k", taskType: "data_quality_poor", relatedRecordId: "a1" } as never;
    const rules = (s: string[]) => groupHousekeeping([card], [ag], [], [], s).map((g) => g.rule);
    expect(rules([])).toEqual(["dq_responseTime", "dq_materials", "dq_mswl"]);
    expect(rules(["a1:materials"])).toEqual(["dq_responseTime", "dq_mswl"]);
  });
  it("the Contact list's and the card's gaps: materials and the wishlist settle too", () => {
    expect(agentGaps(ag, { hasReopenTask: false }, [])).toEqual(expect.arrayContaining(["materials", "wishlist"]));
    const g = agentGaps(ag, { hasReopenTask: false }, ["a1:materials", "a1:wishlist"]);
    expect(g).not.toContain("materials");
    expect(g).not.toContain("wishlist");
  });
  it("every count reads it: the engine and each board input pass the settled list", () => {
    const db = src("./db.tsx");
    expect(db).toContain("agentTaskNeeds(a, queries, hkSettled)");
    expect(db).toContain("taskSurvivesMute(t.taskType, ag, mutedRules, queries, hkSettled)");
    for (const p of ["./todoColumns.ts", "./shellSidebar.ts"]) expect(src(p)).toContain("input.mutedTaskRules, input.queries, input.hkSettled)");
    for (const p of ["../components/todo/ws/useWsCore.ts", "../components/shell/ShellSidebar.tsx", "../components/dashboard/v58/Dash58.tsx", "../components/Queries.tsx", "../components/shell/TopNavPanelData.tsx"])
      expect(src(p), p).toContain("hkSettled: contactPrefsOf(currentUser, new Date()).settled");
  });
  it("the agent's card shows a settled gap as 'Not known', opening its field", () => {
    expect(src("../components/agents/card/HostAgentCard.tsx")).toMatch(/const notKnown = agentGaps\(agent, \{ hasReopenTask \}, \[\]\)\.filter/);
    expect(src("../components/agents/contact/AgentCard262.tsx")).toContain("{FINISH_WORDS[k]}: Not known</button>");
  });
});

describe("what you sent: one query at a time, and a new gap never hidden", () => {
  const flags = [
    { taskType: "materials_unrecorded", queryId: "q1", skippedAt: "2026-11-01T00:00:00Z" },
    { taskType: "materials_unrecorded", queryId: "q2", skippedAt: "2026-11-01T00:00:00Z", resolvedAt: "2026-11-02T00:00:00Z" },
    { taskType: "materials_unrecorded_bulk", queryId: "materials-unrecorded-all", skippedAt: "2026-11-01T00:00:00Z" },
  ];
  it("only a query's own holding flag sets it aside; the bulk flag sets aside nothing", () => {
    expect([...materialsSetAside(flags, () => true)]).toEqual(["q1"]);
    expect([...materialsSetAside(flags, () => false)]).toEqual([]);
  });
  it("an old bulk dismissal becomes per-query records for the gaps sent before it — never a later one", () => {
    const sent: Record<string, number> = { q1: Date.parse("2026-10-01"), q3: Date.parse("2026-10-20"), q9: Date.parse("2026-11-20") };
    const r = bulkToPerQuery({ skippedAt: "2026-11-01T00:00:00Z" }, [{ queryId: "q1" }, { queryId: "q3" }, { queryId: "q9" }], (id) => sent[id] ?? null);
    expect(r.map((x) => x.queryId)).toEqual(["q1", "q3"]);
    expect(bulkToPerQuery({ snoozedUntil: "2026-12-20T00:00:00Z" }, [{ queryId: "q9" }], () => null)).toEqual([{ queryId: "q9", patch: { snoozedUntil: "2026-12-20T00:00:00Z" } }]);
  });
  it("the engine ignores the bulk card's own flag and drops the set-aside queries; the desk's list is the same", () => {
    const db = src("./db.tsx");
    expect(db.match(/t\.taskType !== "offer_received" && t\.taskType !== "materials_unrecorded_bulk"/g)?.length).toBe(2);
    expect(db).toMatch(/\}\)\.filter\(\(g\) => !matAside\.has\(g\.queryId\)\);/);
    expect(src("../components/todo/ws/useWsCore.ts")).toContain(".filter((g) => !aside.has(g.queryId));");
  });
});

describe("the Done tab's Set aside list", () => {
  const NOW = Date.parse("2026-12-02T12:00:00Z");
  const f = (id: string, at: string) => ({ id, userId: "u", taskType: "nudge_overdue", queryId: id, snoozeCount: 0, skippedAt: at }) as TaskFlag;
  const agents = [{ id: "a", name: "Ana Duarte" }] as Agent[];
  const queries = [{ id: "old", agentId: "a" }, { id: "back", agentId: "a" }] as Query[];
  it("no weekly cut-off: one set aside in August is listed", () => {
    expect(setAsideItems(null, [f("old", "2026-08-01T00:00:00Z")], agents, queries, NOW, []).map((i) => i.id)).toEqual(["flag-old"]);
  });
  it("one that came back on its own (something newer on its query) is not listed — when the activities are passed", () => {
    const acts = [{ queryId: "back", date: "2026-11-20T00:00:00Z" }];
    expect(setAsideItems(null, [f("back", "2026-11-01T00:00:00Z")], agents, queries, NOW, acts)).toEqual([]);
  });
  it("the page passes the activities, lists them with no cut-off, and the week's rows are only what was cleared", () => {
    const core = src("../components/todo/ws/useWsCore.ts");
    expect(core).toContain("setAsideItems(currentUser, taskFlags, agents, queries, now, activities)");
    expect(core).toContain("const doneRows = doneTabRows(done, [], asideTitle, now);");
    expect(core).toContain('const setAsideRows = dismissed.filter((a) => a.kind === "dismiss");');
    const page = src("../components/todo/ws/TodoWorkspace.tsx");
    expect(page).toContain('<div data-tws="set-aside">');
    expect(page).toContain('<button type="button" className="tws-bb" onClick={() => void bringBack(a)}>Bring back</button>');
  });
  it("housekeeping's Dismiss is I don't know, written per gap", () => {
    const page = src("../components/todo/ws/TodoWorkspace.tsx");
    expect(page).toContain('data-tws="unknown" title="I don’t know (D)" onClick={() => void doUnknown(t)}');
    const core = src("../components/todo/ws/useWsCore.ts");
    expect(core).toContain("await updateUserPaths(settledPath(prefs, g.agentId, g.gap));");
    expect(core).toContain('const key = { taskType: "materials_unrecorded", queryId: g.queryId };');
  });
});
