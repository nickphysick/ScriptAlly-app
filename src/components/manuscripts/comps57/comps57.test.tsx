/**
 * Comparable titles v57 — unit locks (design-refs/comps-v57/comparable-titles-v57.html). The rendered halves are in
 * tests/e2e/comps57.measure.ts.
 *
 * N4 (unit): a card's ring reads the same x and y as its "Shares x of y" line, for a book (of 10) and a film (of 8); a
 *    comp with an uploaded photo shows the photo and no icon; one without shows its kind's icon. The whole card is one
 *    button, and none of v46/v51's card parts (cover, jacket, wash, meter, postmark, pills, "Add details") is drawn.
 * v61: the needs-details card (dashed ring, no shares line); the opening card's words, the notice. (v67: no slim row.)
 * (v61's P9 unit half, the slim Scout, is retired with CompsScout61 in v67; v67's Scout is R8, comps67.test.tsx.)
 * v69: "Shares x of y with your book" left the card (the ring keeps its label, now 40 across); the verdict row carries
 *    the "In your letter" pill; a third row says how it is doing (the results bar, a draft, or not used yet).
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CompRow } from "../../../lib/compsLibrary";
import { matchComp } from "../../../lib/compMatch";
import { MS46, NOW, SEEDED } from "../../../lib/compMatch.fixture";
import { CompCard57 } from "./CompCard57";
import type { PanelResults57 } from "./CompPanel57";
import { Ring57 } from "./marks57";
import { noticeLead57 } from "./compsCopy57";
import { NOTICE_REST78 } from "../comps78/compsCopy78";
import { CompsLibrary57 } from "./CompsLibrary57";

const row = (key: keyof typeof SEEDED, url?: string): CompRow => {
  const comp = url ? { ...SEEDED[key], coverUrl: url } : SEEDED[key];
  return { key, index: 0, comp, kind: comp.media === "film" ? "film" : "book", ready: true, where: "none", letters: [], packages: [], queries: [], askedForMore: 0, lastSent: null } as unknown as CompRow;
};
const NONE: PanelResults57 = { sent: 0, more: 0, groups: { full: 0, partial: 0, waiting: 0, closed: 0 }, rows: [], letters: 0 };
const card = (key: keyof typeof SEEDED, url?: string, current = false, results = NONE, r = row(key, url)) =>
  renderToStaticMarkup(<CompCard57 row={r} m={matchComp(r.comp, MS46, NOW)} current={current} hideCurrentPill={false} results={results} onOpen={() => undefined} />);
/* v78: the card's ring is a percentage, round(n / of × 100), its label "Shares n of of, a x% match" */
const ringOf = (html: string) => {
  const m = html.match(/role="img" aria-label="Shares (\d+) of (\d+), a (\d+)% match" data-cp="ring" data-n="(\d+)" data-of="(\d+)"/);
  if (!m) throw new Error("no ring on the card");
  const big = html.match(/<b class="cp78-rgp( is-100)?" aria-hidden="true">(\d+)<small>%<\/small><\/b>/)!;
  return { label: [+m[1], +m[2]], pct: +m[3], data: [+m[4], +m[5]], drawn: +big[2], full: !!big[1] };
};
describe("N4 (unit, v69 → v78) · the ring says what the match says, as a percentage; no shares line on the card", () => {
  it("a book: of 10, the ring's label and data agree with the match, and it reads round(n / of × 100) %", () => {
    const html = card("tidewater");
    const m = matchComp(SEEDED.tidewater, MS46, NOW);
    const r = ringOf(html);
    expect(m.of).toBe(10);
    for (const v of [r.label, r.data]) expect(v).toEqual([m.n, m.of]);
    expect([r.pct, r.drawn]).toEqual([Math.round((m.n / m.of) * 100), Math.round((m.n / m.of) * 100)]);
    expect(html).not.toMatch(/data-cp="shares-line"|with your book|<i aria-hidden="true">of /);
  });
  it("a film: of 8, the same (6 of 8 is 75%)", () => {
    const m = matchComp(SEEDED.crossing, MS46, NOW);
    expect(m.of).toBe(8);
    expect(ringOf(card("crossing")).drawn).toBe(Math.round((m.n / m.of) * 100));
  });
  it("a third rounds (1 of 3 is 33%); 100 carries the smaller class; with no pct the ring still says x of y (the panel's)", () => {
    expect(renderToStaticMarkup(<Ring57 n={1} of={3} pct />)).toContain('aria-label="Shares 1 of 3, a 33% match"');
    expect(renderToStaticMarkup(<Ring57 n={10} of={10} pct />)).toContain('<b class="cp78-rgp is-100" aria-hidden="true">100<small>%</small></b>');
    expect(renderToStaticMarkup(<Ring57 n={9} of={10} />)).toContain('aria-label="Shares 9 of 10" data-cp="ring" data-n="9" data-of="10"><svg');
    expect(renderToStaticMarkup(<Ring57 n={9} of={10} />)).toContain('<b aria-hidden="true">9</b><i aria-hidden="true">of 10</i>');
  });
  it("the arc is n / of of the circle", () => {
    const html = renderToStaticMarkup(<Ring57 n={9} of={10} size={56} />);
    const c = 2 * Math.PI * 24;
    expect(html).toContain(`stroke-dasharray="${(c * 0.9).toFixed(1)} ${c.toFixed(1)}"`);
  });
});

