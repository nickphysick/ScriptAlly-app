# To-do journeys v1.2 — the fit

Branch `todo-journeys-v1-2`, from `e7e117c38`: the line dev served (`…-tjv1-ebv2-tj11`, index-BABEDjMe.js), which holds To-do journeys v1.1 (`0cb86da2d`). Dev only; nothing merged to main; nothing to prod.

## 1 · False premises

1. **The mock's 1280×800 desk is about 200px taller than the app's.** In the mock's 1280 frame the desk body is 682px tall, with no page header. In the app at 1280×800 the To-do page keeps its header row ("109 things to do") and the app bar, so the questions column has about 480px. The mock shows WHAT to build, as the brief warned; the room it shows at 1280 does not exist in the build. Phases 3–5 could not close that: **1280×800 still scrolls** on most desks (section 5).
2. **Close or keep waiting sits in the Quiet group, not Nudges.** The rail as built (To-do start v2) has five groups: Waiting, Nudges, Quiet, Tasks, Tidy. A gone-quiet task highlights Quiet. Reused as built, as the brief requires.
3. **The ref takes the finished step's title down from 17px to 16px**, and its headline to 21px at 1280. Neither is taken: the brief forbids shrinking type. The one-line row is the padding, the 26px tick, the small Sent button and the baseline layout. The small Sent button's 14px is the ref's, which the brief names.
4. **At 1280 the v1.1 footer fix is no longer what keeps Snooze and Dismiss as words.** The rail widens the questions column past the narrow-column rule, so removing the v1.1 fix alone leaves the lock green (section 6).
5. **"1440" was not where the reply card stops wrapping.** Measured, it is 1459 (section 3).

**Commits** (one per phase):
- Phase 1: `c986900c4`
- Phase 2: `29ca86e7d`
- Phase 3: `53facbc3f`
- Phase 4: `baf338169`
- Phase 5: `e59fc606f`
- Phase 6: locks and report (below)

## 2 · The fit, before and after

Measured by `tests/e2e/todoFit.measure.ts` on the emulator harness. Every kind of task was present (the population is asserted). "Before" is today's build, `fit-before.json`; "after" is after Phases 3–5, `fit-phase5.json`. The page never scrolls in either.

**1280×800** — room above the footer (px) / questions column scrolls (by px) / reply card height (px)

| Desk / step | Before | After |
|---|---|---|
| send-partial/1-open | -193 / scrolls 209 / — | -61 / scrolls 77 / — |
| send-partial/2-when | -91 / scrolls 107 / — | -31 / scrolls 47 / — |
| send-partial/3-reply | -374 / scrolls 390 / 277 | -115 / scrolls 131 / 132 |
| send-partial/4-ready | -324 / scrolls 340 / 248 | -94 / scrolls 110 / 132 |
| send-full/1-open | -213 / scrolls 229 / — | -61 / scrolls 77 / — |
| send-full/2-when | -111 / scrolls 127 / — | -31 / scrolls 47 / — |
| send-full/3-reply | -394 / scrolls 410 / 277 | -115 / scrolls 131 / 132 |
| send-full/4-ready | -345 / scrolls 361 / 248 | -94 / scrolls 110 / 132 |
| send-revision/1-open | -213 / scrolls 229 / — | -61 / scrolls 77 / — |
| send-revision/2-when | -111 / scrolls 127 / — | -31 / scrolls 47 / — |
| send-revision/3-reply | -394 / scrolls 410 / 277 | -94 / scrolls 110 / 132 |
| send-revision/4-ready | -345 / scrolls 361 / 248 | -94 / scrolls 110 / 132 |
| nudge/1-open | 63 / no / — | 63 / no / — |
| nudge/2-when | 67 / no / — | 81 / no / — |
| nudge/3-ready | 67 / no / — | 81 / no / — |
| offer/1-open | -134 / scrolls 150 / — | -25 / scrolls 41 / — |
| offer/2-when | -113 / scrolls 129 / — | -55 / scrolls 71 / — |
| offer/3-others | -261 / scrolls 277 / — | -69 / scrolls 85 / — |
| offer/4-ready | -240 / scrolls 257 / — | -69 / scrolls 85 / — |
| close/1-open | -119 / scrolls 135 / — | -23 / scrolls 39 / — |
| close/2-close | -119 / scrolls 135 / — | -23 / scrolls 39 / — |
| close/3-longer | -182 / scrolls 198 / 219 | -63 / scrolls 79 / 132 |
| close/4-longer-set | -194 / scrolls 210 / 219 | -76 / scrolls 92 / 132 |
| own/1-open | 16 / no / — | 16 / no / — |

