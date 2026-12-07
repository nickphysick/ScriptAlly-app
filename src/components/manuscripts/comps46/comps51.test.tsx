/**
 * Comparable titles v51 — unit locks (design-refs/comps-v51/comparable-titles-v51.html).
 *
 * M2 (unit): the cloth colour is the ref's own — `hsh()` and `CLOTH` are read out of the reference file and run beside
 *    the port, so the port cannot drift from the design without this going red — the same title always gets the same
 *    colour, and every title gets one of the five.
 * The typed jacket is decoration (aria-hidden) and carries the title, the author (a film's "dir. " dropped) and the
 * kind's icon; a cover with a URL draws the picture and no jacket; the blank white panel is gone.
 * M3 (unit) is RETIRED with comps v57 Phase 2: the card's meter and wash were removed (design-refs/comps-v57/); the card's
 * shares are its ring now (comps57/comps57.test.tsx, N4).
 * M6 (unit) is RETIRED with comps v57 Phase 4: the Scout's side column was removed; the Scout is one banded card at the
 * foot of the page now, and its pictures-of-buttons lock moved with it (comps57/comps57.test.tsx, N7).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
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
