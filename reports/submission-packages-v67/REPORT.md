# Submission packages v67 — a plain title row with the hawk, Live / Retired as tabs, Package performance as a table

8 Dec 2026 · branch `submission-packages-v67` (pushed, NOT merged to main) · reference
`design-refs/submission-packages-v67/submission-packages-v67.html` (SHA256 c4d9ff7e…77002, verified) · recon: [STEP0.md](STEP0.md).

A layout pass on the desktop page (`/queries/packages`). No data, rules, stored field, drawer, picker or deep link changed.
No copy beyond the brief's. Nothing called an AI model.

## 1. False premises, first

1. **F1 — Pk63Chart is not chart-only.** `GROUP_STAGE` lives in `packages/v63/Pk63Chart.tsx` and Query letters'
   `letters/v7/ResultsV7.tsx` (do-not-touch) imports it, as does Pk65Open. The chart and every chart-only constant are gone;
   the file keeps only `GROUP_STAGE` (and its test), so no import elsewhere changed.
2. **F2 — "retired packages in the table, as they were in the chart."** The chart only drew retired packages that had gone
   out. The table draws every retired package (the reference does; T7 asks for one row per package). See R1.
3. **F3 — the harness has none of the measure's states.** `seed-ms-1` has four packages, all sent, all with a letter, none
   in use (its `activePackageId` names no package); no manuscript has exactly one package. pk67.measure seeds an unsent
   package ("Spring round"), one without a letter ("Letter still to come") and points `activePackageId` at `seed-pkg-3`,
   with firebase-admin on the emulator only, and puts all three back in the same run (logged and asserted: `left: [false,
   false]`, `activePackageId` back to `pkg-h22iuu9vx`). "One package" is seed-ms-1's Retired tab (one tile, one package).
4. **F4 — the unsent wording has two cases; the data has three.** A package with a letter and no version shows "Not sent
   yet" in the table, while its tile says "Needs a manuscript version". Built as given (no letter → "Needs a query letter
   before it can go out"; otherwise "Not sent yet").
5. **F5 — "{letter} · {version}" with no version.** No words were given; the version half is left out.
6. **F6 — the reference's bar floor is 28 per cent, not 28px.** Built as the brief: `max(28px, share)`.
7. **The tracking scroll cannot always put the section at the top.** Package performance ends the page, so on a short
   table the scroller reaches its end first (top at 176px with six rows, 307px with four, 1512×900). T9 and pk65's D hold
   "at the top, or scrolled to the end with the whole section in view"; the T9 break adds room below so it must land.

## 2. Phases

| Phase | Commit | What |
|---|---|---|
| 1 | `9233311bc` | Reference in (hash verified); STEP0 recon |
| 2 | `fd53e7d5c` | Title row (`Pk67Head`): hawk, h1, How it works, + New package; Live / Retired tablist; ExplainerCard call, hidden h1, `.pk65-yp` links and their words gone |
| 3 | `8bcb3f159` | `Pk67Perf` table; Pk63Chart retired to `GROUP_STAGE` |
| 4 | this commit | pk67.measure T1–T11, pk65/pk66 measures re-pointed, table column fix (below), docs, this report |

Each commit had a clean `vite build` before it.

**Measured** (emulator build, classic scrollbars, `tests/e2e/pk67.measure.ts`, 1280 / 1400 / 1512 / 1680 unless said):

- T1–T3 title row, at every width, several and one: one h1 "Your packages", Special Elite 30px; no hidden h1, no card; hawk
  `matrix(-1,0,0,1,0,0)`, `alt=""`, 104px tall, **18px** below the sheet (rule ≥16), feet **2px** below the row; title
  **25.1px** right of the drawing; nothing overlaps or clips; one filled control. At 900 the pair wraps beneath the title
  together (hawk 64.5px down).
- T4 tabs: one tablist "Which packages"; Retired absent on a manuscript with none retired; selected ink, navy chip, 2.5px navy
  underline on the 1px #e3dcd0 hairline; the other #6b6058 with a sand chip; arrow keys move selection and focus; the desk is
  the tabpanel.
- T5 gaps: workspace **28.0px** below the hairline, Package performance **64.0px** below the workspace, the heading at the
  section's top — every width, both states.
- T6 at 1512×700: the list holds at 16px over 120px of scroll; the title row, tabs and the open package's header move with the page.
- T7 at 1512 and 1280: the six columns in order; one row per package (6 = Live 5 + Retired 1); bar segments in STAGE colours,
  22px tall, the most sent filling its cell (±1px), none under 28px; figures equal the open package's own statement; the open
  row tinted #f8f4ec; unsent rows "0 · – · –" with the spanning line.
- T8 sorts: Sent (default) / Replied / Asked for more give two distinct orders on the harness, sent above unsent, aria-sort follows.
- T9: retired names are `<b>`, not focusable; a live name opens its package and scrolls to the workspace (desk 12px from the top); `?tab=tracking` lands (see premise 7).
- T10 How it works there and back three ways (its Back button, Escape, browser Back): focus returns to the link, the page and open package unchanged.
- T11 sideways: sheet, window and table overflow 0; no clipped cell — several, one, How it works, day one.

**Found and fixed by the measure:** at 1280 the headers "Replied" and "Asked for more" were clipped (nowrap in 9% / 14% columns
with 14px padding). Columns are now Package 26% · Sent 8% · Replied 11% · Asked for more 17% · What came back 20% · So far
(rest), cells 12px side padding. Clean at every width since.

