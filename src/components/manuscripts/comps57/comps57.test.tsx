/**
 * Comparable titles v57 — unit locks (design-refs/comps-v57/comparable-titles-v57.html). The rendered halves are in
 * tests/e2e/comps57.measure.ts.
 *
 * N4 (unit): a card's ring reads the same x and y as its "Shares x of y" line, for a book (of 10) and a film (of 8); a
 *    comp with an uploaded photo shows the photo and no icon; one without shows its kind's icon. The whole card is one
 *    button, and none of v46/v51's card parts (cover, jacket, wash, meter, postmark, pills, "Add details") is drawn.
 * v61: the needs-details card (dashed ring, no shares line); the slim row's line, the opening card's words, the notice.
 * P9 (unit, v61): the slim Scout — closed it has two buttons ("See an example", "Tell me when it’s ready"); open, the
 *    example is one `role="img"` picture with nothing focusable in it, and no "1 of 5" or arrows. (v57's podium and N7
 *    halves are retired with CompsPodium57 and CompsScout57.)
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CompRow } from "../../../lib/compsLibrary";
import { matchComp } from "../../../lib/compMatch";
import { MS46, NOW, SEEDED } from "../../../lib/compMatch.fixture";
import { CompCard57 } from "./CompCard57";
import { Ring57 } from "./marks57";
import { compsLine61, noticeLead57, NOTICE_REST57, OPEN_HEADING61, OPEN_LINE61 } from "./compsCopy57";
import { CompsLibrary57 } from "./CompsLibrary57";
import { CompsScout61, SCOUT_EXAMPLE_NAME61, SCOUT_FIND61 } from "./CompsScout61";

const row = (key: keyof typeof SEEDED, url?: string): CompRow => {
  const comp = url ? { ...SEEDED[key], coverUrl: url } : SEEDED[key];
  return { key, index: 0, comp, kind: comp.media === "film" ? "film" : "book", ready: true, where: "none", letters: [], packages: [], queries: [], askedForMore: 0, lastSent: null } as unknown as CompRow;
};
const card = (key: keyof typeof SEEDED, url?: string, current = false) => {
  const r = row(key, url);
  return renderToStaticMarkup(<CompCard57 row={r} m={matchComp(r.comp, MS46, NOW)} current={current} hideCurrentPill={false} onOpen={() => undefined} />);
};
const ringOf = (html: string) => {
  const m = html.match(/role="img" aria-label="Shares (\d+) of (\d+)" data-cp="ring" data-n="(\d+)" data-of="(\d+)"/);
  if (!m) throw new Error("no ring on the card");
  const big = html.match(/<b aria-hidden="true">(\d+)<\/b><i aria-hidden="true">of (\d+)<\/i>/)!;
  return { label: [+m[1], +m[2]], data: [+m[3], +m[4]], drawn: [+big[1], +big[2]] };
};
const lineOf = (html: string) => {
  const m = html.match(/data-cp="shares-line">Shares <b data-cp="shares-n">(\d+) of (\d+)<\/b> with your book</);
  if (!m) throw new Error("no shares line on the card");
  return [+m[1], +m[2]];
};

describe("N4 (unit) · the ring and the line say the same thing", () => {
  it("a book: of 10, the ring's label, its drawn figures and the line agree", () => {
    const html = card("tidewater");
    const m = matchComp(SEEDED.tidewater, MS46, NOW);
    const r = ringOf(html);
    expect(lineOf(html)).toEqual([m.n, m.of]);
    expect(m.of).toBe(10);
    expect(r.label).toEqual(lineOf(html));
    expect(r.data).toEqual(lineOf(html));
    expect(r.drawn).toEqual(lineOf(html));
  });
  it("a film: of 8, the same", () => {
    const html = card("crossing");
    expect(lineOf(html)[1]).toBe(8);
    expect(ringOf(html).label).toEqual(lineOf(html));
    expect(ringOf(html).drawn).toEqual(lineOf(html));
  });
  it("the arc is n / of of the circle", () => {
    const html = renderToStaticMarkup(<Ring57 n={9} of={10} size={56} />);
    const c = 2 * Math.PI * 24;
    expect(html).toContain(`stroke-dasharray="${(c * 0.9).toFixed(1)} ${c.toFixed(1)}"`);
  });
});

describe("v61 (unit) · a comp that needs details: the dashed ring, no shares line, the verdict unchanged", () => {
  for (const key of ["bright", "blank"] as const) {
    it(`${key}: "Not checked yet", a dash, no "0 of 10", no "Shares … with your book"`, () => {
      const m = matchComp(SEEDED[key], MS46, NOW);
      expect(m.status).toBe("needs");
      const html = card(key);
      expect(html).toContain('<span class="cp57-rg cp61-rg-nd" style="width:48px;height:48px" role="img" aria-label="Not checked yet" data-cp="ring" data-needs="1"><b aria-hidden="true">–</b></span>');
      expect(html).not.toMatch(/aria-label="Shares|of 10|data-cp="shares-line"/);
      expect(html).toContain(`data-cp="verdict" data-status="needs">`);
      expect(html).toMatch(/data-cp="verdict"[^>]*>[\s\S]*?Needs /);
    });
  }
  it("a checked comp keeps its ring (48 across) and its line", () => {
    expect(card("tidewater")).toContain('style="width:48px;height:48px" role="img" aria-label="Shares 9 of 10"');
    expect(card("tidewater")).toContain('data-cp="shares-line"');
  });
});

describe("N4 (unit) · the photo or the icon", () => {
  it("an uploaded photo takes the icon's place", () => {
    const html = card("tidewater", "https://example.test/t.jpg");
    expect(html).toMatch(/<img class="cp57-ph" src="https:\/\/example.test\/t.jpg" alt="" loading="lazy" data-cp="disc" data-photo="1" data-kind="book"\/>/);
    expect(html).not.toContain("ql6-li");
  });
  it("without one, the kind's icon in the blush disc: a book's and a film's", () => {
    expect(card("tidewater")).toMatch(/<span class="ql6-li cp57-li" aria-hidden="true" data-cp="disc" data-photo="0" data-kind="book"><svg[^>]*data-icon="book"/);
    expect(card("crossing")).toMatch(/data-kind="film"><svg[^>]*data-icon="film"/);
    expect(card("crossing")).not.toContain("<img");
  });
});

describe("the card is one button, with none of v46/v51's parts", () => {
  const html = card("tidewater", undefined, true);
  it("one button, and nothing focusable inside it", () => {
    expect(html.startsWith('<button type="button" class="cp57-cc" data-cp="card"')).toBe(true);
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).not.toMatch(/<a |tabindex|<input/);
  });
  it("no cover, jacket, wash, meter, postmark, pills or Add details", () => {
    for (const probe of ["cover", "jacket", "wash", "meter", "postmark", "key-pill", "share-pill", "card-fix"]) expect(html).not.toContain(`data-cp="${probe}"`);
    expect(html).not.toContain("Add details");
  });
  it("the In your letter pill, the verdict and the usage line, in order", () => {
    const at = (s: string) => html.indexOf(s);
    expect(at('data-cp="card-current"')).toBeGreaterThan(at('data-cp="ring"'));
    expect(at('data-cp="shares-line"')).toBeGreaterThan(at('data-cp="card-current"'));
    expect(at('data-cp="verdict"')).toBeGreaterThan(at('data-cp="shares-line"'));
    expect(at('data-cp="card-foot"')).toBeGreaterThan(at('data-cp="verdict"'));
    expect(html).toContain(">In your letter</span>");
  });
});

describe("v61: the slim row's line, the opening card's words, and the notice", () => {
  it("N comps, M of them out with queries; none out: no clause; one comp: no clause, out or not", () => {
    expect(compsLine61(12, 4, "Murphy’s Day Out")).toBe("12 comparable titles for Murphy’s Day Out, 4 of them out with queries");
    expect(compsLine61(12, 0, "Murphy’s Day Out")).toBe("12 comparable titles for Murphy’s Day Out");
    expect(compsLine61(1, 0, "Murphy’s Day Out")).toBe("1 comparable title for Murphy’s Day Out");
    expect(compsLine61(1, 1, "Murphy’s Day Out")).toBe("1 comparable title for Murphy’s Day Out");
  });
  it("the opening card's words, exactly as the brief gives them", () => {
    expect(OPEN_HEADING61).toBe("Comparable titles help position your book in the market");
    expect(OPEN_LINE61).toBe("Books, films, TV shows - add titles similar to yours, then link them to a query letter and track which ones work best");
  });
  it("the notice's words", () => {
    expect(`${noticeLead57("First go", 5)} ${NOTICE_REST57}`).toBe("First go went out with 5 queries and no comps recorded. Say which comps it mentioned, so they count.");
    expect(noticeLead57("First go", 1)).toBe("First go went out with 1 query and no comps recorded.");
  });
});

describe("P9 (unit) · the slim Scout: one row; the example behind a link, and a picture", () => {
  const shut = renderToStaticMarkup(<CompsScout61 asked={false} onTell={() => undefined} />);
  const open = renderToStaticMarkup(<CompsScout61 asked={false} onTell={() => undefined} initiallyOpen />);
  it("closed: the drawing, “The Scout”, “Coming soon”, the line, “See an example”, “Tell me when it’s ready”; no example", () => {
    expect(shut).toContain('data-cp="scout-title">The Scout</h2>');
    expect(shut).toContain('data-cp="scout-soon">Coming soon</span>');
    expect(shut).toContain('data-cp="scout-line">Finds recent books, films and shows like yours.</p>');
    expect([...shut.matchAll(/<button[^>]*>([^<]*)</g)].map((m) => m[1])).toEqual(["See an example", "Tell me when it’s ready"]);
    expect(shut).toMatch(/data-cp="scout-ex"[^>]*aria-expanded="false"/);
    expect(shut).not.toContain('data-cp="scout-x"');
    expect(renderToStaticMarkup(<CompsScout61 asked onTell={() => undefined} />)).toContain('aria-pressed="true">We’ll let you know</button>');
  });
  it("open: the link reads “Hide the example”; the example is one picture with one name and nothing focusable", () => {
    expect([...open.matchAll(/<button[^>]*>([^<]*)</g)].map((m) => m[1])).toEqual(["Hide the example", "Tell me when it’s ready"]);
    expect(open).toMatch(/data-cp="scout-ex"[^>]*aria-expanded="true"/);
    const ex = open.match(/<div class="cp61-stk" role="img" aria-label="([^"]+)" data-cp="scout-example">([^]*)<\/div><\/div><\/div><\/section>$/);
    expect(ex?.[1]).toBe(SCOUT_EXAMPLE_NAME61);
    expect(ex?.[2]).toContain("Add to my list");
    expect(ex?.[2]).toContain("Query now");
    expect(ex?.[2]).toContain(">Verified</span>");
    expect(ex?.[2]).not.toMatch(/<button|<a |href=|tabindex|<input|<select/);
    expect(open).not.toMatch(/1 of 5|data-cp="scout-nav"/);
  });
  it("the fixed example, the four lines, the details and the reason, word for word; no band, strip colour or tint classes", () => {
    expect(open).toContain(">Harbour Lights Out</b>");
    expect(open).toContain(">Tess Cavanagh · 2025</em>");
    expect(open).toContain('aria-label="Shares 9 of 10" data-cp="scout-ring"');
    expect([...open.matchAll(/<li><svg[^]*?<\/svg><span>([^<]+)<\/span><\/li>/g)].map((m) => m[1])).toEqual([
      "Looks through the last five years", "Verifies every title is real", "Checks each one against your manuscript", "You choose what joins your library"]);
    expect([...open.matchAll(/<em>([^<]+)<\/em><b>([^<]+)<\/b>/g)].map((m) => `${m[1]}: ${m[2]}`)).toEqual([
      "Genre: Literary fiction", "Age category: Adult", "Came out: 2025", "How it did: Did well"]);
    expect(open).toContain(`<b>Why it matches</b><p>${SCOUT_FIND61.why}</p>`);
    expect(open).toContain(">Example only</i>");
    expect(open).not.toMatch(/ql7-band|cp57-sband|cp57-sst|cp57-fd-w|\bAI\b/);
  });
});

describe("P8 (unit) · the dashed tile ends the last group, and is absent at the ceiling", () => {
  const item = (k: keyof typeof SEEDED) => { const r = row(k); return { row: r, m: matchComp(r.comp, MS46, NOW), current: false }; };
  const items = [item("tidewater"), item("salt")];
  const lib = (onAdd: (() => void) | null) => renderToStaticMarkup(
    <CompsLibrary57 items={items} groups={[{ key: "a", heading: "A", items: [items[0]] }, { key: "b", heading: "B", items: [items[1]] }]}
      shownCount={2} show="all" group="rec" sort="match" find="" findRef={null}
      onShow={() => undefined} onGroup={() => undefined} onSort={() => undefined} onFind={() => undefined} onClear={() => undefined} onOpen={() => undefined} onAdd={onAdd} />);
  it("one tile, after the last card of the last group", () => {
    const html = lib(() => undefined);
    expect(html.match(/data-cp="add-tile"/g)).toHaveLength(1);
    expect(html).toMatch(/data-group="b">[\s\S]*data-cp="card"[\s\S]*data-cp="add-tile"[^>]*>[\s\S]*<b>Add a comp<\/b><\/button><\/div><\/div>/);
  });
  it("at the 100 ceiling (onAdd null): no tile", () => {
    expect(lib(null)).not.toContain('data-cp="add-tile"');
  });
});
