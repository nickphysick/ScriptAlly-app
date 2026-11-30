# To-do journeys v1.2.1 — the header and the slim bar fold below 1459px

After Step 0 (below) Nick ruled: fold header and bar, 12px gap kept, knowing that about 14 steps would still scroll at
1280x800. Branch `todo-journeys-v1-2-1`, code `298732dbd`. `71251f5bf` is merged into it. Dev serves `index-CLllNX8I.js`
(25285e86c, `...-qld1-ltc1-tj121`). Nothing on main or prod.

## Result
- With a task open below 1459px the workspace is on screen at once, 60px taller (602 to 662 at 1280x800), and the page does not scroll.
- Still short at 1280x800: 15 of 24 steps (20 before). Nudge step one is new: it was 0 and now scrolls by 9px. Its compact mode was off in the fit run and on in M1 (which fits); the compact hook looks to read the desk too early near its threshold. Cause not confirmed, hook untouched.
- 1512x982 and 1920x1080: all 48 rows identical to v1.2.
- The card column is 380px as before at 1280.

## Locks (`todoJourneys121.measure.ts`), all green on the branch and on both merged lines
openRoute switches transitions off, so the first M5 was blind; the spec turns motion back on and asserts it is on.

| Lock | Seen red with |
|---|---|
| M1 folded, every kind | fold CSS removed: every kind, header, workspace and page scroll. "No slim bar" was red in M2, not here |
| M2 back on Where to start | fold latched on: "Start". Slim-bar re-read removed: "Esc from scrolled". Plain "Esc" and "still comes after a fold" not separately red |
| M3 unchanged at 1512, 1920 | fold let past 1459 |
| M4 across 1459 | fold CSS removed (1458); answers cleared on crossing. "1459 again" not separately red |
| M5 movement | transition removed; desk bar shifted; "never back down" and "about 200ms" not separately red |
| M5 reduced motion | movement forced on |
| No scroll at 1280 | red before and after (todoFit): the target is not met |

v1.2's L2-L7 pass. Not measured: finishing the last task (it uses the same switch), the housekeeping desks below 1459, 768 to 1279.
Baseline: tsc 0, build clean, Vitest 14,104 passed. Branch: the same. Merged: 14,128 passed.

## The fit

**1280**

| Desk / step | Before room / scrolls by | After room / scrolls by |
|---|---|---|
| send-partial/1-open | -61 / 77 | -1 / 17 |
| send-partial/2-when | -31 / 47 | 29 / 0 |
| send-partial/3-reply | -115 / 131 | -55 / 71 |
| send-partial/4-ready | -94 / 110 | -34 / 50 |
| send-full/1-open | -61 / 77 | -1 / 17 |
| send-full/2-when | -31 / 47 | 29 / 0 |
| send-full/3-reply | -115 / 131 | -55 / 71 |
| send-full/4-ready | -94 / 110 | -34 / 50 |
| send-revision/1-open | -61 / 77 | -1 / 17 |
| send-revision/2-when | -31 / 47 | 29 / 0 |
| send-revision/3-reply | -94 / 110 | -34 / 50 |
| send-revision/4-ready | -94 / 110 | -34 / 50 |
| nudge/1-open | 63 / 0 | 7 / 9 |
| nudge/2-when | 81 / 0 | 29 / 0 |
| nudge/3-ready | 81 / 0 | 17 / 0 |
| offer/1-open | -25 / 41 | 35 / 0 |
| offer/2-when | -55 / 71 | 5 / 11 |
| offer/3-others | -69 / 85 | -9 / 25 |
| offer/4-ready | -69 / 85 | -9 / 25 |
| close/1-open | -23 / 39 | 37 / 0 |
| close/2-close | -23 / 39 | 37 / 0 |
| close/3-longer | -63 / 79 | -3 / 19 |
| close/4-longer-set | -76 / 92 | -16 / 32 |
| own/1-open | 16 / 0 | 16 / 0 |

**1512**

| Desk / step | Before room / scrolls by | After room / scrolls by |
|---|---|---|
| send-partial/1-open | 79 / 0 | 79 / 0 |
| send-partial/2-when | 167 / 0 | 167 / 0 |
| send-partial/3-reply | 50 / 0 | 50 / 0 |
| send-partial/4-ready | 50 / 0 | 50 / 0 |
| send-full/1-open | 113 / 0 | 113 / 0 |
| send-full/2-when | 167 / 0 | 167 / 0 |
| send-full/3-reply | 50 / 0 | 50 / 0 |
| send-full/4-ready | 50 / 0 | 50 / 0 |
| send-revision/1-open | 59 / 0 | 59 / 0 |
| send-revision/2-when | 155 / 0 | 155 / 0 |
| send-revision/3-reply | 38 / 0 | 38 / 0 |
| send-revision/4-ready | 38 / 0 | 38 / 0 |
| nudge/1-open | 167 / 0 | 167 / 0 |
| nudge/2-when | 181 / 0 | 181 / 0 |
| nudge/3-ready | 169 / 0 | 169 / 0 |
| offer/1-open | 158 / 0 | 158 / 0 |
| offer/2-when | 151 / 0 | 151 / 0 |
| offer/3-others | 112 / 0 | 112 / 0 |
| offer/4-ready | 112 / 0 | 112 / 0 |
| close/1-open | 160 / 0 | 160 / 0 |
| close/2-close | 160 / 0 | 160 / 0 |
| close/3-longer | 123 / 0 | 123 / 0 |
| close/4-longer-set | 110 / 0 | 110 / 0 |
| own/1-open | 16 / 0 | 16 / 0 |

**1920**

| Desk / step | Before room / scrolls by | After room / scrolls by |
|---|---|---|
| send-partial/1-open | 219 / 0 | 219 / 0 |
| send-partial/2-when | 249 / 0 | 249 / 0 |
| send-partial/3-reply | 186 / 0 | 186 / 0 |
| send-partial/4-ready | 186 / 0 | 186 / 0 |
| send-full/1-open | 219 / 0 | 219 / 0 |
| send-full/2-when | 249 / 0 | 249 / 0 |
| send-full/3-reply | 186 / 0 | 186 / 0 |
| send-full/4-ready | 186 / 0 | 186 / 0 |
| send-revision/1-open | 219 / 0 | 219 / 0 |
| send-revision/2-when | 249 / 0 | 249 / 0 |
| send-revision/3-reply | 186 / 0 | 186 / 0 |
| send-revision/4-ready | 186 / 0 | 186 / 0 |
| nudge/1-open | 227 / 0 | 227 / 0 |
| nudge/2-when | 249 / 0 | 249 / 0 |
| nudge/3-ready | 237 / 0 | 237 / 0 |
| offer/1-open | 255 / 0 | 255 / 0 |
| offer/2-when | 225 / 0 | 225 / 0 |
| offer/3-others | 211 / 0 | 211 / 0 |
| offer/4-ready | 211 / 0 | 211 / 0 |
| close/1-open | 278 / 0 | 278 / 0 |
| close/2-close | 278 / 0 | 278 / 0 |
| close/3-longer | 217 / 0 | 217 / 0 |
| close/4-longer-set | 204 / 0 | 204 / 0 |
| own/1-open | 16 / 0 | 16 / 0 |

---

# Step 0 (before the ruling)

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
