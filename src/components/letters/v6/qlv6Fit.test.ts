/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v6, Phase 4 — the fit rule and its wiring (the rendered heights are measured in
 * tests/e2e/queryLettersV6.measure.ts, QL6-3 and QL6-4).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fitHeight } from "./deskFit";

const css = readFileSync("src/components/letters/v6/qlv6.css", "utf8");
const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, sel).toBeGreaterThan(-1); return css.slice(i, css.indexOf("}", i)); };

describe("fitHeight: the room rule, else one window tall less the slim bar less 32, never under 440", () => {
  it("below 1100 wide: not fitted", () => expect(fitHeight({ viewportW: 1099, portH: 900, topInPort: 300, stuck: 64 })).toBeNull());
  it("room of 460 or more: the room (the port less the workspace's top less 20)", () => {
    expect(fitHeight({ viewportW: 1920, portH: 1080, topInPort: 330, stuck: 64 })).toBe(730);
    expect(fitHeight({ viewportW: 1440, portH: 810, topInPort: 330, stuck: 64 })).toBe(460);
  });
  it("less room: the port less the slim bar less 32", () => expect(fitHeight({ viewportW: 1288, portH: 660, topInPort: 330, stuck: 64 })).toBe(564));
  it("never under 440", () => expect(fitHeight({ viewportW: 1100, portH: 480, topInPort: 330, stuck: 64 })).toBe(440));
  it("an unmeasured port is not fitted", () => expect(fitHeight({ viewportW: 1440, portH: 0, topInPort: 0, stuck: 0 })).toBeNull());
});

describe("the fitted workspace's CSS: three things scroll on their own", () => {
  it("one height, from --dkh", () => expect(rule(".ql6p .ql6-dk.fit")).toMatch(/height: var\(--dkh\)/));
  it("the list, the desk's left column and the table body each scroll", () => {
    expect(rule(".ql6p .ql6-dk.fit .ql6-tray")).toMatch(/overflow-y: auto/);
    expect(rule(".ql6p .ql6-dk.fit .ql6-dl")).toMatch(/overflow-y: auto/);
    expect(rule(".ql6p .ql6-dk.fit .ql6-dr .ql6-qs")).toMatch(/overflow-y: auto/);
  });
  it("the desk's header, the results and the table's head do not", () => {
    expect(rule(".ql6p .ql6-dk.fit .ql6-dh")).toMatch(/flex: none/);
    expect(rule(".ql6p .ql6-dk.fit .ql6-dr > .ql6-st")).toMatch(/flex: none/);
  });
});

describe("the page fits and reveals", () => {
  it("fits only while it is the page in view, loaded, with a letter on the desk", () =>
    expect(page).toContain("const fitH = useDeskFit(dkRef, active && !loading && !!selLetter);"));
  it("the workspace carries .fit and --dkh from that height", () => {
    expect(page).toContain('className={`ql6-dk${fitH ? " fit" : ""}`}');
    expect(page).toContain('{ "--dkh": `${fitH}px` }');
  });
  it("choosing a letter reveals the workspace", () =>
    expect(page).toContain("const select = (id: string) => { setSelId(id); requestAnimationFrame(() => revealDesk(dkRef.current)); };"));
  it("the measure is read from the scroller each time, never a constant height", () => {
    const fit = readFileSync("src/components/letters/v6/deskFit.ts", "utf8");
    expect(fit).toContain("port.clientHeight");
    expect(fit).toContain("portOf(dk)");
    /* the workspace grid's scroller where there is one, else the nearest ancestor that scrolls (the stage, here) */
    expect(fit).toContain("scrollerOf(el)");
    expect(fit).toMatch(/while \(p && !\/\(auto\|scroll\)\/\.test\(getComputedStyle\(p\)\.overflowY\)\)/);
    expect(fit).not.toMatch(/innerHeight\s*-/);
  });
});
