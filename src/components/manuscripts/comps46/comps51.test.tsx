/**
 * Comparable titles v51 — unit locks (design-refs/comps-v51/comparable-titles-v51.html).
 *
 * M2 (unit): the cloth colour is the ref's own — `hsh()` and `CLOTH` are read out of the reference file and run beside
 *    the port, so the port cannot drift from the design without this going red — the same title always gets the same
 *    colour, and every title gets one of the five.
 * The typed jacket is decoration (aria-hidden) and carries the title, the author (a film's "dir. " dropped) and the
 * kind's icon; a cover with a URL draws the picture and no jacket; the blank white panel is gone.
 * M3 (unit): the card's meter has `of` segments, `n` filled, in compMatch's order; the wash is first, aria-hidden, and
 * draws the cover's own URL (lazily) or the jacket.
 * M6 (unit): the Scout's two pictures of buttons are aria-hidden spans, never buttons; the example (no cover image) shows
 * the typed jacket; the five pills are the first five shared, by heading; the three lines; one real button.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CompRow } from "../../../lib/compsLibrary";
import { matchComp } from "../../../lib/compMatch";
import { MS46, NOW, SEEDED } from "../../../lib/compMatch.fixture";
import { CompCard46 } from "./CompCard46";
import { CompsDesk46, SCOUT_EXAMPLE } from "./CompsDesk46";
import { CLOTH51, Cover46, Jacket51, clothFor, hsh51, jacketBy } from "./marks46";

const REF = readFileSync(resolve(__dirname, "../../../../design-refs/comps-v51/comparable-titles-v51.html"), "utf8");
/** the ref's `CLOTH` and `hsh` lines, run as the ref runs them */
const refLine = (start: string) => {
  const line = REF.split("\n").find((l) => l.startsWith(start));
  if (!line) throw new Error(`the reference has no line starting ${start}`);
  return line;
};
// eslint-disable-next-line @typescript-eslint/no-implied-eval
const ref = new Function(`${refLine("const CLOTH=")}\n${refLine("const hsh=")}\nreturn { CLOTH, hsh };`)() as { CLOTH: string[]; hsh: (s: string) => number };

const TITLES = ["The Tidewater Line", "Last Crossing", "Salt Road", "Bright Water", "Kestrel Hour", "Blank", "Harbour Lights Out",
  "Murphy’s Day Out", "Ó Ríordáin’s Ferry", "日本の海", "A", "", "The Book of 🌊 Tides"];

describe("M2 · the cloth colour (unit)", () => {
  it("the port's five colours are the ref's, in its order", () => {
    expect([...CLOTH51]).toEqual(ref.CLOTH);
  });
  it("the port's hash is the ref's, title for title", () => {
    for (const t of TITLES) expect(hsh51(t), t).toBe(ref.hsh(t));
  });
  it("the same title always gets the same colour, and it is the ref's colour for that title", () => {
    for (const t of TITLES) {
      expect(clothFor(t)).toBe(clothFor(t));
      expect(clothFor(t), t).toBe(ref.CLOTH[ref.hsh(t) % ref.CLOTH.length]);
    }
  });
  it("any title gets one of the five", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const c = clothFor(`Title number ${i} ${"x".repeat(i % 7)}`);
      expect(CLOTH51).toContain(c);
      seen.add(c);
    }
    /* and the hash spreads: all five are reached */
    expect(seen.size).toBe(5);
  });
});

describe("the typed jacket and the cover", () => {
  it("the jacket is aria-hidden and carries the title, the author and the kind's icon, on the title's cloth", () => {
    const html = renderToStaticMarkup(<Jacket51 title="Last Crossing" author="dir. Tom Arden" kind="film" />);
    expect(html).toMatch(/^<span class="cp51-jk" aria-hidden="true"/);
    expect(html).toContain(">Last Crossing<");
    expect(html).toContain(">Tom Arden<");
    expect(html).not.toContain("dir. ");
    expect(html).toContain('data-icon="film"');
    expect(html).toContain(`--jk-bg:${clothFor("Last Crossing")}`);
    expect(jacketBy("  dir. Ana Ruiz ")).toBe("Ana Ruiz");
    expect(jacketBy(undefined)).toBe("");
  });
  it("a cover with a URL draws the picture (lazily) and no jacket; without one, the jacket and no blank panel", () => {
    const withUrl = renderToStaticMarkup(<Cover46 url="https://example.test/c.jpg" kind="book" title="Salt Road" author="Imogen Hale" />);
    expect(withUrl).toContain('<img class="cp46-cv" alt="" src="https://example.test/c.jpg" loading="lazy"/>');
    expect(withUrl).not.toContain("cp51-jk");
    const none = renderToStaticMarkup(<Cover46 url={null} kind="tv" title="Blank" />);
    expect(none).toContain('class="cp46-cvi is-jk"');
    expect(none).toContain("cp51-jk");
    expect(none).not.toContain("is-none");
    expect(none).not.toContain("<img");
  });
});

