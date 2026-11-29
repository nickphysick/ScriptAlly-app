/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do start v2 — the pure parts, called as the page calls them. The rendered locks are tests/e2e/todoStart.measure.ts.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { RAIL_GROUPS, railGroups } from "./WsRail";
import type { WsTask } from "../../../lib/todoWs";

const T = (key: string, group: WsTask["group"]) => ({ key, group, kind: "own", title: key, first: "", agentName: "", agency: "" } as WsTask);

describe("Phase 1 — the rail", () => {
  it("one button per group with tasks, in the piles' order with Housekeeping last; an empty group is not shown", () => {
    const g = railGroups([
      { id: "wait", tasks: [T("w1", "wait")] }, { id: "nudge", tasks: [] }, { id: "quiet", tasks: [T("q1", "quiet")] },
      { id: "house", tasks: [T("h1", "house"), T("h2", "house")] }, { id: "yours", tasks: [T("y1", "yours")] },
    ]);
    expect(g.map((x) => [x.id, x.word, x.tasks.length])).toEqual([["wait", "Waiting", 1], ["quiet", "Quiet", 1], ["yours", "Tasks", 1], ["house", "Tidy", 2]]);
  });
  it("covers every category group the tray draws", () => {
    expect(RAIL_GROUPS.map((g) => g.id).sort()).toEqual(["house", "nudge", "quiet", "wait", "yours"]);
  });
  it("the rail is the fold's third state: one derivation, one grid column, no second mechanism", () => {
    const src = readFileSync("src/components/todo/ws/TodoWorkspace.tsx", "utf8");
    expect(src).toContain('const fold: "open" | "strip" | "rail" =');
    expect(src).toContain('data-slim={fold === "strip" ? "" : undefined} data-rail={fold === "rail" ? "" : undefined}');
    const css = readFileSync("src/components/todo/ws/todoStart.css", "utf8");
    expect(css).toContain(".tws .tws-ws.tws-ws[data-rail] { grid-template-columns: 96px minmax(0, 1fr); }");
  });
});
