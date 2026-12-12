/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Render smokes — the materials area: manuscripts, comparable titles, submission packages and
 * import. See `src/test/pageSmoke.tsx` for why these exist and why they assert almost nothing.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import React from "react";
import { renderPage, renderPageSeeded, renderPageSeededWith, noNavigate, setActiveManuscript, SEED_MANUSCRIPT } from "../test/pageSmoke";
import { ComponentType } from "../types";

vi.mock("../lib/db", async () => (await import("../test/pageSmoke")).dbMock());
vi.mock("../lib/firebase", async () => (await import("../test/pageSmoke")).firebaseMock());
vi.mock("./toast/ToastProvider", async () => (await import("../test/pageSmoke")).toastMock());

import { AllManuscripts } from "./AllManuscripts";
import { ComparableTitlesPage } from "./manuscripts/ComparableTitlesPage";
import { SubmissionPackages } from "./SubmissionPackages";
import { ImportCsv } from "./ImportCsv";
import { ImportPage } from "./import/ImportPage";

// The active-manuscript key is shared app state; leaving it set would silently scope a later file.
afterEach(() => setActiveManuscript(null));

describe("/manuscripts renders", () => {
  const page = () => <AllManuscripts searchQuery="" onNavigate={noNavigate} />;

  it("renders without throwing on an empty shelf", () => {
    expect(() => renderPage(page(), "/manuscripts")).not.toThrow();
  });

  it("…and produces its own chrome, so it is not an empty shell that merely did not crash", () => {
    /* ⚠️ THE H1, NOT THE BARE WORD. The page title follows its nav label now ("Your
       manuscripts" → "Manuscripts"), and "Manuscripts" alone appears in half the markup on
       this page — as a tab, an empty-state label and a button. Matching the loose string would
       keep this green with no header rendered at all, which is the one thing it is here for. */
    expect(renderPage(page(), "/manuscripts")).toContain(">Manuscripts</h1>");
  });

  /**
   * ⚠️ THE POPULATED STATE IS SMOKED TOO, because every figure on the card is DERIVED and none of
   * those derivations execute on an empty shelf. A source-string spec cannot see a runtime throw,
   * so this is the only thing standing between a derivation that crashes and a page that will not
   * load — the exact failure mode that once shipped through a fully green suite.
   */
  it("renders the library grid without throwing once there is a manuscript", () => {
    expect(() => renderPageSeeded(page(), "/manuscripts")).not.toThrow();
  });

  /**
   * ⚠️ THE POPULATED STATE IS THE LIBRARY GRID NOW, NOT THE DOSSIER. The page opens on the shelf and
   * a card click opens one book, so the plateband these assertions used to reach is behind an
   * interaction — and this repo's specs read source with no jsdom, so nothing here can click.
   *
   * ⚠️ AND THAT LEAVES A REAL, NAMED GAP: the dossier branch's wiring (its tabs, its four Details
   * tiles and the lifecycle menu) is executed by NO smoke until `ManuscriptDossier` is extracted as
   * a props-only component with its own render spec — the first task of Phase 2. The gap is
   * narrower than it looks (`plateStats` still runs here, on the card; the tile derivations keep
   * their own unit tests and `ManuscriptDetailTiles` its own render spec) but it is not nothing,
   * and it is recorded rather than quietly accepted.
   */
  it("…and the manuscript leads the page as the hero", () => {
    const html = renderPageSeeded(page(), "/manuscripts");
    expect(html).toContain("The Smoke Test");
    /**
     * ⚠️ THE BOOK IS THE HERO. The list panel and its table are retired, not restyled — a
     * six-column grid with headers around one or two books was spreadsheet chrome.
     *
     * ⚠️ AND THE THREE SUPERSEDED SHELVES ARE ASSERTED ABSENT, not merely unmentioned. This case
     * had accumulated a stale one-line comment per retarget — "the shelf is a carousel now" sitting
     * directly above "the shelf is a selector list now" — which is how a reader comes to trust the
     * wrong one. One comment, three absences.
     */
    expect(html).toContain("mhc-title");
    expect(html).toContain("mhc-cover");
    expect(html, "the retired table came back").not.toContain("msl-table");
    expect(html, "the retired grid came back").not.toContain("mlib-grid");
    expect(html, "the retired carousel came back").not.toContain("mcar-");
  });

  /**
   * ⚠️ ASSERT THE FIGURE, NOT THE LABEL. The tile renders whatever the numbers are, so one fed
   * constants — or fed the wrong manuscript's queries — passes a label-only check. The seed carries
   * exactly one query and no response, so the tile must SAY one and nought, and agree in number.
   *
   * ⚠️ RETARGETED, NOT WEAKENED: the old card wrote `<b>1</b> query` in a prose foot, the tile
   * writes the figure under a mono label. Same claim, different markup.
   */
  it("…with its derived counts, and the counts are the real ones", () => {
    const html = renderPageSeeded(page(), "/manuscripts");
    /* ⚠️ RETARGETED TO THE HERO'S FIGURE STRIP. The claim is unchanged — the page states the REAL
       derived counts, so one fed constants or the wrong manuscript's queries fails — and the markup
       carrying them moved from a table row to the hero's foot. Sliced on two anchors that cannot
       nest: the strip's own class, and the actions row that follows it. */
    const figs = html.slice(html.indexOf('class="mhc-figs"'), html.indexOf('class="mhc-acts"'));
    expect(figs, "the hero has no figures").not.toBe("");
    expect(figs).toContain('<div class="mhc-fign">1</div><div class="mhc-figl">Queries sent</div>');
    expect(figs).toContain('<div class="mhc-fign">0</div><div class="mhc-figl">Responses</div>');
  });

  /**
   * ⚠️ THE PITCH METER IS RETIRED AND THIS ASSERTS ITS ABSENCE RATHER THAN LAPSING. It counted
   * materials on a shelf tile; materials belong to Submission packages, and a progress bar on a
   * card is the shelf appraising the writer's readiness rather than reporting their shelf.
   */
  it("…and states no pitch-pieces meter, which belongs to Submission packages", () => {
    const html = renderPageSeeded(page(), "/manuscripts");
    expect(html).not.toContain("pitch pieces written");
    expect(html).not.toContain("mlib-seg");
    expect(html).not.toContain("mcar-pitch");
  });

  /**
   * ⚠️ THE ADD GHOST IS A MEMBER OF THE DECK, so it renders at every count — and at zero it IS the
   * deck. That is what makes the empty shelf and the add affordance one object.
   */
  /**
   * ⚠️ AND AT ONE MANUSCRIPT THERE IS NO "ALSO ON YOUR SHELF" AT ALL. The hero IS the shelf there,
   * and a heading over nothing is exactly the empty container this pass exists to remove. The add
   * control lives with the rows, so it arrives with them.
   */
  it("…with no also-on-your-shelf heading when the hero is the whole shelf", () => {
    const html = renderPageSeeded(page(), "/manuscripts");
    const rows = (html.match(/mar-row/g) ?? []).length;
    if (rows === 0) {
      expect(html, "a heading was drawn over no rows").not.toContain("Also on your shelf");
    } else {
      expect(html).toContain("Also on your shelf");
    }
  });

  /**
   * ⚠️ THE SHELF SWITCHER IS DELETED, NOT HIDDEN. It existed to pick the single card's subject, and
   * the library does that by being a library — keeping both would give the page two controls for
   * one job. This asserts it is gone at every count, not merely absent at one.
   */
  it("…and renders NO shelf switcher, at any count", () => {
    expect(renderPageSeeded(page(), "/manuscripts")).not.toContain("msv-switcher");
    expect(renderPage(page(), "/manuscripts")).not.toContain("msv-switcher");
  });
});

