/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v7, Phases 3–4 — locks on the Results tab's hero card, stat row and sand band, the table head at 400
 * and under, and the workspace's size rule (pure). The rendered page: tests/e2e/queryLettersV7.measure.ts.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryStatus } from "../../../types";

vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());

import { GROUP_MARK, HeroV7, QueriesBand } from "./ResultsV7";
import { NOT_SENT_LINE } from "../v6/DeskResults";
import { MIN_ROWS, SIZE_FLOOR, SIZE_LESS, rowsShortfall, visibleHeight, workspaceHeight } from "./workspaceSize";

const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
const css = readFileSync("src/components/letters/v7/qlv7.css", "utf8");
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, sel).toBeGreaterThan(-1); return css.slice(i, css.indexOf("}", i)); };

describe("the hero card", () => {
  const h = renderToStaticMarkup(<HeroV7 sent={33} more={15} groups={{ full: 9, partial: 6, waiting: 10, closed: 8 }} />);
  it("the big typewriter line", () => expect(text(h)).toMatch(/^15 of 33 asked for more\./));
  it("the bar: four parts in order, each as wide as its count", () => {
    const parts = [...h.matchAll(/data-ql6="bar-part" data-k="(\w+)" data-n="(\d+)"/g)].map((m) => `${m[1]}:${m[2]}`);
    expect(parts).toEqual(["full:9", "partial:6", "waiting:10", "closed:8"]);
    /* v9: still as wide as its count, now in the Full stage's band with its edge inside (lib/stageColours) */
    expect(h).toMatch(/class="ql7-k-full" style="flex:9;background:#b9c9da;box-shadow:inset 0 0 0 1px #9fb3c8"/);
  });
  it("the four counts: the status mark, the number, the lower-case label", () => {
    expect(text(h)).toContain("9 asked for the full 6 asked for a partial 10 waiting to hear 8 closed with no request");
    expect((h.match(/data-ql7="stat"/g) ?? []).length).toBe(4);
    expect(GROUP_MARK).toEqual({ full: QueryStatus.FULL_REQUESTED, partial: QueryStatus.PARTIAL_REQUESTED, waiting: QueryStatus.QUERIED, closed: QueryStatus.REJECTED });
  });
  it("the bar's colours on the pale card", () => {
    expect(rule(".ql7p .ql7-k-full")).toContain("#2a3a52");
    expect(rule(".ql7p .ql7-k-partial")).toContain("#8493aa");
    expect(rule(".ql7p .ql7-k-waiting")).toContain("background: #fff; box-shadow: inset 0 0 0 1px #c3cfdd");
    expect(rule(".ql7p .ql7-k-closed")).toContain("#c5ccd6");
  });
  it("the card is the With you lead card's tint and radius; the stat row is the Dashboard header's", () => {
    expect(rule(".ql7p .ql7-hero")).toMatch(/border-radius: 12px; background: var\(--ql7-hero\)/);
    expect(rule(".ql7p .ql7-srow")).toContain("gap: 6px 22px");
    expect(rule(".ql7p .ql7-srow b")).toContain("font: 400 22px/1 var(--sp-type)");
  });
  it("early days below 10, at the app's wording; none at 33", () => {
    expect(renderToStaticMarkup(<HeroV7 sent={4} more={1} groups={{ full: 0, partial: 1, waiting: 3, closed: 0 }} />)).toContain("Early days: only 4 sent so far");
    expect(h).not.toContain('data-ql6="early"');
  });
  it("nothing sent: v6's not-sent text in place of the card", () => {
    const g = renderToStaticMarkup(<HeroV7 sent={0} more={0} groups={{ full: 0, partial: 0, waiting: 0, closed: 0 }} />);
    expect(text(g)).toBe(`Not sent yet ${NOT_SENT_LINE}`);
    expect(g).not.toContain('data-ql7="hero"');
  });
});

describe("the sand band", () => {
  it("the heading at the left, the attached line at the right", () => {
    expect(text(renderToStaticMarkup(<QueriesBand sent={33} attached={6} />))).toBe("Queries it’s gone with 6 of 33 have the letter you sent attached");
    expect(text(renderToStaticMarkup(<QueriesBand sent={0} attached={0} />))).toBe("Queries it’s gone with");
    expect(rule(".ql7p .ql7-qband")).toContain("background: var(--ql7-sand)");
  });
});

describe("the table head never goes", () => {
  it("at 400 and under it is Agent at the left and Status at the right", () => {
    const i = css.indexOf("@container ql6dr (max-width: 400px)");
    const block = css.slice(i, css.indexOf("\n}", i));
    expect(block).toContain(".ql7p .ql6-qrow.ql6-th { display: flex; justify-content: space-between;");
    expect(block).toMatch(/\.ql6-th > \.ql6-qd, [^{]*\.ql6-th > \.ql6-thl, [^{]*\.ql6-th > \.ql6-qa3 \{ display: none !important; \}/);
  });
});

describe("the workspace's size (replaces v6's fit)", () => {
  it("one window tall less 32 and the sticky chrome, never under 640; nothing below 1100", () => {
    expect(workspaceHeight({ viewportW: 1440, portH: 836, stuck: 0 })).toBe(836 - SIZE_LESS);
    expect(workspaceHeight({ viewportW: 1440, portH: 836, stuck: 52 })).toBe(836 - 52 - 32);
    expect(workspaceHeight({ viewportW: 1288, portH: 586, stuck: 0 })).toBe(SIZE_FLOOR);
    expect(workspaceHeight({ viewportW: 1099, portH: 900, stuck: 0 })).toBeNull();
    expect(SIZE_FLOOR).toBe(640);
  });
  it("the window height the scroller shows", () => {
    expect(visibleHeight({ top: 64, bottom: 1000 }, 900)).toBe(836);
  });
  it("Results: the body grows to four full rows when the letter has four or more", () => {
    expect(MIN_ROWS).toBe(4);
    expect(rowsShortfall({ rows: 33, rowH: 57, pad: 14, bodyH: 100, curH: 640, baseH: 640 })).toBe(4 * 57 + 14 - 100);
    expect(rowsShortfall({ rows: 33, rowH: 57, pad: 14, bodyH: 400, curH: 640, baseH: 640 })).toBe(0);
    expect(rowsShortfall({ rows: 3, rowH: 57, pad: 14, bodyH: 50, curH: 640, baseH: 640 })).toBe(0);
    /* stable once grown: measured at the grown height it asks for the same total */
    const grown = 4 * 57 + 14 - 100;
    expect(rowsShortfall({ rows: 33, rowH: 57, pad: 14, bodyH: 100 + grown, curH: 640 + grown, baseH: 640 })).toBe(grown);
  });
  it("no inner area contains the wheel, and nothing sets overflow hidden on the page", () => {
    expect(css).not.toMatch(/overscroll-behavior:\s*contain;/);
    const v6 = readFileSync("src/components/letters/v6/qlv6.css", "utf8");
    expect(v6).not.toMatch(/overscroll-behavior:\s*contain;/);
    const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");
    expect(page).not.toMatch(/overflow\s*[:=]\s*["']?hidden/);
  });
});