describe("M3 (unit) · the share meter, and the card's wash", () => {
  const row = (key: keyof typeof SEEDED, comp = SEEDED[key]): CompRow =>
    ({ key, index: 0, comp, kind: comp.media === "film" ? "film" : "book", ready: true, where: "none", letters: [], packages: [], queries: [], askedForMore: 0, lastSent: null } as unknown as CompRow);
  const card = (key: keyof typeof SEEDED, url?: string) => {
    const r = row(key, url ? { ...SEEDED[key], coverUrl: url } : SEEDED[key]);
    return renderToStaticMarkup(<CompCard46 row={r} m={matchComp(r.comp, MS46, NOW)} current={false} hideCurrentPill={false}
      pillsOpen={false} onTogglePills={() => undefined} onOpen={() => undefined} onFix={() => undefined} />);
  };
  const meter = (html: string) => {
    const m = html.match(/<span class="cp51-pips" aria-hidden="true" data-cp="meter">(.*?)<\/span>/);
    if (!m) throw new Error("no meter on the card");
    const segs = m[1].match(/<i[^>]*><\/i>/g) ?? [];
    return { all: segs.length, on: segs.filter((x) => x.includes('class="is-on"')).length, order: segs.map((x) => x.match(/data-k="([^"]+)"/)![1]) };
  };
  it("a book: 10 segments, as many filled as it shares, in the compare order", () => {
    const m = matchComp(SEEDED.tidewater, MS46, NOW);
    const got = meter(card("tidewater"));
    expect([got.all, got.on]).toEqual([m.of, m.n]);
    expect([got.all, got.on]).toEqual([10, 9]);
    expect(got.order).toEqual(m.items.map((i) => i.k));
  });
  it("a film: 8 segments, 6 filled", () => {
    const got = meter(card("crossing"));
    expect([got.all, got.on]).toEqual([8, 6]);
  });
  it("the wash comes first, is aria-hidden, and draws the cover's own URL lazily (or the jacket)", () => {
    const withUrl = card("tidewater", "https://example.test/t.jpg");
    expect(withUrl).toMatch(/^<div class="cp46-ct"[^>]*><span class="cp51-wash" aria-hidden="true" data-cp="wash"><span><img alt="" src="https:\/\/example.test\/t.jpg" loading="lazy"\/>/);
    expect(withUrl.split('src="https://example.test/t.jpg"').length - 1).toBe(2);
    expect(card("crossing")).toMatch(/<span class="cp51-wash" aria-hidden="true" data-cp="wash"><span><span class="cp51-jk" aria-hidden="true"/);
  });
});

describe("M6 (unit) · the Scout's preview of one find", () => {
  const noop = () => undefined;
  const html = renderToStaticMarkup(<CompsDesk46 items={[]} groups={[]} shownCount={0} show={"all" as never} group={"rec" as never} sort={"own" as never}
    find="" findRef={null} notice={null} openPills={new Set()} canAdd book={MS46} now={NOW} scoutAsked={false}
    onShow={noop} onGroup={noop} onSort={noop} onFind={noop} onClear={noop} onTogglePills={noop} onOpen={noop} onFix={noop}
    onWhy={noop} onAdd={noop} onChooseComps={noop} onLater={noop} onScout={noop} />);
  const scout = html.slice(html.indexOf('data-cp="scout"'));
  const ex = matchComp(SCOUT_EXAMPLE, MS46, NOW);
  it("the example has no cover image, so it shows the typed jacket, 120 × 180, under a wash", () => {
    expect(SCOUT_EXAMPLE.coverUrl).toBeUndefined();
    expect(scout).toContain('class="cp46-cvi is-jk is-scout"');
    expect(scout).toMatch(/data-cp="scout-example"><span class="cp51-wash" aria-hidden="true"/);
  });
  it("its words, its meter and the first five things it shares, by heading", () => {
    expect(scout).toContain(">Harbour Lights Out</b>");
    expect(scout).toContain(">Tess Cavanagh · 2025</em>");
    expect(scout).toContain(`Shares <b data-cp="shares-n">${ex.n} of ${ex.of}</b>`);
    const pills = [...scout.matchAll(/data-cp="scout-pill" data-k="[^"]+">.*?<\/svg>([^<]+)<\/span>/g)].map((m) => m[1]);
    expect(pills).toEqual(ex.items.filter((i) => i.ok).slice(0, 5).map((i) => i.label));
    expect(pills).toHaveLength(5);
  });
  it("“Add to my library” and “Not for me” are pictures: aria-hidden spans, never buttons, never focusable", () => {
    const acts = scout.match(/<div class="cp51-spv-act" aria-hidden="true" data-cp="scout-acts">(.*?)<\/div>/);
    expect(acts?.[1]).toBe('<span class="cp51-sw-add">Add to my library</span><span class="cp51-sw-no">Not for me</span>');
    expect(acts![1]).not.toMatch(/<button|<a |tabindex|href=/);
  });
  it("the three lines, then “Tell me when it’s ready”, the only button in the Scout's body", () => {
    const facts = [...scout.matchAll(/<li><span class="cp51-sf-i" aria-hidden="true">.*?<\/span><span>([^<]+)<\/span><\/li>/g)].map((m) => m[1]);
    expect(facts).toEqual(["Looks through books, films and TV from the last five years", "Checks every find against your manuscript", "You choose what joins your library"]);
    expect([...scout.matchAll(/<button[^>]*>([^<]*)</g)].map((m) => m[1])).toEqual(["Tell me when it’s ready"]);
  });
});