**1512×982** — room above the footer (px) / questions column scrolls (by px) / reply card height (px)

| Desk / step | Before | After |
|---|---|---|
| send-partial/1-open | 57 / no / — | 79 / no / — |
| send-partial/2-when | 119 / no / — | 167 / no / — |
| send-partial/3-reply | -44 / scrolls 60 / 177 | 50 / no / 161 |
| send-partial/4-ready | -44 / scrolls 60 / 177 | 50 / no / 161 |
| send-full/1-open | 91 / no / — | 113 / no / — |
| send-full/2-when | 119 / no / — | 167 / no / — |
| send-full/3-reply | -44 / scrolls 60 / 177 | 50 / no / 161 |
| send-full/4-ready | -44 / scrolls 60 / 177 | 50 / no / 161 |
| send-revision/1-open | 37 / no / — | 59 / no / — |
| send-revision/2-when | 119 / no / — | 155 / no / — |
| send-revision/3-reply | -44 / scrolls 60 / 177 | 38 / no / 161 |
| send-revision/4-ready | -44 / scrolls 60 / 177 | 38 / no / 161 |
| nudge/1-open | 157 / no / — | 167 / no / — |
| nudge/2-when | 157 / no / — | 181 / no / — |
| nudge/3-ready | 145 / no / — | 169 / no / — |
| offer/1-open | 136 / no / — | 158 / no / — |
| offer/2-when | 99 / no / — | 151 / no / — |
| offer/3-others | 29 / no / — | 112 / no / — |
| offer/4-ready | 29 / no / — | 112 / no / — |
| close/1-open | 138 / no / — | 160 / no / — |
| close/2-close | 138 / no / — | 160 / no / — |
| close/3-longer | 71 / no / 148 | 123 / no / 132 |
| close/4-longer-set | 58 / no / 148 | 110 / no / 132 |
| own/1-open | 16 / no / — | 16 / no / — |

**1920×1080** — room above the footer (px) / questions column scrolls (by px) / reply card height (px)

| Desk / step | Before | After |
|---|---|---|
| send-partial/1-open | 197 / no / — | 219 / no / — |
| send-partial/2-when | 193 / no / — | 249 / no / — |
| send-partial/3-reply | 75 / no / 148 | 186 / no / 132 |
| send-partial/4-ready | 75 / no / 148 | 186 / no / 132 |
| send-full/1-open | 197 / no / — | 219 / no / — |
| send-full/2-when | 193 / no / — | 249 / no / — |
| send-full/3-reply | 75 / no / 148 | 186 / no / 132 |
| send-full/4-ready | 75 / no / 148 | 186 / no / 132 |
| send-revision/1-open | 197 / no / — | 219 / no / — |
| send-revision/2-when | 193 / no / — | 249 / no / — |
| send-revision/3-reply | 75 / no / 148 | 186 / no / 132 |
| send-revision/4-ready | 75 / no / 148 | 186 / no / 132 |
| nudge/1-open | 205 / no / — | 227 / no / — |
| nudge/2-when | 205 / no / — | 249 / no / — |
| nudge/3-ready | 193 / no / — | 237 / no / — |
| offer/1-open | 233 / no / — | 255 / no / — |
| offer/2-when | 164 / no / — | 225 / no / — |
| offer/3-others | 112 / no / — | 211 / no / — |
| offer/4-ready | 112 / no / — | 211 / no / — |
| close/1-open | 256 / no / — | 278 / no / — |
| close/2-close | 256 / no / — | 278 / no / — |
| close/3-longer | 140 / no / 148 | 217 / no / 132 |
| close/4-longer-set | 128 / no / 148 | 204 / no / 132 |
| own/1-open | 16 / no / — | 16 / no / — |

**1366×768 (information)** — room above the footer (px) / questions column scrolls (by px) / reply card height (px)

