# To-do journeys v1.2.1 — stopped at Step 0

Nothing built, nothing deployed. Measured on `c50e05071`, the build dev serves (`index-Dt6PeV4H.js`).

## The two stop gates

1. **Dev's line lacks `71251f5bf`.** It has all six v1.2 build commits (`c986900c4` to `1b2479d7a`). `71251f5bf` is a report-only commit (REPORT.md, +5 −1) made after the deploy.
2. **The header is not what takes the desk's height.** It is in view when a task opens, and already out of view in the pinned state where the 480px was measured.

## How it works today (same at 1280×800, 1512×982, 1920×1080)

- Page header: 227px tall, scrolls with the page. Opening a task does not move it. The page then scrolls 223px; the header ends under the 60px slim bar ("109 things to do"), which pins.
- Workspace: sticky at 72px, height = scroller height − 84px (todoWs54.css). It is 602 / 784 / 882px whether the header is in view or not. Questions column: 479 / 661 / 759px, unchanged by the scroll.
- At 1280×800, pinned: beta strip 42, app bar and tabs 64, slim bar 60, gap 12, desk bar 58, questions 479, footer 65, gap 12, sheet edge 8.

## The fit, re-run: identical to v1.2 on every row

1280×800 red, scroll range in px: send partial/full 77, 47, 131, 110; revision 77, 47, 110, 110; offer 41, 71, 85, 85; close 39, 39, 79, 92. 1512 and 1920 do not scroll inside the column.

## What each option would give (arithmetic on the readings, not built)

| Top of the workspace | Gain | Of 20 red steps, still red |
|---|---|---|
| Where the header's top was (y 144), as briefed | 34 | 20 |
| 12px under the scroller's top, no slim bar | 60 | 14 |
| Flush with the scroller's top, no slim bar | 72 | 13 |
| Flush, and the beta strip dismissed | 114 | 2 (send partial and full, step 3: 131) |

## Corrections to the v1.2 report

- **"The page never scrolls" is wrong.** Its spec pinned the page before reading. As a task opens, the page still scrolls 223px at all three sizes, and the footer is below the window until then (1512: footer top at y 1120 of 982).
- The cause given for 1280 (the page header) is wrong: see above. "About 480px" is right (479).
- L4 went red only at its setup; its own assertions were not proved. L3 was proved for the highlight only; L7 for the success screen only, not Signed.
- J2 at 1280 no longer runs its shadow and stage checks. The R&R test was not run. Housekeeping desks below 1459 were not measured.
- The reason given for the nudge desk losing room at 1366/1440, and for the baseline's `heavySlot.test.ts` failure, was inferred, not checked.
