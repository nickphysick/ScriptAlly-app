/**
 * Landing track card v1 (30 Nov): the source locks on the "Every query tracked" card. Where it lands, and each beat as
 * drawn, is measured in tests/e2e/landingTrackCard.public.ts.
 */
import { describe, it, expect } from "vitest";
import React from "react";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { NO_QUERY_RIM, STAGE_COLOURS, lifeColours, quietBackground, statusBand } from "../lib/stageColours";
import { QueryStatus } from "../types";
import { LANDING_PAPER, TRACK_AGENT, TRACK_BACKS, TRACK_BOOK, TRACK_FOOT, TRACK_MATCHES, TRACK_STAGES, TRACK_STORY, TRACK_TABS, footHtml } from "./trackCard";
import { TRACK_MS } from "./trackCardStory";
import { HeroCard } from "./HeroCard";

const DIR = join(process.cwd(), "src/marketing");
const SELF = "landingTrackCard.test.ts";
const read = (f: string) => readFileSync(join(DIR, f), "utf8");
const bare = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const CARD = ["HeroCard.tsx", "trackCard.ts", "trackCardStory.ts", "trackCard.css"];
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const markup = () => renderToStaticMarkup(React.createElement(HeroCard, { host: { current: null }, variant: "desk" }));

describe("a stage colour is read from the table, never written", () => {
  const hexes = [...new Set([...Object.values(STAGE_COLOURS), NO_QUERY_RIM].flatMap((c) => Object.values(c) as string[]))]
    /* Query card v169: the Offer is the brand's own navy, which is not a stage's alone */
    .filter((h) => h !== STAGE_COLOURS.offer.band);
  const rgbOf = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const files = readdirSync(DIR).filter((f) => /\.(tsx?|css|json)$/.test(f) && f !== SELF);
  it("the sweep is not vacuous", () => { expect(hexes.length).toBeGreaterThan(20); expect(files).toEqual(expect.arrayContaining(CARD)); });
  it("no file in src/marketing writes one, as a hex", () => {
    const hits = files.flatMap((f) => { const s = read(f).toLowerCase(); return hexes.filter((h) => s.includes(h.toLowerCase())).map((h) => `${f}: ${h}`); });
    expect(hits).toEqual([]);
  });
  it("and none of the card's own files writes one as rgb", () => {
    const hits = CARD.flatMap((f) => hexes.filter((h) => { const [r, g, b] = rgbOf(h); return new RegExp(`rgba?\\(\\s*${r}\\s*,\\s*${g}\\s*,\\s*${b}\\b`).test(read(f)); }).map((h) => `${f}: ${h}`));
    expect(hits).toEqual([]);
  });
  it("each stage wears the table's colour", () => {
    expect(Object.fromEntries(Object.entries(TRACK_STAGES).map(([k, s]) => [k, s.band]))).toEqual({
      queried: STAGE_COLOURS.queried.band, partialRequested: STAGE_COLOURS.partial.bandRequested, partialSent: STAGE_COLOURS.partial.band,
      quiet: quietBackground(QueryStatus.PARTIAL_SENT), nudged: STAGE_COLOURS.partial.band, fullRequested: STAGE_COLOURS.full.bandRequested, passed: STAGE_COLOURS.closed.band,
    });
  });
});

