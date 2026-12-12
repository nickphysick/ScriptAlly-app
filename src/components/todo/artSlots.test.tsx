/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ArtSlot and the six slots (board-optimise pack, Phase 3; ref design-refs/art-slots.html).
 *
 * ⚠️ THE TWO REJECTIONS ARE TESTED AS HARD AS THE SIX SLOTS. "No art in page headers" and "no art
 * per card" are the decisions that keep the illustrator's budget on six pieces that land rather
 * than forty that decorate — and a rejection with no tripwire is a comment somebody will
 * cheerfully violate in six months.
 */
import React from "react";
import { sliceBetween } from "../../test/sliceBetween";
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ArtSlot, ART_SLOTS, ArtSlotName } from "./ArtSlot";

const here = __dirname;
const css = readFileSync(join(here, "artSlot.css"), "utf8");
/* ⚠️ `TodoBoard.tsx` IS DELETED (corrections) — a component nothing mounted, whose stylesheet
   went on loading on every page. This file read it as a convenient SOURCE for claims that were
   never about the board; those claims are made on the live subjects below. */
const listPage = readFileSync(join(here, "ToDoPage.tsx"), "utf8");
const noteboard = readFileSync(join(here, "TodoNoteboardPage.tsx"), "utf8");
const layout = readFileSync(join(here, "TasksPageLayout.tsx"), "utf8");

/* ⚠️ SEVEN 7 Aug 2026 (tasks-viewport P2): "seize-the-day" joins the six, and it is the FIRST
   slot to carry a real asset — the illustration arrived embedded in today-redesign.html and is
   committed at public/todo-seize-the-day.png. The census stays exhaustive so a slot cannot be
   added without a brief, which is the whole point of this list. */
const NAMES: ArtSlotName[] = [
  "desk-clear", "noteboard-empty", "corkboard-header", "done-empty", "dock-seal", "first-run-board",
  "seize-the-day",
  // Query Centre's agent context panel with nothing on file — the first slot outside /todo.
  "agent-unknown",
  // Query Centre stage 1 with nobody left to suggest.
  "no-quick-picks",
  // Query Centre's reading pane before a query is chosen (ref 176) — 210×150, the ref's own box.
  "pane-unselected",
  // the submission-package group's mark — ONE for every package (refs 177/178)
  "package-mark",
  // Dashboard first visit v1: the Mentor beside the top tip, and the set-up card's two paths — placeholders
  "dash-mentor-standing",
  "dash-courier-letter",
  "dash-scout-binoculars",
  // Dashboard feed v1: the Top tip's header — a real asset
  "dash-mentor-pointing",
  // RE-POINTED (Workspace headers v1, 14 Nov): the navy header's drawing on six workspace pages — placeholders, 190 × 142
  "responses-header", "analytics-header", "discover-header", "comps-header", "versions-header", "manuscripts-header",
  // Materials overview v1 (4 Dec): the Overview's header — a real asset since v4 (11 Dec)
  "materials-header",
  // Materials overview v2 (4 Dec): a drawing beside each of the page's six steps — placeholders
  "materials-step-manuscript", "materials-step-versions", "materials-step-sample",
  "materials-step-materials", "materials-step-packages", "materials-step-query",
  // Versions v11 (6 Dec): "When they went and where they're at" — a placeholder (v8's two section slots retired)
  "versions-batches",
];

