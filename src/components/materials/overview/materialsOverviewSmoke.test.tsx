/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Render smoke — the Materials overview (`/materials`). See `src/test/pageSmoke.tsx` for why these exist and why they
 * assert almost nothing: one chrome string per state, enough to prove the page is not an empty shell.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderPage, renderPageSeeded, renderPageSeededWith, setActiveManuscript } from "../../../test/pageSmoke";

vi.mock("../../../lib/db", async () => (await import("../../../test/pageSmoke")).dbMock());
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());
vi.mock("../../toast/ToastProvider", async () => (await import("../../../test/pageSmoke")).toastMock());

import { MaterialsOverviewPage, MO_HEADING, STEPS, legsOf, fanD, mergeD } from "./MaterialsOverviewPage";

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

  it("draws the steps in the ref's order: 1, 2, the sample, 3, 4, 5", () => {
    const html = seeded();
    const ids = ["why", "s1", "s2", "ss", "s3", "s4", "s5"];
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