| Desk / step | Before | After |
|---|---|---|
| send-partial/1-open | -177 / scrolls 193 / — | -93 / scrolls 109 / — |
| send-partial/2-when | -95 / scrolls 111 / — | -63 / scrolls 79 / — |
| send-partial/3-reply | -298 / scrolls 314 / 217 | -126 / scrolls 142 / 132 |
| send-partial/4-ready | -298 / scrolls 314 / 217 | -126 / scrolls 142 / 132 |
| send-full/1-open | -197 / scrolls 213 / — | -93 / scrolls 109 / — |
| send-full/2-when | -95 / scrolls 111 / — | -63 / scrolls 79 / — |
| send-full/3-reply | -298 / scrolls 314 / 217 | -126 / scrolls 142 / 132 |
| send-full/4-ready | -298 / scrolls 314 / 217 | -126 / scrolls 142 / 132 |
| send-revision/1-open | -197 / scrolls 213 / — | -93 / scrolls 109 / — |
| send-revision/2-when | -95 / scrolls 111 / — | -63 / scrolls 79 / — |
| send-revision/3-reply | -298 / scrolls 314 / 217 | -126 / scrolls 142 / 132 |
| send-revision/4-ready | -298 / scrolls 314 / 217 | -126 / scrolls 142 / 132 |
| nudge/1-open | 35 / no / — | 31 / no / — |
| nudge/2-when | 35 / no / — | 49 / no / — |
| nudge/3-ready | 35 / no / — | 49 / no / — |
| offer/1-open | -99 / scrolls 115 / — | -57 / scrolls 73 / — |
| offer/2-when | -115 / scrolls 131 / — | -87 / scrolls 103 / — |
| offer/3-others | -204 / scrolls 220 / — | -82 / scrolls 98 / — |
| offer/4-ready | -204 / scrolls 220 / — | -82 / scrolls 98 / — |
| close/1-open | -112 / scrolls 128 / — | -15 / scrolls 31 / — |
| close/2-close | -112 / scrolls 128 / — | -15 / scrolls 31 / — |
| close/3-longer | -183 / scrolls 199 / 188 | -95 / scrolls 111 / 132 |
| close/4-longer-set | -195 / scrolls 211 / 188 | -108 / scrolls 124 / 132 |
| own/1-open | 16 / no / — | 16 / no / — |

**1440×900 (information)** — room above the footer (px) / questions column scrolls (by px) / reply card height (px)

| Desk / step | Before | After |
|---|---|---|
| send-partial/1-open | -25 / scrolls 41 / — | 60 / no / — |
| send-partial/2-when | 37 / no / — | 69 / no / — |
| send-partial/3-reply | -166 / scrolls 182 / 217 | 6 / scrolls 10 / 132 |
| send-partial/4-ready | -166 / scrolls 182 / 217 | 6 / scrolls 10 / 132 |
| send-full/1-open | -45 / scrolls 61 / — | 39 / no / — |
| send-full/2-when | 37 / no / — | 69 / no / — |
| send-full/3-reply | -166 / scrolls 182 / 217 | 6 / scrolls 10 / 132 |
| send-full/4-ready | -166 / scrolls 182 / 217 | 6 / scrolls 10 / 132 |
| send-revision/1-open | -45 / scrolls 61 / — | 39 / no / — |
| send-revision/2-when | 37 / no / — | 69 / no / — |
| send-revision/3-reply | -166 / scrolls 182 / 217 | 6 / scrolls 10 / 132 |
| send-revision/4-ready | -166 / scrolls 182 / 217 | 6 / scrolls 10 / 132 |
| nudge/1-open | 55 / no / — | 47 / no / — |
| nudge/2-when | 55 / no / — | 69 / no / — |
| nudge/3-ready | 43 / no / — | 57 / no / — |
| offer/1-open | 54 / no / — | 75 / no / — |
| offer/2-when | 17 / no / — | 45 / no / — |
| offer/3-others | -53 / scrolls 69 / — | 50 / no / — |
| offer/4-ready | -53 / scrolls 69 / — | 50 / no / — |
| close/1-open | 37 / no / — | 117 / no / — |
| close/2-close | 37 / no / — | 117 / no / — |
| close/3-longer | -51 / scrolls 67 / 188 | 37 / no / 132 |
| close/4-longer-set | -63 / scrolls 79 / 188 | 24 / no / 132 |
| own/1-open | 16 / no / — | 16 / no / — |

## 3 · The breakpoint: 1459px

I started at 1440 and measured the send desk at step three with the list open, at each width from 1440 to 1512 (`tests/e2e/todoFitBreakpoint.measure.ts`, `fit-phase4.json` → `breakpoint`). The reply card is **217px** tall at 1440–1458 and **177px**, as at 1512, from **1459**. So below 1459 (and from 768) an open task shows the rail; from 1459 the three columns stay. 1512 keeps three columns.

The figure depends on the wording in the card's top row ("Reply expected by Sun 24 Jan" against the 8-weeks chip). A longer date could tip a width or two either side.

## 4 · Phase 5: needed, every lever used

After Phases 3–4, 1512 was still 4px over on three sends and 16px on a revision, and 1280 was far short. I used all three levers, in order:
- **Lever 1:** the gaps between the headline, the timeline card and the step card, 18 → 12px. Saves 12px.
- **Lever 2:** the timeline line's margins, 54/56 → 52/48 (its labels need 50/52). Saves 10px.
- **Lever 3:** the reply card's padding, 12 → 8 top and bottom; the slider's top gap, 12 → 8; the footer's top gap, 4 → 0. Saves 16px.

