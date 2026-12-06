/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript foot v1 — the sidebar's book card, rendered from the component (the menu is inline under
 * `renderToStaticMarkup`: there is no `document` to portal to). The rendered locks are
 * tests/e2e/manuscriptFootV1.measure.ts (MF-C*); these hold what the harness account cannot show — a shelved book,
 * a book whose live-but-undated queries make "active" differ from the total, and a name-less account.
 */
import { describe, it, expect } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BarSwitcher, switcherFacts } from "./BarSwitcher";
import { ManuscriptStatus, QueryStatus, type Manuscript, type Query } from "../../types";
import { liveCount } from "../../lib/dashBreakdown";
import { scopeQueries } from "../../lib/manuscriptScope";
import { switcherStanding } from "../../lib/manuscriptStanding";

const ms = (over: Partial<Manuscript>): Manuscript =>
  ({ id: "a", userId: "u", title: "Harbour of Glass", genre: "Thriller", wordCount: 50000, status: ManuscriptStatus.QUERYING, logline: "", ...over } as Manuscript);
let qn = 0;
const q = (manuscriptId: string, status: QueryStatus, dateSent: string | undefined): Query =>
  ({ id: `q${++qn}`, userId: "u", agentId: `ag${qn}`, manuscriptId, status, dateSent } as unknown as Query);

const A = ms({ id: "a", title: "Harbour of Glass" });
const B = ms({ id: "b", title: "The Salt Road", genre: "Historical", wordCount: 92000 });
const S = ms({ id: "s", title: "A Shelved One", genre: "Crime", wordCount: 70000, shelved: true } as Partial<Manuscript>);
const Q = [
  q("a", QueryStatus.QUERIED, "2026-12-05"),
  q("a", QueryStatus.QUERIED, "2026-11-02"),
  q("a", QueryStatus.FULL_REQUESTED, "2026-11-10"), // with you
  q("a", QueryStatus.PARTIAL_REQUESTED, "2026-11-12"), // with you
  q("a", QueryStatus.REJECTED, "2026-10-01"), // closed: a query, not active
  q("a", QueryStatus.QUERIED, undefined), // live but undated: a query, not on the Dashboard's active count
  q("b", QueryStatus.QUERIED, "2026-09-01"),
];
const render = (books: Manuscript[], activeId: string, queries = Q, author: string | null = "Bethany Carter") =>
  renderToStaticMarkup(
    <BarSwitcher placement="side" manuscripts={books} queries={queries} activeId={activeId} author={author}
      onPick={() => {}} onAdd={() => {}} onOpenActive={() => {}} />,
  );
const card = (html: string) => html.slice(html.indexOf(`class="mn msm`) - 5);
const num = (html: string, k: string) => Number(new RegExp(`data-ms="${k}"><b>(\\d+)</b>`).exec(html)?.[1] ?? NaN);

describe("MF-C · the book card", () => {
  const html = card(render([A, S, B], "a"));

  it("wears the shared frame (`mn`, `mn-in`), not the house menu language", () => {
    expect(html).toMatch(/class="mn msm ws-ms-menu--port/);
    expect(html).toContain('class="mn-in"');
    expect(html).not.toMatch(/sa-pop|sa-peb|sa-mi|sa-soon|sa-hr/);
  });

  it("the band: the active book's title, by {name}, its meta and Querying since — and it is not a menu item", () => {
    const band = html.slice(html.indexOf('data-ms="band"'), html.indexOf('data-ms="numbers"'));
    expect(band).toContain(">Harbour of Glass<");
    expect(band).toContain(">by Bethany Carter<");
    expect(band).toContain(">Thriller · 50,000 words<");
    expect(band).toContain(">Querying since 1 Oct<"); // the earliest sent date of all its queries, the closed one too
    expect(band).not.toContain("menuitem");
  });

  it("the three numbers are the derivations: queries, the Dashboard's active, with you", () => {
    const aq = scopeQueries(Q, "a");
    expect(num(html, "n-queries")).toBe(aq.length);
    expect(num(html, "n-queries")).toBe(Number(/(\d+) queries$/.exec(switcherFacts(aq))![1]));
    expect(num(html, "n-active")).toBe(liveCount(aq));
    expect(num(html, "n-withyou")).toBe(switcherStanding(A, aq).withYou);
    /* the population differs, so a number pointed at the wrong derivation shows */
    expect([aq.length, liveCount(aq), switcherStanding(A, aq).withYou]).toEqual([6, 4, 2]);
  });

  it("a book with no queries says so instead of three numbers; with no sent date there is no Querying since", () => {
    const empty = card(render([A, B], "b", [q("a", QueryStatus.QUERIED, "2026-11-01")]));
    expect(empty).toContain(">No queries yet<");
    expect(empty).not.toContain('data-ms="numbers"');
    expect(empty).not.toContain("Querying since");
  });

  it("with you shows 0, not nothing, when the book has queries but none is live", () => {
    const closed = card(render([A], "a", [q("a", QueryStatus.REJECTED, "2026-10-01")]));
    expect(num(closed, "n-withyou")).toBe(0);
  });

  it("no name: no byline", () => {
    expect(card(render([A], "a", Q, "  "))).not.toContain('data-ms="by"');
  });

  it("other books are Switch rows, shelved last ending '· Shelved'; the active book is never a row", () => {
    const rows = [...html.matchAll(/<button[^>]*data-ms="other"[^>]*aria-label="([^"]+)"[^>]*>(.*?)<\/button>/g)];
    expect(rows.map((r) => r[1])).toEqual(["Switch to The Salt Road", "Switch to A Shelved One"]);
    expect(rows[0][2]).toContain(">Historical · 92,000 words<");
    expect(rows[1][2]).toContain(">Crime · 70,000 words · Shelved<");
    expect(rows.every((r) => r[2].includes(">Switch<"))).toBe(true);
    expect(html).not.toMatch(/data-id="a"/);
  });

  it("Open this manuscript, then Add a manuscript · coming soon — not a menu item", () => {
    expect(html).toMatch(/role="menuitem"[^>]*data-ms="open"[^>]*>.*Open this manuscript/);
    const add = /<div class="mn-soon" data-ms="add" aria-disabled="true">(.*?)<\/div>/.exec(html);
    expect(add?.[1]).toMatch(/Add a manuscript<i>coming soon<\/i>/);
  });

  it("the old menu language left this menu", () => {
    for (const gone of ["YOUR MANUSCRIPTS", "SHELVED", "ws-ms-hint", "ws-ms-ck", "aria-checked", "ws-tp", "data-cover", "SOON<"]) {
      expect(html, gone).not.toContain(gone);
    }
  });
});
