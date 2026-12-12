# Materials backgrounds v1 — report (12 Dec 2026)

Branch `materials-backgrounds-v1`, cut from the line dev served (`…-mmg1-msv32`, `index-CSaqJG11.js`, containing
materials-margins-v1). Pushed, NOT merged to main.

Dev: by deploy time, dev had moved to thread-lifecycle-v2's line (`…-msv32-tlc2`, `index-DkfnFFSK.js`). This branch
was merged into it as `…-msv32-tlc2-mbg1` @ 1aeac3703, which had no file overlap with it. The merge was gated (tsc
clean; 1,900 tests in shell, materials, manuscripts, packages and queries) and deployed as hosting only. Dev serves
`index-Cyj3Qqmh.js`: https://scriptally-dev.web.app/materials

The other sessions live today were thread-lifecycle-v2 (Query Centre cards) and query-stage-source-v1. Neither file set
was touched. manuscript-v32 was this session's own work and was finished before this brief started.

Measurement: `tests/e2e/materialsBackgrounds.measure.ts`, run on the emulator.
- MBG1 G (the checks): 87 of 87 green at 1100, 1288 and 1680.
- MBG1 S (the survey): records every workspace page.
- `shots/join-<view>-<width>.png`: each view's tab-and-page join beside Materials'.
- `shots/ground-*.png`: the ground alone, with the page's content made transparent.

## False premises
1. **"Measure the standard from the live build":** Step 0 measured the emulator build of the commit dev serves, not
   dev itself. Same CSS, same bundle source; it keeps the measurement off the live Firestore.
2. **"Nothing about the Materials page changes" and "on a short page the background reaches the bottom":** these
   can't both hold. Materials itself didn't fill a short page: at 2400 tall its ground stopped 279px (1288) or 625px
   (1680) above the window's foot, with the warm `#f2eee8` sheet below it. The shared rule fills it.
   - At 900 tall Materials reads the same: colour, tile, origin (0,0) and header at 58.
   - Only a window taller than the page shows the difference.
   - This was not checked with a before-and-after pixel diff.
3. **Materials' look is page-level CSS, not the shell's.** It comes from Query letters' `.ql5p` (letters/v5/qlv5.css).
   `.ql5p` is also on Comparable titles, Synopses, Query letters and the embedded Versions view, so I didn't move it
   out of `.ql5p`. The Materials group took a rule of its own; see "What changed".
4. **The join is the shell's.** `inkShell.css` paints the current tab and its two curves `--ink-tab`, and a `:has()`
   list picks the colour from what is on screen.

## Step 0 — before any change (1288 and 1680 read the same unless noted)
The ground is what paints under the sheet's top-left. The tab is the current tab's fill. The header column is its top
below the tab row.

