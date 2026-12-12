/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do workspace v2 · B — THE ADD DRAWER'S LOCKS (source and logic; the rendered half is
 * tests/e2e/todoWorkspace2.measure.ts, which writes through the drawer on the emulator and reads the documents back).
 *
 *   L1 task   "Add task" writes through the built create with the words, the date (today by default, the picked day
 *             otherwise) and the notes in `detail`.
 *   L2 note   "Make note" writes through the same create with no date; the confirmation names the Corkboard.
 *   L3 undo   Undo is the built undo of a create (`deleteUserTask` on the id made) and reopens the drawer on the same
 *             form with the words back.
 *   L4 entry  every "add" on the To-do list opens the drawer, and nothing on it can reach the old form.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { addFields, confirmTail, emptyDraft, type AddDraft } from "../../../lib/todoAddDrawer";

const TODAY = "2026-12-12";
const draft = (x: Partial<AddDraft>): AddDraft => ({ ...emptyDraft("task", "2026-12-13"), ...x });
const ws = readFileSync("src/components/todo/ws/TodoWorkspace.tsx", "utf8");
const body = (name: string) => { const i = ws.indexOf(`const ${name} = `); expect(i, name).toBeGreaterThan(-1); return ws.slice(i, ws.indexOf("\n  };\n", i)); };

describe("L1 · the task", () => {
  it("today by default, with the notes as detail", () => {
    expect(addFields(draft({ text: "  Email Sam  ", more: " about the launch " }), TODAY)).toEqual({ text: "Email Sam", dueDate: TODAY, detail: "about the launch" });
  });
  it("the picked day under Another day; never a past day", () => {
    expect(addFields(draft({ text: "Email Sam", when: "day", day: "2026-12-19" }), TODAY)).toEqual({ text: "Email Sam", dueDate: "2026-12-19" });
    expect(addFields(draft({ text: "Email Sam", when: "day", day: "2026-12-01" }), TODAY)?.dueDate).toBe(TODAY);
  });
  it("nothing without words; 80 characters at most", () => {
    expect(addFields(draft({ text: "   " }), TODAY)).toBeNull();
    expect(addFields(draft({ text: "x".repeat(90) }), TODAY)?.text).toHaveLength(80);
  });
  it("written through the built create, and the open task is left alone", () => {
    const s = body("submitAdd");
    expect(s).toContain("const fields = addFields(d, todayYmd);");
    expect(s).toContain("id = await addUserTask(fields);");
    expect(s, "the drawer never opens the new task").not.toMatch(/\bgo\(|openFromStart\(|setSelKey\(/);
  });
  it("the confirmation: in Your tasks, for today / for Sat 19 Dec", () => {
    expect(confirmTail({ dueDate: TODAY }, TODAY)).toBe(" is in Your tasks, for today.");
    expect(confirmTail({ dueDate: "2026-12-19" }, TODAY)).toBe(" is in Your tasks, for Sat 19 Dec.");
  });
});

describe("L2 · the note", () => {
  it("no date, the More box as detail", () => {
    expect(addFields(draft({ form: "note", text: "Email Sam", more: "launch is Tuesday", when: "day", day: "2026-12-19" }), TODAY)).toEqual({ text: "Email Sam", detail: "launch is Tuesday" });
  });
  it("the confirmation names the Corkboard; the Corkboard tab is marked as built", () => {
    expect(confirmTail({}, TODAY)).toBe(" is pinned to your Corkboard.");
    expect(body("submitAdd")).toContain("markAdded(d.form);");
  });
});

describe("L3 · undo", () => {
  it("removes what was made through the built undo, and reopens the drawer on the same form with the words", () => {
    const s = body("submitAdd");
    expect(s).toMatch(/undo: async \(\) => \{\n\s+setAddSaid\(null\);\n\s+await deleteUserTask\(made\);\n\s+setAddDraft\(d\);\n\s+setAddOpen\(true\);/);
  });
  it("a failed write keeps the drawer open (false back to the drawer, which says so)", () => {
    const s = body("submitAdd");
    expect(s).toContain("if (!id) return false;");
    expect(s.indexOf("if (!id) return false;")).toBeLessThan(s.indexOf("setAddOpen(false);"));
    expect(readFileSync("src/components/todo/ws/WsAddDrawer.tsx", "utf8")).toContain('if (!ok) setFailed(true);');
  });
});

describe("L4 · the entry points", () => {
  it("the foot's two buttons, Your tasks' add, both empty states, N, the shell's + Task and the Overview's compose open the drawer", () => {
    expect(ws).toContain('data-tw2="add-task" onClick={(e) => openAddFrom("task", e.currentTarget)}>+ Add task</button>');
    expect(ws).toContain('data-tw2="make-note" onClick={(e) => openAddFrom("note", e.currentTarget)}>+ Make note</button>');
    expect(ws).toContain('className="tws-addt" onClick={(e) => openAddFrom("task", e.currentTarget)}>+ Add a task</button>');
    expect(ws.match(/data-k="o" onClick=\{\(e\) => openAddFrom\("task", e\.currentTarget\)\}>\+ Add a task<\/button>/g)?.length, "both empty states").toBe(2);
    expect(ws).toContain('else if (matchesShortcut(SHORTCUTS.todoAdd, e)) { e.preventDefault(); openAddFrom("task", null); }');
    expect(ws).toContain('const on = () => openAddFrom("task", null);');
    expect(ws).toContain('if (compose) openAddFrom("task", null);');
    /* the Overview's "+ Add a task" carries the compose key to the To-do list (lib/todoLinks), which opens the drawer */
    const ov = readFileSync("src/components/todo/overview/TasksOverview.tsx", "utf8");
    expect(ov.match(/go\(\{ compose: true \}\)/g)?.length).toBe(3);
  });
  it("nothing on the To-do list can reach the old form", () => {
    expect(ws).not.toMatch(/<AddTask\b/);
    expect(ws).not.toMatch(/\bsetAdding\(|\badding\b/);
    expect(ws).not.toContain('data-mph="add"');
    expect(ws).toContain("<WsAddDrawer open={addOpen}");
  });
});
