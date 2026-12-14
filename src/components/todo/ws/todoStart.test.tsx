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
    expect(g.map((x) => [x.id, x.word, x.tasks.length])).toEqual([["wait", "Waiting", 1], ["quiet", "Quiet", 1], ["yours", "Your tasks", 1], ["house", "Housekeeping", 2]]);
  });
  it("covers every category group the tray draws", () => {
    expect(RAIL_GROUPS.map((g) => g.id).sort()).toEqual(["house", "nudge", "quiet", "wait", "yours"]);
  });
  it("the rail is the fold's third state: one derivation, one grid column, no second mechanism", () => {
    const src = readFileSync("src/components/todo/ws/TodoWorkspace.tsx", "utf8");
    /* RE-POINTED (To-do holding state v1.1): one derivation, now lib/todoHolding `listFold` (nothing open: open) */
    expect(src).toContain("const { fold, arrow: foldArrow } = listFold({ nothingOpen, narrowOpen: deskRail, slim });");
    expect(src).toContain('data-slim={fold === "strip" ? "" : undefined} data-rail={fold === "rail" ? "" : undefined}');
    const css = readFileSync("src/components/todo/ws/todoStart.css", "utf8");
    /* Tasks overview v1.1: 108 wide (room for "Housekeeping"), and the wide page's fold is the same rail */
    expect(css).toContain(".tws .tws-ws.tws-ws:is([data-rail], [data-slim]) { grid-template-columns: 108px minmax(0, 1fr); }");
    expect(src).toContain("<WsRail sections={loaded ? catSections : []} glyph={avatar} expandIcon={SVG_EXPAND} onUnfold={() => setSlim(false)}");
    expect(src).not.toContain("tws55-sdot");
  });
});

/* RE-POINTED (To-do journeys v1.1 · Phase 3): the corner card is retired; every To-do desk ends with the success screen */
describe("Phase 3 — the corner card, retired for the success screen", () => {
  it("the success screen's words: the stamp and its day, the line, the sub-line, Next and Undo; announced politely; 4.5 seconds", async () => {
    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { WsSuccess, SUCCESS_MS } = await import("./WsSuccess");
    const html = renderToStaticMarkup(React.createElement(WsSuccess, { stamp: "Nudged", on: new Date(2026, 10, 29), line: "Your nudge is with William.", sub: "William’s next reminder is 28 Dec.",
      ground: "#efe6d6", origin: { x: 80, y: 95 }, nextLabel: "Next: Nudge Daniel", onNext: () => {}, onUndo: () => {} }));
    expect(html).toContain(">Nudged<small>29 Nov 2026</small>");
    expect(html).toContain(">Your nudge is with William.</h2>");
    expect(html).toContain("William’s next reminder is 28 Dec.");
    expect(html).toContain(">Next: Nudge Daniel ");
    expect(html).toContain(">Undo</button>");
    expect(html).toMatch(/role="status" aria-live="polite"/);
    expect(html).toContain("/images/dash/courier.png");
    expect(SUCCESS_MS).toBe(4500);
  });
  it("one place raises it for every desk; Esc is one layer on the page's escape stack; the corner card is gone", () => {
    const src = readFileSync("src/components/todo/ws/TodoWorkspace.tsx", "utf8");
    expect(src).toContain("const logNudge = flow.nudgeDesk ?? null;");
    expect(src.match(/setCorner\(\{/g)?.length, "one place sets it: raiseSuccess").toBe(1);
    expect(src).toContain("const raiseSuccess = (t: WsTask, words: SuccessWords, ground: string, undo: (() => Promise<void>) | null, then?: { next: WsTask | null; stay: boolean }) => {");
    expect(src).toContain("useEscapeLayer(!!corner, () => setCorner(null), ESC_LEVEL.page);");
    expect(src).not.toContain("WsCorner");
  });
});
