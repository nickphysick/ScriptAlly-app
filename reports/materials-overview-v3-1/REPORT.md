# Materials overview v3.1 — quick motion, the jump, the loading flash

5 Dec 2026 · ref `design-refs/materials-overview-v3-1.html` (SHA256 66eeecf39601d85e55d3969bb43c16e7c42b45f5cce58672910b16f7f9aee284, matched) · branch `materials-overview-v3-1` · desktop only.

## 1. False premises

1. **"`grid-auto-flow: dense` fills the ≤900px holes."** It does fill them, but it breaks tab order, so per the brief it is **not shipped**. In every state at 900 and 768, the wide Query letters tile cannot fit beside Versions, so dense lifts Synopsis into that cell. The screen then reads Versions > Synopsis > Query letters > Also sends > Packages, while Tab goes Versions > Query letters > Synopsis > … MOV-GRID measures both; see §8 Q1.
2. **"The step 5 loading flash is step 5's."** It is the whole page's. While queries, versions and packages are in flight, after 6s every tile showed "None yet", along with step 5's Example and "No queries yet". Two causes, below.
3. **"Offset the jump by the bar's height plus its top gap."** Offsetting the panel's top edge by that much would still leave the number circle under the bar. The circle sits 36px above the panel's edge, and the bar ends 62px below the stage top. So the jump aims the **circle's** top at gap + bar + gap (74px).
4. **"The dev line is …-vv8f (index-Dpbw03jt.js)."** That was true at Step 0. Dev moved to `…-vv8f-vv8h` @ 27589418c (index-CnAFTp6L.js, the Versions heading copy) while this ran, so v3.1 is merged onto that.
5. **"Remove the other repaint forcers."** On this page there were none besides the drawings' drop shadow. The one other forcer found, `backdrop-filter` on `div.os-tip`, is the dashboard's tooltip (`src/components/dashboard/oneScreen.css`), not this page's, and is left alone.

## Addendum — Nick's rulings (5 Dec, later)

- **Tiles ≤900px:** no reordering. Versions and Packages now span both columns, so the rows are Versions / Query letters / Synopsis + Also sends / Packages.
  - MOV-GRID on the emulator: 2 columns × 4 rows, 0 empty cells, tab order = screen order, at 900 and 768 in Day one, Everyday and Busy.
  - A planted single-column Packages leaves 1 empty cell and is caught.
- **Offline with nothing cached:** the skeleton stays, as built.

## 2. Line, branch, commits, bundle

- **Dev served at Step 0:** `dev/line-…-mov3-tw11-vv8f` @ 4c4c78915, `index-Dpbw03jt.js`. It contains v3 (1c09e087f); v3's report commit 0c4350417 is docs only and is not in it.
- **Branch:** `materials-overview-v3-1`, cut from 4c4c78915 in its own worktree, and pushed.

| Phase | Commit |
|---|---|
| 1 · quick scroll animation, no drawing shadow, the ref, MOV-T / MOV-PERF | fd1838239 |
| 2 · the navigator jump clears the slim bar | 50a2f5c0a |
| 3 · stopped short: dense breaks tab order (MOV-GRID only) | 57f433f8b |
| 4 · no Day one flash while reads are in flight | ddc2a5c34 |
| 4 fix · restore the loaded-snapshot lines `loadFailure.test.tsx` locks | 32ece974c |
| MOV-FILTER | 27be1b039 |

- **Dev moved mid-run** to `…-vv8f-vv8h` @ 27589418c (`index-CnAFTp6L.js`, Versions heading copy, no shared files). v3.1 is merged onto it as `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1-tw1-vv8-mov3-tw11-vv8f-vv8h-mov31` @ ad2c1322a, and pushed.
- **Deployed** to dev hosting only, from a clean detached checkout of that pushed tip. Before the deploy, dev served `index-CnAFTp6L.js`, as the script required. It now serves **`index-Dpo0Oe_D.js`**, built from ad2c1322a and confirmed after the deploy. The docs commit that follows on the line changes no bundle.

## 3. Baseline vs final

| Gate | Baseline (4c4c78915, before any edit) | Final (merged line ad2c1322a, clean tree) |
|---|---|---|
| tsc | 0 errors | 0 errors |
| build | clean | clean |
| Vitest | 1 failed / 14473 passed / 3 skipped | 1 failed / 14476 passed / 3 skipped |

