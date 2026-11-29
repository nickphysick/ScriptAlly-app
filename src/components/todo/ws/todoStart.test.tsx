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

describe("Phase 3 — the corner card", () => {
  it("its words: Nudge logged, the next reminder, Next: {First} (or Where to start on the last), Undo; announced politely", async () => {
    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { WsCorner, CORNER_MS } = await import("./WsCorner");
    const html = (nextFirst: string | null) => renderToStaticMarkup(React.createElement(WsCorner, { first: "William", next: "28 Dec", nextFirst, onNext: () => {}, onUndo: () => {} }));
    const a = html("Daniel");
    expect(a).toContain(">Nudge logged</h3>");
    expect(a).toContain("William’s next reminder is 28 Dec.");
    expect(a).toContain(">Next: Daniel</button>");
    expect(a).toContain(">Undo</button>");
    expect(a).toMatch(/role="status" aria-live="polite"/);
    expect(a).toContain("/images/dash/courier.png");
    expect(html(null)).toContain(">Where to start</button>");
    expect(CORNER_MS).toBe(7000);
  });
  it("only the nudge desk's Log it raises it; Esc is one layer on the page's escape stack", () => {
    const src = readFileSync("src/components/todo/ws/TodoWorkspace.tsx", "utf8");
    expect(src).toContain("const logNudge = flow.nudgeDesk ?? null;");
    expect(src.match(/setCorner\(\{/g)?.length, "one place sets it").toBe(1);
    expect(src).toContain("useEscapeLayer(!!corner, () => setCorner(null), ESC_LEVEL.page);");
  });
});
