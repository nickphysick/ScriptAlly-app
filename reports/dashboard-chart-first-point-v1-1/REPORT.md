# Dashboard chart: first point v1.1 — report (3 Dec 2026)

Branch `dashboard-chart-first-point-v1-1`, cut from `87eaa7876` (`dev/line-vv7-atf31-cfp1-vv7r`, the line dev served: `index-lRAb3TTy.js`, `release:"87eaa7876"`). NOT merged. Desktop only; no phone file touched.

## False premises

1. **Dev was not on `dev/line-vv7-atf31-cfp1` / `index-BnYbvoO2.js`.** By the start of this run it served `dev/line-vv7-atf31-cfp1-vv7r` (`index-lRAb3TTy.js`, release 87eaa7876): Versions v7's rulings over first point v1. The branch was cut there.
2. **The lost nudge was not on the set-up button's own hover or focus.** It lived on With you's head arrow (`.d2-ar`), and moved when the whole card was hovered. There was no keyboard-focus trigger. Phase 3 kept its motion (4px, 200ms, `ease`), not the 3px / 150ms / ease-out fallback, and put the trigger on the button's `:hover` and `:focus-visible`, as the brief asked.
3. **"Anything else still imported from OneScreenChart.tsx"** was only `activeTitle` in live code. Tests also imported `undatedMoreLine` and the component itself. `undatedMoreLine` has no live reader (the live chart never drew that line), so it went with the component. Its tests were re-pointed or retired (Phase 4).
4. **The ten-days-ago account is "Querying", not "Ready to Query".** It is a fact of the seed, not of the rule: the rule never reads the manuscript's status.

## Step 0

1. **`chartEmpty` (lib/dashFirstVisit) before:**
   - "between" when `activeCount === 0 && undatedCount === 0` (queries exist).
   - "first" when `sparse` (under two days on the daily ledger) and some query has a sent date: the earliest one.
   - Callers: `Dash2Active` (live) and `OneScreenChart` (unmounted). Tests: dashEmptyStates.test.tsx and chartFirstPoint.test.tsx.
2. **`BETWEEN`:**
   - title "Between rounds.";
   - line `All {n} {query is | queries are} closed. Log a query when you're ready to start the next round.`, so one query read "All 1 query is closed."
   - Read by Dash2Active and OneScreenChart (the head), and asserted in dashEmptyStates and chartFirstPoint.
3. **The helper was `setUpGoLabel` (lib/setUp), a string `"{label} →"`.**
   - Users: the start card's button (fd1/StartCard), With you's set-up focus button and rows (v2/Dash2Next), and the To-do pile's chips and desk button (todo/ws/WsSetUp).
   - The nudge that went: dash59.css `.d2-ar`, `display: inline-block; transition: transform 200ms ease`, `translateX(4px)` on card hover; `none` under reduced motion. It lived on the focus button's arrow span until v1 folded the arrow into the string.
4. **Importers of OneScreenChart:**
   - Dash2Active (`activeTitle`);
   - tests: oneScreenChart.test.tsx, importMixedCard.test.tsx (`activeTitle`, `undatedMoreLine`, the component), importUndatedCard.test.ts (`activeTitle`);
   - readers by path: oneScreenChartMeasure.test.ts, oneScreenMark.test.tsx, oneScreenPanel.test.tsx;
   - comments only: F1Queries.tsx, dash58.css, dashboardPageSmoke.test.tsx.
   - OneScreenMinimap and v116/dash116.css were imported by it alone.

Red gates: neither tripped (both `chartEmpty` and the helper existed).

## Baseline (a clean checkout of 87eaa7876)

- tsc 0; `vite build --mode development` clean.
- Vitest: 2 failed / 14356 passed / 3 skipped.
  - `todoNudgeClosePhase6` Phase 6, the known one.
  - `statusMarksV3Sources` SM3-8, new on this base.
- A first baseline in the working worktree was stopped: tsc was still reading when the first edit landed. It was re-run in a throwaway checkout, since removed.

## Phase 1 + 2 — commit 3775a7161

Files: lib/dashFirstVisit.ts, v2/Dash2Active.tsx, OneScreenChart.tsx (its call only), chartFirstPoint.test.tsx, fv1/dashEmptyStates.test.tsx.

- "first" = exactly one query has a sent date and it is still open (`closedAt` null). The `sparse` input is gone, and Dash2Active no longer reads the daily ledger for it.
- A second send gives null, so the ordinary chart. The one query closing gives "between".
- `BETWEEN.line(1)` = "Your query is closed. Log a query when you're ready to start the next round." Two or more are unchanged.

Red before green:

| Lock | Break | Result |
|---|---|---|
| CFP11-1 · one open query sent 10 days ago draws the first point, dated 23 Nov | a two-day limit put back | red (2 cases) |
| CFP11-2 · two queries: no first point | `dated.length < 1` (two sends let through) | red (2 cases) |
| CFP11-3 · one closed: "Your query is closed." | the old wording | red |

## Phase 3 — commit bacc3924c

Files: components/shared/SetUpGoLabel.tsx (new), shared/setUpGoLabel.css (new), lib/setUp.ts (`setUpGoLabel` deleted), StartCard.tsx, Dash2Next.tsx, WsSetUp.tsx, fd1SetUpLocks.test.tsx, fv2PartB/fv2PartC tests.

- `SetUpGoLabel` renders the label, then U+00A0, then `<span class="su-ar" aria-hidden="true">→</span>`.
- The space sits outside the span and cannot collapse; it also keeps the arrow on the label's line.
- The arrow steps 4px right over 200ms `ease` on its button's `:hover` / `:focus-visible`.
- Under `prefers-reduced-motion: reduce` there is no transition and no transform.
- The component is named `SetUpGoLabel` because `lib/setUp` already exports a type `SetUpGo`.

