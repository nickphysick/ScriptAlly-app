/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2.1, Phase 3 — "NOT ASKED" STAYS UNSET. `noResponseMeansNo` is written only when the writer chose it:
 * Housekeeping's reply-time sweep (`saveHkRows`, and the sweep's single-agent step) writes `true` only when "No reply =
 * no" is ticked, and never an unticked `false`; its undo puts the field back exactly (the old value, or no field). The
 * inline quick-add that stamped `false` on every new agent (Queries.tsx `handleCreateAgentInline`, called by nothing) is
 * deleted. Every other create path already writes the field only when stated (agentCreate, addAgentStages, the import).
 */
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
vi.mock("firebase/firestore", () => ({ deleteField: () => "<deleteField>" }));
import { saveHkRows } from "./hkSave";
import { HK_RULES, type HkGroup } from "./todoHousekeeping";
import type { Agent } from "../types";

const group = (ids: string[]): HkGroup => ({ rule: "dq_responseTime", meta: HK_RULES.dq_responseTime, members: ids.map((agentId) => ({ agentId })) } as unknown as HkGroup);
async function run(agents: Partial<Agent>[], ticks: Record<string, boolean>) {
  const writes: { id: string; patch: Partial<Agent> }[] = [];
  const res = await saveHkRows(group(agents.map((a) => a.id!)), Object.fromEntries(agents.map((a) => [a.id!, "6"])), ticks, {}, "2026-11-29T10:00:00Z", {
    agents: agents as Agent[], updateAgent: async (id: string, patch: Partial<Agent>) => { writes.push({ id, patch }); }, resolveTaskFlag: () => {},
  } as never);
  return { res, writes };
}

describe("v2.1 — a policy nobody stated stays unset", () => {
  it("the sweep: unticked writes no policy at all; ticked writes true", async () => {
    const { writes } = await run([{ id: "a1" }, { id: "a2" }, { id: "a3", noResponseMeansNo: true }], { a2: true });
    expect(writes.map((w) => [w.id, "noResponseMeansNo" in w.patch ? w.patch.noResponseMeansNo : "unset", w.patch.responseTimeWeeks]))
      .toEqual([["a1", "unset", 6], ["a2", true, 6], ["a3", "unset", 6]]);
  });
  it("its undo restores exactly: no field where there was none, the old value where there was one", async () => {
    const { res, writes } = await run([{ id: "a1" }, { id: "a2", noResponseMeansNo: false }], { a1: true, a2: true });
    writes.length = 0;
    await res.undo!();
    expect(writes.map((w) => [w.id, w.patch.noResponseMeansNo])).toEqual([["a1", "<deleteField>"], ["a2", false]]);
  });
  it("the sweep's single-agent step and the deleted quick-add", () => {
    const sweep = readFileSync(new URL("../components/todo/HousekeepingSweep.tsx", import.meta.url), "utf8");
    expect(sweep).toContain("if (noMeansNo.one) fields.noResponseMeansNo = true;");
    expect(sweep).not.toContain("fields.noResponseMeansNo = !!noMeansNo.one");
    const qp = readFileSync(new URL("../components/Queries.tsx", import.meta.url), "utf8");
    expect(qp).not.toContain("handleCreateAgentInline");
    expect(qp).not.toMatch(/noResponseMeansNo: false,/);
  });
  it("the create paths write the field only when stated", () => {
    expect(readFileSync(new URL("./agentCreate.ts", import.meta.url), "utf8")).toContain("...(d.nrn != null ? { noResponseMeansNo: d.nrn } : {})");
    expect(readFileSync(new URL("./queryActions/addAgentStages.ts", import.meta.url), "utf8")).toContain('nrn: s.policy === "nrn" ? true : s.policy === "always" ? false : null');
    expect(readFileSync(new URL("./importedAgent.ts", import.meta.url), "utf8")).toContain('...(typeof file.noResponseMeansNo === "boolean" ? { noResponseMeansNo: file.noResponseMeansNo } : {})');
  });
});