describe("v61/v69 (unit) · a comp that needs details: the dashed ring, a blush dot and “Needs a few details”", () => {
  for (const key of ["bright", "blank"] as const) {
    it(`${key}: "Not checked yet", a dash, no "0 of 10"`, () => {
      const m = matchComp(SEEDED[key], MS46, NOW);
      expect(m.status).toBe("needs");
      const html = card(key);
      expect(html).toContain('<span class="cp57-rg cp61-rg-nd" style="width:40px;height:40px" role="img" aria-label="Not checked yet" data-cp="ring" data-needs="1"><b aria-hidden="true">–</b></span>');
      expect(html).not.toMatch(/aria-label="Shares|of 10|data-cp="shares-line"/);
      expect(html).toContain('data-cp="verdict" data-status="needs"><i class="cp69-dot cp69-dot-b" aria-hidden="true"></i><span>Needs a few details</span>');
    });
  }
  it("a checked comp keeps its ring, 40 across", () => {
    expect(card("tidewater")).toContain('style="width:40px;height:40px" role="img" aria-label="Shares 9 of 10, a 90% match"');
  });
});

describe("v69 (unit) · the third row: how it is doing", () => {
  it("sent: the results bar in the panel's four outcomes, then “x of y asked for more”", () => {
    const r: PanelResults57 = { ...NONE, sent: 5, more: 2, groups: { full: 1, partial: 1, waiting: 2, closed: 1 } };
    const html = card("tidewater", undefined, false, r);
    expect(html).toContain('data-cp="card-foot" data-how="sent"');
    expect(html).toContain('role="img" aria-label="Asked for the full: 1, Asked for a partial: 1, Waiting to hear: 2, Closed with no request: 1" data-cp="card-bar"');
    expect(html.match(/data-cp="seg" data-k="(\w+)"/g)!.map((x) => x.split('"')[3])).toEqual(["full", "partial", "waiting", "closed"]);
    expect(html).toContain('<b data-cp="card-more">2</b> of 5 asked for more');
  });
  it("an empty outcome draws no segment", () => {
    const html = card("tidewater", undefined, false, { ...NONE, sent: 2, groups: { full: 0, partial: 0, waiting: 2, closed: 0 } });
    expect(html.match(/data-cp="seg"/g)).toHaveLength(1);
  });
  it("in a draft letter only: a grey dot and “In a draft letter, not sent yet”", () => {
    const r = { ...row("tidewater"), letters: [{ id: "l1", name: "First go" }] } as unknown as CompRow;
    expect(card("tidewater", undefined, false, NONE, r)).toContain('data-how="draft"><i class="cp69-dot" aria-hidden="true"></i>In a draft letter, not sent yet</span>');
  });
  it("otherwise: a grey dot and “Not used yet”", () => {
    expect(card("tidewater")).toContain('data-how="none"><i class="cp69-dot" aria-hidden="true"></i>Not used yet</span>');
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
    expect(html).toMatch(/^(<link[^>]*>)*<button type="button" class="cp69-kc" data-cp="card"/);
    expect(html).toContain(`title="${SEEDED.tidewater.title}"`);
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).not.toMatch(/<a |tabindex|<input/);
  });
  it("no cover, jacket, wash, meter, postmark, pills or Add details", () => {
    for (const probe of ["cover", "jacket", "wash", "meter", "postmark", "key-pill", "share-pill", "card-fix"]) expect(html).not.toContain(`data-cp="${probe}"`);
    expect(html).not.toContain("Add details");
  });
  it("v69: the ring, then the verdict with the In your letter pill at its end, then how it is doing", () => {
    const at = (s: string) => html.indexOf(s);
    expect(at('data-cp="verdict"')).toBeGreaterThan(at('data-cp="ring"'));
    expect(at('data-cp="card-current"')).toBeGreaterThan(at('data-cp="verdict"'));
    expect(at('data-cp="card-foot"')).toBeGreaterThan(at('data-cp="card-current"'));
    expect(html).toContain('<span class="cp69-kp" data-cp="card-current">In your letter</span></span>');
  });
});

/* v78: the landing page's hero is retired with the landing page (tests/e2e/RETIRED-comps-v69.md) */
describe("the notice", () => {
  it("the notice's words (v78: no \u201cso they count\u201d)", () => {
    expect(`${noticeLead57("First go", 5)} ${NOTICE_REST78}`).toBe("First go went out with 5 queries and no comps recorded. Say which comps it mentioned.");
    expect(noticeLead57("First go", 1)).toBe("First go went out with 1 query and no comps recorded.");
  });
});

describe("P8 (unit) · the dashed tile ends the last group, and is absent at the ceiling", () => {
  const item = (k: keyof typeof SEEDED) => { const r = row(k); return { row: r, m: matchComp(r.comp, MS46, NOW), current: false }; };
  const items = [item("tidewater"), item("salt")];
  const lib = (onAdd: (() => void) | null) => renderToStaticMarkup(
    <CompsLibrary57 groups={[{ key: "a", heading: "A", items: [items[0]] }, { key: "b", heading: "B", items: [items[1]] }]}
      shownCount={2} group="rec" tabId="cp67-tab-all" results={new Map()} onOpen={() => undefined} onAdd={onAdd} />);
  it("one tile, after the last card of the last group", () => {
    const html = lib(() => undefined);
    expect(html.match(/data-cp="add-tile"/g)).toHaveLength(1);
    expect(html).toMatch(/data-group="b">[\s\S]*data-cp="card"[\s\S]*data-cp="add-tile"[^>]*>[\s\S]*<b>Add a comp<\/b><\/button><\/div><\/div>/);
  });
  it("at the 100 ceiling (onAdd null): no tile", () => {
    expect(lib(null)).not.toContain('data-cp="add-tile"');
  });
  it("v69: nothing found says “No comps match that.”", () => {
    expect(renderToStaticMarkup(<CompsLibrary57 groups={[]} shownCount={0} group="rec" tabId="cp67-tab-all" results={new Map()} onOpen={() => undefined} onAdd={null} />))
      .toContain('<p class="cp69-none" data-cp="no-match">No comps match that.</p>');
  });
});