describe("⚠️ ONE component, TEN slots — the briefs are the contract", () => {
  it("every briefed slot exists, with its ratio and its caption", () => {
    expect(Object.keys(ART_SLOTS).sort()).toEqual([...NAMES].sort());
    for (const n of NAMES) {
      const b = ART_SLOTS[n];
      expect(b.w, n).toBeGreaterThan(0);
      expect(b.h, n).toBeGreaterThan(0);
      expect(b.caption.length, n).toBeGreaterThan(10);
      expect(b.alt, n).not.toMatch(/illustration|image|picture/i); // alt describes, never names itself
    }
  });

  it("the ratios are the ref's own figures", () => {
    /* ⚠️ 210×150 IS WHAT FIXES THE CAPTION'S POSITION, which is the whole reason the placeholder
       ships: the watercolour drops into the same box later with no layout change. */
    expect([ART_SLOTS["pane-unselected"].w, ART_SLOTS["pane-unselected"].h]).toEqual([210, 150]);
    expect([ART_SLOTS["desk-clear"].w, ART_SLOTS["desk-clear"].h]).toEqual([520, 300]);
    expect([ART_SLOTS["noteboard-empty"].w, ART_SLOTS["noteboard-empty"].h]).toEqual([380, 200]);
    expect([ART_SLOTS["done-empty"].w, ART_SLOTS["done-empty"].h]).toEqual([240, 150]);
    expect([ART_SLOTS["dock-seal"].w, ART_SLOTS["dock-seal"].h]).toEqual([120, 120]);
    expect([ART_SLOTS["first-run-board"].w, ART_SLOTS["first-run-board"].h]).toEqual([460, 260]);
  });

  it("⚠️ the PLACEHOLDER RESERVES THE SPACE — a ratio box, so nothing shifts when the art lands", () => {
    for (const n of NAMES) {
      const html = renderToStaticMarkup(<ArtSlot name={n} />);
      const pct = (ART_SLOTS[n].h / ART_SLOTS[n].w) * 100;
      /* ⚠️ ONLY WHERE THERE IS NO ASSET (7 Aug): real artwork stands alone — a ratio box and

         its dashed frame drawn around finished work makes it look unfinished. */

      if (!ART_SLOTS[n].src) expect(html, n).toContain(`padding-top:${(ART_SLOTS[n].h / ART_SLOTS[n].w) * 100}%`);
    }
    // the box is a ratio device, never a fixed height
    const boxRule = css.slice(css.indexOf(".art-box {"), css.indexOf("}", css.indexOf(".art-box {")));
    expect(boxRule).toContain("height: 0");
    expect(boxRule).toContain("position: relative");
  });

  it("⚠️ A MISSING ASSET DEGRADES TO THE CAPTION — never a broken image", () => {
    /* ⚠️ AMENDED 7 Aug 2026 (tasks-viewport P2): this read "no slot has an asset today", which
       was true of all six and is now true of six of seven. The rule it protects is unchanged and
       is the important half — a slot WITHOUT a src renders its caption and never an <img>, so an
       empty state cannot show a broken-image glyph. The one slot WITH a src is asserted below,
       so the two directions are pinned rather than one. */
    for (const n of NAMES) {
      const html = renderToStaticMarkup(<ArtSlot name={n} />);
      const hasAsset = !!ART_SLOTS[n].src;
      if (hasAsset) {
        expect(html, n).toContain("<img");
        expect(html, n).toContain(ART_SLOTS[n].alt); // described, and it is the brief's own alt
      } else {
        expect(html, n).not.toContain("<img");
        /* ⚠️ AND THE BRIEF IS NOT IN THE OUTPUT (7 Aug). It used to render as body text under
           every placeholder, so a writer met the illustrator's note as though the app were
           telling them something. The placeholder names the SLOT and nothing else. */
        expect(html, n).not.toContain(ART_SLOTS[n].caption.slice(0, 20));
        expect(html, n).toContain(`ART · ${n.toUpperCase()}`);
      }
    }
    // exactly THREE slots carry an asset today — the plan card's mark, (Dashboard feed v1) the Top tip's Mentor, and
    // (Analytics v26 §A) the Archivist in the Analytics header
    expect(NAMES.filter((n) => !!ART_SLOTS[n].src)).toEqual(["seize-the-day", "dash-mentor-pointing", "analytics-header", "materials-header"]);
    /* Materials overview v4: the Overview's header carries the stack-of-boxes hawk */
    expect(ART_SLOTS["materials-header"].src).toBe("/images/packages/packages-hero-boxes.png");
    expect(ART_SLOTS["analytics-header"].src).toBe("/images/analytics/analytics-archivist.webp?v=1");
    expect(ART_SLOTS["seize-the-day"].src).toBe("/todo-seize-the-day.png");
    // and when one DOES land, an onError flips it back to the caption rather than the glyph
    const src = readFileSync(join(here, "ArtSlot.tsx"), "utf8");
    expect(src).toContain("onError={() => setFailed(true)}");
    /* Materials overview v3: a caller may pass a `standIn` drawing, which shows only while the brief has no `src`
       (the brief's own art wins). A failed load still falls back to the caption either way. */
    expect(src).toContain("const src = brief.src ?? standIn;");
    expect(src).toContain("const showArt = !!src && !failed;");
    const stood = renderToStaticMarkup(<ArtSlot name="materials-step-query" standIn="/images/x.png" />);
    expect(stood).toContain('src="/images/x.png"');
    expect(stood).toContain('alt=""');
    expect(renderToStaticMarkup(<ArtSlot name="materials-step-query" />)).not.toContain("<img");
  });

  it("the Done vignette can be capped so it reads at 260px inside its column", () => {
    const html = renderToStaticMarkup(<ArtSlot name="done-empty" maxWidth={260} />);
    expect(html).toContain("max-width:260px");
    /* ⚠️ THE MOUNT'S SUBJECT IS DELETED (corrections). `done-empty` was mounted by `TodoBoard`,
       whose Done column it filled — and `TodoBoard` was a component nothing rendered, deleted with
       its stylesheet. The SLOT is still real and still asserted above, by rendering it; what has
       gone is the one page that mounted it. If a Done column ever returns, it mounts this slot. */
  });
});

