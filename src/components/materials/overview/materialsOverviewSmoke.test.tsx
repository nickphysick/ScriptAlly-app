/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Render smoke — the Materials overview (`/materials`). See `src/test/pageSmoke.tsx` for why these exist and why they
 * assert almost nothing: one chrome string per state, enough to prove the page is not an empty shell.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import React from "react";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderPage, renderPageSeeded, renderPageSeededWith, setActiveManuscript } from "../../../test/pageSmoke";

vi.mock("../../../lib/db", async () => (await import("../../../test/pageSmoke")).dbMock());
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());
vi.mock("../../toast/ToastProvider", async () => (await import("../../../test/pageSmoke")).toastMock());

import { ADD_ITEMS, ADD_MANUSCRIPT, BACK_BUTTON, HOW_BUTTON, addPath } from "./MaterialsOverviewPage";
import { MaterialsOverviewPage, MO_HEADING, STEPS, TILES, TILE_NONE, Q5_TITLE, Q5_EX_TITLE, Q5_LABEL, STAND_INS, legsOf, fanD, mergeD } from "./MaterialsOverviewPage";

afterEach(() => setActiveManuscript(null));

describe("/materials (the overview) renders", () => {
  it("renders without throwing on an empty shelf, and draws its own heading", () => {
    const html = renderPage(<MaterialsOverviewPage />, "/materials");
    expect(html).toContain(MO_HEADING);
  });

  /* The populated state runs every derivation (versions, letters, packages, the latest query); none of them run on an
     empty shelf, so a throw there would otherwise reach the page unseen. */
  it("renders with a manuscript on file, and names it in the header", () => {
    setActiveManuscript();
    const html = renderPageSeeded(<MaterialsOverviewPage />, "/materials");
    expect(html).toContain(MO_HEADING);
    expect(html).toContain("The Smoke Test");
  });

  /* Loading draws the skeleton in the page's own layout (no spinner), and no box is clickable yet. */
  it("draws the loading skeleton before the collections arrive", () => {
    const html = renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { collectionsReady: false });
    expect(html).toContain('data-mov="skeleton"');
    expect(html).not.toContain('data-mov="s1"');
  });
});

/* v2 (design-refs/materials-overview-v2.html): the page's order, and the sample as its own step — never a box inside
   "What goes with it", never inside the package outline. */
