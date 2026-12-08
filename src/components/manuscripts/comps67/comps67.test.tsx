/**
 * Comparable titles v67 — unit locks (design-refs/comps-v67/comparable-titles-v67.html). The rendered halves are in
 * tests/e2e/comps67.measure.ts (R1–R14).
 *
 * R3/R4 (unit): the tabs are v46's Show options minus "In a draft", with the ref's words; counts are every comp's (the
 *    search does not reach them); an empty tab is absent ("All" never is); a chosen tab that empties falls back to "All".
 *    The tools row is a tablist with one Tab stop, `aria-selected` and `aria-controls` the library; Find, Group and Sort
 *    keep every option; no Show menu.
 * R8 (unit): the Scout — "The Scout" (an h2), "Coming soon", one line; the card's words and one button, wired to `asked`;
 *    the picture is aria-hidden and holds no button, link or input; no "See an example" and none of v61's example.
 *
 * v69: the tools row left (comps67/CompsTools67 is deleted): the tabs are CompsTabs69's, with "How it works" at the row's
 * end; Find, Group and Sort are in the workspace card's header (Workspace69) under "Showing x of y". The Scout's heading
 * is inside its card and its line is gone. Further v69 locks: comps69.test.tsx.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CompRow } from "../../../lib/compsLibrary";
import { matchComp } from "../../../lib/compMatch";
import { MS46, NOW, SEEDED } from "../../../lib/compMatch.fixture";
import { GROUPS46, SORTS46, filter46, type Item46 } from "../../../lib/compsLibrary46";
import { tabInForce67, tabs67 } from "./compsTabs67";
import { CompsTabs69, Workspace69 } from "./CompsWorkspace69";
import { LIBRARY_ID67, SCOUT_TEXT67 } from "./compsCopy67";
import { CompsScout67 } from "./CompsScout67";

const item = (key: keyof typeof SEEDED, where: CompRow["where"]): Item46 => {
  const comp = SEEDED[key];
  const row = { key, index: 0, comp, kind: "book", ready: true, where, letters: [], packages: [], queries: [], askedForMore: 0, lastSent: null } as unknown as CompRow;
  return { row, m: matchComp(comp, MS46, NOW), current: false };
};

describe("R3/R4 (unit) · the tabs", () => {
  const keys = Object.keys(SEEDED) as (keyof typeof SEEDED)[];
  const items = keys.map((k, i) => item(k, i === 0 ? "sent" : i === 1 ? "unsent" : "none"));
  it("four of the Show menu's options, in order, with the ref's words; never “In a draft”", () => {
    const t = tabs67(items);
    expect(t.map((x) => x.label)).toEqual(["All", "Recommended", "Sent with queries", "Not used yet"].filter((l) => t.some((x) => x.label === l)));
    expect(t[0]).toEqual({ key: "all", label: "All", n: items.length });
    expect(t.map((x) => x.label)).not.toContain("In a draft");
  });
  it("each count is the number of comps that tab shows with no search", () => {
    for (const t of tabs67(items)) expect(filter46(items, t.key, "").length, t.label).toBe(t.n);
  });
  it("a tab with nothing in it is absent; “All” is there even with no comps", () => {
    const onlyShelf = items.filter((i) => i.row.where === "none");
    expect(tabs67(onlyShelf).map((t) => t.key)).not.toContain("sent");
    expect(tabs67([]).map((t) => t.key)).toEqual(["all"]);
  });
  it("a chosen tab that has emptied falls back to “All”", () => {
    const noSent = items.filter((i) => i.row.where !== "sent");
    expect(tabInForce67(items, "sent")).toBe("sent");
    expect(tabInForce67(noSent, "sent")).toBe("all");
    expect(tabInForce67(items, "draft")).toBe("all");
  });
});

describe("R3/R4 (unit, v69) · the tabs row and the card's header", () => {
  const tabs = [{ key: "all" as const, label: "All", n: 14 }, { key: "rec" as const, label: "Recommended", n: 5 }];
  const html = renderToStaticMarkup(<>
    <CompsTabs69 tabs={tabs} tab="rec" onTab={() => undefined} onHow={() => undefined} />
    <Workspace69 shown={5} total={14} find="" findRef={null} onFind={() => undefined}
      group="rec" onGroup={() => undefined} sort="own" onSort={() => undefined} notice={null}>x</Workspace69>
  </>);
  it("a tablist: each tab a role=tab controlling the library, the chosen one selected and the only Tab stop", () => {
    expect(html).toMatch(/role="tablist" aria-label="Which comps" data-cp="tabs"/);
    expect(html.match(/role="tab"/g)).toHaveLength(2);
    expect(html).toContain(`id="cp67-tab-rec" aria-selected="true" aria-controls="${LIBRARY_ID67}" tabindex="0"`);
    expect(html).toContain(`id="cp67-tab-all" aria-selected="false" aria-controls="${LIBRARY_ID67}" tabindex="-1"`);
    expect(html).toContain('>Recommended<i data-cp="tab-n">5</i></button>');
  });
  it("Find, Group and Sort with every option they had, in the card's header under “Showing x of y”; no Show menu", () => {
    const head = html.slice(html.indexOf('data-cp="card-head"'));
    expect(head).toContain('placeholder="Find a comp"');
    for (const g of GROUPS46) expect(head).toContain(`>${g.label}</option>`);
    for (const s of SORTS46) expect(head).toContain(`>${s.label}</option>`);
    expect(html).not.toContain('data-cp="show"');
    expect(head).toContain('Showing <b data-cp="showing-x">5</b> of <b data-cp="showing-y">14</b>');
    expect(html.indexOf('data-cp="how"')).toBeLessThan(html.indexOf('data-cp="workspace"'));
  });
});

describe("R8 (unit) · the Scout as the second section", () => {
  const html = renderToStaticMarkup(<CompsScout67 asked={false} onTell={() => undefined} />);
  it("the heading and the pill inside the card (v69); no line; the card's words and its one button", () => {
    expect(html).toMatch(/<h2 id="cp67-scout-h" class="cp67-s-t" data-cp="scout-title">The Scout<\/h2><span class="cp67-soon" data-cp="scout-soon">Coming soon<\/span>/);
    expect(html.indexOf('data-cp="scout-card"')).toBeLessThan(html.indexOf('data-cp="scout-title"'));
    expect(html).not.toContain("Finds recent books, films and shows like yours.");
    expect(html).toContain(`data-cp="scout-text">${SCOUT_TEXT67}</p>`);
    expect(html).toContain('aria-pressed="false">Tell me when it’s ready</button>');
    expect(renderToStaticMarkup(<CompsScout67 asked onTell={() => undefined} />)).toContain('aria-pressed="true">We’ll let you know</button>');
  });
  it("the picture is hidden from the tree and has nothing to press; the find is fixed", () => {
    const pic = html.slice(html.indexOf('data-cp="scout-picture"'));
    expect(html).toMatch(/aria-hidden="true" data-cp="scout-picture"/);
    expect(pic).not.toMatch(/<(button|a|input|select|textarea)[\s>]|tabindex=/);
    expect(pic).toContain("<b>Harbour Lights Out</b><em>Tess Cavanagh · 2025</em>");
    expect(pic.match(/class="cp67-sp-g"/g)).toHaveLength(4);
    expect(pic).toMatch(/Verified[\s\S]*aria-label="Shares 9 of 10"/);
  });
  it("none of v61's example: no See an example, Why it matches, Add to my list, Query now, Example only or 1 of 5", () => {
    for (const gone of ["See an example", "Hide the example", "Why it matches", "Add to my list", "Query now", "Example only", "1 of 5", "Looks through the last five years"]) expect(html).not.toContain(gone);
  });
});

/* Phase 4 (unit): the landing page. Day one: hero (the one h1, "+ Add your first comp", "How it works"), the five key
   checks (the match function's own labels) round the example, three steps, the closing band; no way back. How it works:
   the way back first, the hero's one button "+ Add a comp", the end band's own words. Every picture is aria-hidden. */
