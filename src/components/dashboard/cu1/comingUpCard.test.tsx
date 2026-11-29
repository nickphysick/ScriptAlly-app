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
import { CU_BIRDS, CU_EMPTY_HEAD, CU_EMPTY_LINE, CU_EMPTY_LINK, CU_TITLE, CU_VERB, cuWhen, type CuItem } from "../../../lib/comingUp";
import { ComingUp } from "./ComingUp";

const NOW = new Date(2026, 10, 28, 12).getTime();
const row = (id: string, status: string, ev: [number, string][], due: number, you = false): BwRow => ({
  id, name: `Agent ${id}`, agency: `Agency ${id}`, status, you, sendBy: you, closed: false, outcome: "", ev: ev.map(([d, s]) => ({ d, status: s })), due,
  fromMs: null, toMs: null, pasts: "", dueMs: NOW + due * DAY,
});
const item = (r: BwRow, kind: CuItem["kind"]): CuItem => ({ r, d: r.due!, kind, verb: CU_VERB[kind], when: cuWhen(r.due!), tip: [`${r.name}, ${r.agency}`, "Queried 1 Nov · reply by Tue 8 Dec"] });
const ITEMS = [
  item(row("a", QueryStatus.QUERIED, [[-63, QueryStatus.QUERIED]], -7), "nudge"),
  item(row("b", QueryStatus.PARTIAL_REQUESTED, [[-40, QueryStatus.QUERIED], [-11, QueryStatus.PARTIAL_REQUESTED]], 3, true), "send-partial"),
];
const render = (items: readonly CuItem[], loading = false) => renderToStaticMarkup(
  <ComingUp loading={loading} items={items} nowMs={NOW} quietDays={42} active={false} onOpen={() => {}} onBirds={() => {}} onLog={() => {}} />);

describe("Coming up v1 — the card", () => {
  it("Expected back's slot and frame: the sand (Queried) band, the typewriter title, the Birds-eye link", () => {
    const h = render(ITEMS);
    expect(h).toContain('data-d2-card="coming-up"');
    expect(h).toContain(`style="background:${STAGE_COLOURS.queried.band}"`);
    expect(h).toMatch(new RegExp(`<h2 class="os-cardttl d2-cardttl">${CU_TITLE}</h2>`));
    expect(h).toContain(`data-cu="birds">${CU_BIRDS.replace("→", "→")}</button>`);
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
  it("no button inside the card's body when it has rows (the rows are the controls)", () => {
    const h = render(ITEMS), body = h.slice(h.indexOf('data-cu="body"'));
    expect(body).not.toContain("<button");
  });
  it("the empty state: its words and the Log a query link", () => {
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