- The one red, in both runs, is `todoNudgeClosePhase6` ("Analytics reads the derived tasks…"). It was already red at baseline and is not this pack's.
- The first full run on the merged line had 3 more reds. Phase 4 had put `matLoaded()` inside the exact loaded-snapshot lines that `loadFailure.test.tsx` matches. Commit 32ece974c moved it to a separate statement, leaving the locks untouched.
- Emulator measurement on the merged line: `tests/e2e/materialsOverview.measure.ts`, **35 passed, 1 skipped**. The skip is MOV-FRAMES, which is report-only and runs only with `MOV_SHOTS`.

## 4. Step 0 — v3 re-measured on the served line, before any edit

- The full v3 spec: 31 passed, 1 skipped (MOV-FRAMES), exit 0. Every v3 check stood.
- **MOV-T (v3's rule: within 3s of a centred scroll):**

| State | s1 | s2 | Sample (ss) | s3 | s4 | s5 |
|---|---|---|---|---|---|---|
| Day one | 511 | 1181 | 1685 | 103 | 1687 | 2146 ms |
| Everyday | 510 | 1178 | 1688 | 101 | 1688 | 1688 ms |
| Busy | 513 | 1179 | 1641 | 103 | 1688 | 1677 ms |

  - These were timed from the scroll, not from the panel's start, so they are not like-for-like with §5.
  - s3's ~100ms is an artefact: it had already started on the previous panel's scroll.
- **MOV-NAV:** after a jump to step 4, the slim bar covered 37.66px of its number circle.

## 5. Timing, settle times, frame times

**Before → after, per element.** Each cell is distance, duration, delay. Easing is ease-out throughout; only the stamp overshoots.

| Element | v3 | v3.1 |
|---|---|---|
| Panel starts | bottom −16% of the viewport | as its top edge enters (rootMargin 0, threshold .04) |
| Panel | 36px, .45s | 18px, .26s |
| Number stamp | .26s at .25s, overshoot 1.3 | .24s at .06s, overshoot 1.2 |
| Drawing | 46px + 2° tilt, .5s at .3s | 22px, no tilt, .3s at .06s |
| Heading / sentence | 14px, .4s at .35 / .45s | 8px, .24s at .06 / .1s |
| First lines | .35s at .6s | .2s at .14s |
| Gathering lines, step 1's line | at 1.25s | at .46s |
| Manuscript card | 34px + scale .97, .45s at .55s | 14px, .26s at .12s |
| Boxes | 34px + scale .97, .45s at .8 / .92 / 1.04s | 14px, no scale, .26s at .2 / .26 / .32s |
| Outline and label | .4s at 1.3s | .22s at .46s |
| Sample chips | 30px + 3° tilt, .35–.4s from .7s by .15s | 12px, no tilt, .22s from .18s by .06s |
| "and N more", latest line | .4s at 1.2s | .22s at .38s |
| Step 5 count | .4s at .55s | .24s at .1s |
| Count run-up (step 5) | 900ms after 500ms | 450ms after 120ms |
| Count run-up (tiles) | 900ms | 450ms |
| Step 5 button | .4s at .75s | .24s at .16s |
| Step 5 card | 24px, .4s at .9s | 14px, .28s at .14s |
| Step 5 drawing | at 1.1s | at .22s |
| Step 5 rows | −22px + scale .8, overshoot, from 1.25s by .15s | 6px, .2s each, from .28s by .05s |
| Trunk | .5s ease-in | .22s ease-out |
| Drawings' drop shadow | `filter: drop-shadow(0 14px 12px …)` | none |

**Settle times after (MOV-T, merged line, motion on).** Each is measured from the panel's start (`.is-in`) to the first frame with nothing running and every count on its figure.

| Size · state | s1 | s2 | ss | s3 | s4 | s5 |
|---|---|---|---|---|---|---|
| 1512 · Day one | 668* | 694 | 650 | 719 | 695 | 667 |
| 1512 · Everyday | 678* | 693 | 638 | 718 | 701 | 561 |
| 1512 · Busy | 697* | 686 | 653 | 720 | 697 | 571 |
| 1280 · Day one | 699 | 696 | 650 | 698 | 699 | 666 |
| 1280 · Everyday | 699 | 697 | 649 | 698 | 697 | 563 |
| 1280 · Busy | 698 | 695 | 649 | 705 | 714 | 582 |

- \* = in view at load. All values are ms; every one is ≤0.72s against the 0.9s ceiling.
- Each panel driven in from below started 18–42px inside the viewport (limit 60).
- **The planted 2s delay is caught:** 2284–2303ms on every scrolled-in panel.
- One earlier run during Phase 1 read Everyday s5 at 1948ms. That run was flaky. The next three runs read 560–582ms, and no element's timing explains 1.9s, so I put it down to machine load (load average ~20 here).

**Frame times at 4× CPU throttling (MOV-PERF; a report, not a gate):**

| Run | Frames | Over 32ms | Median | Worst |
|---|---|---|---|---|
| One panel's assembly (step 4, 1.6s), v3 | 96 | 1 (1.0%) | 16.7ms | 33.3ms |
| One panel's assembly (step 4, 1.6s), v3.1 | 96 | 1 (1.0%) | 16.7ms | 33.3ms |
| Steady scroll (14px a frame), v3 | 267 | 57 (21.3%) | 16.7ms | 249.9ms |
| Steady scroll (14px a frame), v3.1 | 267 | 36 (13.5%) | 16.7ms | 183.3ms |

- The machine was loaded (other sessions; load average about 20), so read these as a direction, not a number.

## 6. The flash: cause and fix

- **Reproduced** with a scratch Playwright run that held the emulator's `queries` / `packages` / `versions` listens for 9s:
  - the skeleton showed until about 7s;
  - from about 9s to 12s the page showed step 5's Example, "No queries yet" and five "None yet" tiles;
  - real data arrived at about 16s.
- **Cause 1 (proven):** `db.tsx`'s 6s `readinessNet` sets `collectionsReady` true with the arrays still empty.
- **Cause 2 (from the code):** the page's gate ignored versions, packages and activities, which have no readiness flag of their own.
- The two causes could not be separated by experiment: one listen request carries several targets.
- **Fix:** a new, optional `materialsReady` in the db context, true once all six reads have each delivered a loaded snapshot or errored.
  - The six reads: manuscripts, agents, queries, versions, packages, activities.
  - "Loaded" uses the same `snapshotIsLoaded` rule as `collectionsReady`.
  - The safety net never sets it. It is reset on sign-in and sign-out, and set whole on a bootstrap failure.
  - The page is the skeleton while `!collectionsReady || materialsReady === false`. That covers the whole page: tiles, slim bar, every panel, step 5.
  - No Firestore field, no rule, and no other flag changed.
- **Unit lock:** `materialsOverviewSmoke.test.tsx` holds `collectionsReady: true, materialsReady: false` with empty arrays.
  - It asserts none of "Example", "No queries yet", "None yet", "What a query remembers", the day-one state or a 0 count.
  - It was red against the unfixed page and is green with the fix.
  - A second case keeps Day one drawing once the reads are in and truly empty.
- **Emulator (MOV-HOLD):** listens held 14s from a cold start. The page stayed "loading" through the net for all 11s sampled, with none of those strings.

## 7. Other repaint findings

- **Before (repaint inventory, visible elements):** the six drawings' `filter: drop-shadow(...)`, and `backdrop-filter: blur(7px) saturate(1.15)` on `div.os-tip`.
- **After:** only `div.os-tip`. That is the dashboard's popup (`src/components/dashboard/DashPopup.tsx`, `oneScreen.css`), not this page's, so it was left alone.
- Nothing on this page animates a box-shadow or a layout property. The tile hover's background and box-shadow transitions are hover-only and play no part in the assembly.

## 8. Questions for Nick (with recommendations)

1. **The ≤900px tile holes (Phase 3, not shipped).**
   - `dense` breaks tab order (§1.1).
   - **Recommend:** below 900px, render the tiles in on-screen order. That means Query letters first on its own row, then Versions + Synopsis, then Also sends + Packages.
   - It would use a media-query hook in the component, so DOM order, tab order and reading order agree. Desktop stays unchanged.
   - Alternative: accept the two holes (v3's ref-faithful state).
2. **Offline with an empty cache.** This page now stays the skeleton until the reads arrive; other pages still resolve at 6s.
   - **Recommend:** keep it. A skeleton is honest; Day one over a real account is not.
   - If that's not acceptable: after, say, 20s, show the page with a "Couldn't load everything" line instead of Day one.
3. **Below 900px there is no bar, so the jump keeps only the 12px gap above the circle** (my reading of "no offset").
   - This is currently unreachable: the navigator is hidden at ≤1100px.
   - **Recommend:** leave as is.
4. v3's open items still stand:
   - the Synopsis tile lands on /manuscripts;
   - the closed-queries hover WebP.

## 9. Deferred items, with owners

- **The deployed-dev check with a real dev account — Nick.** The browser pane is signed out of dev, so everything above is emulator only.
  - Dev serves `index-Dpo0Oe_D.js`.
  - Wanted: sign in on https://scriptally-dev.web.app in the pane, then I run the timing, jump and loading checks there.
- **The ≤900px tile order — Nick to rule (Q1), then the next pack.**
- **Merging `materials-overview-v3-1` (and the dev line) to main — Nick.**
- **SR1.3, SR2.4, SR2.5 — out of scope per the brief.**