/* ── the rejections ───────────────────────────────────────────────────────────────────────── */

describe("⚠️ WHERE ART DOES NOT GO — the two rejections, enforced", () => {
  it("NO ART IN A PAGE HEADER: the shared layout's header block cannot render one", () => {
    /* Every Tasks page's title/subtitle/tool row comes from TasksPageLayout — so a single
       assertion on that component covers all four pages at once. */
    /* ⚠️ THE LAYOUT HAS NO `<header>` ELEMENT AT ALL — the header block is the shell's
       `PageHeader`, passed as the grid's `plate`. Slicing for one read the whole file, so the
       "no art in the header" assertion was really "no art in the component", which the line above
       already states. Both halves asserted for what they are. */
    expect(layout).not.toContain("ArtSlot");
    expect(layout).not.toContain("<header");
  });

  it("NO ART PER CARD: no slot renders inside a board card, a note card or a calendar pip", () => {
    /* ⚠️ THE BOARD CARD'S HALF LOST ITS SUBJECT (corrections) — `TodoBoard` is deleted. The live
       board is `TaskBoard`, and the claim holds there just as well, so it moves rather than going:
       no slot inside a card, on the board the app actually draws. */
    const taskBoard = readFileSync(join(here, "TaskBoard.tsx"), "utf8");
    expect(taskBoard, "the live board grew art inside a card").not.toContain("ArtSlot");
    /* RE-POINTED (Corkboard v2): a note is drawn by CbPostIt on CbWall, so the claim reads both. */
    for (const f of ["corkboard/CbPostIt.tsx", "corkboard/CbWall.tsx"]) expect(readFileSync(join(here, f), "utf8"), f).not.toContain("ArtSlot");
    expect(noteboard).not.toContain("<ArtSlot");
    /* the Calendar page's half retired with the page (29 Oct); its board lives on in the shared timeline */
    for (const f of ["TimelineBoard.tsx", "boardParts.tsx"]) {
      expect(readFileSync(join(here, "..", "shared", "timeline", f), "utf8"), f).not.toContain("ArtSlot");
    }
  });

  it("the component itself names both rejections, so the next reader inherits the reasoning", () => {
    const src = readFileSync(join(here, "ArtSlot.tsx"), "utf8");
    expect(src).toContain("NOT in page headers");
    expect(src).toContain("NOT per card");
  });
});

/* ── each trigger ─────────────────────────────────────────────────────────────────────────── */