describe("the story is the baked one", () => {
  it("beat by beat: day, word, badge, divider, message, chips, date and footer", () => {
    const beats = TRACK_STORY.map((b) => {
      const f = TRACK_FOOT[b.stage];
      return [b.day, TRACK_STAGES[b.stage].word, TRACK_STAGES[b.stage].dir, b.later ?? null, !!b.press, b.msg?.side ?? null, b.msg?.title ?? null, b.msg?.quote ?? null, b.msg?.chips.map((c) => c.text) ?? null, b.msg?.date ?? null, f.title, f.line, f.button, f.primary];
    });
    expect(beats).toEqual([
      [1, "Queried", "out", null, false, "me", "You sent Eleanor your query", null, ["Query letter", "Synopsis", "First 10 pages"], "2 Apr", "Waiting on Eleanor", "Reply expected by 25 Jun", "Record a response", false],
      [37, "Partial requested", "in", "36 days later", false, "them", "Eleanor asked for a partial", null, ["First 3 chapters"], "8 May", "Eleanor asked for a partial", "Send it, then log it here", "Mark partial sent", true],
      [39, "Partial sent", "out", "2 days later", true, "me", "You sent Eleanor the partial", null, ["First 3 chapters"], "10 May", "Waiting on Eleanor", "Reply expected by 30 Jun", "Record a response", false],
      [97, "Gone quiet", null, null, false, null, null, null, null, null, "Eleanor should’ve replied last week", "A nudge is worth sending", "Nudge Eleanor", true],
      [97, "Partial sent", "out", "58 days later", true, "me", "You nudged Eleanor", null, [], "7 Jul", "Waiting on Eleanor", "Nudged today. We’ll remind you in 2 weeks", "Record a response", false],
      [110, "Full requested", "in", "13 days later", false, "them", "Eleanor asked for your full manuscript", "“Loved the first three chapters. Please send the rest when you can.”", ["Full manuscript"], "20 Jul", "Eleanor asked for your full", "Send it, then log it here", "Mark full sent", true],
    ]);
  });
  it("the agent, the book, the tabs and the two behind", () => {
    expect(TRACK_AGENT).toEqual({ ini: "EW", name: "Eleanor Whitfield", agency: "Greenfield Literary" });
    expect([TRACK_BOOK.title, ...TRACK_BOOK.facts]).toEqual(["The Taloned Mr Ripley", "Adult", "Literary fiction", "94,000 words"]);
    expect(TRACK_TABS).toEqual(["Tracking", "Agent", "Materials", "Notes"]);
    expect(TRACK_BACKS.map((b) => [b.name, b.agency, TRACK_STAGES[b.stage].word, TRACK_STAGES[b.stage].dir, b.day, b.foot.title, b.foot.line])).toEqual([
      ["Amira Khan", "Northlight Agency", "Queried", "out", 12, "Waiting on Amira", "Reply expected by 9 Jan"],
      ["Tessa Rowe", "Marlowe & Finch", "Passed", null, 64, "Tessa passed", "Closed on 12 Nov"],
    ]);
    expect(TRACK_BACKS[1].foot.button).toBe("Reopen");
  });
  it("the ref's timings", () => { expect(TRACK_MS).toMatchObject({ letter: 26, chip: 260, rest: 1500, hold: 6000, fade: 700 }); });
});

