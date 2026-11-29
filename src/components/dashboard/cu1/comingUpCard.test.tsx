/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard "Coming up" v1 — the card on the page (source render; the slice's geometry is measured in
 * tests/e2e/dashComingUp.measure.ts).
 */
import { describe, it, expect } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryStatus } from "../../../types";
import { STAGE_COLOURS } from "../../../lib/stageColours";
import { DAY, type BwRow } from "../../../lib/birdsWorld";
import { CU_EMPTY_HEAD, CU_EMPTY_LINE, CU_EMPTY_LINK, CU_TITLE, CU_VERB, EB_FOOT, EB_INFO_HEAD, EB_INFO_TEXT, cuWhen, type CuItem } from "../../../lib/comingUp";
import { ComingUp } from "./ComingUp";

const NOW = new Date(2026, 10, 28, 12).getTime();
const row = (id: string, status: string, ev: [number, string][], due: number, you = false): BwRow => ({
  id, name: `Agent ${id}`, agency: `Agency ${id}`, status, you, sendBy: you, closed: false, outcome: "", ev: ev.map(([d, s]) => ({ d, status: s })), due,
  fromMs: null, toMs: null, pasts: "", dueMs: NOW + due * DAY,
});
const item = (r: BwRow): CuItem => ({ r, d: r.due!, verb: CU_VERB, when: cuWhen(r.due!), tip: [`${r.name}, ${r.agency}`, "Queried 1 Nov · reply by Tue 8 Dec"] });
const ITEMS = [
  item(row("a", QueryStatus.QUERIED, [[-63, QueryStatus.QUERIED]], 4)),
  item(row("b", QueryStatus.PARTIAL_SENT, [[-40, QueryStatus.QUERIED], [-11, QueryStatus.PARTIAL_REQUESTED], [-6, QueryStatus.PARTIAL_SENT]], 30)),
];
const render = (items: readonly CuItem[], loading = false) => renderToStaticMarkup(
  <ComingUp loading={loading} items={items} total={items.length} nowMs={NOW} quietDays={42} active={false} onOpen={() => {}} onBirds={() => {}} onLog={() => {}} />);

describe("Coming up v1 — the card", () => {
  it("Expected back's slot and frame: the sand (Queried) band, the typewriter title, See all N → to Birds-eye", () => {
    const h = render(ITEMS);
    expect(h).toContain('data-d2-card="coming-up"');
    expect(h).toContain(`style="background:${STAGE_COLOURS.queried.band}"`);
    expect(h).toMatch(new RegExp(`<h2 class="os-cardttl d2-cardttl">${CU_TITLE}</h2>`));
    /* Dashboard hover v1 — the "→" in a span of its own (it steps on hover); the text is unchanged */
    expect(h).toContain(`data-cu="birds" data-n="${ITEMS.length}">See all ${ITEMS.length} <span class="d2-ar">→</span></button>`);
  });
  it("each row is focusable and opens its query; the glyph is the StatusDot, 15px, with no disc behind it", () => {
    const h = render(ITEMS);
    expect(h.match(/data-cu="row"/g)?.length).toBe(2);
    expect(h.match(/role="button" tabindex="0"/g)?.length).toBe(2);
    const g = h.slice(h.indexOf('data-cu="glyph"'), h.indexOf('data-cu="name"'));
    expect(g).toContain('width="15"');
    expect(g).not.toMatch(/background|border-radius:50%/);
    /* name over agency, in that order */
    expect(h.indexOf(">Agent a<")).toBeLessThan(h.indexOf(">Agency a<"));
  });
  it("no button inside the card's body but the footnote's (the rows are the controls)", () => {
    const h = render(ITEMS), body = h.slice(h.indexOf('data-cu="body"'), h.indexOf('data-cu="foot"'));
    expect(body).not.toContain("<button");
  });
  it("the empty state (With you + Expected back v1, Phase 3): its words and the Log a query link", () => {
    expect([CU_EMPTY_HEAD, CU_EMPTY_LINE, CU_EMPTY_LINK]).toEqual(["No replies expected in the next six weeks.", "Reply dates show here once a query has one. Two weeks past its date, a query moves to With you.", "Log a query"]);
    const h = render([]);
    for (const w of [CU_EMPTY_HEAD, CU_EMPTY_LINE, `>${CU_EMPTY_LINK}<`]) expect(h, w).toContain(w);
    expect(h).toContain('data-empty="1"');
    expect(render([], true)).not.toContain(CU_EMPTY_HEAD);
  });
  it("⚠️ no vertical mark at the bar's end: the card draws no tick", () => {
    const src = readFileSync(new URL("./ComingUp.tsx", import.meta.url), "utf8") + readFileSync(new URL("./comingUp.css", import.meta.url), "utf8");
    expect(src).not.toMatch(/tick"|-tick\b|dtick/);
  });
});

describe("Expected back (With you + Expected back v1) — the head and the footnote", () => {
  const more = (n: number) => renderToStaticMarkup(
    <ComingUp loading={false} items={ITEMS} total={ITEMS.length + n} nowMs={NOW} quietDays={42} active={false} onOpen={() => {}} onBirds={() => {}} onLog={() => {}} />);
  it("the head (v1.1): the title alone on the left, then \"See all N →\" (N every match) opening Birds-eye; no count, no info icon", () => {
    const h = more(2), band = h.slice(0, h.indexOf('data-cu="body"'));
    expect(band).toMatch(/<h2 class="os-cardttl d2-cardttl">Expected back<\/h2><span class="d2-meta"><button[^>]*data-cu="birds" data-n="4">See all 4 <span class="d2-ar">→<\/span></);
    expect(band).not.toContain("d2-cnt");
    expect(band).not.toContain("eb-ib");
    expect(render([])).not.toContain('data-cu="birds"');
  });
  it("the footnote, always under rows: the i and the rule, and no \"N more\" line (v1.1)", () => {
    const h = more(2);
    expect(h).toContain(`data-cu="foot-text">${EB_FOOT}<`);
    expect(h.indexOf('data-eb="info"')).toBeLessThan(h.indexOf('data-cu="foot-text"'));
    expect(h).not.toContain('data-cu="more"');
    expect(h).not.toMatch(/\d+ more, from/);
    expect(render([])).not.toContain('data-cu="foot"');
  });
  it("the popover says only what the code does: no promise that a nudge brings the query back", () => {
    expect(EB_INFO_HEAD).toBe("Replies you're waiting on, soonest first.");
    /* v1.1 wording: the 14 days the nudge waits (`pastGrace`), in the footnote and the popover alike */
    expect(EB_INFO_TEXT).toBe("Two weeks after a reply date passes, the query moves to With you so you can nudge or close it.");
    expect(EB_FOOT).toBe("No reply two weeks after its date? It moves to With you.");
    expect(EB_INFO_TEXT).not.toMatch(/comes back/);
  });
  it("⚠️ the popover is on the page, never in the card: portalled, fixed, on the Escape stack", () => {
    const src = readFileSync(new URL("./EbInfo.tsx", import.meta.url), "utf8"), css = readFileSync(new URL("./comingUp.css", import.meta.url), "utf8");
    expect(src).toMatch(/createPortal\([\s\S]*document\.body\)/);
    expect(src).toContain("useEscapeLayer(open, close, ESC_LEVEL.page)");
    expect(css).toMatch(/^\.eb-pop \{ position: fixed;/m);
    for (const k of ["onPointerEnter", "onFocus", "onClick", "pointerdown"]) expect(src, k).toContain(k);
  });
});
