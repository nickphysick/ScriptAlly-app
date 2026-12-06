/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v6, Phase 3 — locks on the queries table (sorting, the attached line, the narrow one-line rows) and its
 * empty state, and the New letter panel's list field. v7 retired the results block (its hero card is locked in
 * v7/qlv7Results.test.tsx) and keeps the table head at 400 and under (qlv7.css). Rendered: tests/e2e/queryLettersV7.measure.ts.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryStatus, type Agent, type Query } from "../../../types";

vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());

import { NO_QUERIES, QueriesTable, type TableProps } from "./DeskResults";
import { NewLetterPanel } from "../v5/LetterJourneys";

const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
const noop = () => undefined;
const css = readFileSync("src/components/letters/v6/qlv6.css", "utf8");
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, sel).toBeGreaterThan(-1); return css.slice(i, css.indexOf("}", i)); };

const A = (id: string, name: string, agency: string) => ({ id, userId: "u", name, agency }) as unknown as Agent;
const Q = (id: string, agentId: string, status: QueryStatus, dateSent: string) => ({ id, manuscriptId: "m1", userId: "u", agentId, status, dateSent }) as Query;
const rows = [Q("q1", "a1", QueryStatus.FULL_REQUESTED, "2026-08-05T00:00:00.000Z"), Q("q2", "a2", QueryStatus.REJECTED, "2026-09-01T00:00:00.000Z")];
const table = (p: Partial<TableProps> = {}) => renderToStaticMarkup(
  <QueriesTable rows={rows} sent={2} agents={new Map([["a1", A("a1", "Priya Okafor", "Bright Lane")], ["a2", A("a2", "Ben Whitlow", "Whitlow & Co")]])}
    sort={{ k: "status", d: 1 }} bodyRef={{ current: null }} fileOf={(x) => (x.id === "q1" ? "Hook-first.docx" : null)} attPopFor={null}
    onSort={noop} onOpenQuery={noop} onAttach={noop} onAttPop={noop} {...p} />,
);

describe("the queries table", () => {
  it("the heading and the attached line", () => expect(text(table())).toContain("Queries it’s gone with 1 of 2 have the letter you sent attached"));
  it("Agent, Status and Sent sort; the current one is marked", () => {
    const h = table();
    expect([...h.matchAll(/data-ql6="sort" data-k="(\w+)"/g)].map((m) => m[1])).toEqual(["agent", "status", "sent"]);
    expect(h).toMatch(/data-k="status" data-on="asc" aria-label="Sort by status"/);
    expect(h).toMatch(/data-k="agent" aria-label="Sort by agent"/);
    expect(table({ sort: { k: "sent", d: -1 } })).toMatch(/data-k="sent" data-on="desc"/);
    expect(text(h)).toContain("Letter you sent");
  });
  it("one row per query, in the order given, with its CURRENT status pill", () => {
    const h = table();
    expect([...h.matchAll(/data-ql6="qrow" data-id="(\w+)" data-status="([^"]+)"/g)].map((m) => `${m[1]}:${m[2]}`))
      .toEqual([`q1:${QueryStatus.FULL_REQUESTED}`, `q2:${QueryStatus.REJECTED}`]);
    const t = text(h);
    expect(t).toContain("Priya Okafor");
    expect(t).toContain("Ben Whitlow");
  });
  it("a row with the letter you sent shows its file; one without offers to attach it", () => {
    const h = table();
    const r1 = h.slice(h.indexOf('data-id="q1"'), h.indexOf('data-id="q2"'));
    const r2 = h.slice(h.indexOf('data-id="q2"'));
    expect(r1).toContain('data-ql6="file"');
    expect(r1).toContain("Hook-first.docx");
    expect(r2).toContain("+ Attach the letter you sent");
    expect(r2).toContain('data-tip="Attach the letter you sent"');
  });
  it("headless (v7): the sand band carries the heading, the table starts at its head", () => {
    const h = table({ headless: true });
    expect(text(h)).not.toContain("Queries it’s gone with");
    expect(h).not.toContain('data-ql6="attached-line"');
    expect(h).toContain('data-ql6="thead"');
  });
  it("no queries yet: the empty line, no head", () => {
    const h = table({ rows: [], sent: 0 });
    expect(text(h)).toContain(NO_QUERIES);
    expect(h).not.toContain('data-ql6="thead"');
    expect(h).not.toContain('data-ql6="attached-line"');
  });
  it("narrow (660px and under): one-line rows, Sent and the file column hidden, the clip shown", () => {
    const i = css.indexOf("@container ql6dr (max-width: 660px)");
    expect(i).toBeGreaterThan(-1);
    const block = css.slice(i, css.indexOf("\n}", i));
    expect(block).toMatch(/\.ql6-qd[^{]*\{[^}]*display: none/);
    expect(block).toMatch(/\.ql6-qa2[^{]*\{[^}]*display: none/);
    expect(block).toMatch(/\.ql6-qa3[^{]*\{[^}]*display: (?:inline-)?(?:flex|grid|block)/);
  });
});

describe("what the screenshots caught (6 Dec): three rules that lost on weight", () => {
  it("400 and under: the status under the name, the clip over both lines; the head stays (v7)", () => {
    const i = css.indexOf("@container ql6dr (max-width: 400px)");
    expect(i).toBeGreaterThan(-1);
    const block = css.slice(i, css.indexOf("\n}", i));
    expect(block).toContain(".ql6p .ql6-qrow { grid-template-columns: 38px minmax(0, 1fr) 34px; }");
    expect(block).toContain(".ql6p .ql6-qrow > .ql6-qst { grid-column: 2; grid-row: 2;");
    expect(css).not.toMatch(/ql6-th \{ display: none; \}/);
  });
  it("hover never whitens the selected row", () => {
    expect(css).toContain('.ql6p button.ql6-vr:not([aria-pressed="true"]):hover {');
    expect(css).not.toMatch(/\.ql6p button\.ql6-vr:hover \{/);
  });
  it("the filled button's words are white, over qlv5's `color: inherit`", () => expect(rule(".ql6p .sp-btn--fill")).toMatch(/color: #fff/));
});

describe("the New letter panel: what does it include?", () => {
  const h = renderToStaticMarkup(
    <NewLetterPanel first={false} names={[]} comps={[]} onSave={async () => null} onUndo={async () => undefined} renderCard={() => null}
      firstNote={() => null} inUseAfter={() => false} onAgain={noop} onClose={noop} onDone={noop} />,
  );
  it("the label, the hint, an input and Add", () => {
    const t = text(h);
    expect(t).toContain("What does it include? List the parts in the order they appear. You can change this later.");
    expect(h).toContain('data-ql6j="part-input"');
    expect(h).toMatch(/data-ql6j="part-add"[^>]*>Add</);
    expect(h).not.toMatch(/<textarea/);
  });
  it("saving writes `includes`, never the old notes", () => {
    const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");
    expect(page).toContain("const includes = cleanIncludes(inp.includes);");
    expect(page).toMatch(/if \(includes\.length\) v\.includes = includes;/);
    expect(page).not.toMatch(/\bnotes:\s*inp\./);
  });
});