describe("the card", () => {
  it("draws the quiet footer button with v168's own outline, read from the app's rule", () => {
    const rule = (css: string, sel: string) => css.slice(css.indexOf(sel + " {") + sel.length + 2).split("}")[0].trim();
    const app = readFileSync(join(process.cwd(), "src/components/queries/centre/qcv152card.css"), "utf8"), navy = /--mk-navy:\s*([^;]*);/.exec(read("marketing.css"))![1];
    expect(app).toContain(".qc152 .qc152-rbtn.gh {");
    expect(rule(read("trackCard.css"), ".mk-qc-pile .mk-qc-rbtn.mk-gh").replaceAll("var(--mk-navy)", navy)).toBe(rule(app, ".qc152 .qc152-rbtn.gh"));
    for (const f of Object.values(TRACK_FOOT)) expect(footHtml(f), f.button).toContain(f.primary ? 'class="mk-qc-rbtn mk-nv"' : 'class="mk-qc-rbtn mk-gh"');
  });
  it("draws nothing of the October card", () => {
    expect(text(markup()), "the render is the card").toContain("Full requested");
    for (const f of CARD) for (const gone of ["With you", "With the agent", "mk-lc"]) expect(bare(read(f)), `${f}: ${gone}`).not.toContain(gone);
    for (const gone of ["#f5e6df", "#7c3a2a", "#e2e6e0", "#e6ece3", "#3f5a39"]) expect(CARD.map(read).join("\n"), gone).not.toContain(gone);
  });
  it("never calls an agent he or she", () => {
    const said = text(markup()) + JSON.stringify([TRACK_STORY, TRACK_FOOT, TRACK_BACKS]);
    expect(said).not.toMatch(/\b(he|she|him|her|hers|his)\b/i);
  });
  it("sets the status word in Special Elite 400 at 19px, at two classes", () => {
    expect(/\.mk-qc-pile \.mk-qc-w \{([^}]*)\}/.exec(read("trackCard.css"))?.[1]).toMatch(/font:\s*400 19px\/1 var\(--mk-f-display\)/);
    expect(/--mk-f-display:\s*([^;]*);/.exec(read("marketing.css"))?.[1]).toMatch(/^"Special Elite"/);
  });
  /* Thread lifecycle v2 (L2) — the one mono type is the live step's date pill, the app's own (`.mk-qc-md`) */
  it("has no capital-letter type, and mono only in the live step's date pill", () => {
    const css = bare(read("trackCard.css"));
    expect(css).not.toMatch(/uppercase/);
    const mono = [...css.matchAll(/(?:^|\n)([^{}\n]*)\{[^{}]*--mk-f-mono[^{}]*\}/g)].map((m) => m[1].trim());
    expect(mono).toEqual([".mk-qc-pile.mk-qc-pile--desk .mk-qc-m.mk-now .mk-qc-md"]);
  });
  it("is decoration with nothing to press, and renders the end with no script", () => {
    const h = markup();
    expect(h).toMatch(/^<div class="mk-qc-pile[^>]*aria-hidden="true"/);
    expect(h).not.toMatch(/<(button|a|input)\b|tabindex/);
    for (const s of ["Day 110", "You nudged Eleanor", "Mark full sent"]) expect(h).toContain(s);
    expect(h.match(/data-hc="msg"/g)).toHaveLength(5);
  });
  it("draws Query card thread v1 on the desktop: no airmail, no postmark, one step in focus, the pill on the matching send", () => {
    const h = markup();
    for (const gone of ["mk-air", "mk-qc-pm", "--mk-qc-pmc", "airmail"]) {
      expect(h, gone).not.toContain(gone);
      for (const f of CARD) expect(bare(read(f)), `${f}: ${gone}`).not.toContain(gone);
    }
    expect(bare(read("trackCard.css"))).not.toMatch(/repeating-linear-gradient/);
    expect(h.match(/mk-t mk-now/g), "exactly one step in focus").toHaveLength(1);
    expect(h.match(/mk-t mk-was/g)).toHaveLength(4);
    /* the newest is the agent's full request, theirs is the one tilted */
    expect(/class="mk-qc-m mk-them mk-t mk-now"[\s\S]*?Eleanor asked for your full manuscript/.test(h)).toBe(true);
    /* the partial sent matches the partial asked for (the same First 3 chapters); nothing else does, and nothing says otherwise */
    expect([...TRACK_MATCHES]).toEqual([2]);
    expect(h.match(/Matches what they asked for/g)).toHaveLength(1);
    expect(text(h)).not.toMatch(/does not match|doesn’t match|differs/i);
    /* the phone's pile draws what it drew */
    const phone = renderToStaticMarkup(React.createElement(HeroCard, { host: { current: null }, variant: "phone" }));
    expect(phone).not.toMatch(/mk-now|mk-was|Matches what they asked for/);
  });
  it("draws Query card thread v1.1 on the desktop: the glyph over the date (rows and room now Thread edit v1's)", () => {
    const h = markup(), css = bare(read("trackCard.css"));
    /* C1 — every desk message has one meta column, the glyph first (above) and the date under it; no hidden room copy */
    const metas = h.match(/<span class="mk-qc-ts mk-qc-meta" data-hc="meta"><span class="mk-qc-mg" data-hc="glyph">[\s\S]*?<\/span><span class="mk-qc-md" data-hc="date">/g) ?? [];
    expect(metas).toHaveLength(5);
    expect(h, "no room kept on the last line on the desk").not.toContain("mk-qc-tsp");
    expect(css).toMatch(/\.mk-qc-meta \{[^}]*grid-column: 2;[^}]*align-self: center;[^}]*flex-direction: column;/);
    expect(css).toMatch(/\.mk-qc-mg \{[^}]*width: 18px; height: 18px;/);
    /* Thread edit v1 (BAKED 4, supersedes C2 and C3) — one even gap, no margin on the step in focus; a row only for a wait
       of 14 days or more, 30px, its words centred; the shorter waits stay in the markup, marked, and are not drawn */
    expect(css).toMatch(/\.mk-qc-th \{ gap: 18px; \}/);
    expect(css).toMatch(/\.mk-qc-later \{[^}]*flex: none; height: 30px;/);
    expect(css).toMatch(/\.mk-qc-later\[data-short\] \{ display: none !important; \}/);
    expect(css).not.toMatch(/\.mk-qc-m\.mk-now \{ margin: 10px 0 9px; \}/);
    const rows = h.match(/<div class="mk-qc-later" data-hc="later"( data-short="")?>[^<]*<\/div>/g) ?? [];
    expect(rows.map((r) => [/data-short/.test(r), r.replace(/<[^>]+>/g, "")])).toEqual([[false, "36 days later"], [true, "2 days later"], [false, "58 days later"], [true, "13 days later"]]);
  });
  it("draws Thread lifecycle v2 on the desktop: the live step lined, blocked and tiled; every earlier one settled", () => {
    const h = markup(), css = bare(read("trackCard.css"));
    /* L3 — every message's colours are the app's (lib/stageColours lifeColours, with the landing's paper) */
    const life = TRACK_STORY.flatMap((b) => (b.msg ? [b.msg.life] : []));
    expect(life).toEqual([
      lifeColours(QueryStatus.QUERIED, "me", null, LANDING_PAPER),
      lifeColours(QueryStatus.PARTIAL_REQUESTED, "them", null, LANDING_PAPER),
      lifeColours(QueryStatus.PARTIAL_SENT, "me", null, LANDING_PAPER),
      lifeColours(QueryStatus.QUERIED, "me", "nudge", LANDING_PAPER),
      lifeColours(QueryStatus.FULL_REQUESTED, "them", null, LANDING_PAPER),
    ]);
    expect(life.map((l) => l.tile)).toEqual([STAGE_COLOURS.queried.edge, STAGE_COLOURS.partial.edge, statusBand(QueryStatus.PARTIAL_SENT), STAGE_COLOURS.queried.edge, STAGE_COLOURS.full.edge]);
    expect(h.match(/--mk-qc-lt:/g)).toHaveLength(5);
    /* L2 — live: the ink line, the hard block at 75%, the tilt; the tile over the edge; the date in an ink pill */
    expect(css).toMatch(/\.mk-qc-m\.mk-now \.mk-qc-bx \{[^}]*--mk-qc-e: var\(--mk-ink\);[^}]*border-width: 1\.5px; box-shadow: 5px 6px 0 color-mix\(in srgb, var\(--mk-qc-lk\) 75%, var\(--mk-white\)\);/);
    expect(css).toMatch(/\.mk-qc-m\.mk-now \.mk-qc-bx > \.mk-qc-meta \{ background: var\(--mk-qc-lt\);[^}]*margin: -4px -30px -4px 12px;[^}]*box-shadow: 0 0 0 3px var\(--mk-white\), 0 0 0 4\.2px var\(--mk-ink\);/);
    expect(css).toMatch(/\.mk-qc-m\.mk-now \.mk-qc-md \{ background: var\(--mk-ink\); color: var\(--mk-white\);[^}]*font: 500 11px\/16px var\(--mk-f-mono\);/);
    /* L3 — the agent's settled step: its requested band at half with white, its edge at three quarters */
    expect(css).toMatch(/\.mk-qc-m\.mk-was\.mk-them \.mk-qc-bx \{ --mk-qc-e: color-mix\(in srgb, var\(--mk-qc-le\) 75%, #fff\); --mk-qc-bg: color-mix\(in srgb, var\(--mk-qc-lr\) 50%, #fff\); \}/);
    /* L5 — the matching send: the pill live, "As asked" settled */
    expect(h).toContain('data-hc="as-asked"');
    expect(css).toMatch(/\.mk-qc-m\.mk-was \.mk-qc-ok, \.mk-qc-pile\.mk-qc-pile--desk \.mk-qc-m\.mk-now \.mk-qc-as \{ display: none; \}/);
    /* v1.1's filled newest bubble is gone */
    expect(css).not.toMatch(/--mk-qc-dc|--mk-qc-sx|--mk-qc-soft/);
  });
  it("does not import the app's card or its styles", () => {
    expect(CARD.slice(0, 3).map(read).join("\n")).not.toMatch(/from "\.\.\/components\/(?!shared\/MaterialIcon")|heroCard\.css|qcv1/);
  });
});