**Older measures on the final tree:** pk65.measure 28/28, pk66.measure 11/11, pk63.measure 7/7, pk67.measure 31/31 (each count includes the sign-in setup).

## 3. Locks, breaks, retirements, deletions

- **Source locks** `packages/v67/pk67.test.ts`: 15 (A ×5, B ×2, C ×1, D ×7), each run green on the real files and red on its
  in-memory planted break in the same run — **15 of 15 red**. Plus word/rule tests on `lib/packagesV67` and two "deleted" checks.
- **Planted breaks in the page** (`PK67_BREAK=all`): **14 of 14 went red** (t1face, t2flip, t2clip, t2top, t3fill,
  t3overlap, t4line, t5gap, t6stick, t7fill, t8order, t9land, t10back, t11side); 72 break tests red, 3 green (the run's fourth pass is the sign-in setup): t2top at 900 (the wrapped row puts the hawk 64.5px down, so pulling the row up still clears 16px), and t10back on the Escape and browser-Back routes (the break targets the Back button's route only; that route went red).
- **Re-pointed:** pk65.test (a no-stored-dismissal lock in place of the card lock); pk66.test (HAWK readers now
  `Pk67Head.tsx` + `packagesV43.ts`; C plants on the open package's bar height); pk43.test P6 (`<Pk67Head`); packagesV63 /
  V65 tests; materialsPageSmoke (title row, tabs, table); pk65.measure M1 (title row, tabs, desk, perf, right edges), M5 (no
  tabs inside the open package; the page's one tablist is Live / Retired), M10 (the row's top), the Retired click, day one's
  probe, D tracking; pk66.measure N1 (the hawk in the row), N4 (h1 is the Special Elite census entry), N5 (the new button's
  40 / 15 / 10 in place of card and chart sizes); pk63.measure's "no %" break onto the title h1.
- **Retired, with reason — the thing they held is gone:** pk65.test "the card is the header" and M2; pk66.test's three card-hawk
  locks and C's card half; pk63Chart.test's chart cases (GROUP_STAGE kept); packagesV65 card words / links / plot tests;
  packagesV63 CHART_SORTS / chartContents / ifAskedLine / axis tests; pk65.measure M2 and its wrap/overlap breaks; pk66.measure
  N2/N3 and the flip/clip/top/overlap breaks (T2 replaces them); pk63.measure PK63-C.
- **Deleted:** the Pk63Chart component (file keeps `GROUP_STAGE`); pk63.css's chart block; pk65.css's Phase 5 chart block,
  v66's `.pk63-*` face rules, the header-card rules (`exh`, the `pk66ws` container, 94 / 58px), `.pk65-yp` and `.pk65-mb.is-o`;
  packagesV65 `plotHeight`, `COL_MIN`, `COL_MAX`, `PAGE_H1`, `CARD_LABEL`, `CARD_HEADING`, `CARD_LINE`, `liveLink`,
  `retiredLink`; packagesV63 `CHART_HEADING`, `CHART_SORTS`, `axisStep`, `chartContents`, `ifAskedLine` (type `ChartSort` kept).

## 4. Baseline against final

| Gate | Baseline (5a727459d) | Final |
|---|---|---|
| `tsc --noEmit` (8 GB heap) | 0 errors | 0 errors |
| `vite build` | clean | clean (exit 0, no error or `[WARNING]` lines) |
| Vitest | 1 failed · 14703 passed · 3 skipped | 1 failed (the same test) · 14724 passed · 3 skipped |

The one baseline red is `todoNudgeClosePhase6.test.ts` (To-do / Analytics), not this page.

## 5. Not matched, and why

- The bar floor: 28px, not the reference's 28% (F6, the brief's words).
- The verdict words are v62's (reused as the brief says), not the reference's sample words.
- The page's top: the reference's sheet has 28px padding and this app's none, so the title row is 66px down (28 + 38) to
  give the reference's drawing-to-sheet distance.
- Column widths differ from the reference's (premise above: its widths clip two headers at 1280 in this app's sheet).

## 6. Questions

- **R1.** Retired packages stay in the table whichever tab is showing. Keep, or show only the tab's packages?
- **R2.** 28px under the hairline and 64px before Package performance. Keep both?
- **R3.** One sort direction per heading (no ascending). Keep?
- **R4.** No search on the table. Keep?
- F4: should a package with a letter but no manuscript version say "Needs a manuscript version" in the table, as its tile does?

## 7. Where it is

- Branch `submission-packages-v67` (pushed), tip `8309c927f`.
- Dev line `dev/line-…-pk65-vv12-pk66-vv121-pk67` — a fast-forward of the line dev served (`…-pk66-vv121`, 5a727459d,
  `index-D4unyG1t.js`). Deployed from a clean checkout of the pushed tip; dev serves **`index-C6dGzNoI.js`** (hash checked
  against the build; the page's chunk `AppRoot-VrSYmK7r.js` carries "Which packages" and "Package performance", 200).
- `/queries/packages` on dev loads with no console errors **signed out only** (the sign-in gate). It could not be checked
  signed in: the browser pane has no dev session, and the measured page is the emulator build of the same commit.
- This report's own section 7 landed after the deploy as a docs-only commit on both branches (no redeploy).
- main and prod untouched; no rules deploy.
