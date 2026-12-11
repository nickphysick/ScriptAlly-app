/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The alignment contract (tasks-pages pack, Phase 1; ref design-refs/tasks-pages.html).
 *
 * ⚠️ THE CONTRACT IS STRUCTURAL, NOT MAINTAINED: every Tasks page title sits at the same offset
 * because every page renders ONE TasksPageLayout wearing ONE geometry class carrying ONE top
 * token — not because four pages keep four numbers in step. These locks assert the structure:
 * the single component, the single token, the header→hairline→columns order, and the tool row
 * as the only control home. Today's squash was exactly this structure missing from that page.
 */
import React from "react";
import { sliceBetween } from "../../test/sliceBetween";
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TasksPageLayout, TplGrow } from "./TasksPageLayout";

const here = __dirname;
const layoutSrc = readFileSync(join(here, "TasksPageLayout.tsx"), "utf8");
const layoutCss = readFileSync(join(here, "tasksLayout.css"), "utf8");
const listPage = readFileSync(join(here, "ToDoPage.tsx"), "utf8");
/* The Calendar page was RETIRED on 29 Oct — the family layout's last caller (tests/e2e/RETIRED-retire-calendar-v1.md). */
const noteboardPage = readFileSync(join(here, "TodoNoteboardPage.tsx"), "utf8");
const app = readFileSync(join(here, "..", "..", "App.tsx"), "utf8");

const render = (sidebar?: React.ReactNode) =>
  renderToStaticMarkup(
    <TasksPageLayout
      mark="todo"
      title="Fixture page"
      subtitle="One line about it"
      tools={<><span data-t="tool-a" /><TplGrow /><button type="button" data-t="pink">＋ Make</button></>}
      sidebar={sidebar}
    >
      <div data-t="body">the body</div>
    </TasksPageLayout>,
  );