| Page | Ground (painted by) | Pattern | Tab | Header | Foot · short page | vs Materials |
|---|---|---|---|---|---|---|
| **Materials** (standard) | #f5f5f3, page root `.msh.ql5p` | doodle-tile.svg 340×360 under a .45 wash of #f5f5f3 (strokes #26304a at 8.5%, 1.5px, glyphs rotated in the SVG), origin = window top-left, repeats to the root's foot | #f5f5f3, curves too, overlapping the sheet 1px; no shadow or hairline; window radii 14/12/12/12 | 58 | slim footer; 120 padding; **stops short** (gap 279 / 625) | — |
| Overview | **warm #f2eee8 window** at the top: the header's margin collapsed through `.mov`, whose own copy of the ground started 38 down | same tile, from `.mov`'s top | #f5f5f3 over a warm strip: **seam** | **38** | slim footer; fills | ground top, seam, header |
| The book | **warm #f2eee8** (the grid's scroller) | **none** | **#f2eee8** | 58 | slim footer; fills | colour, pattern, tab |
| Versions | **warm #f2eee8** above the embedded view, whose `.ql5p` painted cool from its own top | **restarted** at the view's top | #f5f5f3 over warm: **seam** | 58 | slim footer; fills | colour, pattern, seam |
| Submission packages | #f5f5f3, root `.ql5p` | same | #f5f5f3 | 58 | no footer; fills | footer (reported only) |
| Dashboard | gradient from #fbf9f5 (`.sv2-stagepad`) | none | #fbf9f5 | 28 | none | colour, pattern, header |
| Query Centre | warm #f2eee8 + doodle tile under a fade (`.wpg-scroll`) | tile, no even wash | #f2eee8 | 38 | its own footer | colour, wash, header |
| Contact list | warm #f2eee8 (window) | none | #f2eee8 | 38 | none | colour, pattern, header |
| Analytics | warm #f2eee8 (window) | none | #f2eee8 | 38 | AppFooter | colour, pattern, header, footer |
| Responses | warm #f2eee8 + tile, no wash (`.wpg-scroll`) | tile 340×360 | #f2eee8 | 38 | AppFooter | colour, wash, header, footer |
| Discover | warm #f2eee8 (window) | none | #f2eee8 | 119 (its h1) | AppFooter | colour, pattern, header, footer |
| To-do | warm #f2eee8 + tile at its own size (`.wpg-scroll`) | tile, size auto | #f2eee8 | sticky head at 0 | none | colour, tile size, header |
| Corkboard | warm #f2eee8 (window) | none | #f2eee8 | 0 | none | colour, pattern, header |

Every page has the same window corners (14/12/12/12, ink in both top corners) and the same tab geometry.

## What changed (Phase 1)
- **One rule: `shell/materialsGround`.**
  - `MATERIALS_GROUND` (class `mgr`) goes on the roots of Materials, the Overview, Manuscript (both tabs) and
    Submission packages.
  - Its sheet (desktop only) paints Materials' ground from the root's top-left.
  - It adds `display: flow-root`, so no header margin collapses through the root.
  - It keeps the root at least as tall as its scroller (`useGroundPort`), so the ground fills a short page.
  - A `.ql5p` nested inside it paints nothing, so the embedded Versions view no longer restarts the tile.
- **No page-local copies:** the Overview's own copy of the ground is deleted.
- **The tab:** the current tab reads the ground on `.mgr` pages (inkShell.css), so The book's tab turned cool and the
  Overview's and Versions' seams are gone.
- **The Overview's header:** 20px more above it, so it sits 58 below the tab row like the others. The navy header
  itself is unchanged.

Checks at 1100, 1288 and 1680, on all four views against Materials, all green:
- three sampled points (within the wash's 1-unit dither, which Materials shows itself);
- the tile, identical pixel for pixel over 30,600 samples;
- no step down the column from the tab into the sheet;
- the same corners;
- the header at the same distance below the tab row;
- the ground reaching the window's foot at 2400 tall.

## Phase 2 — the other workspace pages (nothing changed)
- **Dashboard:** would lose its pale gradient (#fbf9f5 down) for the cool doodled ground, and its band header would
  move from 28 to 58.
- **Query Centre:** warm and faded to cool with an even wash; header 38 → 58. In flight in another session
  (thread-lifecycle-v2, Query Centre cards).
- **Contact list:** plain warm to cool doodled; header 38 → 58.
- **Analytics:** plain warm to cool doodled; header 38 → 58. Its AppFooter stays (footers are out of scope).
- **Responses:** unwashed warm tile to the washed cool one; header 38 → 58.
- **Discover:** plain warm to cool doodled; its heading starts at 119, so the top padding would need its own decision.
- **To-do:** the tile at its natural size on warm to 340×360 on cool. Its sticky head sits at the top, so the header
  offset doesn't apply.
- **Corkboard:** plain warm to cool doodled, a large change under a pinboard. The header sits at the top, as on To-do.

query-stage-source-v1 is also live; from its name it touches query status logic, not these sheets.
