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
import { GH_DOT, QcListNav, QcNavFind, QcNavSwitch, QcSortGroup, type QcListNavProps } from "./QcNavBar";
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
  it("Find is up to 340px and never under 160px, and gives way before anything else; then the zoom's slider hides (v1.1: the stage glyphs left the band)", () => {
    const css = read("./qcNavBar.css");
    expect(css).toMatch(/\.qcn-find \{ flex: 0 1000 340px; min-width: 160px;/);
    expect(css).toContain('.dbw-band[data-fit="tight"] .dbw-zoom input { display: none; }');
    expect(css).not.toContain("dbw-trk");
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
    expect(page).toContain("<QcNavLead.Provider value={navLead}><QcNavTools.Provider value={navTools}>{p.birds}</QcNavTools.Provider></QcNavLead.Provider>");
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
    expect(band.indexOf("{lead}")).toBeLessThan(band.indexOf('className="dbw-sp"'));
    /* Birds-eye first v1.1 (A): no four-stage track in the band, and no replay in ··· */
    expect(band).not.toContain("Track4");
    expect(db).not.toContain("Replay your campaign");
  });
  it("the List's band reads Birds-eye's colour tokens (stated for `.qcn-band` too), so the two cannot part", () => {
    expect(read("./deskBirds.css")).toMatch(/\.dbw, \.qcn-band, \.qcgh \{\s*--dbw-navy: #2a3a52;/);
  });
  it("the navy bar pins on the lip's cover: the List's cap and Birds-eye's card", () => {
    expect(read("./qcv169.css")).toContain(".qc169-cap { position: sticky; z-index: 20; top: calc(var(--pin-cover, 12px) - 11px);");
    expect(read("./qcNavBar.css")).toContain(".qc151.qc153 .qc153-main > .qc151-be.sa-slip.dbw-host { position: sticky; top: calc(var(--pin-cover, 12px) - 8px); }");
    expect(read("./DeskBirds.tsx")).toContain('getComputedStyle(el).getPropertyValue("--pin-cover")');
  });
});

describe("B — the List's headings", () => {
  const css = read("./deskBirds.css");
  const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, sel).toBeGreaterThan(-1); return css.slice(i, css.indexOf("}", i)); };
  it("B1: the column headings are a pale 40px strip with one #e9e0d4 line, Source Serif 4 600 13.5px in #6b6058", () => {
    const l = read("./qcv169.css");
    expect(l).toContain(".qc151 .qc169.qc169 .qc169-th { box-sizing: border-box; height: 40px; min-height: 0; background: #faf8f4; border-bottom: 1px solid #e9e0d4; }");
    expect(l).toMatch(/\.qc169-thc button \{\s*font: 600 13\.5px\/1\.2 var\(--sp-serif\) !important; color: #6b6058;/);
    expect(l).not.toContain("#e8bdb4;");
  });
  it("B2: every look rule of Birds-eye's group heading names the List's heading too — one set of rules, not a copy", () => {
    expect(rule(".dbw-gh, .qc151.qc153 .qc169 .qcgh.qcgh")).toContain("height: 44px");
    expect(rule(".dbw-gh > .dbw-ghl, .qc151.qc153 .qc169 .qcgh > .dbw-ghl")).toContain("height: 34px; padding: 0 16px");
    expect(rule(".dbw-gh button, .qc151.qc153 .qc169 .qcgh :is(.qcgh-t, .qcgh-n)")).toContain("font: 700 15px var(--dbw-serif) !important; color: var(--dbw-navy) !important");
    expect(rule(".dbw-gh em, .qc151.qc153 .qc169 .qcgh .qcgh-n.qcgh-n")).toContain("color: var(--dbw-muted)");
    expect(rule(".dbw-gh::after, .qc151.qc153 .qc169 .qcgh.qcgh::after")).toContain("background: var(--dbw-edge)");
    /* the typewriter 22px top-level titles are retired */
    expect(read("./queryListDefault.css")).not.toMatch(/qld-top[^{]*\{[^}]*22px/);
  });
  it("B3: an 11px dot for Needs action, No action needed and Closed only, after the chevron in Birds-eye", () => {
    expect(GH_DOT).toEqual({ act: "#dfa697", window: "#cfd5e0", closed: "#aaa59d" });
    expect(rule(".qcgh-dot")).toContain("width: 11px; height: 11px; border-radius: 50%");
    const db = read("./DeskBirds.tsx");
    /* v1.1 B: the dot is What's next's alone (`t.wn`), read once per heading */
    expect(db).toContain("const dot = t.wn ? ghDot(t.k) : undefined;");
    expect(db).toMatch(/\{SV\(IC\.chev, 2\.4\)\}\{dot \? <i className="qcgh-dot" data-qcgh="dot"/);
    const pg = read("./QcPage151.tsx");
    expect(pg).toContain('<div className="qld-top qcgh" data-qld="top" data-qcgh="head" data-g="act">');
    expect(pg).toContain('`qc153-sec${whatsNext ? ` qld-sec ${isAct ? "qld-pile" : "qld-tl qcgh"}` : ""}`');
    expect(pg).toContain("const tl = whatsNext && !isAct;");
  });
});

describe("Birds-eye first v1.1 B — one Sort and Group for both views", () => {
  it("the List's band and Birds-eye's band draw the one QcSortGroup; Birds-eye's comes from the page, before the zoom", () => {
    const nb = read("./QcNavBar.tsx"), pg = read("./QcPage151.tsx"), db = read("./DeskBirds.tsx");
    expect(nb).toMatch(/<QcSortGroup loading=\{p\.loading\} sort=\{p\.sort\} onSort=\{p\.onSort\} group=\{p\.group\} onGroup=\{p\.onGroup\} packageOk=\{p\.packageOk\} \/>/);
    expect(pg).toContain("const navTools = <QcSortGroup loading={p.loading} sort={p.sort} onSort={p.onSort} group={p.group} onGroup={p.onGroup} packageOk={p.packageOk} />;");
    expect(pg).toContain("<QcNavTools.Provider value={navTools}>{p.birds}</QcNavTools.Provider>");
    expect(db).toContain("const tools = useContext(QcNavTools);");
    const at = db.indexOf('className="dbw-band"'), band = db.slice(at, db.indexOf('className="dbw-sc"', at));
    expect(band.indexOf("{tools}")).toBeGreaterThan(band.indexOf("{lead}"));
    expect(band.indexOf("{tools}")).toBeLessThan(band.indexOf('data-dbw="zoom"'));
  });
  it("names its buttons as the List's: \"Sort: …\" and \"Group: …\"", () => {
    const h = renderToStaticMarkup(<QcSortGroup loading={false} sort={{ key: "due", desc: false }} onSort={() => {}} group="status" onGroup={() => {}} packageOk={false} />);
    expect(h).toMatch(/aria-label="Sort: [^"]+"/);
    expect(h).toContain('aria-label="Group: Status"');
  });
  it("Birds-eye's sections are the List's, made by the one function over Birds-eye's rows", () => {
    const q = readFileSync(new URL("../../Queries.tsx", import.meta.url), "utf8");
    expect(q).toContain("const sections151: Section<QcRow>[] = sectionsOf(qcVisible);");
    expect(q).toContain("const birdsSections = sectionsOf(qcBeVisible).map((x) => ({ key: x.key, label: x.label, ids: x.rows.map((r) => r.id) }));");
    expect(q).toContain("sections={birdsSections} group={group1522}");
    expect(q).toContain("const qcBeVisible = qcDesk ? sort138(qcBeRows, qcSort138, opts138) : qcBeRows;");
    const db = read("./DeskBirds.tsx");
    /* the bars still follow What's next; the drawing follows the List */
    expect(db).toContain("const pileOf = useMemo(() => new Map(tops.flatMap((t) => t.piles)");
    expect(db).toContain("const groups = useMemo(() => view.flatMap((t) => t.piles), [view]);");
  });
});
