/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do nudge or close v1 · Phase 6 — the phone says what a dismissal did ("Set aside", with Undo: it has no Done tab);
 * Analytics' "past nudge date" counts queries (the derived tasks before any stance), so setting a nudge aside never
 * changes it; the unmounted To-do page's Dismiss dialog is deleted.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { nudgeResults } from "./analyticsV26";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("Phase 6", () => {
  it("the phone: a dismissal says Set aside (with Undo), never a Done tab it does not have", () => {
    const phone = src("../components/todo/phone/PhoneTaskScreen.tsx");
    expect(phone).toContain('flash(c === "dismiss" ? "Set aside." : w.msg, w.undo);');
    expect(phone).not.toMatch(/flash\(w\.msg, w\.undo\);\n\s*go\(next\);\n\s*\};\n\n\s*\/\* ── the footer/);
  });
  it("Analytics reads the derived tasks before any stance; the provider sets them unfiltered", () => {
    expect(src("../components/QueryAnalytics.tsx")).toContain("const tasks = Array.isArray(tasksDerived) ? tasksDerived : [];");
    expect(src("./db.tsx")).toContain("setTasksDerived(calculatedTasks);");
  });
  it("past nudge date counts each open query once, from what it is given", () => {
    const items = [{ row: { id: "q1", status: "Queried", agentName: "A", agentSub: "" }, q: {}, dates: {} }] as never;
    const t = (id: string) => ({ taskType: "nudge_overdue", reason: "nudge-first", relatedRecordId: id }) as never;
    expect(nudgeResults(items, [], [t("q1"), t("q1")]).due).toBe(1);
  });
  it("the unmounted To-do page's Dismiss dialog is gone, and nothing imports it", () => {
    expect(existsSync(new URL("../components/todo/TaskDismissDialog.tsx", import.meta.url))).toBe(false);
    expect(src("../components/todo/ToDoPage.tsx")).not.toContain("<TaskDismissDialog");
  });
});
