/**
 * Comparable titles v57 — unit locks (design-refs/comps-v57/comparable-titles-v57.html). The rendered halves are in
 * tests/e2e/comps57.measure.ts.
 *
 * N4 (unit): a card's ring reads the same x and y as its "Shares x of y" line, for a book (of 10) and a film (of 8); a
 *    comp with an uploaded photo shows the photo and no icon; one without shows its kind's icon. The whole card is one
 *    button, and none of v46/v51's card parts (cover, jacket, wash, meter, postmark, pills, "Add details") is drawn.
 * The header line, the notice's words. The podium's places and words (podiumOf's; plain cards, first place navy).
 * N7 (unit): the Scout's one real button is “Tell me when it’s ready”; “Add to my list”, “Query now”, the arrows and
 *    “1 of 5” are inside aria-hidden wrappers and nothing in them is focusable.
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
import { podiumOf } from "../../../lib/compsShelf";
import { CompsPodium57, PODIUM_NONE57, PODIUM_SUB57 } from "./CompsPodium57";
import { CompsScout57, SCOUT_FIND57 } from "./CompsScout57";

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

describe("the podium: plain cards, podiumOf's places", () => {
  const ranked = (key: keyof typeof SEEDED, asked: number, of: number): CompRow =>
    ({ ...row(key), queries: Array.from({ length: of }, (_, i) => ({ id: `${key}-${i}` })), askedForMore: asked } as unknown as CompRow);
  it("nothing ranked: the heading and the “Nothing to rank yet” line, no cards", () => {
    const html = renderToStaticMarkup(<CompsPodium57 places={[]} onOpen={() => undefined} />);
    expect(html).toContain(">The podium</h2>");
    expect(html).toContain(`>${PODIUM_NONE57}</p>`);
    expect(html).not.toContain('data-cp="podium-col"');
  });
  it("three cards in podiumOf's order, the percentage and “x of y asked for more”; first place is navy", () => {
    const places = podiumOf([ranked("tidewater", 2, 5), ranked("crossing", 4, 5), ranked("bright", 1, 5)]);
    const html = renderToStaticMarkup(<CompsPodium57 places={places} onOpen={() => undefined} />);
    const cols = [...html.matchAll(/<button type="button" class="([^"]+)" data-cp="podium-col" data-key="([^"]+)" data-place="(\d)"/g)];
    expect(cols.map((c) => [c[2], c[3], c[1]])).toEqual([["crossing", "1", "cp57-pc is-first"], ["tidewater", "2", "cp57-pc"], ["bright", "3", "cp57-pc"]]);
    expect([...html.matchAll(/data-cp="podium-pct">(\d+)%</g)].map((m) => +m[1])).toEqual(places.map((p) => p.pct));
    expect(html).toContain('data-cp="podium-res">4 of 5 asked for more<');
    expect(html).toContain(`>${PODIUM_SUB57}</p>`);
    expect(html).not.toMatch(/postmark|cp46-pstep|cp46-plinth|rotate/);
  });
});

describe("N7 (unit) · the Scout: one real button, the rest are pictures", () => {
  const html = renderToStaticMarkup(<CompsScout57 asked={false} onTell={() => undefined} />);
  it("“Tell me when it’s ready” is the only button; nothing else can take focus", () => {
    expect([...html.matchAll(/<button[^>]*>([^<]*)</g)].map((m) => m[1])).toEqual(["Tell me when it’s ready"]);
    expect(html.replace(/^<link [^>]*>/, "")).not.toMatch(/<a |href=|tabindex|<input|<select/);
    expect(renderToStaticMarkup(<CompsScout57 asked onTell={() => undefined} />)).toContain('aria-pressed="true">We’ll let you know</button>');
  });
  it("“Add to my list”, “Query now”, the arrows and “1 of 5” sit inside aria-hidden wrappers", () => {
    const acts = html.match(/<span class="cp57-fd-pics" aria-hidden="true" data-cp="scout-acts">(.*?)<\/span><i /);
    expect(acts?.[1]).toContain("Add to my list");
    expect(acts?.[1]).toContain("Query now");
    expect(html).toMatch(/<span class="cp57-nav" aria-hidden="true" data-cp="scout-nav"><svg[^]*?<\/svg><b>1 of 5<\/b><svg/);
  });
  it("the fixed example, the four strip lines, the details and the reason, word for word", () => {
    expect(html).toContain(">Harbour Lights Out</b>");
    expect(html).toContain(">Tess Cavanagh · 2025</em>");
    expect(html).toContain('aria-label="Shares 9 of 10" data-cp="scout-ring"');
    expect([...html.matchAll(/<li><svg[^]*?<\/svg><span>([^<]+)<\/span><\/li>/g)].map((m) => m[1])).toEqual([
      "Looks through the last five years", "Verifies every title is real", "Checks each one against your manuscript", "You choose what joins your library"]);
    expect([...html.matchAll(/<em>([^<]+)<\/em><b>([^<]+)<\/b>/g)].map((m) => `${m[1]}: ${m[2]}`)).toEqual([
      "Genre: Literary fiction", "Age category: Adult", "Came out: 2025", "How it did: Did well"]);
    expect(html).toContain(`<b>Why it matches</b><p>${SCOUT_FIND57.why}</p>`);
    expect(html).toContain(">Example only</i>");
    expect(html).toContain(">Coming soon</span>");
    expect(html).not.toMatch(/\bAI\b/);
  });
});
