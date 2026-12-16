/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Queries: Birds-eye first v1 — one navy bar tops both views of the desktop Query Centre: the hawk, the switch
 * (Birds-eye, then List), Find, then the view's own controls; Birds-eye opens first; no light bar above the card.
 */
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
/* the hawk's picture is the phone world's constant; its module reaches Firebase, which a node test cannot start */
vi.mock("../../phone/birds/BirdsWorld", () => ({ BW_HAWK: "/images/qc/be-hawk-head.png" }));
import { QcListNav, QcNavFind, QcNavSwitch, type QcListNavProps } from "./QcNavBar";
import { readView150 } from "../../../lib/qc150";
import { FIND_PLACEHOLDER } from "../../../lib/qc153";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const base: QcListNavProps = {
  lead: <><QcNavSwitch view="list" onView={() => {}} loading={false} /><QcNavFind value="" onChange={() => {}} /></>,
  loading: false, showing: 12, sort: { key: "due", desc: false }, onSort: () => {}, group: "attention", onGroup: () => {},
  packageOk: false, onExport: () => {},
};
const nav = (p: Partial<QcListNavProps> = {}) => renderToStaticMarkup(<QcListNav {...base} {...p} />);

describe("the navy bar's switch and Find", () => {
  it("reads Birds-eye, then List, with the light bar's hooks and the getting-started pointer's", () => {
    const h = renderToStaticMarkup(<QcNavSwitch view="birds" onView={() => {}} loading={false} />);
    expect(h).toMatch(/data-qc151="switch" data-qc150="switch"/);
    expect(h.indexOf('data-v="birds"')).toBeLessThan(h.indexOf('data-v="list"'));
    expect(h).toMatch(/aria-pressed="true" data-v="birds"/);
    expect(h).toMatch(/aria-pressed="false" data-v="list"/);
  });
  it("Find keeps its words, its \"/\" hint and its clear button while it holds text", () => {
    const empty = renderToStaticMarkup(<QcNavFind value="" onChange={() => {}} />);
    expect(empty).toContain(`placeholder="${FIND_PLACEHOLDER}"`);
    expect(empty).toMatch(/<kbd aria-hidden="true">\/<\/kbd>/);
    expect(renderToStaticMarkup(<QcNavFind value="ell" onChange={() => {}} />)).toMatch(/aria-label="Clear the search" data-qc151="find-clear"/);
  });
  it("Find is up to 340px and never under 160px, and gives way before anything else; then the stage glyphs hide", () => {
    const css = read("./qcNavBar.css");
    expect(css).toMatch(/\.qcn-find \{ flex: 0 1000 340px; min-width: 160px;/);
    expect(css).toContain('.dbw-band[data-fit="tight"] .dbw-trk { display: none; }');
  });
});

describe("the List's bar", () => {
  it("is Birds-eye's band (the same classes), led by the switch and Find, then Sort, Group and Export as icons", () => {
    const h = nav();
    expect(h).toMatch(/<div class="dbw-band qcn-band" data-qcnav="bar" data-view="list"><span class="dbw-hk qcn-hk"/);
    const order = ["data-qc151=\"switch\"", "data-qc151=\"find\"", "dbw-sp", "data-qcnav=\"sort\"", "data-qcnav=\"group\"", "data-qcnav=\"export\""].map((k) => h.indexOf(k));
    expect(order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1]))).toBe(true);
    expect(h).not.toMatch(/need you|in all|queries sent/);
  });
  it("names each icon by what it holds: \"Sort: …\", \"Group: …\" and Export's old label, disabled at 0", () => {
    const h = nav();
    expect(h).toMatch(/aria-label="Sort: Next date" title="Sort: Next date"/);
    expect(h).toMatch(/aria-label="Group: What’s next" title="Group: What’s next"/);
    expect(h).toMatch(/aria-label="Export 12 queries" title="Export 12 queries"/);
    expect(nav({ showing: 0 })).toMatch(/data-qcnav="export" disabled=""/);
    expect(nav({ group: "none" })).toMatch(/aria-label="Group: None"/);
  });
  it("while Birds-eye is chosen but not yet drawn, the bar keeps the switch and Find alone", () => {
    const h = nav({ controls: false });
    expect(h).toMatch(/data-qc151="switch"/);
    expect(h).not.toMatch(/data-qcnav="(sort|group|export)"/);
  });
});

describe("the page", () => {
  it("opens on Birds-eye: with no view remembered the fallback is Birds-eye", () => {
    expect(readView150()).toBe("birds");
    expect(read("../../../lib/qc150.ts")).toContain('=== "list" ? "list" : "birds"');
  });
  it("draws no light bar above the card in either view, and hands the switch and Find to Birds-eye's band", () => {
    const page = read("./QcPage151.tsx");
    expect(page).not.toMatch(/<QcBar153|qc154-tbw/);
    expect(page).toContain("<QcNavLead.Provider value={navLead}>{p.birds}</QcNavLead.Provider>");
    expect(page).toContain("<ListCap169 sort={p.sort} onSort={p.onSort} nav={listNav} heads={heads} />");
  });
  it("Birds-eye's band holds the lead where \"N queries sent\" was, and the title is gone", () => {
    const db = read("./DeskBirds.tsx");
    expect(db).toContain("const lead = useContext(QcNavLead);");
    expect(db).not.toMatch(/className="dbw-ttl"/);
    const at = db.indexOf('className="dbw-band"');
    expect(at).toBeGreaterThan(-1);
    const band = db.slice(at, db.indexOf('className="dbw-sc"', at));
    expect(band.indexOf('data-dbw="hawk"')).toBeLessThan(band.indexOf("{lead}"));
    expect(band.indexOf("{lead}")).toBeLessThan(band.indexOf('className="dbw-trk"'));
  });
  it("the List's band reads Birds-eye's colour tokens (stated for `.qcn-band` too), so the two cannot part", () => {
    expect(read("./deskBirds.css")).toMatch(/\.dbw, \.qcn-band(, \.qcgh)? \{\s*--dbw-navy: #2a3a52;/);
  });
  it("the navy bar pins on the lip's cover: the List's cap and Birds-eye's card", () => {
    expect(read("./qcv169.css")).toContain(".qc169-cap { position: sticky; z-index: 20; top: calc(var(--pin-cover, 12px) - 11px);");
    expect(read("./qcNavBar.css")).toContain(".qc151.qc153 .qc153-main > .qc151-be.sa-slip.dbw-host { position: sticky; top: calc(var(--pin-cover, 12px) - 8px); }");
    expect(read("./DeskBirds.tsx")).toContain('getComputedStyle(el).getPropertyValue("--pin-cover")');
  });
});
