/**
 * Comparable titles v67 — unit locks (design-refs/comps-v67/comparable-titles-v67.html). The rendered halves are in
 * tests/e2e/comps67.measure.ts (R1–R14).
 *
 * R3/R4 (unit): the tabs are v46's Show options minus "In a draft", with the ref's words; counts are every comp's (the
 *    search does not reach them); an empty tab is absent ("All" never is); a chosen tab that empties falls back to "All".
 *    The tools row is a tablist with one Tab stop, `aria-selected` and `aria-controls` the library; Find, Group and Sort
 *    keep every option; no Show menu.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CompRow } from "../../../lib/compsLibrary";
import { matchComp } from "../../../lib/compMatch";
import { MS46, NOW, SEEDED } from "../../../lib/compMatch.fixture";
import { GROUPS46, SORTS46, filter46, type Item46 } from "../../../lib/compsLibrary46";
import { tabInForce67, tabs67 } from "./compsTabs67";
import { CompsTools67 } from "./CompsTools67";
import { LIBRARY_ID67 } from "./compsCopy67";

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

describe("R3/R4 (unit) · the tools row", () => {
  const tabs = [{ key: "all" as const, label: "All", n: 14 }, { key: "rec" as const, label: "Recommended", n: 5 }];
  const html = renderToStaticMarkup(
    <CompsTools67 tabs={tabs} tab="rec" onTab={() => undefined} find="" findRef={null} onFind={() => undefined}
      group="rec" onGroup={() => undefined} sort="own" onSort={() => undefined} />);
  it("a tablist: each tab a role=tab controlling the library, the chosen one selected and the only Tab stop", () => {
    expect(html).toMatch(/role="tablist" aria-label="Which comps" data-cp="tabs"/);
    expect(html.match(/role="tab"/g)).toHaveLength(2);
    expect(html).toContain(`id="cp67-tab-rec" aria-selected="true" aria-controls="${LIBRARY_ID67}" tabindex="0"`);
    expect(html).toContain(`id="cp67-tab-all" aria-selected="false" aria-controls="${LIBRARY_ID67}" tabindex="-1"`);
    expect(html).toContain('>Recommended<i data-cp="tab-n">5</i></button>');
  });
  it("Find, Group and Sort with every option they had; no Show menu and no help text", () => {
    expect(html).toContain('placeholder="Find a comp"');
    for (const g of GROUPS46) expect(html).toContain(`>${g.label}</option>`);
    for (const s of SORTS46) expect(html).toContain(`>${s.label}</option>`);
    expect(html).not.toContain('data-cp="show"');
    expect(html).not.toMatch(/Showing \d+ of/);
  });
});