describe("⚠️ each slot's TRIGGER — the conditions, named", () => {
  it("done-empty: its trigger is retired with the column it filled", () => {
    /* ⚠️ RETIRED, NOT DELETED — the trigger was `col.id === "done"` inside `TodoBoard`, which no
       longer exists. The slot's own definition survives in `ART_SLOTS` and is asserted there, so
       nothing about it is unproven; what cannot be asserted is a condition on a deleted file. */
    expect(ART_SLOTS["done-empty"], "the slot itself went too — that is a different decision")
      .toBeTruthy();
    const taskBoard2 = readFileSync(join(here, "TaskBoard.tsx"), "utf8");
    expect(taskBoard2, "the live board has no Done column, so it must mount no done-empty slot")
      .not.toContain("done-empty");
    /* the "inside the empty branch" half went with the file that had the branch — there is no
       Done column on the live board to be empty or full */
  });

  it("⚠️ noteboard-empty: REGISTERED AND UNUSED, deliberately (empty-state run)", () => {
    /* The Noteboard's empty state draws three inline SVGs of its own now (noteboardEmptyArt.tsx),
       following `manuscriptMarks` — baked fills, no asset. This slot renders `<img src>` and its
       `src` is absent, as every slot's is, so mounting it would have put a raster dependency in
       an illustrated state that had none. The brief stays in the registry for whenever a real
       asset lands; nothing renders it today, and that is the record. */
    const noteboard = readFileSync(join(here, "TodoNoteboardPage.tsx"), "utf8");
    /* RE-POINTED (Corkboard v1): the page mounts ONE slot now — `corkboard-header`, the panel's drawing, a
       placeholder until it is supplied. `noteboard-empty` is still registered and still unused. */
    expect(noteboard).not.toContain('name="noteboard-empty"');
    /* RE-POINTED (Corkboard v2, 6 Nov): the header's drawing is the ring's own slot now (lib/corkboard
       CORKBOARD_RING_ART, null until supplied), so the page mounts no ArtSlot. Both briefs stay registered. */
    expect([...noteboard.matchAll(/<ArtSlot /g)].length).toBe(0);
    /* RE-POINTED (Corkboard v17, 12 Dec): the desktop's header is the Tasks pages' plain one, with no drawing, so nothing
       mounts `corkboard-header` now (the brief stays registered, as `noteboard-empty`'s does) */
    expect(readFileSync(join(here, "corkboard", "CbHeader.tsx"), "utf8")).not.toContain('art="corkboard-header"');
    expect(readFileSync(join(here, "corkboard", "CbHeader.tsx"), "utf8")).not.toContain("WorkspaceNavyHeader");
    expect(ART_SLOTS["corkboard-header"]).toBeDefined();
    expect(ART_SLOTS["noteboard-empty"]).toBeDefined();
    expect([ART_SLOTS["corkboard-header"].w, ART_SLOTS["corkboard-header"].h]).toEqual([250, 136]);
    expect(ART_SLOTS["corkboard-header"].src, "the drawing has not been supplied").toBeUndefined();
  });

  it.skip("noteboard-empty: the first-run state, ABOVE the copy that was already written", () => {
    expect(noteboard).toContain('<ArtSlot name="noteboard-empty"');
    expect(noteboard.indexOf('name="noteboard-empty"')).toBeLessThan(noteboard.indexOf("Nothing pinned yet"));
  });

  /* ⚠️ THE TWO desk-clear SPECS WENT WITH TODAY (tasks-consolidation P1, 9 Aug). Both asserted
     against `TodoTodayPage.tsx`, which is retired — the ranked order of the one list IS the plan,
     so a second page over a subset of the same tasks was the over-complication.

     THE SLOT ITSELF SURVIVES and is still in the census above: `desk-clear` is briefed, ratio'd
     and rendered by ArtSlot exactly as before. What is gone is its MOUNT — the consolidated page
     re-earns it, and its three-way AND (nothing committed ∧ nothing urgent ∧ nothing suggested,
     read UNFILTERED so a filter cannot fake a clear desk) is the rule to rebuild against. */

  /* ⚠️ RETARGETED (living headers v3 §6): the list page's first run is the shared header's empty
     state now, and its art is the header's (the page's own slot) — so neither desk slot is mounted on
     the list page. Both stay in the census, still distinct briefs, for whichever surface earns them. */
  it("first-run-board is DISTINCT from desk-clear — not yet versus well done", () => {
    expect(listPage).not.toContain('<ArtSlot name="first-run-board"');
    expect(listPage).not.toContain("function renderNewDesk");
    expect(ART_SLOTS["first-run-board"].caption).not.toBe(ART_SLOTS["desk-clear"].caption);
  });

  /* the weekly review — and with it the briefing card and its `review-masthead` slot — is deleted
     (27 Sep); the slot is gone from the brief table, so it cannot be mounted again by accident. */
  it("review-masthead is gone from the slot table and the page", () => {
    expect(Object.keys(ART_SLOTS)).not.toContain("review-masthead");
    expect(listPage).not.toContain("review-masthead");
  });
});

describe("⚠️ dock-seal: 600ms, and OFF under reduced motion", () => {
  it("the flourish is a keyframe animation at the ref's duration, on the shared curve", () => {
    expect(css).toContain("animation: artSeal 600ms cubic-bezier(.2, .7, .3, 1) forwards");
    expect(css).toContain("@keyframes artSeal");
  });

  it("reduced motion stops it in the stylesheet as well as at the mount", () => {
    const i = css.indexOf("@media (prefers-reduced-motion: reduce)");
    expect(i).toBeGreaterThan(-1);
    expect(css.slice(i)).toContain("animation: none");
  });

  it("the seal shows no caption — a stamp that explained itself would not be a stamp", () => {
    /* ⚠️ RETIRED 7 Aug — `.art-cap` is gone entirely: an illustrator's brief is not user-facing
       copy, and it was rendering as body text under every placeholder. There is no caption left
       to hide per slot. */
  });
});
