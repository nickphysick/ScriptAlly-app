/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do desks v1 (design-refs/todo-desks-v1/) — the desks' pure locks: your own task's desk (2.5), the offer's hold (2.3),
 * the footer's ways out by desk (1.2) and the one filled button (1.3). The page's own readings are tests/e2e/todoDesks.measure.ts.
 */
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { UserTask } from "../../../types";
import { WsOwnDesk, ownHead, ownShape, pastWords } from "./WsOwnDesk";

const TODAY = new Date(2026, 11, 2);
const task = (o: Partial<UserTask>) => ({ id: "u1", text: "Trim the synopsis to one page", createdAt: "2026-08-08T10:00:00.000Z", done: false, ...o } as UserTask);
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe("2.5 · your own task", () => {
  it("the headline is the task, its first word the emphasis, closed with a full stop", () => {
    expect(renderToStaticMarkup(<>{ownHead("Trim the synopsis to one page")}</>)).toBe("<em>Trim</em> the synopsis to one page.");
    expect(renderToStaticMarkup(<>{ownHead("Done?")}</>)).toBe("<em>Done?</em>");
  });
  it("the line: Added → You wanted it by → (hatched) Today, with how long past its date", () => {
    const s = ownShape(task({ dueDate: "2026-09-01" }), TODAY);
    expect(s.points.map((p) => p.label)).toEqual(["Added", "You wanted it by"]);
    expect(s.segs.map((x) => x.kind)).toEqual(["solid", "hatch"]);
    expect(pastWords(92)).toBe("Three months past its date");
    expect(pastWords(20)).toBe("Two weeks past its date");
  });
  it("no date set: just Added → Today", () => {
    const s = ownShape(task({}), TODAY);
    expect(s.points.map((p) => p.label)).toEqual(["Added"]);
    expect(s.today).toEqual({ x: 80 });
  });
  it("one step, Is it done? with It's done; done, it folds with Change", () => {
    const open = renderToStaticMarkup(<WsOwnDesk task={task({})} today={TODAY} done={false} setDone={() => {}} />);
    expect(text(open)).toContain("Is it done? Nothing else to record. It’s done");
    expect(open).toContain('class="sp-btn sp-btn--line tdx-own" data-tdx="own-done"');
    const done = renderToStaticMarkup(<WsOwnDesk task={task({})} today={TODAY} done setDone={() => {}} />);
    expect(text(done)).toContain("Is it done? It’s done. Change");
  });
});

describe("1.2 / 1.3 / 2.3 · the footer's ways out, the one filled button, the offer's hold (read from source)", () => {
  const page = readFileSync(new URL("./TodoWorkspace.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("./todoDesks.css", import.meta.url), "utf8");
  it("each desk's ways out; Snooze only where it belongs", () => {
    expect(page).toContain('jSend && t.query ? [{ k: "withdraw", label: "Withdraw it"');
    expect(page).toContain(": jOffer ? []");
    expect(page).toContain('own ? [{ k: "delete", label: "Delete it"');
    expect(page).toContain('const snoozeHere = (x: WsTask | null): boolean => !!x && x.kind !== "nudge" && x.kind !== "quiet" && x.kind !== "offer";');
  });
  it("the open step: navy edge and tint; its own button filled; a picked tile is outlined, never filled", () => {
    expect(css).toContain('.tws .tws-wq .twn2-stp[data-st="on"] { background: #f8f9fc; box-shadow: inset 4px 0 0 var(--tw-navy); }');
    expect(css).toContain('.tws .tws-wq .twn2-stp[data-st="on"] .tdx-own { background: var(--tw-navy); color: #fff; box-shadow: none; }');
    expect(css).toContain('.tws .tws-wq :is(.tjs-row, .twn2-ch)[aria-checked="true"] { background: #eef2f8; color: var(--tw-ink); box-shadow: inset 0 0 0 2px var(--tw-navy); }');
  });
  it("Still deciding is the hold: the offer's snooze, back the day before the answer is due", () => {
    expect(page).toContain("const undo = await core.snoozeTask(t, h.days);");
    const j = readFileSync(new URL("./WsJourneyDesks.tsx", import.meta.url), "utf8");
    expect(j).toContain('{ k: "later", title: "Still deciding", sub: `It comes back before ${dm(by ?? hold.until)}`');
  });
});
