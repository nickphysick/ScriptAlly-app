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
import { MaterialsOverviewPage, MO_HEADING, STEPS, LIST_ROWS, LIST_TITLE, ADD_LINE, COMPS_LINE, SAVED, TILE_DIM, Q5_TITLE, Q5_EX_TITLE, Q5_LABEL, STAND_INS, legsOf, fanD, mergeD } from "./MaterialsOverviewPage";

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
/* Materials overview v5 (12 Dec): "Everything on file" replaced v3's summary tiles and v4's cards */
const listOf = (html: string) => { const a = html.indexOf('data-mov="list"'); return html.slice(a, html.indexOf("</nav>", a)); };
const rowsOf = (html: string) => [...listOf(html).matchAll(/<button[^>]*data-mov="row" data-k="([a-z]+)"[^>]*>([\s\S]*?)<\/button>/g)].map((m) => ({ k: m[1], tag: m[0].slice(0, m[0].indexOf(">")), body: m[2] }));
describe("materials overview v5 — the list", () => {
  const seeded = () => { setActiveManuscript(); return renderPageSeeded(<MaterialsOverviewPage startHow />, "/materials"); };

  it("seven rows in the brief's order, Versions and Comparable titles indented under their parents, before the heading", () => {
    setActiveManuscript();
    const html = renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { queries: [] });
    expect(rowsOf(html).map((r) => r.k)).toEqual(["manuscript", "versions", "letters", "comps", "synopsis", "extras", "packages"]);
    expect(rowsOf(html).filter((r) => / sub[ "]/.test(r.tag)).map((r) => r.k)).toEqual(["versions", "comps"]);
    expect(LIST_ROWS.map((r) => r.name)).toEqual(["Manuscript", "Versions", "Query letters", "Comparable titles", "Synopses", "Supplementary materials", "Submission packages"]);
    expect(listOf(html)).toContain(`>${LIST_TITLE}<`);
    expect(LIST_TITLE).toBe("Everything on file");
    expect(html.indexOf('data-mov="list"')).toBeLessThan(html.indexOf("mov-jr-h"));
    /* the ref's three group headings are not drawn */
    for (const h of ["The book", "What goes with it", "Saved together"]) expect(listOf(html), h).not.toContain(`>${h}<`);
  });

  it("a row is one button: its icon, its name, one line, a count (none on Manuscript; a dash for nought) and a chevron", () => {
    setActiveManuscript();
    const rows = rowsOf(renderPageSeeded(<MaterialsOverviewPage />, "/materials"));
    for (const r of rows) {
      expect(r.body, r.k).toMatch(/^<span class="om-i"><svg/);
      expect(r.body.match(/data-mov="row-line"/g)?.length, r.k).toBe(1);
      expect(r.body.match(/data-mov="row-n"/g)?.length ?? 0, r.k).toBe(r.k === "manuscript" ? 0 : 1);
      expect(r.body, r.k).toMatch(/<span class="om-c" aria-hidden="true"><svg[^>]*lucide-chevron-right/);
      expect(r.body, r.k).not.toContain("<button");
      expect(r.body, r.k).not.toMatch(/>0<\/span>/);
    }
    expect(rows.find((r) => r.k === "manuscript")!.body).toMatch(/>The Smoke Test · [\d,]+ words</);
    expect(rows.find((r) => r.k === "comps")!.body).toMatch(new RegExp(`>${COMPS_LINE}<|>${ADD_LINE.comp}<`));
  });

  it("up and running: each of the five reads In use and the name, or None in use (or its add when nothing is saved)", () => {
    setActiveManuscript();
    const rows = rowsOf(renderPageSeeded(<MaterialsOverviewPage />, "/materials"));
    for (const r of rows.filter((x) => ["versions", "letters", "synopsis", "extras", "packages"].includes(x.k))) {
      expect(r.body, r.k).toMatch(/data-mov="row-line"><i data-mov="in-use">In use<\/i>[^<]+<|data-mov="row-line">None in use<|data-mov="row-line"><u>\+ /);
    }
  });

  it("no manuscript: Manuscript reads + Add your manuscript; the other six are dimmed, open nothing, and read Once your manuscript is in", () => {
    const rows = rowsOf(renderPage(<MaterialsOverviewPage />, "/materials"));
    expect(rows[0].body).toContain(`<u>${ADD_MANUSCRIPT}</u>`);
    expect(rows[0].tag).not.toContain("disabled");
    for (const r of rows.slice(1)) {
      expect(r.tag, r.k).toMatch(/class="om( sub)? dim"/);
      expect(r.tag, r.k).toContain("disabled");
      expect(r.body, r.k).toContain(`>${TILE_DIM}<`);
    }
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

  it("the navigator starts hidden: the page opens with the list in view", () => {
    const html = seeded();
    expect(html).toContain('class="mov pk65-margins mgr is-top" data-mov="page"');
    const css = readFileSync(fileURLToPath(new URL("./materialsOverview.css", import.meta.url)), "utf8");
    expect(css).toMatch(/\.mov\.is-top \.mov-jnav \{ opacity: 0; pointer-events: none; \}/);
  });

  it("the loading skeleton holds the list's sheet", () => {
    expect(renderPageSeededWith(<MaterialsOverviewPage />, "/materials", { collectionsReady: false })).toContain('data-mov="list-skeleton"');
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
    expect(html).toContain('class="om-n z"');
  });
});

/* v4 Phase 1 (brief 3, materials-four-tabs-v1): the navy header in both states */
describe("materials overview v4 — the header", () => {
  const head = (html: string) => html.slice(html.indexOf('data-wsnh="header"'), html.indexOf('data-mov="list"') > 0 ? html.indexOf('data-mov="list"') : undefined);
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
import { ADD_LABEL, MERGE_CAP, MERGE_IN, PACKAGE_BRACKET, PACKAGE_GATE, SAMPLE_NONE, SAMPLE_OUT, START_HERE, STEP_ADDS } from "./MaterialsOverviewPage";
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

  it("v5: a row with nothing saved shows its add as its line and a dash; one with something saved reads Saved (the ref's)", () => {
    const rows = rowsOf(dayOne());
    for (const r of rows.slice(1)) {
      const add = LIST_ROWS.find((x) => x.k === r.k)!.add!;
      if (/data-mov="row-n" aria-label="none yet">–</.test(r.body)) expect(r.body, r.k).toContain(`<u>${ADD_LINE[add]}</u>`);
      else expect(r.body, r.k).toMatch(new RegExp(`data-mov="row-line">(${SAVED}|${COMPS_LINE})<`));
    }
    expect(Object.values(ADD_LINE)).toEqual(["+ Add a version", "+ Add a query letter", "+ Add a comparable title", "+ Add a synopsis", "+ Add supplementary material", "+ Create a package"]);
  });

  it("v5: day one draws the list at the full width, with no sidebar and no blush line", () => {
    const html = dayOne();
    expect(html).toContain('class="mov5 is-one" data-mov="v5"');
    expect(html).not.toContain('data-mov="side"');
    expect(html).not.toContain('data-mov="blush"');
  });

  it("Start here only on Your manuscript, only with none; then no add anywhere else", () => {
    const none = noMs();
    expect(none.match(new RegExp(`>${START_HERE}<`, "g"))?.length).toBe(1);
    expect(between(none, 'data-mov="s1"', 'data-mov="s2"')).toContain(START_HERE);
    expect(none).toContain('data-mov="add-ms-step"');
    expect(none).not.toContain('data-mov="add-step"');
    expect(dayOne()).not.toContain(START_HERE);
  });

  it("up and running draws no journey adds (the list's own adds show only on a row with nothing saved)", () => {
    setActiveManuscript();
    const html = renderPageSeeded(<MaterialsOverviewPage />, "/materials");
    expect(html).not.toContain('data-mov="add-step"');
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

/* v4 Phase 3 (brief 3 §3) → v5: up and running is the list (and Phase 2's sidebar, Phase 3's blush line) */
describe("materials overview v5 — up and running", () => {
  const running = () => { setActiveManuscript(); return renderPageSeeded(<MaterialsOverviewPage />, "/materials"); };
  it("the list, no journey; v4's in-use card, Most used, Not in use and missing card are gone", () => {
    const html = running();
    expect(html).toContain('data-mov-state="running"');
    expect(html).toContain('data-mov="list"');
    for (const k of ["ms-card", "tiles", "in-use-card", "most-used", "not-in-use", "missing", "running"]) expect(html, k).not.toContain(`data-mov="${k}"`);
    for (const w of ["Most used", "Not in use", "Current package", "Currently being sent", "Queries with materials missing"]) expect(html, w).not.toContain(`>${w}<`);
    expect(html).not.toContain('data-mov="s1"');
    expect(html).not.toContain('data-mov="jnav"');
  });
});

/* v5 Phase 2: the ranked sidebar */
import { RANK_TABS, RANK_TYPE, RATE_LINE, RATE_NONE, SENT_NONE } from "./MaterialsOverviewPage";
describe("materials overview v5 — the ranked sidebar", () => {
  const running = () => { setActiveManuscript(); return renderPageSeeded(<MaterialsOverviewPage />, "/materials"); };
  const side = (html: string) => { const a = html.indexOf('data-mov="side"'); return a < 0 ? "" : html.slice(a, html.indexOf("</aside>", a)); };
  it("up and running: beside the list, Most sent pressed by default, its sentence, then at most six rows or one sentence", () => {
    const html = running();
    const sd = side(html);
    expect(html.indexOf('data-mov="side"')).toBeGreaterThan(html.indexOf('data-mov="list"'));
    expect(html).toContain('class="mov5" data-mov="v5"');
    expect(RANK_TABS.map((t) => t.label)).toEqual(["Most sent", "Response rate"]);
    expect(sd).toMatch(/aria-pressed="true" data-mov="rank-by" data-by="sent">Most sent</);
    expect(sd).toMatch(/aria-pressed="false" data-mov="rank-by" data-by="rate">Response rate</);
    expect(sd).toMatch(/data-mov="rank-line">What has gone out with the most of your \d+ quer(y|ies)\.</);
    const rows = [...sd.matchAll(/data-mov="rank-row" data-kind="([a-z]+)" data-n="(\d+)"/g)];
    expect(rows.length).toBeLessThanOrEqual(6);
    if (!rows.length) expect(sd).toContain(`>${SENT_NONE}<`);
    /* Overview v5.1: the words themselves */
    expect(SENT_NONE).toBe("Nothing you’ve saved has gone out with a query yet.");
    const ns = rows.map((m) => Number(m[2]));
    expect(ns).toEqual([...ns].sort((x, y) => y - x));
    for (const m of rows) expect(sd).toContain(`<small>${RANK_TYPE[m[1] as keyof typeof RANK_TYPE]}</small>`);
  });
  it("the words are the brief's", () => {
    expect(RATE_LINE).toBe("The share of queries where the agent asked for more. Materials sent with fewer than five queries are left out.");
    expect(RATE_NONE).toBe("Nothing has gone out with five queries yet.");
    expect(Object.values(RANK_TYPE)).toEqual(["Version", "Query letter", "Comparable title", "Synopsis", "Supplementary", "Package"]);
  });
  it("the choice is the page's state, never stored", () => {
    const src = readFileSync(fileURLToPath(new URL("./MaterialsOverviewPage.tsx", import.meta.url)), "utf8");
    expect(src).toMatch(/const \[rankBy, setRankBy\] = useState<RankBy>\("sent"\);/);
    expect(src).not.toMatch(/localStorage\.setItem/);
  });
});

/* v5 Phase 3: the blush line */
import { blushLine, SEE_THESE } from "./MaterialsOverviewPage";
describe("materials overview v5 — the blush line", () => {
  it("up and running, under the list and the sidebar: the missing queries' count and See these queries, hidden at nought", () => {
    setActiveManuscript();
    const html = renderPageSeeded(<MaterialsOverviewPage />, "/materials");
    /* the seeded writer has queries with no letter, version or sample recorded */
    expect(html).toContain('data-mov="blush"');
    {
      expect(html.indexOf('data-mov="blush"')).toBeGreaterThan(html.indexOf('data-mov="side"'));
      expect(html).toMatch(/data-mov="blush-n">\d+ quer(y|ies)<\/b> (aren|isn)’t linked to a saved letter, version or sample\.</);
      expect(html).toContain(`data-mov="see-these">${SEE_THESE}<`);
      expect(html).not.toMatch(/data-mov="blush-n">0 /);
    }
    expect(blushLine(15).join("")).toBe("15 queries aren’t linked to a saved letter, version or sample.");
    expect(blushLine(1).join("")).toBe("1 query isn’t linked to a saved letter, version or sample.");
    const src = readFileSync(fileURLToPath(new URL("./MaterialsOverviewPage.tsx", import.meta.url)), "utf8");
    expect(src).toMatch(/run\.missing && run\.missing\.ids\.length \?/);
    expect(src).toContain("go(queriesForIds(run.missing.ids, MISSING_CHIP))");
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

// ── A6 ── Materials fixes v2: nothing yet is a dash (v5: the list's counts)
import { NONE_MARK, NONE_LABEL } from "./MaterialsOverviewPage";
describe("materials fixes v2 — nought reads as a dash (A6), in the list since v5", () => {
  it("with no manuscript every count is – read as none yet, never 0; the navy header names no book", () => {
    const html = renderPage(<MaterialsOverviewPage />, "/materials");
    const l = listOf(html);
    expect(l.match(new RegExp(`class="om-n z" data-mov="row-n" aria-label="${NONE_LABEL}">${NONE_MARK}<`, "g"))?.length).toBe(6);
    expect(l).not.toMatch(/>0<\/span>/);
    expect(html).toContain(">Everything you send to agents will live here<");
    setActiveManuscript();
    const seeded = renderPageSeeded(<MaterialsOverviewPage />, "/materials");
    expect(seeded.slice(seeded.indexOf('data-wsnh="header"'), seeded.indexOf('data-mov="list"'))).not.toContain("The Smoke Test");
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
