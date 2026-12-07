/**
 * Comparable titles v57 — unit locks (design-refs/comps-v57/comparable-titles-v57.html). The rendered halves are in
 * tests/e2e/comps57.measure.ts.
 *
 * N4 (unit): a card's ring reads the same x and y as its "Shares x of y" line, for a book (of 10) and a film (of 8); a
 *    comp with an uploaded photo shows the photo and no icon; one without shows its kind's icon. The whole card is one
 *    button, and none of v46/v51's card parts (cover, jacket, wash, meter, postmark, pills, "Add details") is drawn.
 * The header line, the notice's words.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CompRow } from "../../../lib/compsLibrary";
import { matchComp } from "../../../lib/compMatch";
import { MS46, NOW, SEEDED } from "../../../lib/compMatch.fixture";
import { CompCard57 } from "./CompCard57";
import { Ring57 } from "./marks57";
import { compsLine57, noticeLead57, NOTICE_REST57 } from "./compsCopy57";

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

describe("the header line and the notice", () => {
  it("N comps, M of them out with queries; none out; one comp", () => {
    expect(compsLine57(12, 4, "Murphy’s Day Out")).toBe("12 comparable titles for Murphy’s Day Out, 4 of them out with queries");
    expect(compsLine57(12, 0, "Murphy’s Day Out")).toBe("12 comparable titles for Murphy’s Day Out");
    expect(compsLine57(1, 0, "Murphy’s Day Out")).toBe("1 comparable title for Murphy’s Day Out");
  });
  it("the notice's words", () => {
    expect(`${noticeLead57("First go", 5)} ${NOTICE_REST57}`).toBe("First go went out with 5 queries and no comps recorded. Say which comps it mentioned, so they count.");
    expect(noticeLead57("First go", 1)).toBe("First go went out with 1 query and no comps recorded.");
  });
});
