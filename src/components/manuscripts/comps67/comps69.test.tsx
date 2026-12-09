/**
 * Comparable titles v69 — unit locks (design-refs/comps-v69/comparable-titles-v69.html).
 *
 * The heading: one h1 "Comparable titles", the subheading, "+ Add a comp"; no hawk and no "How it works" there.
 * The tabs row: "How it works" at its end (v78: it opens a panel; the howRef is gone). The card: the hawk (alt "", the old drawing, flipped in CSS),
 *    "Showing x of y", Find, Group, Sort, the notice slot, the pane.
 * "Comp performance": absent with fewer than two sent; one row per sent comp, the figures the results' own; the lead chip
 *    on the highest share (ties: more sent; none when nobody asked for more); the sort keys and first-press directions.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CompRow } from "../../../lib/compsLibrary";
import { matchComp } from "../../../lib/compMatch";
import { MS46, NOW, SEEDED } from "../../../lib/compMatch.fixture";
import type { Item46 } from "../../../lib/compsLibrary46";
import type { PanelResults57 } from "../comps57/CompPanel57";
import { CompsHeading69, CompsTabs69, Workspace69 } from "./CompsWorkspace69";
import { CompsPerf69, leadKey69, perfRows69 } from "./CompsPerf69";
import { HEAD_SUB69, TITLE_HAWK67 } from "./compsCopy67";

const keys = Object.keys(SEEDED) as (keyof typeof SEEDED)[];
const item = (key: string, current = false): Item46 => {
  const comp = SEEDED[key];
  const row = { key, index: 0, comp, kind: "book", ready: true, where: "sent", letters: [], packages: [], queries: [], askedForMore: 0, lastSent: null } as unknown as CompRow;
  return { row, m: matchComp(comp, MS46, NOW), current };
};
const res = (sent: number, more: number): PanelResults57 =>
  ({ sent, more, groups: { full: more, partial: 0, waiting: sent - more, closed: 0 }, rows: [], letters: 1 });

describe("v69 (unit) · the page heading", () => {
  const html = renderToStaticMarkup(<CompsHeading69 onAdd={() => undefined} />);
  it("the one h1, the subheading, the button; no hawk and no How it works", () => {
    expect(html).toContain('<h1 class="cp69-h1" data-cp="title">Comparable titles</h1>');
    expect(HEAD_SUB69).toBe("Collect the titles yours sits beside and track which ones work in your letters");
    expect(html).toContain(`data-cp="subheading">${HEAD_SUB69}</p>`);
    expect(html).toContain('data-cp="add">+ Add a comp</button>');
    expect(html).not.toMatch(/<img|How it works/);
  });
});

describe("v69 (unit) · the tabs row and the card", () => {
  /* v78: it opens a panel (aria-haspopup); the landing page's howRef went with useHowItWorks */
  it("“How it works” is the tabs row's last control", () => {
    const html = renderToStaticMarkup(<CompsTabs69 tabs={[{ key: "all", label: "All", n: 3 }]} tab="all" onTab={() => undefined} onHow={() => undefined} />);
    expect(html).toMatch(/<h2 class="cp69-s" id="cp69-my" data-cp="section-head">My comparable titles<\/h2>/);
    expect(html).toMatch(/<button type="button" class="cp69-how" data-cp="how" aria-haspopup="dialog"><svg[\s\S]*<\/svg>How it works<\/button><\/div>$/);
  });
  it("the card: the hawk first (alt \"\", the title hawk), the header, the notice, the pane", () => {
    const html = renderToStaticMarkup(
      <Workspace69 shown={2} total={9} find="" findRef={null} onFind={() => undefined} group="rec" onGroup={() => undefined}
        sort="own" onSort={() => undefined} notice={<div data-cp="notice" />}>cards</Workspace69>);
    expect(html).toContain(`<section class="cp69-w" aria-labelledby="cp69-my" data-cp="workspace"><img class="cp69-hawk" alt="" src="${TITLE_HAWK67}" data-cp="hawk"/><div class="cp69-wh" data-cp="card-head">`);
    expect(html).toContain('Showing <b data-cp="showing-x">2</b> of <b data-cp="showing-y">9</b>');
    expect(html).toMatch(/data-cp="card-head">[\s\S]*<\/div><\/div><div data-cp="notice"><\/div><div class="cp69-p" data-cp="pane">cards<\/div><\/section>$/);
  });
});

