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
import { MaterialsOverviewPage, MO_HEADING, STEPS, TILES, TILE_DIM, Q5_TITLE, Q5_EX_TITLE, Q5_LABEL, STAND_INS, legsOf, fanD, mergeD } from "./MaterialsOverviewPage";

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
/* v4: up and running reaches the journey through "How everything comes together" (`startHow` here) */
describe("materials overview v2 — the structure", () => {
  const seeded = () => { setActiveManuscript(); return renderPageSeeded(<MaterialsOverviewPage startHow />, "/materials"); };
  const at = (html: string, id: string) => html.indexOf(`data-mov="${id}"`);

  it("draws the steps in the ref's order: 1, 2, the sample, 3, 4, 5 (v4: the journey view has no tiles)", () => {
    const html = seeded();
    const ids = ["s1", "s2", "ss", "s3", "s4", "s5"];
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
    /* v4: the outline's label is on the outline round steps 1 to 3, after step 3 (not inside it); step 3's words are the ref's */
    expect(s3).toContain("Your pick of each is saved together as a package");
    expect(s3).toContain("Your query letter and the comparable titles it mentions, a synopsis, and anything else an agent asks for, like an author bio or a chapter outline.");
    const ss = html.slice(at(html, "ss"), at(html, "s3"));
    expect(ss).toContain("A sample is a cut from the front of the version you&#x27;re sending.");
  });

  it("step 5's sentence is the ref's", () => {
    expect(seeded()).toContain("One version, the sample that agent asked for, and the pieces that went with it.");
  });

  it("one trunk between each pair of panels, and no side line for the sample (v4: Packages to A query is the two-into-one)", () => {
    const html = seeded();
    expect([...html.matchAll(/data-mov-trunk="([^"]+)"/g)].map((m) => m[1])).toEqual(["1-2", "2-s", "s-3", "3-4"]);
    expect(html.indexOf('data-mov="merge"')).toBeGreaterThan(at(html, "s4"));
    expect(html.indexOf('data-mov="merge"')).toBeLessThan(at(html, "s5"));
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
  const seeded = () => { setActiveManuscript(); return renderPageSeeded(<MaterialsOverviewPage startHow />, "/materials"); };
  const tilesOf = (html: string) => { const a = html.indexOf('data-mov="tiles"'); return html.slice(a, html.indexOf('data-mov="card"', a)); };

  it("five tiles in the ref's order, Comparable titles inside Query letters, before the heading", () => {
    /* v4: the tiles and the journey together are day one's (the journey view has no tiles) */
    setActiveManuscript();
    const html = renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { queries: [] });
    const t = tilesOf(html);
    const order = [...t.matchAll(/data-mov="tile-([a-z]+)"/g)].map((m) => m[1]).filter((k) => k !== "add");
    expect(order).toEqual(["versions", "letters", "comps", "synopsis", "extras", "packages"]);
    const wrap = t.slice(t.indexOf('data-mov="tile-letters-wrap"'), t.indexOf('data-mov="tile-synopsis"'));
    expect(wrap).toContain('data-mov="tile-comps"');
    expect(html.indexOf('data-mov="tiles"')).toBeLessThan(html.indexOf('mov-jr-h')); /* v4: the header's button says MO_HEADING too */
    expect(TILES.map((x) => x.n)).toEqual(["Versions", "Query letters", "Comparable titles", "Synopses", "Supplementary", "Packages"]);
  });

  it("a tile is its icon, its count and its name, then its strip (v4)", () => {
    setActiveManuscript();
    const html = renderPageSeeded(<MaterialsOverviewPage />, "/materials");
    const t = html.slice(html.indexOf('data-mov="tiles"'), html.indexOf('data-mov="running"'));
    for (const w of ["to pick", "mov-flag", "mov-use"]) expect(t, w).not.toContain(w);
    expect(t.match(/class="mov-ot-i"/g)?.length).toBe(6);
    expect(t.match(/class="mov-ot-n"/g)?.length).toBe(6);
    expect(t.match(/class="mov-ot-c[ "]/g)?.length).toBe(6);
    expect(t.match(/class="mov-ot-u"/g)?.length).toBe(5);
  });

  it("no manuscript: every count is greyed (a dash since Materials fixes v2); every tile is dashed and dim and reads Once your manuscript is in (v4)", () => {
    const t = tilesOf(renderPage(<MaterialsOverviewPage />, "/materials"));
    expect(t.match(/class="mov-ot-c is-zero"/g)?.length).toBe(6);
    expect(t.match(new RegExp(TILE_DIM, "g"))?.length).toBe(5);
    expect(t.match(/ is-dim/g)?.length).toBe(5);
    expect(t).not.toContain("<button");
  });

  it("v4: the slim bar is gone", () => {
    const html = seeded();
    for (const w of ["slimbar", "mov-sbar", "mov-sbw", "bar-versions"]) expect(html, w).not.toContain(w);
    const css = readFileSync(fileURLToPath(new URL("./materialsOverview.css", import.meta.url)), "utf8");
    expect(css).not.toMatch(/\.mov-sbar|\.mov-sbw/);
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

  it("step 5 on day one: No queries yet, Log a query once there is a manuscript (v4), and the faded Example with no Package row", () => {
    const s5 = (h: string) => h.slice(h.indexOf('data-mov="s5"'));
    expect(s5(renderPage(<MaterialsOverviewPage />, "/materials"))).not.toContain("Log a query");
    setActiveManuscript();
    const html = s5(renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { queries: [] }));
    expect(html).toContain("No queries yet");
    expect(html).toContain(">Log a query<");
    expect(html).not.toContain("Log your first query");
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
    expect(html).toContain('class="mov pk65-margins mgr is-top" data-mov="page"');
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
    const html = renderPageSeeded(<MaterialsOverviewPage startHow />, "/materials");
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
    for (const s of ["Example", "No queries yet", TILE_DIM, Q5_EX_TITLE, 'data-mov-state="day-one"']) expect(html, s).not.toContain(s);
    expect(html).not.toMatch(/data-count="0"/);
    expect(html).not.toMatch(/>0<\/b>/);
  });

  it("once every read is in and truly empty, Day one draws", () => {
    setActiveManuscript();
    const html = renderPageSeededWith(<MaterialsOverviewPage />, "/materials", {
      collectionsReady: true, materialsReady: true, queries: [], versions: [], packages: [], activities: [],
    });
    expect(html).toContain("No queries yet");
    expect(html).toContain('data-mov-state="day-one"');
    expect(html).toContain('class="mov-ot-c is-zero"');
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
  it("up and running: the line, + Add material and How everything comes together", () => {
    setActiveManuscript();
    const h = head(renderPageSeeded(<MaterialsOverviewPage />, "/materials"));
    expect(h).toContain(">Everything you send to agents<");
    expect(h).toContain(">+ Add material<");
    expect(h).toContain(`>${HOW_BUTTON}<`);
    expect(h).not.toContain(BACK_BUTTON);
  });
  it("day one with a manuscript: the line and + Add material, no How button", () => {
    setActiveManuscript();
    const h = head(renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { queries: [] }));
    expect(h).toContain(">Everything you send to agents<");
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

/* v4 Phase 2 (brief 3 §2): day one */
import { ADD_LABEL, MERGE_CAP, MERGE_IN, PACKAGE_BRACKET, PACKAGE_GATE, SAMPLE_NONE, SAMPLE_OUT, START_HERE, STEP_ADDS, TILE_ADDS } from "./MaterialsOverviewPage";
describe("materials overview v4 — day one", () => {
  const dayOne = () => { setActiveManuscript(); return renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { queries: [] }); };
  const noMs = () => renderPage(<MaterialsOverviewPage />, "/materials");
  const between = (h: string, a: string, b: string) => h.slice(h.indexOf(a), h.indexOf(b, h.indexOf(a)));

  it("one dashed outline round steps 1, 2, the sample and 3 — not Packages or A query — labelled on its edge", () => {
    const html = dayOne();
    const pw = between(html, 'data-mov="outline"', 'data-mov-trunk="3-4"');
    for (const id of ["s1", "s2", "ss", "s3"]) expect(pw, id).toContain(`data-mov="${id}"`);
    for (const id of ["s4", "s5"]) expect(pw, id).not.toContain(`data-mov="${id}"`);
    expect(pw).toContain(PACKAGE_BRACKET);
    expect(PACKAGE_BRACKET).toBe("Your pick of each is saved together as a package");
    expect(html.match(/data-mov="outline"/g)?.length).toBe(1);
    expect(html).not.toContain('data-mov="bracket"');
  });

  it("the sample, inside the outline, is tagged as going with the query and has no add", () => {
    const ss = between(dayOne(), 'data-mov="ss"', 'data-mov="s3"');
    expect(ss).toContain(SAMPLE_OUT);
    expect(SAMPLE_OUT).toBe("Goes with the query, not the package");
    expect(ss).toContain(SAMPLE_NONE);
    expect(SAMPLE_NONE).toBe("Nothing to add here. You choose the sample when you log a query.");
    expect(ss).not.toContain('data-mov="add-step"');
  });

  it("between Packages and A query: A package and The sample they asked for, into sent to one agent as a query", () => {
    const mg = between(dayOne(), 'data-mov="merge"', 'data-mov="s5"');
    expect([...MERGE_IN]).toEqual(["A package", "The sample they asked for"]);
    for (const w of [...MERGE_IN, MERGE_CAP]) expect(mg, w).toContain(w);
    expect(MERGE_CAP).toBe("sent to one agent as a query");
  });

  it("with a manuscript, an add on every step: the brief's labels, in order", () => {
    const html = dayOne();
    const adds = (id: string, next: string) => [...between(html, `data-mov="${id}"`, `data-mov="${next}"`).matchAll(/data-mov="add-step" data-k="([a-z]+)"/g)].map((m) => m[1]);
    expect(adds("s1", "s2")).toEqual([]);
    expect(adds("s2", "ss")).toEqual(["version"]);
    expect(adds("s3", "s4")).toEqual(["letter", "comp", "synopsis", "supplementary"]);
    expect(adds("s4", "merge")).toEqual(["package"]);
    expect([...html.slice(html.indexOf('data-mov="s5"')).matchAll(/data-mov="add-step" data-k="([a-z]+)"/g)].map((m) => m[1])).toEqual(["query"]);
    expect(Object.values(ADD_LABEL)).toEqual(["Add a version", "Add a query letter", "Add a comparable title", "Add a synopsis", "Add supplementary material", "Create a package", "Log a query"]);
    expect(STEP_ADDS.ss).toBeUndefined();
  });

  it("Packages' line shows until there is a live version and a live letter", () => {
    expect(dayOne()).toContain(PACKAGE_GATE);
    expect(PACKAGE_GATE).toBe("A package needs a version and a query letter to put in it.");
  });

  it("the tiles' strips hold their adds; Query letters has two", () => {
    const t = between(dayOne(), 'data-mov="tiles"', 'data-mov="card"');
    expect([...t.matchAll(/data-mov="tile-add" data-k="([a-z]+)"/g)].map((m) => m[1])).toEqual(["version", "letter", "comp", "synopsis", "supplementary", "package"]);
    expect(TILE_ADDS.letters).toEqual(["letter", "comp"]);
    expect(t).toContain(">+ Add a query letter<");
  });

  it("Start here only on Your manuscript, only with none; then no add anywhere else", () => {
    const none = noMs();
    expect(none.match(new RegExp(`>${START_HERE}<`, "g"))?.length).toBe(1);
    expect(between(none, 'data-mov="s1"', 'data-mov="s2"')).toContain(START_HERE);
    expect(none).toContain('data-mov="add-ms-step"');
    expect(none).not.toContain('data-mov="add-step"');
    expect(none).not.toContain('data-mov="tile-add"');
    expect(dayOne()).not.toContain(START_HERE);
  });

  it("up and running draws no adds", () => {
    setActiveManuscript();
    const html = renderPageSeeded(<MaterialsOverviewPage />, "/materials");
    expect(html).not.toContain('data-mov="add-step"');
    expect(html).not.toContain('data-mov="tile-add"');
  });

  it("material type first: each box's band names its type, the writer's name beneath", () => {
    const html = dayOne();
    const types = [...between(html, 'data-mov="card"', 'data-mov="s5"').matchAll(/data-mov="type">([^<]+)</g)].map((m) => m[1]);
    expect(types).toContain("Sample");
    expect(types).toContain("Supplementary materials");
    expect(types.some((t) => /^Query letters?$/.test(t))).toBe(true);
    expect(types.some((t) => /^(Synopsis|Synopses)$/.test(t))).toBe(true);
    expect(types.some((t) => /^Packages?$/.test(t))).toBe(true);
    expect(types.some((t) => /^Versions?$/.test(t))).toBe(true);
    expect(html.slice(html.indexOf('data-mov="s5"'))).toContain('data-mov="type">Query<');
  });

  it("every journey part is found at either depth, so steps 1 to 3 still play inside the outline", () => {
    const src = readFileSync(fileURLToPath(new URL("./MaterialsOverviewPage.tsx", import.meta.url)), "utf8");
    expect(src).toContain('const PANELS = ":scope > .mov-pn, :scope > .mov-pw > .mov-pn";');
    expect(src).toMatch(/querySelectorAll<HTMLElement>\(PARTS\)/);
    const css = readFileSync(fileURLToPath(new URL("./materialsOverview.css", import.meta.url)), "utf8");
    expect(css).not.toContain(".mov-jr.is-anim > ");
  });
});

describe("Versions opens its New version panel from ?new=1 (the Overview's Add a version)", () => {
  it("reads the parameter, drops it, and opens the panel through openNew (which keeps Versions' own gate)", () => {
    const src = readFileSync(fileURLToPath(new URL("../../versions/VersionsV2Page.tsx", import.meta.url)), "utf8");
    const at = src.indexOf('get("new") === "1"');
    expect(at).toBeGreaterThan(src.indexOf("const openNew = (from: string | null) => {\n    if (locked || !ms) return;"));
    const effect = src.slice(at, src.indexOf("eslint-disable-line", at));
    expect(effect).toContain('sp.delete("new")');
    expect(effect).toContain("{ replace: true }");
    expect(effect).toContain("openNew(null)");
  });
});

/* v4 Phase 3 (brief 3 §3): up and running */
import { MOST_USED, NOT_IN_USE, MISSING_TITLE, CHANGE_PACKAGE, SAVE_AS_PACKAGE } from "./MaterialsOverviewPage";
describe("materials overview v4 — up and running", () => {
  const running = () => { setActiveManuscript(); return renderPageSeeded(<MaterialsOverviewPage />, "/materials"); };
  it("the tiles, then the in-use card beside Most used, then Not in use; no journey", () => {
    const html = running();
    expect(html).toContain('data-mov-state="running"');
    const at = (k: string) => html.indexOf(`data-mov="${k}"`);
    expect(at("tiles")).toBeGreaterThan(0);
    expect(at("in-use-card")).toBeGreaterThan(at("tiles"));
    expect(at("most-used")).toBeGreaterThan(at("in-use-card"));
    expect(at("not-in-use")).toBeGreaterThan(at("most-used"));
    expect(html).toContain(`>${MOST_USED}<`);
    expect(html).toContain(`>${NOT_IN_USE}<`);
    expect(html).not.toContain('data-mov="s1"');
    expect(html).not.toContain('data-mov="jnav"');
  });
  it("the in-use card has five rows in order, and its form's buttons", () => {
    const html = running();
    const card = html.slice(html.indexOf('data-mov="in-use-card"'), html.indexOf('data-mov="most-used"'));
    expect([...card.matchAll(/data-mov="in-use-row" data-kind="([a-z]+)"/g)].map((m) => m[1])).toEqual(["version", "sample", "letter", "synopsis", "supplementary"]);
    const form = /data-form="([a-z]+)"/.exec(card)![1];
    if (form === "package") expect(card).toContain(`>${CHANGE_PACKAGE}<`);
    else expect(card).toContain(`>${SAVE_AS_PACKAGE}<`);
  });
  it("every tile strip says what is in use, or None in use / None saved yet", () => {
    const html = running();
    const t = html.slice(html.indexOf('data-mov="tiles"'), html.indexOf('data-mov="running"'));
    expect((t.match(/data-mov="strip-use"/g)?.length ?? 0) + (t.match(/data-mov="strip-none"/g)?.length ?? 0)).toBe(5);
  });
  it("the missing card is the only blush, and shows only with a count above nought", () => {
    const html = running();
    expect(html.match(/is-blush/g)?.length ?? 0).toBeLessThanOrEqual(1);
    if (html.includes(MISSING_TITLE)) expect(html).toContain('data-mov="see-these"');
  });
});

/* v4 measurement found it (MOV-NAV): `${PANELS}[data-mov="s5"]` puts the id on the LAST alternative only, so the first
   (`:scope > .mov-pn`) matched step 4 for any id and the navigator's 5 jumped to 4. Each alternative carries the id. */
describe("materials overview v4 — the navigator's panel selector", () => {
  const src = readFileSync(fileURLToPath(new URL("./MaterialsOverviewPage.tsx", import.meta.url)), "utf8");
  it("never appends an attribute to the PANELS list as a whole", () => {
    expect(src).not.toMatch(/\$\{PANELS\}\[/);
    expect(src).not.toMatch(/\$\{PARTS\}\[/);
  });
  it("goStep finds its panel through panelOf, whose every alternative names the step", async () => {
    const { panelOf } = await import("./MaterialsOverviewPage");
    for (const id of ["s1", "s3", "s4", "s5"]) {
      const alts = panelOf(id).split(",").map((x) => x.trim());
      expect(alts.length).toBeGreaterThan(1);
      for (const a of alts) expect(a.endsWith(`[data-mov="${id}"]`), a).toBe(true);
    }
    expect(src).toMatch(/querySelector<HTMLElement>\(panelOf\(id\)\)/);
  });
});

// ── A5 ── Materials fixes v2: the manuscript container under the navy header, in every state
import { MS_NONE_TITLE, MS_NONE_LINE, OPEN_MANUSCRIPT } from "./MaterialsOverviewPage";
describe("materials fixes v2 — the manuscript container (A5)", () => {
  const card = (html: string) => html.slice(html.indexOf('data-mov="ms-card"'), html.indexOf('data-mov="tiles"'));
  it("no manuscript: No manuscript yet, its line, a hatched cover and + Add your manuscript, the tiles inside", () => {
    const html = renderPage(<MaterialsOverviewPage />, "/materials");
    const c = card(html);
    expect(c).toContain(`>${MS_NONE_TITLE}<`);
    expect(c).toContain(MS_NONE_LINE.replace("’", "’"));
    expect(c).toContain('class="mov-msc-cv is-e"');
    expect(c).toContain(`>${ADD_MANUSCRIPT}<`);
    expect(html.indexOf('data-mov="tiles"')).toBeGreaterThan(html.indexOf('data-mov="ms-card"'));
    expect(html).toContain(">Everything you send to agents will live here<");
  });
  it("a manuscript, day one and up and running: the cover, the title, by the author, the facts and Open manuscript", () => {
    setActiveManuscript();
    for (const html of [renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { queries: [] }), renderPageSeeded(<MaterialsOverviewPage />, "/materials")]) {
      const c = card(html);
      expect(c).toContain('data-mov="ms-cover">The Smoke Test<');
      expect(c).toContain('data-mov="ms-title">The Smoke Test<');
      expect(c).toContain(">by Nick Physick<");
      expect(c).toMatch(/data-mov="ms-facts"><span>[^<]+<\/span><span>[^<]+<\/span><span>[\d,]+ words<\/span><span>[^<]+<\/span>/);
      expect(c).toContain(`>${OPEN_MANUSCRIPT}<`);
      /* the navy header no longer names the book */
      const navy = html.slice(html.indexOf('data-wsnh="header"'), html.indexOf('data-mov="ms-card"'));
      expect(navy).not.toContain("The Smoke Test");
    }
  });
});

// ── A6 ── Materials fixes v2: nothing yet is a dash
import { NONE_MARK, NONE_LABEL } from "./MaterialsOverviewPage";
describe("materials fixes v2 — an empty tile reads as a dash (A6)", () => {
  it("every empty tile and the Comparable titles inset shows – read as none yet, never 0", () => {
    const html = renderPage(<MaterialsOverviewPage />, "/materials");
    const t = html.slice(html.indexOf('data-mov="tiles"'));
    expect(t.match(new RegExp(`class="mov-ot-c is-zero" data-count="0" aria-label="${NONE_LABEL}">${NONE_MARK}<`, "g"))?.length).toBe(6);
    expect(t).not.toMatch(/>0<\/b>/);
  });
});

// ── Materials margins v1: the slim footer (AppFooter until then)
describe("materials margins v1 — the footer", () => {
  it("the Overview ends with the slim footer, once, and no AppFooter; loading draws none", () => {
    setActiveManuscript();
    const html = renderPageSeeded(<MaterialsOverviewPage />, "/materials");
    expect(html.match(/data-probe="slim-footer"/g) ?? []).toHaveLength(1);
    expect(html).not.toContain('data-probe="app-footer"');
    expect(html.trim().endsWith("</footer></div>")).toBe(true);
    const loading = renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { collectionsReady: true, materialsReady: false });
    expect(loading).not.toContain("© 2026 QueryHawk");
  });
});
