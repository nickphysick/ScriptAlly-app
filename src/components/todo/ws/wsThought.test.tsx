/**
 * Tasks overview v1 · Part D — "Thought of something else?": the rule it is drawn by, the date button's word, its first
 * render, and the writes it is allowed (addUserTask and deleteUserTask only, never a colour). The measured locks are
 * D1–D4 in tests/e2e/tasksOverview.measure.ts.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NEAR_LEFT, TEXT_MAX, THOUGHT_ABOVE, THOUGHT_BELOW, WsThought, thoughtDay, thoughtFits } from "./WsThought";

const src = readFileSync(new URL("./WsThought.tsx", import.meta.url), "utf8");
const ws = readFileSync(new URL("./TodoWorkspace.tsx", import.meta.url), "utf8");

describe("Thought of something else? — when it is drawn", () => {
  it("only whole, with 48px above and 32px below", () => {
    expect([THOUGHT_ABOVE, THOUGHT_BELOW]).toEqual([48, 32]);
    expect(thoughtFits(48 + 101 + 32, 101)).toBe(true);
    expect(thoughtFits(48 + 101 + 31, 101)).toBe(false);
    expect(thoughtFits(20, 101)).toBe(false);
    expect(thoughtFits(1000, 0)).toBe(false);
  });
  it("is placed by measurement (the workspace's foot and the scrollport's), never by a constant offset", () => {
    expect(ws).toMatch(/thoughtFits\(s2\.bottom - w\.bottom, thoughtH\.current\)/);
    expect(ws).toMatch(/top: Math\.round\(s2\.bottom - r\.top - THOUGHT_BELOW - thoughtH\.current\)/);
  });
});

describe("Thought of something else? — the date button's word", () => {
  const today = new Date(2026, 11, 11);
  it("Today, Tomorrow, then the day", () => {
    expect(thoughtDay("2026-12-11", "2026-12-11", today)).toBe("Today");
    expect(thoughtDay("2026-12-12", "2026-12-11", today)).toBe("Tomorrow");
    expect(thoughtDay("2026-12-16", "2026-12-11", today)).toBe("Wed 16 Dec");
  });
});

describe("Thought of something else? — at rest", () => {
  const html = renderToStaticMarkup(
    <WsThought today={new Date(2026, 11, 11)} todayYmd="2026-12-11" onTask={async () => "x"} onNote={async () => "y"} onUndo={async () => {}} onAdded={() => {}} />,
  );
  it("the heading, the sub-line, the field and the outlined button; no choice and no date yet", () => {
    expect(html).toContain("Thought of something else?</h3>");
    expect(html).toContain("Add it to your list now.");
    expect(html).toContain('placeholder="What do you need to do?"');
    expect(html).toContain(">Add to my list</button>");
    expect(html).not.toContain("A task");
    expect(html).not.toContain('data-tws="thought-date"');
    expect(html).not.toContain("data-has");
  });
  it("the limit is the reference's 80, counted down from 20 short", () => {
    expect([TEXT_MAX, NEAR_LEFT]).toEqual([80, 20]);
    expect(html).toContain('maxLength="80"');
  });
});

describe("Thought of something else? — its writes", () => {
  it("a task through addUserTask with its date; a note through the Corkboard's create, with none; Undo is deleteUserTask", () => {
    expect(ws).toContain("onTask={(text, dueDate) => addUserTask({ text, dueDate })}");
    expect(ws).toContain("onNote={(text) => addUserTask({ text })}");
    expect(ws).toContain("onUndo={(id) => deleteUserTask(id)}");
  });
  it("never carries a colour, and writes nothing itself", () => {
    expect(src).not.toMatch(/colou?r\s*:/);
    expect(src).not.toMatch(/setDoc|updateDoc|addDoc|deleteDoc/);
  });
  it("an empty press writes nothing", () => {
    expect(src).toMatch(/if \(!words\) \{\s*setBad\(\(n\) => n \+ 1\); setSaid\(\{ kind: "empty" \}\);[^}]*return;/);
  });
});