describe("materials overview v2 — the structure", () => {
  const seeded = () => { setActiveManuscript(); return renderPageSeeded(<MaterialsOverviewPage />, "/materials"); };
  const at = (html: string, id: string) => html.indexOf(`data-mov="${id}"`);

  it("draws the tiles, then the steps in the ref's order: 1, 2, the sample, 3, 4, 5", () => {
    const html = seeded();
    const ids = ["tiles", "s1", "s2", "ss", "s3", "s4", "s5"];
    const pos = ids.map((id) => at(html, id));
    expect(pos.every((x) => x >= 0), JSON.stringify(Object.fromEntries(ids.map((id, i) => [id, pos[i]])))).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
    expect(STEPS.map((x) => x.id)).toEqual(["s1", "s2", "ss", "s3", "s4", "s5"]);
    expect(STEPS.find((x) => x.id === "ss")?.n).toBe(0);
  });

  it("the sample has its own step; What goes with it holds three boxes and the outline, no sample", () => {
    const html = seeded();
    const s3 = html.slice(at(html, "s3"), at(html, "s4"));
    expect(s3).not.toContain('data-mov="sample');
    expect(s3.match(/class="mov-xcell"/g)?.length).toBe(3);
    expect(s3).toContain('data-mov="letters-card"');
    expect(s3).toContain('data-mov="synopsis"');
    expect(s3).toContain('data-mov="extras"');
    expect(s3).toContain("These can be saved together as a package");
    expect(s3).toContain("Your letter, your synopsis and anything else you send alongside the sample.");
    const ss = html.slice(at(html, "ss"), at(html, "s3"));
    expect(ss).toContain("A sample is a cut from the front of the version you&#x27;re sending.");
  });

  it("step 5's sentence is the ref's", () => {
    expect(seeded()).toContain("One version, the sample that agent asked for, and the pieces that went with it.");
  });

  it("one trunk between each pair of panels, and no side line for the sample", () => {
    const html = seeded();
    expect(html.match(/data-mov-trunk="/g)?.length).toBe(5);
    expect(html).not.toContain("mov-pass");
    expect(html).not.toContain('data-mov-wire="5-in"');
  });

  it("the lines' legs sit on the columns' centres", () => {
    expect(legsOf(1)).toEqual([12]);
    expect(legsOf(2)).toEqual([6, 18]);
    expect(legsOf(3)).toEqual([4, 12, 20]);
    expect(fanD([4, 12, 20])).toBe("M12 0V20M4 20H20M4 20V44M12 20V44M20 20V44");
    expect(mergeD([6, 18])).toBe("M6 0V24M18 0V24M6 24H18M12 24V44");
  });
});

/* v3 Phase 1 (design-refs/materials-overview-v3.html): the summary tiles under the header, and the slim bar */
describe("materials overview v3 — the summary tiles", () => {
  const seeded = () => { setActiveManuscript(); return renderPageSeeded(<MaterialsOverviewPage />, "/materials"); };
  const tilesOf = (html: string) => { const a = html.indexOf('data-mov="tiles"'); return html.slice(a, html.indexOf('data-mov="card"', a)); };

  it("five tiles in the ref's order, Comparable titles inside Query letters, before the heading", () => {
    const html = seeded();
    const t = tilesOf(html);
    const order = [...t.matchAll(/data-mov="tile-([a-z]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["versions", "letters", "comps", "synopsis", "extras", "packages"]);
    const wrap = t.slice(t.indexOf('data-mov="tile-letters-wrap"'), t.indexOf('data-mov="tile-synopsis"'));
    expect(wrap).toContain('data-mov="tile-comps"');
    expect(html.indexOf('data-mov="tiles"')).toBeLessThan(html.indexOf('mov-jr-h')); /* v4: the header's button says MO_HEADING too */
    expect(TILES.map((x) => x.n)).toEqual(["Versions", "Query letters", "Comparable titles", "Synopsis", "Supplementary", "Packages"]);
  });

  it("a tile is its icon, its count and its name, and nothing else", () => {
    const t = tilesOf(seeded());
    for (const w of ["In use", "to pick", "Open", "mov-flag", "mov-use"]) expect(t, w).not.toContain(w);
    expect(t.match(/class="mov-ot-i"/g)?.length).toBe(6);
    expect(t.match(/class="mov-ot-n"/g)?.length).toBe(6);
    expect((t.match(/class="mov-ot-c"/g)?.length ?? 0) + (t.match(new RegExp(TILE_NONE, "g"))?.length ?? 0)).toBe(6);
  });

  it("an empty shelf: every count is None yet, and every tile is dashed", () => {
    const t = tilesOf(renderPage(<MaterialsOverviewPage />, "/materials"));
    expect(t.match(new RegExp(TILE_NONE, "g"))?.length).toBe(6);
    expect(t).not.toContain('class="mov-ot-c"');
    expect(t.match(/is-z/g)?.length).toBe(6);
  });

  it("the slim bar names all six with short names, and is off until the tiles have gone", () => {
    const html = seeded();
    const a = html.indexOf('data-mov="slimbar"');
    const bar = html.slice(a, html.indexOf("</nav>", a));
    expect([...bar.matchAll(/data-mov="bar-([a-z]+)"/g)].map((m) => m[1])).toEqual(["versions", "letters", "comps", "synopsis", "extras", "packages"]);
    expect([...bar.matchAll(/<span>([^<]+)<\/span>/g)].map((m) => m[1])).toEqual(["Versions", "Letters", "Comps", "Synopsis", "Supplementary", "Packages"]);
    expect(html.slice(html.lastIndexOf("<nav", a), a)).not.toContain("is-on");
  });

  it("step 1 is one row: the drawing, the heading, then the manuscript card, all in the panel's top row", () => {
    const html = seeded();
    const s1 = html.slice(html.indexOf('data-mov="s1"'), html.indexOf('data-mov="s2"'));
    expect(html).toContain(`class="mov-pn is-white is-one" data-mov="s1"`);
    const top = s1.slice(s1.indexOf("mov-pn-top"), s1.indexOf('data-mov-wire="1-down"'));
    const at = (x: string) => top.indexOf(x);
    expect(at('data-mov="art"')).toBeGreaterThan(-1);
    expect(at('data-mov="art"')).toBeLessThan(at("Your manuscript"));
    expect(at("Your manuscript")).toBeLessThan(at('data-mov="manuscript"'));
  });

  it("step 5 is one row: the heading, the count and Open your queries on the left; the latest query's card, drawing inside", () => {
    const html = seeded();
    const s5 = html.slice(html.indexOf('data-mov="s5"'));
    const at = (x: string) => s5.indexOf(x);
    for (const x of ["A query", 'data-mov="query-count"', "Open your queries", Q5_TITLE]) expect(at(x), x).toBeGreaterThan(-1);
    expect(at("Open your queries")).toBeLessThan(at('data-mov="latest"'));
    const card = s5.slice(at('data-mov="latest"'));
    expect(card.indexOf('data-mov="latest-open"')).toBeLessThan(card.indexOf('data-mov="art"'));
    expect(s5).not.toContain("mov-qend-x");
  });

  it("step 5 on day one: No queries yet, Log your first query, and the faded Example with no Package row", () => {
    const s5 = (h: string) => h.slice(h.indexOf('data-mov="s5"'));
    const html = s5(renderPage(<MaterialsOverviewPage />, "/materials"));
    expect(html).toContain("No queries yet");
    expect(html).toContain("Log your first query");
    expect(html).toContain(Q5_EX_TITLE);
    expect(html).toContain("mov-q5-c is-ex");
    expect([...html.matchAll(/<i>([A-Za-z ]+)<\/i><b>([^<]+)<\/b>/g)].map((m) => `${m[1]}: ${m[2]}`))
      .toEqual(["Version: First draft", "Sample: First three chapters", "Letter: Hook-first", "Synopsis: One page"]);
    expect(Q5_LABEL.package).toBe("Package");
  });

  it("the six slots draw their stand-ins, decorative, keeping their names; three mirrored in CSS, three not", () => {
    const html = seeded();
    for (const st of STEPS) {
      const at = html.indexOf(`data-art="${st.art}"`);
      expect(at, st.id).toBeGreaterThan(-1);
      const fig = html.slice(html.lastIndexOf("<figure", at), html.indexOf("</figure>", at));
      expect(fig, st.id).toContain(`src="${STAND_INS[st.id].src}"`);
      expect(fig, st.id).toContain('alt=""');
      expect(fig, st.id).toContain('aria-hidden="true"');
      expect(fig, st.id).toContain("data-art-stand-in");
      expect(fig.includes(" is-fl"), st.id).toBe(STAND_INS[st.id].fl);
      expect(fig, st.id).not.toContain("art-box");
    }
    expect(STEPS.filter((st) => STAND_INS[st.id].fl).map((st) => st.id)).toEqual(["s2", "s3", "s4"]);
    for (const st of STEPS) expect(existsSync(fileURLToPath(new URL(`../../../../public${STAND_INS[st.id].src}`, import.meta.url))), st.id).toBe(true);
  });

  it("the navigator starts hidden: the page opens with the tiles in view", () => {
    const html = seeded();
    expect(html).toContain('class="mov is-top" data-mov="page"');
    const css = readFileSync(fileURLToPath(new URL("./materialsOverview.css", import.meta.url)), "utf8");
    expect(css).toMatch(/\.mov\.is-top \.mov-jnav \{ opacity: 0; pointer-events: none; \}/);
  });

  it("the loading skeleton holds the tile row", () => {
    expect(renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { collectionsReady: false })).toContain('data-mov="tiles-skeleton"');
  });
});

/* v2 Phase 4: the step navigator — the six steps in order, each named, the sample a ring; only on the visible page */
describe("materials overview v2 — the step navigator", () => {
  it("lists 1, 2, the sample's ring, 3, 4, 5, each naming its step", () => {
    setActiveManuscript();
    const html = renderPageSeeded(<MaterialsOverviewPage />, "/materials");
    const at = html.lastIndexOf("<nav", html.indexOf('data-mov="jnav"'));
    const nav = html.slice(at, html.indexOf("</nav>", at));
    expect(nav).toContain('aria-label="Steps on this page"');
    expect([...nav.matchAll(/data-to="([a-z0-9]+)"/g)].map((m) => m[1])).toEqual(["s1", "s2", "ss", "s3", "s4", "s5"]);
    expect([...nav.matchAll(/<i aria-hidden="true">([^<]*)<\/i>/g)].map((m) => m[1])).toEqual(["1", "2", "", "3", "4", "5"]);
    for (const st of STEPS) expect(nav).toContain(`<span>${st.h.replace(/'/g, "&#x27;")}</span>`);
    expect(nav.match(/class="is-ring"/g)?.length).toBe(1);
  });
  it("is not drawn while the page is mounted but not the one showing", () => {
    setActiveManuscript();
    expect(renderPageSeeded(<MaterialsOverviewPage active={false} />, "/materials")).not.toContain('data-mov="jnav"');
  });
});

/* v2 Phase 3: the motion's rules, read off the stylesheet — no var() inside a keyframe, and nothing but transform,
   opacity and clip-path (plus the navigator's colours) ever transitions */
describe("materials overview v2 — the motion's rules", () => {
  const css = readFileSync(fileURLToPath(new URL("./materialsOverview.css", import.meta.url)), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  it("no keyframe reads a custom property", () => {
    const frames = [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)];
    expect(frames.length).toBeGreaterThan(0);
    for (const [, name, body] of frames) expect(body, name).not.toContain("var(");
  });
  it("every motion transition moves only transform, opacity or clip-path", () => {
    const motion = css.slice(css.indexOf(".mov .mov-jr.is-anim"));
    const props = [...motion.matchAll(/transition:\s*([^;}]+)/g)].flatMap((m) => m[1].replace(/\([^)]*\)/g, "").split(",").map((x) => x.trim().split(/\s+/)[0]));
    const allowed = new Set(["transform", "opacity", "clip-path", "none", "background-color", "box-shadow"]);
    expect(props.filter((x) => !allowed.has(x))).toEqual([]);
  });
});

/* v3.1 Phase 4: the loading flash. db.tsx's 6s safety net sets `collectionsReady` with every array still empty, so a page
   gated on it alone drew Day one — step 5's "Example", "No queries yet", "None yet" on every tile — over a real account
   whose reads were still in flight. The page waits on `materialsReady` (every read it draws from has delivered, never set
   by the net). Held in that state, none of Day one's words and no 0 count may show: only the skeleton. */
describe("materials overview v3.1 — data held in loading", () => {
  it("with the net fired (collectionsReady) but the reads not in, draws the skeleton and none of Day one", () => {
    setActiveManuscript();
    const html = renderPageSeededWith(<MaterialsOverviewPage />, "/materials", {
      collectionsReady: true, materialsReady: false, queries: [], versions: [], packages: [], activities: [],
    });
    expect(html).toContain('data-mov="skeleton"');
    expect(html).toContain('data-mov-state="loading"');
    for (const s of ["Example", "No queries yet", TILE_NONE, Q5_EX_TITLE, 'data-mov-state="day-one"']) expect(html, s).not.toContain(s);
    expect(html).not.toMatch(/data-count="0"/);
    expect(html).not.toMatch(/>0<\/b>/);
  });

  it("once every read is in and truly empty, Day one draws", () => {
    setActiveManuscript();
    const html = renderPageSeededWith(<MaterialsOverviewPage />, "/materials", {
      collectionsReady: true, materialsReady: true, queries: [], versions: [], packages: [], activities: [],
    });
    expect(html).toContain("No queries yet");
    expect(html).toContain(TILE_NONE);
  });
});

/* v4 Phase 1 (brief 3, materials-four-tabs-v1): the navy header in both states */
describe("materials overview v4 — the header", () => {
  const head = (html: string) => html.slice(html.indexOf('data-wsnh="header"'), html.indexOf('data-mov="tiles"') > 0 ? html.indexOf('data-mov="tiles"') : undefined);
  it("titled Materials, with the stack-of-boxes hawk in the drawing's slot (no placeholder)", () => {
    setActiveManuscript();
    const h = head(renderPageSeeded(<MaterialsOverviewPage />, "/materials"));
    expect(h).toContain(">Materials<");
    expect(h).toContain('src="/images/packages/packages-hero-boxes.png"');
    expect(h).not.toContain("art-phk");
  });
  it("up and running: the book's line, + Add material and How everything comes together", () => {
    setActiveManuscript();
    const h = head(renderPageSeeded(<MaterialsOverviewPage />, "/materials"));
    expect(h).toContain("Everything saved for The Smoke Test");
    expect(h).toContain(">+ Add material<");
    expect(h).toContain(`>${HOW_BUTTON}<`);
    expect(h).not.toContain(BACK_BUTTON);
  });
  it("day one with a manuscript: the line and + Add material, no How button", () => {
    setActiveManuscript();
    const h = head(renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { queries: [] }));
    expect(h).toContain("Everything saved for The Smoke Test");
    expect(h).toContain(">+ Add material<");
    expect(h).not.toContain(HOW_BUTTON);
  });
  it("no manuscript: where things will live, and + Add your manuscript", () => {
    const h = head(renderPage(<MaterialsOverviewPage />, "/materials"));
    expect(h).toContain("Everything you send to agents will live here");
    expect(h).toContain(`>${ADD_MANUSCRIPT}<`);
    expect(h).not.toContain(">+ Add material<");
  });
  it("+ Add material is the Materials page's own menu: the four shelves' add journeys", () => {
    expect(ADD_ITEMS.map((x) => [x.k, x.label])).toEqual([
      ["letters", "A query letter"], ["comps", "A comparable title"], ["synopses", "A synopsis"], ["supplementary", "A supplementary material"],
    ]);
    expect(addPath("supplementary")).toBe("/materials/library?new=supplementary");
  });
});