describe("v69 (unit) · Comp performance", () => {
  const items = keys.slice(0, 4).map((k, i) => item(k, i === 1));
  const [a, b, c, d] = items.map((i) => i.row.key);
  const results = new Map<string, PanelResults57>([[a, res(4, 1)], [b, res(2, 1)], [c, res(5, 0)], [d, res(0, 0)]]);
  it("absent with fewer than two comps sent", () => {
    const one = new Map([[a, res(3, 1)]]);
    expect(renderToStaticMarkup(<CompsPerf69 items={items} results={one} onOpen={() => undefined} />)).toBe("");
    expect(renderToStaticMarkup(<CompsPerf69 items={items} results={new Map()} onOpen={() => undefined} />)).toBe("");
  });
  it("one row per comp that has gone out; opens on Asked for more, highest share first; ties more sent", () => {
    expect(perfRows69(items, results, "share", -1).map((r) => r.i.row.key)).toEqual([b, a, c]);
    const tie = new Map([[a, res(4, 2)], [b, res(2, 1)]]);
    expect(perfRows69(items, tie, "share", -1).map((r) => r.i.row.key)).toEqual([a, b]);
  });
  it("the lead chip: the highest share, ties to more sent, none when nobody asked for more", () => {
    expect(leadKey69(perfRows69(items, results, "sent", -1))).toBe(b);
    expect(leadKey69(perfRows69(items, new Map([[a, res(4, 2)], [b, res(2, 1)]]), "name", 1))).toBe(a);
    expect(leadKey69(perfRows69(items, new Map([[a, res(4, 0)], [b, res(2, 0)]]), "name", 1))).toBeNull();
  });
  it("the title sorts A to Z without a leading The or A; Sent highest first", () => {
    const byName = perfRows69(items, results, "name", 1).map((r) => r.i.row.comp.title.replace(/^(The|A) /, ""));
    expect(byName).toEqual([...byName].sort());
    expect(perfRows69(items, results, "sent", -1).map((r) => r.r.sent)).toEqual([5, 4, 2]);
  });
  it("the table: sortable headings with aria-sort, the figures the results' own, the pill and the chip", () => {
    const html = renderToStaticMarkup(<CompsPerf69 items={items} results={results} onOpen={() => undefined} />);
    expect(html).toContain('<h2 class="cp69-s" id="cp69-perf-h">Comp performance</h2><p class="cp69-sl">How queries did when each title was in the letter.</p>');
    expect(html).toContain('aria-sort="descending" data-cp="perf-th" data-k="share"><button type="button">Asked for more<i aria-hidden="true">↓</i></button>');
    for (const k of ["name", "shares", "sent"]) expect(html).toContain(`aria-sort="none" data-cp="perf-th" data-k="${k}"><button type="button">`);
    expect(html.match(/data-cp="perf-row"/g)).toHaveLength(3);
    expect(html).toContain('data-cp="perf-more"><b>1</b> of 2</td>');
    expect(html).toContain('data-cp="perf-sent">5</td>');
    expect(html.match(/data-cp="perf-lead">Most asked for more</g)).toHaveLength(1);
    expect(html).toMatch(new RegExp(`data-key="${b}"[\\s\\S]*?<span class="cp69-kp">In your letter</span>[\\s\\S]*?data-cp="perf-lead"`));
    expect(html).toContain('role="img" aria-label="Asked for the full: 1, Asked for a partial: 0, Waiting to hear: 3, Closed with no request: 0" data-cp="perf-bar"');
  });
  it("Shares: x of y from the match, a dash for a comp that needs details", () => {
    const needs = item("bright");
    expect(needs.m.status).toBe("needs");
    const html = renderToStaticMarkup(<CompsPerf69 items={[items[0], needs]} results={new Map([[a, res(2, 1)], ["bright", res(2, 0)]])} onOpen={() => undefined} />);
    expect(html).toContain(`data-cp="perf-shares"><b>${items[0].m.n}</b> of ${items[0].m.of}</td>`);
    expect(html).toContain('data-cp="perf-shares">–</td>');
  });
});