import { CompsLanding67, KEY_LABELS67 } from "./CompsLanding67";
import { END_H67, GOOD_WHY67, HERO_H67, STEPS67 } from "./compsCopy67";

describe("Phase 4 (unit) · the landing page", () => {
  it("the five checks are the match function's own labels, in its order", () => {
    expect(KEY_LABELS67).toEqual([
      "Same genre as your book", "Same age category", "Came out in the last five years",
      "Did well, without being a household name", "Shares at least half",
    ]);
    expect(GOOD_WHY67).toHaveLength(5);
  });
  it("day one", () => {
    const html = renderToStaticMarkup(<CompsLanding67 mode="day-one" onAdd={() => {}} />);
    expect(html).toContain(`<h1 id="cp67-lp-h" data-cp="lp-h1">${HERO_H67}</h1>`);
    expect((html.match(/<h1[\s>]/g) ?? []).length).toBe(1);
    expect(html).toMatch(/data-cp="lp-add"[^>]*>\+ Add your first comp<\/button><button[^>]*data-cp="lp-how"[^>]*>How it works<\/button>/);
    expect(html).not.toContain('data-cp="back"');
    const checks = [...html.matchAll(/data-cp="lp-check">([^<]*)</g)].map((m) => m[1]);
    expect(checks).toEqual([...KEY_LABELS67]);
    expect(html).toMatch(/data-cp="lp-diagram"><ul class="cp67-lan-s">(?:(?!<\/ul>)[\s\S])*<\/ul><div class="cp67-lan-k" aria-hidden="true" data-cp="lp-example">/);
    expect((html.match(/data-cp="lp-step"/g) ?? []).length).toBe(STEPS67.length);
    expect(html).toContain(END_H67["day-one"]);
    /* every picture is aria-hidden: the example, the three drawings, the hawk (alt="") */
    expect((html.match(/class="cp67-lpp" aria-hidden="true"/g) ?? []).length).toBe(3);
    expect(html).toMatch(/<img src="[^"]+" alt="" [^>]*data-cp="lp-art"/);
  });
  it("How it works", () => {
    const html = renderToStaticMarkup(<CompsLanding67 mode="how" onAdd={() => {}} onBack={() => {}} />);
    expect(html).toMatch(/<div class="cp67-lp is-how" data-cp="landing" data-mode="how"><div class="cp67-lp-back"><button type="button" data-cp="back">/);
    expect(html).toMatch(/data-cp="lp-add"[^>]*>\+ Add a comp<\/button><\/div>/);
    expect(html).not.toContain('data-cp="lp-how"');
    expect(html).toContain(END_H67.how);
  });
});