describe("/manuscripts/comps renders", () => {
  const page = () => <ComparableTitlesPage onNavigate={noNavigate} />;

  it("renders without throwing with no manuscript to compare", () => {
    expect(() => renderPage(page(), "/manuscripts/comps")).not.toThrow();
  });

  it("…and produces its own chrome", () => {
    expect(renderPage(page(), "/manuscripts/comps")).toContain("Comparable titles");
  });

  it("renders without throwing once a manuscript is active", () => {
    setActiveManuscript();
    expect(() => renderPageSeeded(page(), "/manuscripts/comps")).not.toThrow();
  });

  /* RE-POINTED (comps v78, 9 Dec): day one is the page itself — the heading with "+ Add your first comp", "My comparable
     titles" and a tabs row with no tabs but "How it works" at its end, the workspace card whose header says there are
     none yet (no Find, Group or Sort), a dashed "Add your first comp" card and two pale ones (aria-hidden), no table, the
     Scout as usual. v67's landing page is retired (tests/e2e/RETIRED-comps-v69.md). */
  it("day one: the page itself, with nothing listed yet", () => {
    setActiveManuscript();
    const html = renderPageSeededWith(page(), "/manuscripts/comps", { manuscripts: [{ ...SEED_MANUSCRIPT, comps: [] }] });
    expect(html, "the page is not on day one").toContain('data-state="empty"');
    expect(html, "the page header is still on day one").not.toContain('data-mph="header"');
    expect(html, "the landing page is still on day one").not.toContain('data-cp="landing"');
    expect((html.match(/<h1[\s>]/g) ?? []).length, "more than one h1").toBe(1);
    expect(html, "the heading's button").toMatch(/class="cp69-h-b" data-cp="add">\+ Add your first comp<\/button><\/header>/);
    expect(html, "the slim bar's button").toMatch(/data-cp="slim-add">\+ Add your first comp<\/button>/);
    expect(html, "the tabs row has tabs on day one").not.toContain('role="tablist"');
    expect(html, "How it works is not at the end of the tabs row").toMatch(/data-cp="tools"><span class="cp69-t-t" data-cp="tabs" data-none=""><\/span><button type="button" class="cp69-how" data-cp="how"[^>]*>[\s\S]*?How it works<\/button><\/div>/);
    expect(html, "the card's header").toMatch(/data-cp="card-head" data-zero=""><div class="cp78-wh0" data-cp="empty-head"><b>No comparable titles yet<\/b><span>[^<]+<\/span><\/div><\/div>/);
    for (const gone of ["find", "group", "sort", "showing", "perf", "notice", "library"]) expect(html, `day one shows ${gone}`).not.toContain(`data-cp="${gone}"`);
    expect(html, "the dashed card").toMatch(/data-cp="day-one"><button type="button" class="cp69-kc cp69-gho cp78-first" data-cp="add-tile"[^>]*>[\s\S]*?<b>Add your first comp<\/b><\/button>/);
    expect((html.match(/class="cp69-kc cp78-gk" aria-hidden="true" data-cp="ghost-card"/g) ?? []).length, "two pale cards, hidden from the tree").toBe(2);
    expect(html, "the Scout and its Discover heading are missing on day one").toMatch(/data-cp="discover">Discover<\/h2>/);
  });

  /* comps v78: "How it works" is a panel opened from the tabs row (comps78/CompsHow78), never on the page at render;
     `?how=1` is ignored with comps and without. */
  it("?how=1 changes nothing, with comps or on day one", () => {
    setActiveManuscript();
    for (const html of [
      renderPageSeeded(page(), "/manuscripts/comps?how=1"),
      renderPageSeededWith(page(), "/manuscripts/comps?how=1", { manuscripts: [{ ...SEED_MANUSCRIPT, comps: [] }] }),
    ]) {
      expect(html).not.toContain('data-cp="landing"');
      expect(html).not.toContain('data-cp="how-panel"');
      expect(html).toContain('data-cp="heading"');
    }
  });

  it("…and that render is scoped to the active manuscript, not the empty branch", () => {
    setActiveManuscript();
    const html = renderPageSeeded(page(), "/manuscripts/comps");
    /* comps v27: the subline no longer names the manuscript; the library listing its comp is what scopes it */
    expect(html).not.toContain('data-cv="panel-ms"');
    expect(html).toContain("The Smoke Comp");
    expect(html).not.toContain("No manuscript to compare yet");
  });

  /**
   * ⚠️ THE PAGE HAS THREE BRANCHES NOW, NOT TWO (v3 §1) — no manuscript · first visit at zero comps ·
   * the workspace. The seed carries a comp, so the case above lands on the WORKSPACE, which is where
   * every derivation on this page lives. Without that the smoke exercised a marketing block and
   * reported it as coverage of the working page.
   */
  it("…and the workspace branch runs its derivations, not the first-visit block", () => {
    setActiveManuscript();
    const html = renderPageSeeded(page(), "/manuscripts/comps");
    /* comps v25: the query line left the page (which comps a letter names is logged on the letter) */
    expect(html, "the query line is still on the page").not.toContain("Your query line");
    /* comps v30: the navy title card with its highlight, the shelf of cards with each card's stat card, the Scout section;
       the steps open in a pop-up, so none are on the page. */
    /* RE-POINTED (Workspace headers v1, 14 Nov): the title card is the shared navy header; its headline is the count,
       its paragraph and early highlight blocks are gone (the leader shows only once there is one), and "How comp
       tracking works" sits on the shelf's heading row. */
    /* RE-POINTED (comps v32, 17 Nov): the headline is "{n} comparable titles"; the shelf is a card of Next up rows with
       the open comp beside it, then the podium and the Comp-pendium, closed by the Scout strip. v30's paper cards, letter
       cards and standalone Scout section are retired (tests/e2e/RETIRED-comps-v32.md). */
    /* RE-POINTED (comps v57, 7 Dec): the plain Materials header (no navy header): "Comparable titles", the line
       "1 comparable title for <manuscript>", one button; under it the explainer card. The v46 banner is gone. */
    expect(html, "the navy header is still on the page").not.toContain('data-wsnh-page="comps"');
    /* RE-POINTED (comps v67, 8 Dec): no page header and no explainer card or slim row; the title row leads — the hawk,
       the one h1 "Your comparable titles", "How it works" as a quiet link, then the one filled "+ Add a comp". */
    expect(html, "the page header is still on a page with comps").not.toContain('data-mph="header"');
    expect(html, "the explainer card is still on the page").not.toContain('data-mex="card"');
    expect(html, "the slim row is still on the page").not.toContain('data-cp="slim"');
    /* comps v78: the slim bar (52 high, shown on scroll) is first, hidden and inert until the heading has scrolled away */
    expect(html, "the slim bar is not first, hidden").toMatch(/data-cp="page"[^>]*><div class="cp78-slim" data-cp="slim-bar" inert="" aria-hidden="true"><div class="cp78-slim-in"><b data-cp="slim-title">Comparable titles<\/b><button type="button" class="cp78-slim-b" data-cp="slim-add">\+ Add a comp<\/button><\/div><\/div><header/);
    /* RE-POINTED (comps v69, 8 Dec): the page heading leads (h1 "Comparable titles", the subheading, "+ Add a comp"; no
       hawk and no "How it works" there); "How it works" is at the end of the tabs row */
    expect(html, "the page heading did not render first").toMatch(/data-cp="slim-bar"[\s\S]*?<\/div><\/div><header class="cp69-h" data-cp="heading"><div class="cp69-h-t"><h1 class="cp69-h1" data-cp="title">Comparable titles<\/h1><p class="cp69-h-s" data-cp="subheading">/);
    expect((html.match(/<h1[\s>]/g) ?? []).length, "more than one h1").toBe(1);
    expect(html, "the heading's button").toMatch(/<\/p><\/div><button type="button" class="cp69-h-b" data-cp="add">\+ Add a comp<\/button><\/header>/);
    expect(html, "How it works is not at the end of the tabs row").toMatch(/data-cp="tools"><div[^>]*role="tablist"[\s\S]*?<\/div><button type="button" class="cp69-how" data-cp="how" aria-haspopup="dialog">[\s\S]*?How it works<\/button><\/div>/);
    expect(html, "the steps are on the page").not.toContain('data-cp="how-steps"');
    expect(html, "the landing page is on the page").not.toContain('data-cp="landing"');
    expect(html, "the v46 banner is still on the page").not.toContain("Every title like yours, in one place");
    /* comps v46, kept: the library (toolbar, grouped cards, each with its match), the Scout's "Coming soon". */
    /* RE-POINTED (comps v67, 8 Dec): the tools row — the tabs, then Find, Group and Sort; no Show menu; then the workspace */
    /* RE-POINTED (comps v69, 8 Dec): "My comparable titles", the tabs row, then ONE card: the hawk, the sand header with
       "Showing x of y" and Find, Group and Sort, then the pane with the library */
    expect(html, "the workspace card did not render").toMatch(/data-cp="heading"[\s\S]*>My comparable titles<\/h2>[\s\S]*data-cp="tools"[\s\S]*role="tablist"[\s\S]*data-cp="workspace"><img class="cp69-hawk"[^>]*data-cp="hawk"\/><div class="cp69-wh" data-cp="card-head"><p[^>]*data-cp="showing">Showing <b data-cp="showing-x">1<\/b> of <b data-cp="showing-y">1<\/b><\/p>[\s\S]*data-cp="find"[\s\S]*data-cp="group"[\s\S]*data-cp="sort"[\s\S]*data-cp="pane"[\s\S]*data-cp="library"/);
    expect(html, "the Show menu is still on the page").not.toContain('data-cp="show"');
    expect(html, "the comp's card did not render").toMatch(/data-cp="card"[^>]*>[\s\S]*The Smoke Comp/);
    /* v61: the smoke comp has no details yet, so its card's match says so (the dashed ring) rather than "Shares x of y" */
    expect(html, "the card's match did not run").toMatch(/data-cp="verdict" data-status="(rec|needs|miss)"/);
    expect(html, "the card's ring did not draw").toMatch(/aria-label="(Not checked yet|Shares \d+ of (8|10), a \d+% match)" data-cp="ring"/);
    expect(html, "the card's verdict did not run").toMatch(/data-cp="verdict" data-status="(rec|needs|miss)"/);
    expect(html, "the card's foot did not run").toMatch(/data-cp="card-foot" data-how="(none|draft|sent)">/);
    /* v69: one comp, nothing sent — no "Comp performance" */
    expect(html, "the performance table shows with fewer than two sent").not.toContain('data-cp="perf"');
    expect(html, "the pills are not folded away on load").not.toContain('data-cp="share-pill"');
    expect(html, "the Scout is not coming soon").toMatch(/data-cp="scout"[\s\S]*Coming soon/);
    /* RE-POINTED (comps v67, 8 Dec): no podium; the Scout is the second section after the workspace: its heading, the
       line, then the card with the words, the button and the drawn picture; no "See an example" */
    expect(html, "the podium is still on the page").not.toMatch(/The podium|data-cp="podium/);
    /* RE-POINTED (comps v69, 8 Dec): the Scout's heading is inside its card; its line is gone */
    /* RE-POINTED (comps v78, 9 Dec): a "Discover" section heading above the card; "The Scout" is the card's h3 */
    expect(html, "the Scout is not after the workspace").toMatch(/data-cp="workspace"[\s\S]*data-cp="library"[\s\S]*<section class="cp67-scout cp69-sec"[^>]*data-cp="scout"><h2 class="cp69-s" id="cp78-discover" data-cp="discover">Discover<\/h2><div class="cp67-s-c" data-cp="scout-card"><div class="cp67-s-w"><div class="cp67-s-h"><h3[^>]*>The Scout<\/h3>/);
    expect(html, "the Scout's line is still on the page").not.toContain("Finds recent books, films and shows like yours.");
    expect(html, "the Scout still has v61's example link").not.toContain('data-cp="scout-ex"');
    expect(html, "the v46 side column is still on the page").not.toMatch(/cp46-side|cp46-podc|cp46-pmark/);
    expect(html, "v32's shelf is still on the page").not.toContain("Your shelf");
    expect(html, "v32's Comp-pendium is still on the page").not.toContain("The Comp-pendium");
    expect(html, "v30's letter cards are still on the page").not.toContain("Which letter named which comps");
    /* v28's light header, slip and "What's landing" are gone */
    expect(html, "v28's light header is still on the page").not.toContain('data-slh="header"');
    expect(html, "What's landing is still on the page").not.toContain("What’s landing");
    /* v25's list, strip and title panel are gone */
    expect(html, "the strip is still on the page").not.toContain("At a glance");
    expect(html, "the v25 list is still on the page").not.toContain('data-cv="row"');
    expect(html, "the v27 title panel is still on the page").not.toContain('data-hp3="title"');
    /* the working Scout panel is not mounted, and nothing inline expands */
    expect(html, "ScoutPanel is mounted on the page").not.toMatch(/ct-sbody|ct-upsell/);
  });
});

/* Submission packages v26 (25 Oct): the page lives at /queries/packages. Smoked empty (no manuscript; a manuscript
   with no package — v43's day one) and POPULATED (a letter in a sent package), because
   the builder, its packing list and Results only execute once there is something to put in a package. */
describe("/queries/packages renders", () => {
  const LETTER = { id: "v1", manuscriptId: "m1", userId: "u1", componentType: ComponentType.QUERY_LETTER, versionName: "Hook-first", fileAttached: false, createdDate: "2026-01-02T00:00:00.000Z", notes: "Names two comps", contentDraft: "Dear agent" };
  const PACKAGE = { id: "pk1", manuscriptId: "m1", userId: "u1", packageName: "Standard UK", queryLetterVersionId: "v1", synopsisVersionId: "", samplePagesVersionId: "", status: "Active", createdDate: "2026-01-03T00:00:00.000Z", icon: "crown" };

  it("renders without throwing with no manuscript", () => {
    expect(() => renderPage(<SubmissionPackages />, "/queries/packages")).not.toThrow();
  });

  /* v65 (7 Dec; re-pointed from v63's day one): a manuscript with no package at all is DAY ONE — a landing page
     (Pk65Landing): the hero h1 on two lines, its two buttons, the three sections with their pictures (inert and
     aria-hidden), and the closing band. No explainer card, no list, no open package, no chart. */
  it("a manuscript with no package is day one: the landing page", () => {
    setActiveManuscript();
    const html = renderPageSeeded(<SubmissionPackages />, "/queries/packages");
    expect(html).toContain('data-pk62-state="day-one"');
    expect(html).toContain('data-pk65="landing" data-mode="day-one"');
    expect(html).toContain('data-pk65="hero-h">Find which<br/>package lands.</h1>');
    expect(html).toContain('data-pk65="hero-new">+ Create your first package</button>');
    expect(html).toContain('data-pk65="hero-how">How it works</button>');
    expect(html.match(/<h1\b/g) ?? []).toHaveLength(1);
    for (const k of ["bundle", "attach", "results"]) expect(html).toContain(`data-pk65-section="${k}"`);
    expect(html.indexOf('data-pk65-section="bundle"')).toBeLessThan(html.indexOf('data-pk65-section="attach"'));
    expect(html.indexOf('data-pk65-section="attach"')).toBeLessThan(html.indexOf('data-pk65-section="results"'));
    expect(html.match(/inert="" aria-hidden="true" data-pk65="picture"/g) ?? []).toHaveLength(4);
    expect(html).toContain(">Sending something already? Save it as your first package.</h2>");
    expect(html).toContain('data-pk65="end-new">+ Create your first package</button>');
    for (const gone of ['data-mex="card"', 'data-pk62="list"', 'data-pk62="open"', 'data-pk62="table"', 'data-pk65="back"', 'data-mph=', 'data-pk62="pro-tag"', "Founding writer perk", "Tell us what you think"]) expect(html).not.toContain(gone);
  });

  it("populated, nothing sent: the heading, My packages and the Live tab, the list as cards, the open package as one view (v68)", () => {
    setActiveManuscript();
    const html = renderPageSeededWith(<SubmissionPackages />, "/queries/packages", { versions: [LETTER], packages: [PACKAGE] });
    expect(html).toContain('data-pk62-state="nothing-sent"');
    /* v68: the one h1 "Submission packages", the line under it, + New package; then My packages, the tabs, How it works */
    expect(html.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(html).toContain('<h1 class="pk68-h1" data-pk68="h1">Submission packages</h1><p class="pk68-sub" data-pk68="sub">Organise your materials into packages, attach them to queries and track their performance</p>');
    for (const gone of ['data-mex="', 'class="pk65-sr" data-pk65="h1"', "Bundle your materials into a package", 'data-mph="title"', 'data-pk67="title-row"', "pk67-hk"]) expect(html).not.toContain(gone);
    expect(html).toContain('data-pk65="new" data-mph="new" data-pk68="new">+ New package</button></header><h2 class="pk68-h2" data-pk68="mine">My packages</h2>');
    expect(html).toMatch(/class="pk68-how" data-pk65="how" data-pk68="how"><svg[^]*?<\/svg>How it works<\/button>/);
    for (const gone of ['data-pk62="note"', 'data-pk62="pro-tag"', "qc1531-hd", "data-own-header", 'data-pk64="toolbar"', 'data-pk64="order"']) expect(html).not.toContain(gone);
    /* the Live tab, selected, counting 1; no Retired tab while none is retired; the card is its panel */
    expect(html).toContain('role="tablist" aria-label="Which packages" data-pk67="tabs"');
    expect(html).toContain('role="tab" aria-selected="true" aria-controls="pk67-panel" tabindex="0" data-pk67="tab" data-k="live">Live<span data-pk67="tab-count">1</span></button>');
    expect(html).toContain('id="pk67-panel" role="tabpanel" aria-labelledby="pk67-tab-live"');
    expect(html).not.toContain('data-k="ret"');
    expect(html.indexOf('data-pk67="tabs"')).toBeLessThan(html.indexOf('data-pk65="how"'));
    expect(html.indexOf('data-pk65="how"')).toBeLessThan(html.indexOf('data-pk62="desk"'));
    /* the card: the hawk its first child, then the list, then the open package */
    expect(html).toMatch(/data-pk68="card" id="pk67-panel" role="tabpanel" aria-labelledby="pk67-tab-live"><img class="pk68-hk" src="\/images\/packages\/packages-hawk-standing-full\.png" alt="" data-pk68="hawk"\/>/);
    /* the list: one card, then the dashed New package card; no ghosts */
    expect(html).toContain('data-pk62-row="pk1"');
    expect(html).toContain('data-pk63="tile-line">Needs a manuscript version</span>');
    expect(html).toContain('data-pk62="list-new" data-pk68="list-new"><span aria-hidden="true">+</span>New package</button>');
    expect(html).not.toContain('data-pk65="ghost');
    expect(html.indexOf('data-pk62="list"')).toBeLessThan(html.indexOf('data-pk62="open"'));
    /* the open package: the 96px header (name, then its buttons), What's in it, the lock line, What came back */
    expect(html).toContain('data-pk63="name" id="pk68-name-pk1">Standard UK</h2>');
    expect(html.match(/role="tablist"/g) ?? []).toHaveLength(1);
    expect(html.slice(html.indexOf('data-pk62="open"'))).not.toMatch(/role="tab(list)?"/);
    const order = ['data-pk68="buttons"', 'data-pk65="goes"', 'data-k="asks"', 'data-pk62="lock-line"', ">What came back</h3>"];
    for (let k = 1; k < order.length; k++) expect(html.indexOf(order[k - 1]), order[k]).toBeLessThan(html.indexOf(order[k]));
    expect(html).toContain('data-pk63="choose-ver"');
    expect(html).toContain('data-pk63="piece-name">Hook-first</b>');
    expect(html).toContain(">Change</button>");
    expect(html).toContain('data-pk63="asks-none">Nothing yet</em>');
    expect(html).toContain('data-pk63="extra-add" aria-expanded="false">+ Add</button>');
    expect(html).not.toContain("pk65-cfrom");
    /* v67: Package performance, nothing sent — v63's line says so; the row: Sent 0, dashes, "Not sent yet" across two columns */
    expect(html).not.toContain("All your packages, side by side");
    expect(html).toContain('<h2 id="pk67-pf-h">Package performance</h2><p data-pk67="perf-line">No queries have gone out with a package yet</p>');
    const th = [...html.matchAll(/<th scope="col"[^>]*data-pk67="th"[^>]*>(?:<button[^>]*>)?([^<]+)/g)].map((m) => m[1]);
    expect(th).toEqual(["Package", "Sent", "Replied", "Asked for more", "What came back", "So far"]);
    expect(html).toContain('aria-sort="descending" data-pk67="th" data-k="sent"><button type="button" aria-pressed="true" data-pk67="sort" data-k="sent">Sent');
    expect(html).toContain('data-pk67="sent">0</td><td class="num" data-pk67="replied">–</td><td class="num" data-pk67="asked">–</td><td colSpan="2" class="pk67-pf-no" data-pk67="unsent">Not sent yet</td>');
    expect(html).toContain('<button type="button" data-pk67="name">Standard UK</button>');
    expect(html).toContain('data-pk67="contents">Hook-first</em>');
    expect(html).not.toContain('data-pk67="bar"');
    for (const gone of ['data-pk63="chart', 'data-pk63="col', 'data-pk63="stub"', "pk63-sbs"]) expect(html).not.toContain(gone);
    for (const gone of ["k62-allp", "data-pk62-tr", 'data-pk62="totals"', "lgd"]) expect(html).not.toContain(gone);
    expect(html).not.toMatch(/\d%/);
  });

  it("v67: the Live tab shows the live packages only; the Retired tab counts the retired one", () => {
    setActiveManuscript();
    const OLD = { ...PACKAGE, id: "pk-old", packageName: "Old bundle", status: "Retired" };
    const html = renderPageSeededWith(<SubmissionPackages />, "/queries/packages", { versions: [LETTER], packages: [PACKAGE, OLD] });
    expect(html).toContain('aria-selected="true" aria-controls="pk67-panel" tabindex="0" data-pk67="tab" data-k="live">Live<span data-pk67="tab-count">1</span></button>');
    expect(html).toContain('aria-selected="false" aria-controls="pk67-panel" tabindex="-1" data-pk67="tab" data-k="ret">Retired<span data-pk67="tab-count">1</span></button>');
    expect(html).toContain('data-pk62-row="pk1"');
    expect(html).not.toContain('data-pk62-row="pk-old"');
    expect(html).toContain('data-pk64-view="live"');
    expect(html).not.toContain('data-pk64="bring-back"');
  });

  it("v65 Phase 3 (v68: cards): the package in use wears the In use pill on its card, never a corner tab; the header keeps its pill", () => {
    setActiveManuscript();
    const OTHER = { ...PACKAGE, id: "pk2", packageName: "Second", createdDate: "2026-01-04T00:00:00.000Z" };
    const html = renderPageSeededWith(<SubmissionPackages />, "/queries/packages", {
      versions: [LETTER], packages: [OTHER, PACKAGE], manuscripts: [{ ...SEED_MANUSCRIPT, activePackageId: "pk1" }],
    });
    const list = html.slice(html.indexOf('data-pk62="list"'), html.indexOf('data-pk62="list-new"'));
    /* In use first: the tile in use leads the list */
    expect(list.indexOf('data-pk62-row="pk1"')).toBeLessThan(list.indexOf('data-pk62-row="pk2"'));
    expect(list.match(/data-pk65="tile-in-use"/g) ?? []).toHaveLength(1);
    expect(list.indexOf('data-pk65="tile-in-use"')).toBeLessThan(list.indexOf('data-pk62-row="pk2"'));
    for (const gone of ["mut-tab", "data-mut=", 'data-ql6="in-use"']) expect(list).not.toContain(gone);
    /* the open package is the one in use: its header wears the pill */
    const band = html.slice(html.indexOf('data-pk63="band"'), html.indexOf("</header>", html.indexOf('data-pk63="band"')));
    expect(band).toContain('data-pk62="in-use"');
    expect(band).not.toContain('data-pk62="use"');
  });

  it("populated, sent: asked of sent on the tile, Open links, the lock line, What came back in the stage colours", () => {
    setActiveManuscript();
    const SENT = { ...PACKAGE, bookVersionId: "bv1", firstSentAt: "2026-01-10T00:00:00.000Z" };
    const Q = (id: string, status: string) => ({ id, userId: "u1", manuscriptId: "m1", agentId: "a1", packageId: "pk1", status, dateSent: "2026-01-10T00:00:00.000Z", personalisationNotes: "", sendMethod: "Email", responseDeadline: "2026-03-07T00:00:00.000Z", materialsWanted: [] });
    const html = renderPageSeededWith(<SubmissionPackages />, "/queries/packages", {
      versions: [LETTER], packages: [SENT],
      queries: [Q("q1", "Partial Requested"), Q("q2", "Rejected"), Q("q3", "Queried")],
    });
    expect(html).toContain('data-pk62-state="sent"');
    expect(html).toContain('data-pk63="tile-line">1 of 3 asked for more</span>');
    /* gone out: Open, not Change; the lock line with the copy link; Nothing yet (v69) */
    expect(html).toContain('data-pk62="lock-line"');
    expect(html).toContain("Make a copy to try something different");
    expect(html).toContain(">Open</button>");
    expect(html).not.toContain(">Change</button>");
    expect(html).not.toContain('data-pk63="extra-add"');
    expect(html).toContain('data-pk63="asks-none">Nothing yet</em>');
    /* not yet in use: the header offers Use for new queries */
    expect(html).toContain('data-pk62="use">Use for new queries</button>');
    /* v68: What came back — the ring, asked over "of {sent}", and a legend of the four results in STAGE_COLOURS summing to sent */
    expect(html).toContain('data-pk68="ring"');
    expect(html).toContain("<span><b>1</b><em>of 3</em></span>");
    expect(html).toContain('data-pk63="stmt"><b>1 of 3</b> asked for more</p>');
    const legend = [...html.matchAll(/data-g="(\w+)" data-n="(\d+)"><i style="background:(#[0-9a-f]+)"/g)];
    expect(legend.map((m) => [m[1], m[3]])).toEqual([["full", "#b9c9da"], ["partial", "#ebb0ae"], ["waiting", "#efe6d6"], ["closed", "#eceae6"]]);
    expect(legend.reduce((n, m) => n + Number(m[2]), 0)).toBe(3);
    expect(html).toContain('data-pk65="replied">2 replied, 1 still to reply</p>');
    expect(html).toContain('data-pk63="verdict"');
    /* Queries it's gone with: the sortable table */
    for (const k of ["agent", "status", "sent"]) expect(html).toContain(`data-pk63="sort" data-k="${k}"`);
    /* v67: Package performance — v63's line, Sent pressed, the row's figures, the bar in the stage colours, the verdict */
    expect(html).toContain('data-pk67="perf-line">3 queries sent with a package, 1 asked for more</p>');
    expect(html).toContain('aria-pressed="true" data-pk67="sort" data-k="sent">Sent');
    expect(html).toContain('data-pk67="sent">3</td><td class="num" data-pk67="replied">2</td><td class="num" data-pk67="asked"><b>1</b> of 3</td>');
    const bar = [...html.matchAll(/data-pk67="seg" data-g="(\w+)" data-n="(\d+)"/g)];
    expect(bar.map((m) => m[1])).toEqual(["partial", "waiting", "closed"]);
    expect(bar.reduce((n, m) => n + Number(m[2]), 0)).toBe(3);
    expect(html).toMatch(/data-pk67="seg" data-g="partial"[^>]*data-tip="Asked for a partial: 1 of 3\n[^"]+"/);
    /* v68: the verdict is a chip */
    expect(html).toMatch(/data-pk67="so-far"><span class="pk68-vd" data-pk67="verdict" data-kind="wait"/);
    expect(html).toContain('data-pk67="leader">');
    expect(html).not.toContain('data-pk67="unsent"');
    expect(html).not.toMatch(/\d%/);
  });
});

/* Since onboarding v5 part 3 the route renders the Import page (three tiles); the column matcher is
   the screen behind its third tile. Both are smoked. */
describe("/import renders", () => {
  const page = () => <ImportPage onNavigate={noNavigate} />;

  it("renders without throwing", () => {
    expect(() => renderPage(page(), "/import")).not.toThrow();
  });

  it("…and produces its own chrome", () => {
    const html = renderPage(page(), "/import");
    expect(html).toContain("Bring your list across.");
    expect(html).toContain("Match your own columns.");
  });
});

describe("the column matcher renders", () => {
  const page = () => <ImportCsv onNavigate={noNavigate} onBack={noNavigate} />;
  it("renders without throwing, with its own chrome", () => {
    const html = renderPage(page(), "/import");
    expect(html).toContain("Match your own columns.");
    expect(html).toContain("‹ Back to import");
    expect(html).not.toContain("CSV Import Wizard");
  });
});
