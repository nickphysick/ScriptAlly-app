# Dashboard clean-up v1.1 — Sent's lone "Today", Between rounds headline clearance, lib/oneScreen sweep

Branch `dashboard-cleanup-v1-1` was cut from f2a7eb2c5. That is `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1`, the line dev served when this started (`index-sb54Ekk1.js`).

## False premises

1. **"At the time of writing" dev serves `…-cfp11-dcu1`, `index--wZG1vWy.js`.** It did not. Dev had moved to Feed live v1's line `…-dcu1-fl1` (f2a7eb2c5, `index-sb54Ekk1.js`). That line already contains clean-up v1, and this branch is cut from it.
2. **"Headline clears the plateau at 1280" suggests only 1280 falls short.** Measured on the unedited build, the plateau falls short at **every** size and on **both** Between accounts once its dots are counted:
   - At 1512 on three-closed, and at both sizes on one-closed, the dots sat 5px under the headline. The bare line sat 9.9px under it.
   - At 1280 on three-closed, the headline wraps to a third line ("round.") and runs 17.5px *into* the plateau.
   - The fix and K4 count the dots, so they measure what the eye sees.
3. **"Delete every export no live code uses … if nothing live is left, delete the file."** Something live is left: five functions plus one type. The file stays.

## Step 0

### 1. Measured on the unedited build (`before/`)

| Reading | 1280×800 | 1512×982 |
|---|---|---|
| Sent, one query sent today: "Today" box vs plot right edge | 916.8–953.3 vs 938.4 (**14.9px past**) | 1090.2–1126.7 vs 1111.7 (**15.0px past**) |
| Between, three closed: headline bottom vs plateau top (dots / line) | 566.6 vs 549 / 554 (**−17.5 / −12.6px**) | 544.1 vs 549 / 554 (**5 / 9.9px**) |
| Between, one closed (same reading) | 544.1 vs 549 / 554 (5 / 9.9px) | 544.1 vs 549 / 554 (5 / 9.9px) |

**Cause of the Sent overrun.** The axis applied "first label → no transform" before "last label → right-align". A lone label is both, so it was drawn running right from its week's x, which sits 22px in from the edge.

### 2. lib/oneScreen exports

The map covers importers across `src/`, `tests/`, `scripts/` and `functions/`. "Live" means a non-test importer that reaches a rendered root, through `dash2` (Dash2Active, Dash58), `dashFirstVisit` or `phoneV41` (TodayV5).

| Export | Status | Importers |
|---|---|---|
| `closedAt` | **live** | dashClosed, dashFirstVisit, dashHover, dashWeekMix, queryActions/logStages |
| `sentAt` | **live** | dash2, dashBreakdown, dashClosed, dashFirstVisit, dashHover, dashPhone, dashWeekMix, logStages |
| `sentBy` | **live** | dash2, dashHover, dashWeekMix |
| `dailyLedger` | **live** | dash2, dashPhone, phoneV41 (+ 6 tests) |
| `aggregateLedger` | **live** | dash2, dashPhone, dashWindow, phoneV41 (+ 5 tests) |
| `LedgerPoint` | **live** (type) | dash2, dashWindow |
| `Freq` | used only inside the file, in `aggregateLedger`'s signature | none. **Kept, unexported.** |
| `rangeWindow` | test-only | oneScreen.test, dashWindow.test |
| `runStage` | test-only | oneScreen.test, manuscriptScopeCases.test |
| `defaultFreq`, `niceStep`, `axisTop`, `axisTicks`, `monotonePath`, `chartEvents`, `bindEvents`, `tenureLine`, `achievementPill`, `tourAutoRuns`, `tourChipShows` | test-only | oneScreen.test |
| `periodLabel`, `DAILY_UNTIL_DAYS`, `ChartEvent`, `Achievement`, `MILESTONES`, `RunStage` | unused | none (same-named things in queryingGoals, milestones and analytics are their own) |

## Phase 1: Sent's lone "Today" (0087a7d69)

- **Files:** src/components/dashboard/v2/Dash2Active.tsx. The axis transform now decides "last" before "first", so a lone label is right-aligned at its week, like every other last label.
- **Measured (K3):** "Today" now spans 880.3–916.8 (plot right 938.4) at 1280, and 1053.7–1090.2 (plot right 1111.7) at 1512. It is fully inside the plot.
- **Population:** exactly 1 axis label at both sizes.
- **Red before:** K3 failed at both sizes on the unedited build (table above). DCU11-1 failed against the unedited source.