Red before green (FD1-L6):

| Break | Result |
|---|---|
| the space moved inside the arrow's span | red |
| the hover/focus rule removed | red |
| the reduced-motion `none` removed | red |

## Phase 4 — commit 6656e97f5

**Moved:** `activeTitle`, unchanged, into v2/Dash2Active.

**Deleted:**
- OneScreenChart.tsx, OneScreenMinimap.tsx, v116/dash116.css;
- oneScreenChart.test.tsx and oneScreenChartMeasure.test.ts (they locked the retired component's own markup, sheet and measuring);
- `undatedMoreLine`.

**Styles:** every selector naming a class that only those two components rendered (scanned against all other .ts/.tsx in src/) was removed.

| Sheet | Rules removed / changed |
|---|---|
| oneScreen.css | 66 |
| fv1.css | 8 |
| dash58.css | 6 (one list trimmed) |
| dash59.css | 3 + two keyframes |
| df1.css | 3 |
| dash71.css | 1 |

- `.os-lead` was the chart's own card variant, so its rules went too.
- `.os-tip` stays: DashPopup renders it.
- dash59's reduced-motion `:is()` list keeps its live members.
- Orphaned comments were removed, found by diffing comment-followed-by-nothing before and after.

**Tests re-pointed, not deleted:**
- importUndatedCard: imports from Dash2Active and gains the plural, singular, none and loading cases.
- importMixedCard: renders Dash2Active's title.
- oneScreenMark and oneScreenPanel: drop the chart from their file lists.
- illustratedMarks: the sheet's one blend was the Mentor's, so it now asserts none.

**Gates:**
- tsc 0; build clean.
- Vitest 1 failed (Phase 6, baseline) / 14334 passed. Fewer tests because two chart-only files were deleted.
- SM3-8 now passes: OneScreenChart was the "old page" it named.

Red before green (CFP11-4):

| Break | Result |
|---|---|
| an `export … from "../OneScreenChart"` added to f1/F1Queries.tsx | red: "nothing … imports it" |
| the file put back | red: "the file is deleted" |

The first attempt put the import into v2/Frame.tsx, which is in the test's own import chain. The suite then failed to load, which proves nothing, so that run was discarded and redone on F1Queries.

## Measurement — tests/e2e/dashChartFirstPoint.measure.ts, emulator, 1280×800 and 1512×982

- seedFd1.mjs gained `first-ten` (one query, 10 days ago, open), `two-sent`, `one-closed` and `three-closed`. `first-today` already existed.
- Result: **170 readings, 0 failing.** Ledger: ledger/card.json. Every population was non-zero.

| Account | Active, both sizes |
|---|---|
| first-today | first point; label "Achebe & Lowe · 3 Dec"; axis 3 Dec / 10 Dec / 17 Dec / 24 Dec; no line |
| first-ten | first point; label "· 23 Nov"; axis 23 Nov / 30 Nov / 7 Dec / 14 Dec; no line |
| two-sent | the ordinary line; no first point, no head |
| one-closed | "Between rounds." + "Your query is closed. Log a query when you're ready to start the next round." |
| three-closed | "Between rounds." + "All 3 queries are closed. Log a query when you're ready to start the next round." |

- **C1 (all three modes, all five accounts):** the pill never meets the title; the toggle never meets the title; nothing in the band is clipped; no horizontal overflow.
- **C3, the arrow:** on With you's "Add materials →", for first-ten at both sizes:
  - the label's last character is U+00A0, and the gap from the last letter to the arrow is 3.4px (7.4px while nudged);
  - at rest dx 0; hover dx 4; keyboard focus (Tab, `:focus-visible` true) dx 4;
  - under emulated reduced motion, focused and hovered, dx 0.

Shots (the Active card): shots/{first-today,first-ten,two-sent,one-closed,three-closed}-{1280,1512}.png.

## Decisions for Nick

1. **The nudge now fires on the button itself (hover or keyboard focus).** On With you it used to fire whenever the card was hovered. If you want the card-hover trigger back too, it is one selector.
2. **The live chart has no "N more have no sent date yet." line under the Active view**, and never had one: that was OneScreenChart's line. Active's title still says when none are dated, and Sent names the undated queries.
3. **The first-point week axis starts at the query's date**, so 10 days on, "today" sits between the first two labels. That follows "nothing else about the drawing changes".

## Deferrals

- **lib/dashPins and lib/dashChart** now have no live importer (only their own tests). The brief scoped deletion to styles and tests. Owner: the next dashboard cleanup pass.
- **The "Today" axis label under the 0 circle** at 1512 on Between rounds (from v1, visible in one-closed-1512.png). Owner: next chart pass.
- **Measurement red-before:** the e2e was not re-run against the pre-change build. The red-before evidence is the unit locks above. Owner: not needed unless asked.

## Dev

- Dev had moved again by deploy time: it served `index-CEma2feP.js` = `dev/line-vv7-atf31-cfp1-vv7r-atf32` (1de42e1e2, After testing fixes v3.2), which already contains this branch's base.
- This branch was merged onto it, with no conflicts, as **`dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11`** (merge bd9b64234).
- Gates on the merged line: tsc 0; Vitest 1 failed (Phase 6, baseline) / 14336 passed.
- Deployed from a clean checkout of the pushed tip. Dev serves **`index-BkaYF2lK.js`**, `release:"bd9b64234"`, verified against the build: https://scriptally-dev.web.app