Results:
- **1512×982:** every desk at every step fits, with no scroll and at least 8px above the footer.
- **1920:** no worse anywhere.
- **1366 and 1440 (information only):** the nudge desk's first step has less room than before. The wider column there takes its desk out of its compact mode. It still fits.

## 5 · What still scrolls: 1280×800

The levers ran out at 1280. The shortfall is the column's overflow plus the 8px the target asks for. The nudge desk and the own task fit.

- **Sends (partial, full, revision):**
  - step 1 (open): 77px over, so 85px short;
  - step 2 (when): 47px over, so 55px short;
  - step 3 (reply time): 131px over for a partial or full, 110px for a revision; 139px and 118px short;
  - ready: 110px over, 118px short.
- **Offer:**
  - open: 41px over, 49px short;
  - when: 71px over, 79px short;
  - others and ready: 85px over, 93px short.
- **Close or keep waiting:**
  - open and Close it: 39px over, 47px short;
  - How much longer: 79px over, 87px short;
  - set: 92px over, 100px short.

The page itself never scrolls; the footer stays pinned; the overflow scrolls inside the questions column, as before.

## 6 · Locks

Each lock was shown red with its fix removed (scratchpad `mutate12.py` and `mutate12b.py`, run on a measurement copy only), then green.

| Lock | File | Red with |
|---|---|---|
| No scroll in the questions column, every desk and step, 1280 and 1512 | `todoFit.measure.ts` | today's build (Phase 2, `fit-before.json`). **Still red at 1280** (section 5); green at 1512 |
| A finished step that isn't the last is one line high at 1512 (height against a one-line row) | `todoJourneys12` L2 | N1: no Phase 3 CSS. "went" 72 vs 68, "when" 73 vs 60 |
| Below the breakpoint the rail, the right group highlighted for every kind; at 1512 the full list | L3 | N2: no highlight. Six kinds red. Population asserted (see below) |
| The list over the desk: », Esc and an outside click fold it with answers kept; a task chosen switches the desk; focus goes in and back | L4 | N3: no list over the desk |
| Resizing across the breakpoint mid-task keeps the answers | L5 | N4: answers reset on the width change. Both directions red |
| Snooze and Dismiss as words at 1280 | L6 | the v1.1 fix and the rail removed together (premise 4). Four desks red |
| Below the breakpoint the success screen covers the desk's body and not the rail; Signed covers the page | L7 | N6: the screen spilling 120px left |

**My own lock flaw, caught by the red run:** with N3 the list over the desk was gone, so L3 and L6 reached no task and passed with nothing asserted. Both now require every kind before they assert anything, and were re-proved red without N3.

**The older locks:**
- v1's J2/J9 and v1.1's K2 at 1280 had their setup re-pointed (open the desk, then reach rows through the list over the desk). J2's joined-row checks apply at 1459 and above.
- J1–J9, K1–K8, todoStart, the nudge desk and todoArrival all passed.
- The Card journeys Revise & Resubmit test was not touched. Still red, as before.

## 7 · Dev

- **At Step 0** dev served `…-tj11` @ `e7e117c38` (index-BABEDjMe.js). By deploy time it had moved to `…-tj11-eb21` @ `28f6d3a5a` (index-kKWmQYD1.js: Dashboard Expected back v2.1 over v1.1).
- **The merge:** that line was merged with this branch (clean). On the result: tsc 0 errors, build clean, the To-do, Dashboard and lib unit specs passing. L2–L7 green, and the fit identical to the branch's run to the pixel (1280 still short as above).
- **Deployed:** `dev/bew33-…-tj11-eb21-tj12` @ `c50e05071`. Dev serves **index-Dt6PeV4H.js**, matching the build.
- **Branch:** `todo-journeys-v1-2`. Commits `c986900c4`, `29ca86e7d`, `53facbc3f`, `baf338169`, `e59fc606f`, `1b2479d7a`, and this note.
- **Nothing went to main or prod.**

## 8 · Questions for Nick

1. At 1280×800 most desks still scroll inside the questions column, 39–131px over. Do you want the page header ("{n} things to do") to fold away while a task is open below the breakpoint, or another rule? I made no choice for you.
2. The breakpoint landed at 1459, not 1440, by the brief's own test. Keep it there?
3. The ref's smaller step title (16px) was left out under "no type shrinks". Take it, or keep 17px?