## Phase 2: Between rounds headline clearance (fa103b8a1)

- **Files:** Dash2Active.tsx.
- **How:** `HEAD_CLEAR` = 8. A layout effect measures:
  - the headline block's bottom;
  - the plateau's reach above its line (a dot's half-height plus its box-shadow ring, which is 6px; or half the stroke where no dot is drawn).

  It re-reads after fonts land and whenever the headline or plot resizes. The scale's top becomes `Math.max(BETWEEN_HEADROOM, betweenFit)`, so the plateau only ever moves down. Off Between rounds the measurement is null.
- **Measured (K4), headline bottom → plateau top:**
  - three-closed at 1280: 566.6 → 574.6 (**8px**);
  - every other Between reading: 544.1 → 552.1 (**8px**).
- **Population:** 4 Between readings (2 accounts × 2 sizes), each with the headline, the line and dots.
- **"Today" vs the 0 circle (K2, clean-up v1):** still 8px at all four, and "23 Nov" still gives way on one-closed. The circle sits on the baseline, so it doesn't move.
- **Red before:** K4 failed at all four on the unedited build. DCU11-2 failed against the unedited source.

## Phase 3: lib/oneScreen sweep (5b3b2e26c)

- **Files:**
  - src/lib/oneScreen.ts: 508 → 161 lines. It drops 19 exports plus `WEEK_MS` and `MONTHS_FULL`, and unexports `Freq`.
  - src/lib/oneScreen.test.ts: the cases for the deleted exports are removed. The ledger, roll-up and offer-is-live cases stay.
  - src/lib/dashWindow.test.ts: the old `rangeWindow` is inlined as its expected value.
  - src/lib/manuscriptScopeCases.test.ts: the `runStage` cases are re-pointed to `chartEmpty`, the live chart's empty rule, and to the zero-scoped-queries empty moment.
  - New locks file: src/components/dashboard/v2/dashCleanupV11.test.ts.
- **Nothing visible changes:**
  - For ready-week (all modes) and first-today (Active, How it's going), all 56 readings are identical before and after.
  - No rendered code imported anything deleted.
- **Red before:** DCU11-3 listed the 20 unused names, which matches the table above.

## Measurement

`tests/e2e/dashCleanup.measure.ts` ran on the emulator, at 1280×800 and 1512×982, in all three modes. The accounts were first-today, one-closed, three-closed and ready-week.

- **Before:** 156 readings, 8 failing (K3 ×2, K4 ×4, and K1 "axis labels inside the plot" ×2 on the same Sent overrun).
- **After:** 156 readings, **0 failing**.
- The v1 spec's "K1x known" exemption is gone. K1 now asserts Sent too.

Ledgers are in `before/ledger/card.json` and `after/ledger/card.json`. Shots are in `before/shots/` and `after/shots/`: `first-today-sent-{1280,1512}`, `one-closed-between-*` and `three-closed-between-*`.

## Gates

- **Baseline** (before any edit, on f2a7eb2c5): tsc 0; build clean; Vitest 1 failed (Phase 6) / 14218 passed.
  - The first run also showed 7 failed files. All were caused by the worktree missing `functions/node_modules`. Once it was linked, re-running the same files left only Phase 6.
- **Final:** tsc 0; build clean; Vitest **1 failed (Phase 6) / 14344 passed**. That is no worse than baseline.

## Decisions for Nick

1. **Count the dots.** The 8px is measured to the dots' tops, not the bare line. Measuring to the line alone would have left the dots 3px from the headline.
2. **The plateau drops further on narrow cards.** At 1280 the three-closed headline wraps, so its plateau now runs ~23px lower than at 1512. The shape of the history is unchanged; only its height is.

## Deferrals

- **lib/dashWindow and lib/dashPhone have no non-test importer.** They were outside this sweep's scope (lib/oneScreen only). Owner: the next dashboard clean-up pass.

## Branch and dev

See the closing note in the session for the dev bundle and URL; it is also recorded in docs/decisions/dashboard.md.