describe("⚠️ one token, one geometry — equal title offsets by construction", () => {
  it("the layout WEARS .tdb-col, the single geometry owner carrying --tdb-chrome-gap", () => {
    expect(layoutSrc).toContain('className="tdb-col tpl"');
  });

  it("⚠️ the layout's own stylesheet restates NO top padding — a second number is the squash reborn", () => {
    expect(layoutCss).not.toMatch(/\.tpl[^{]*\{[^}]*padding-top/);
    expect(layoutCss).not.toMatch(/\.tpl(\s|,)[^{]*\{[^}]*padding:/);
    expect(layoutCss).toContain("--tdb-chrome-gap"); // named in the warning, so the tie is stated
  });

  it("no page stands on the family layout now — the To-do list (v2), the Corkboard (v1) and the Calendar (retired) left it", () => {
    /* ⚠️ TWO SINCE 28 SEP (to-do list v2). The To-do list opens with the SHARED full header over its
       own group, beside the desk rail — the Contact list's and the Query Centre's arrangement — so
       it no longer wears the family's layout, and its top edge is held by the shared header's own
       locks (pageHeaderV2) rather than by this one. The two that remain still agree by
       construction. */
    /* ⚠️ NONE SINCE 29 OCT: the Calendar page, the layout's last caller, was retired. `TasksPageLayout` survives
       unmounted (flagged for Nick in reports/retire-calendar-v1/REPORT.md). */
    /* ⚠️ ONE SINCE 12 OCT (Corkboard v1). The Corkboard is a NUMBER page: its panel is 260px tall, and fixed
       above an internal scroller it would leave a framed board a 400px window. It takes the To-do list's
       arrangement — the shared full header as the first row of its own scrolling group. */
    expect(noteboardPage).not.toContain("<TasksPageLayout");
    /* RE-POINTED (Corkboard v2): its header is CbHeader, the Contact list's navy panel restated */
    expect(noteboardPage).toContain("<CbHeader");
    expect(noteboardPage).toContain("masthead={null}");
    expect(listPage).not.toContain("<TasksPageLayout");
    expect(listPage).toContain('from "../shell/PageHeader"');
    expect(listPage).toContain('variant="full"');
  });
});

/* ── the HORIZONTAL half (tasks-audit addendum) ────────────────────────────────────────────── */

describe("⚠️ one gutter, one cap — equal LEFT offsets by construction", () => {
  /**
   * ⚠️ REVERSED: THE GUTTER IS THE GRID'S NOW, AND `.tdb-col`'s IS CANCELLED HERE. This asserted
   * that `tasksLayout.css` restated no horizontal padding, because the gutter belonged to
   * `.tdb-col`'s token and two sources would drift. The grid owns it for all ten pages — so
   * `.tdb-col`'s cap and gutter are what drift now: they sit ABOVE the grid and inset the header,
   * the toolbar and the scroller together, which measured as the Tasks pages' hairline landing
   * 40px further in than every other page's (367/143 against 327/103).
   * The cancellation is scoped to `.tpl` so the board's other surfaces keep their own column, and
   * the vertical values are untouched — they gutter content, which is a different job.
   */
  it("⚠️ the Tasks column cancels its own cap and gutter — the grid owns both", () => {
    const rule = /\.tdb-col\.tpl\s*\{([^}]*)\}/.exec(layoutCss);
    expect(rule, "the cancellation went — .tdb-col's 1360px cap and 40px gutter would inset the grid again").toBeTruthy();
    expect(rule![1], "the cap survives, so this page's header is narrower than every other").toContain("max-width: none");
    expect(rule![1], "the left gutter survives").toContain("padding-left: 0");
    expect(rule![1], "the right gutter survives").toContain("padding-right: 0");
  });

  it("…and .tdb-col carries the gutter token + the one cap, auto-centred", () => {
    const todoCss = readFileSync(join(here, "todo.css"), "utf8");
    const i = todoCss.indexOf(".tdb-col {");
    const rule = todoCss.slice(i, todoCss.indexOf("}", i));
    expect(rule).toContain("max-width: var(--tdb-col-max)");
    /* ⚠️ SUPERSEDED 7 Aug 2026 — THE LEFT GUTTER IS LAW. `.tdb-col` carried `margin-inline: auto`,
       which centred it on its 1360px measure; a centred column's LEFT EDGE MOVES with the width
       available to it, so pages that resolved to different widths started their titles at
       different offsets — Today and the Noteboard sat inboard of the To-do list. Content is
       LEFT-ANCHORED now and the surplus becomes RIGHT margin. What these tests were protecting —
       that no page adds a one-sided inset of its own — is unchanged and asserted below. */
    /* ⚠️ NO AUTO MARGIN AT ALL (7 Aug, second pass). `margin-inline: auto` centred the column;
       `margin-inline: 0 auto` left-anchored it but ALSO disabled `align-items: stretch` — an auto
       margin on a flex container's cross axis does that — so the column shrink-wrapped its
       content. Measured collapsed: Calendar 295px with 26px cells, Today 557, Noteboard 477.
       `margin-inline: 0` keeps the stretch: fills, caps, sits hard left, surplus on the right. */
    expect(rule).toContain("margin-inline: 0;");
    expect(rule).not.toContain("margin-inline: auto");
    expect(rule).not.toContain("margin-inline: 0 auto");
    expect(rule).toContain("var(--tdb-col-gutter)");
  });

  it("⚠️ the Tasks slots are IDENTICAL in shape — fill+clip, no contentVariant, no exceptions", () => {
    /* THE CAUSE, pinned in two layers: three slots carried the ultrawide read cap (a
       placeholder-era leftover) while the board slot was bare — AND the board scrolled inside
       its own .tdb-wrap (a fill slot) while the other three scrolled the stage (flow slots),
       so the two chassis centred their columns in different available widths. Hardened on
       Nick's call (align the three to the BOARD): every slot is the board's own shape, so
       nothing about the mounting can differ at all. */
    const slots = [...app.matchAll(/<StagePage[^>]*routeKey === "todo"[^>]*>/g)].map((m) => m[0]);
    expect(slots.length).toBe(3); // overview (Tasks overview v1) · list · noteboard (Today retired 9 Aug; the Calendar page retired 29 Oct)
    for (const slot of slots) {
      expect(slot, slot).not.toContain("contentVariant");
      /* ⚠️ `fillColumn` SINCE 7 Aug (was `fill`): `fill` renders the slot `display: block`, which
         left `.spine-root` resolving a percentage height against a flex-derived one. The law is
         unchanged — all four slots IDENTICAL — only the mode moved. */
      expect(slot, slot).toContain('layout="fillColumn"');
      expect(slot, slot).toContain("clip");
    }
  });

  it("no page wraps the layout in a capped or padded container of its own", () => {
    /* RE-POINTED (Corkboard v1): the Corkboard left the family layout (see the next-but-one case), so its
       mount is the grid, as the To-do list's is. */
    for (const [name, src, mount] of [["list", listPage, "<TasksPageLayout"], ["noteboard", noteboardPage, "<WorkspacePageGrid"]] as const) {
      // the mount sits directly inside the page wrap — never inside a max-width/pad wrapper
      const before = src.slice(src.indexOf("return ("), src.indexOf(mount));
      expect(before, name).not.toContain("maxWidth");
      expect(before, name).not.toMatch(/["\s`]sa-content-col["\s`]/);
    }
  });
});

describe("⚠️ the order: header block → hairline → sidebar and body on the same line", () => {
  const html = render(<nav data-t="side">the sidebar</nav>);

  it("title → subtitle → tool row, spanning the full content width, then the columns", () => {
    const title = html.indexOf("Fixture page");
    const sub = html.indexOf("One line about it");
    const tools = html.indexOf("tpl-tools");
    const cols = html.indexOf("tpl-cols");
    const side = html.indexOf('data-t="side"');
    const body = html.indexOf('data-t="body"');
    expect(title).toBeGreaterThan(-1);
    expect(sub).toBeGreaterThan(title);
    expect(tools).toBeGreaterThan(sub);
    expect(cols).toBeGreaterThan(tools);   // the columns begin only after the header block ends
    expect(side).toBeGreaterThan(cols);    // the sidebar is INSIDE the columns row —
    expect(body).toBeGreaterThan(side);    // — beside the body, never beside the title
    // the header block is not inside the columns row
    expect(html.slice(cols)).not.toContain("tpl-title");
  });

  it("the hairline is the GRID row's, not this page's", () => {
    /* ⚠️ RETARGETED (step 5). `.tpl-tools` drew the line while the Tasks pages hand-assembled their
       own header. They are on the shared grid now, where the boundary between chrome and content is
       row 1's bottom edge — and a line here as well would be the second hairline just removed from
       every other page. What this file still owns is the row's CONTENT. */
    expect(layoutCss, "the Tasks tool row drew its own hairline again — that is a second line under the header's")
      .not.toMatch(/\.tpl-tools\s*\{[^}]*border-bottom/s);
    /**
     * ⚠️ THE BOUNDARY HAS MOVED FOUR TIMES AND THIS HALF OF THE CASE HAS FOLLOWED IT EACH TIME — the
     * header's bottom edge, a slate band's ground, the masthead's own hairline, and now the SLAB's
     * base (pinned chrome, §1). The masthead's line stopped at its own measure while the shadow ran
     * full width; the slab's runs the width of the window, once.
     *
     * What the case protects is unchanged and is the assertion above: Tasks must not draw a second
     * line of its own. Where the ONE line lives is asserted where it lives — in the grid's sheet.
     */
    const grid = readFileSync(join(here, "..", "shell", "workspacePageGrid.css"), "utf8");
    expect(grid, "the slab stopped drawing the chrome's closing hairline").toContain("border-bottom: 1px solid var(--ws-edge)");
    const hdr = readFileSync(join(here, "..", "shell", "pageHeader.css"), "utf8");
    expect(hdr.replace(/\/\*[\s\S]*?\*\//g, ""), "the band came back").not.toContain("wsh--scrolled");
  });

  it("the sidebar is OPTIONAL — absent means no aside at all, never an empty gutter", () => {
    const bare = render(undefined);
    expect(bare).not.toContain("<aside");
    expect(bare).toContain('data-t="body"');
  });
});

/**
 * ⚠️ AMENDED BY THE SPLIT (rail + workspace, Phase 4). The law was "the tool row is the ONLY home
 * for page controls", and its substance is untouched: nothing floats mid-page, and a control that
 * changes what you see lives in a fixed block above the thing it changes.
 *
 * What the split added is a second THING to be above. The search narrows the RAIL — that is what
 * a search over a list of tasks does — so with the page in two columns it belongs above the rail,
 * in the rail's own non-scrolling tools block. Sort stays in the page tool row: it orders every
 * group at once and has no pane of its own.
 *
 * ⚠️ THE TENSION IS REAL AND IS FLAGGED RATHER THAN HIDDEN. Two instruments over one list now sit
 * in two places, and this page's own history warns about exactly that ("two instrument rows, one
 * under the other, is how the chip strip and the LISTS rows came to disagree"). The difference
 * claimed here is that these two are not a stack of rows over one surface — each sits above the
 * surface it acts on. If that turns out to be a distinction without a difference, the fix is to
 * move sort into the rail too, and this note is where the argument is recorded.
 */
describe("⚠️ every control sits above the surface it acts on, and nothing floats mid-page", () => {
  /**
   * ⚠️ THE PAGE HAS NO TOOL ROW AT ALL NOW (corrections, Phase 4). Everything between the header
   * plate and the control bar came out — the eyebrow, the tag dropdown, the count pills and
   * `Work the list`. Search and sort had already gone to the list card; `Add task or note` is the
   * control bar's. `TasksPageLayout` renders no row and no hairline when neither `tools` nor
   * `eyebrow` is passed, so the strip costs nothing rather than leaving a bare rule.
   *
   * The LAW is unchanged and asserted the other way round: every control sits above the surface
   * it acts on, and this page's surfaces are the list card and the bar.
   */
  it("the page passes no tool row, and nothing floats where one used to be", () => {
    expect(listPage).not.toContain("tools={renderTools()}");
    expect(listPage).not.toContain("function renderTools");
    expect(listPage).not.toContain("eyebrow={");
    expect(listPage).not.toContain('className="tdb-workb"');
    /* ⚠️ THE SURFACES THAT CARRY CONTROLS ARE THE LIST AND THE CARD NOW — the bar is gone, and its
       contents went to the things they act on. The rule this case holds is unchanged and is in fact
       better served: every control sits above the surface it acts on, and the bar was the one that
       sat above nothing in particular. */
    /* ⚠️ THE TOOL ROW IS THE CARD'S NOW (list port) — the contract draws the toolbar inside the
       list card, so the page passes none and there is nothing left to float. The claim is the
       same one, asserted from the other side. */
    expect(listPage, "the page grew a tool row again").not.toContain('className="tdw-tools"');
    /* ⚠️ THE RAIL'S TOOLBAR AND FOOTER ARE RETIRED (list port). The ported card renders its own,
       because the contract draws toolbar, body and footer as ONE object — and the retired footer is
       precisely where "showing 13 of 12" was written. The claim that survives is the ABSENCE: there
       is no second toolbar and no second count for the first to disagree with. */
    expect(listPage, "a second footer came back").not.toContain('className="tdw-foot"');
    expect(listPage).not.toContain('className="tdw-cbar"');
  });

  it("the list's instruments have ONE home, and it is the page's toolbar row", () => {
    /* ⚠️ RE-POINTED AGAIN, AND THE CLAIM HAS NEVER CHANGED: the list's controls have ONE home.
       It was the page's rail (`renderRailTools`), then the card's own bar (the list port), and it
       is the page's toolbar row now — the Query Centre's, mounted through `shared/ToolbarButton`
       (QC-chassis round, Phase 1). What must never be true is TWO homes, which is what this case
       has always been for. The card keeps exactly one control, the set-aside door, because it is
       the only route to the ledger and to tags and has no other home yet.
       Comments stripped first, because the notes explaining each move name what they retired. */
    const bare = listPage.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(bare, "the rail grew a toolbar again").not.toContain("renderRailTools");
    for (const cls of ["tdw-search", "tdw-menuwrap", "tdw-cbic"]) {
      expect(bare, `${cls} is still on the page`).not.toContain(cls);
    }
    const card = readFileSync(join(here, "TaskList.tsx"), "utf8");
    /* ⚠️ RE-POINTED A FOURTH TIME (to-do list v2, 28 Sep): the controls row is `V2Controls` — search,
       Filter, Group, Sort, Export — mounted ONCE; the Set-aside door is the header's action. The claim
       is unchanged: one home, one of each. */
    expect((bare.match(/<V2Controls[\s>]/g) ?? []).length, "the page draws the controls row once").toBe(1);
    expect(bare, "the retired toolbar row is back").not.toContain("tdb-qtool");
    const ctlSrc = readFileSync(join(here, "v2", "V2Controls.tsx"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const probe of ["filter-btn", "group-btn", "sort-btn", "export"]) {
      expect((ctlSrc.match(new RegExp(`data-todo-v2="${probe}"`, "g")) ?? []).length, `${probe} is drawn once`).toBe(1);
    }
    expect((ctlSrc.match(/<input/g) ?? []).length, "one search box").toBe(1);
    /* and the card holds NO second copy of any of them */
    for (const cls of ["l-search", "qcc-tb-btn", "ToolbarSearch"]) {
      expect(card, `${cls} is a second copy in the card`).not.toContain(cls);
    }
    /* ⚠️ THE DOOR HAS A HOME NOW, SO THE CARD MUST NOT KEEP A COPY (corrections 2.1). This used to
       assert the door was PRESENT in the card — correct while the card was its only home, and the
       card's own comment promised Phase 3 would rehome it. Phase 3 did not; 2.1 did. The claim
       flips: the card holds no door, and the page's toolbar does, which the labels above assert.
       Asserted as an absence so a second copy cannot quietly reappear. */
    expect(card, "the card grew the set-aside door back — there is one, in the toolbar")
      .not.toContain("l-icon");
  });

  it("⚠️ NEITHER BLOCK SCROLLS WITH WHAT IT NARROWS", () => {
    /* A control that scrolls away is gone exactly when a long list makes you want it. The page's
       row is the grid's toolbar (outside the scroll row by construction); the rail's is `flex:
       none` above its own scroller. */
    const splitCss = readFileSync(join(here, "todoSplit.css"), "utf8");
    const toolsRule = splitCss.slice(splitCss.indexOf(".tdw-tools {"), splitCss.indexOf("}", splitCss.indexOf(".tdw-tools {")));
    expect(toolsRule).toContain("flex: none");
    expect(listPage.replace(/\/\*[\s\S]*?\*\//g, ""), "the rail grew a toolbar again").not.toContain("renderRailTools");
  });

  /* ⚠️ TODAY'S TITLE-ROW SPEC WENT WITH THE PAGE (tasks-consolidation P1, 9 Aug). It asserted
     the ghost + ink pair on Today's own title line and the absence of a tool row there. The
     layout contract it sat inside is untouched — the header block is still ONE fixed unit the
     layout owns, and the three-slot tool-row rule (grow → pink right) still governs every page
     that HAS a tool row, asserted above. "Work the list" moves to the To-do list's tool row. */

  it("the sidebar prop is OPTIONAL, and no Tasks page passes it any more", () => {
    /* ⚠️ NARROWED THREE TIMES: 7 Aug (tasks-viewport P1) from three pages to one; 9 Aug
       (tasks-consolidation P1) Today retired outright; 9 Aug (P2) the To-do list's mount goes
       too, because the FILTERS facets asked "what KIND is this" and the consolidated page's five
       groups answer that permanently and in the open. The CONTRACT is what this file owns and it
       is untouched — absent means no aside at all, never an empty gutter (asserted against the
       rendered output above). `TodoSideContainer` survives unmounted with its own locks. */
    for (const [name, src] of [["list", listPage], ["noteboard", noteboardPage]] as const) {
      expect(src, `${name} runs full width`).not.toContain("sidebar={");
    }
  });
});
