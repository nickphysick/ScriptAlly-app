# Dashboard first days v1 — report

Branch `dashboard-first-days-v1`, cut from `fe7acb546`. That is the tip dev was serving: `dev/line-tdv1-qlv5-tdv11`, `index-BuojK-A_.js`.
Ref: `design-refs/dashboard-first-days-v1.html`, sha256 `57d556713b097f92b0c935dafce9f0dfbc7c88aaf3780f24a037d9f607cb4454` (verified before the first commit).

## False premises (first)

1. **"The branch dev is serving now" was not `dev/line-tdv1-qlv5`.** It is `dev/line-tdv1-qlv5-tdv11` at `fe7acb546`; the served bundle's `release:"fe7acb546"` names it. I cut from that.
2. **The design ref was not in `design-refs/`.** It came from `~/Downloads/dashboard-first-days-v1-pack.zip`, and its hash matched before it was committed (`533e94a45`).
3. **"The label above the title stays as built": before the first query there is no label.** The band draws only "N weeks querying", and only once a query exists. `bookLabel` ("Getting ready / Still writing…") is rendered by no component. So nothing changed there.
4. **"After the first query: the first-point headline keeps…": the live chart has no first-point state.** `FIRST_POINT` is read only by `OneScreenChart`, which no route mounts. Its line now reads "We'll keep the tally here as you send more." It will appear wherever that state is drawn. Today that is nowhere on the live page (**for Nick**).
5. **"Coming up" is titled "Expected back"** (`CU_TITLE`). The pre-query words went into that card. Its title was left alone.
6. **`todoBadgeCount` is not the Tasks badge.** It is a superseded alias in lib/todoCount. The badge is ShellSidebar's `boardFigures(...).cards`, carried through WorkspaceShell to SidebarRail. L2 locks that whole chain.

## Step 0, item by item

- **Getting started done-states: derived, not stored** (no red gate). `gettingStartedRows` (lib/dashEmpty) gives each row a record test. `gsOrder` / `gsRowDone` (lib/dashFirstVisit) give the order and the letter step. The path comes from `answerFor`: `User.queryingStage`, `Manuscript.status`, and the legacy per-book answer.
- **"You joined"**: `User.trialStartDate`, written when the profile is created. **"You added {manuscript}"**: `Manuscript.createdDate`, or else its `MANUSCRIPT_ADDED` activity. Both are derived, and an entry with no date is drawn without one.
- **The tour**: `FirstVisitTour` and lib/dashTour, run from Dash58 and replayed from HelpMenu's "Show me round again" through WorkspaceShell. All are gone. The stored flag `todoPrefs.dash.tour` is still read by `dashPrefsOf`; nothing writes it.
- **No other session's work was in the way**: own worktree `/Users/nickphysick/ScriptAlly-dfd1`, own branch.
- **Tests re-pointed**:
  - Phase 1: fv2PartB, C, D and E, dashFirstVisit, dash3Page, oneScreenMark, oneScreenPanel, dashboardPageSmoke.
  - Phase 2: dashEmptyStates, dashFirstVisit.
  - Phase 3: fv2PartA, fv2PartH (now FD1-3), dash3Page, oneScreenMark, oneScreenPanel.
  - Phase 4: todoArrival, todoLoadPage, todoWorkspaceSmoke, wsSlim56.
- **Baseline** (before any edit): tsc exit 0; `vite build --mode development` clean; Vitest 1 failed / 14300 passed / 3 skipped. The one red is `src/lib/todoNudgeClosePhase6.test.ts` › "Analytics reads the derived tasks…", already red on the branch tip.

## Per phase

| Phase | Commit | What |
|---|---|---|
| ref | `533e94a45` | design-refs/dashboard-first-days-v1.html, alone |
| 1 | `1e5bab467` | The start card (fd1/StartCard, lib/setUp). Retired: the separate sheet, FirstVisitTour, TOUR_STOPS, "Show me round again", ExampleDashboard. No corner hawk while the start card shows. |
| 2 | `7aa1e54fe` | The cards in words (fd1/Quiet, ComingUp `pre`, Agents none-state, EmptyFeed "Your activity"). No header buttons before the first query. The founding welcome. FIRST_POINT's line. |
| 3 | `44086277a` | Set-up inside With you (Dash2Next `setUp`). Retired: GsSheet, Dash3GsRow, FinishLine, gsSlot, gsCloseWrite, FINISH. The "All set up" stamp. |
| 4 | `dc81bf743` | The Setting up pile and desk on the To-do list (ws/WsSetUp), the header and tab counts, and the locks. |
| measure | the commit after `dc81bf743` | tests/e2e/seedFd1.mjs, tests/e2e/dashFirstDays.measure.ts, this report, the ledger and shots, the decisions docs, and the retired events (below) |

### Measurements

These are emulator runs (`npm run e2e:emu`, through the slot) at 1280×800 and 1512×982, on eight seeded accounts (`seedFd1.mjs`). Each has its own login, and its Getting started state is set by records.

| Account | State |
|---|---|
| day1-ready, day1-querying, day1-writing | Day one, on each sign-up answer |
| ready-agent | Ready, with one agent |
| ready-query | Ready, with one query |
| ready-week | Six queries, letter saved |
| imported | 14 queries; incomplete agents give it real tasks |
| all-done | All five steps done |

**Final run: 11 tests passed, 328 readings, 0 failing** (`ledger/*.json`; screenshots in `shots/`).

- **M1 no horizontal overflow, nothing clipped:**
  - document and page overflow ≤ 0 on every page and size;
  - every desk element sits inside the desk;
  - no set-up words are cut short in With you or the pile. The ellipsis and line-clamp check came in after the first green run showed "Add your query letter…" trailing off; the set-up words now wrap.
- **M2 the start card's art:** loaded, inside the frame on all four sides, with its bottom 0–2px from the card's floor (`ledger/pre-*.json`).
- **M3 exactly one filled button in view** on the Dashboard before the first query: the start card's.
- **M4 the copy, verbatim:** every pre-query string in the brief, on each day-one path, plus the bubble lines.
- **M5 no Example:** none before the first query.
- **M6 pointing at a step rings the cards it fills:** `data-fd1-lit` equals the step's fills.
- **M7 set-up:**
  - **With you, no real task:** the focus card shows "While you wait to hear back" (ready-query) or "Nothing else needs you yet" (ready-week).
  - **With you, real tasks:** they lead (imported).
  - **See all:** the figure is tasks plus steps.
  - **Same rows, same order:** the pile matches With you on every account and size.
  - **The pile:** it is the last pile; the header and tab counts are right; with only steps left there is no ring.
  - **The desk:** it opens on the first step, with the navy edge on its row.
  - **all-done:** no set-up on either page.
- **M8 the badge never counts set-up:**
  - no badge on a day-one or ready-agent account, which have steps and no task;
  - on accounts with tasks, the badge never exceeds the tasks.
- **M9 Hide:** With you's Hide takes set-up off the Dashboard, the To-do list, and the Dashboard after a reload. The run then re-seeds, so the account is put back.
- **Populations proven non-zero:**
  - steps present on every account that should have them;
  - real tasks present on `imported`;
  - a start card on every pre-query account.

### Locks (Vitest), each red before green

`src/components/todo/ws/fd1SetUpLocks.test.tsx`. Each named break was applied in this worktree and the locks run, then the file was restored (`red-before.txt`):

| Lock | Break | Red |
|---|---|---|
| L1 the same rows in the same order on both pages (both pages rendered from one account; plus a source check that each page calls `setUpRows` once and nothing else assembles rows) | the To-do list reverses the rows | 2 tests |
| L2 the badge never counts set-up (ShellSidebar, WorkspaceShell, SidebarRail, todoColumns, todoCount read no set-up) | the badge adds `setUpLeft(...)` | 1 |
| L3 Hide takes set-up off both pages | the To-do list ignores `gsHidden` | 1 |
| L4 no Example before the first query | an Example tag on the pre-query chart | 1 |
| L5 the copy, verbatim | one word added to With you's line | 1 |
| the tour cannot start | (fv2PartD, rewritten in Phase 1) | — |

## Decisions not covered by the brief (for Nick)

1. **No sign-up answer**: the start card asks the question in its left part, under the button. "Change it" opens the same question.
2. **"{name} is on your contact list."**: the disc is `AgentDisc` with standing "none", the truthful not-queried disc, not the ref's navy.
3. **Four retired events** (`dashboard_first_seen`, `tour_finished`, `tour_skipped`, `example_opened`) are still allowed by `firestore.rules`. Removing them from the rules list is yours whenever rules next deploy; events.test.ts's "rules and app agree" check will then need `RETIRED_EVENTS` emptied in the same change.
4. **"It's ready to query" on the To-do desk** opens the Dashboard, whose start card holds the answer. The brief says the desk never writes, and that button is the one that would.
5. **"Hide setting up" on the To-do desk** is offered only once querying, as on the Dashboard. Before the first query neither page can hide set-up.
6. **The set-up desk also replaces "You're all caught up."**, not only "Nothing to do yet". It does so whenever nothing needs the writer and a step is left; otherwise the page claimed "caught up" with set-up waiting.
7. **The letter step opens Query letters** on both pages, the page its chip names. The Dashboard used to open Submission packages for it. The materials step still opens Submission packages.
8. **Housekeeping still raises real tasks before the first query** (an agent with no reply time and so on). On such an account the To-do list shows Housekeeping above the Setting up pile, and the header counts both.
9. **The Agents none-state's new copy, with its Add/Discover links removed**, applies after the first query too: the none-state is one state.

## Deferrals (owner)

- **The "All set up" stamp is not measured on the page** (Claude, next round). It needs the fifth step to tick while the Dashboard is mounted. Unit: FD1-3 locks its words and once-per-account key.
- **`FIRST_POINT` has no live reader** (Nick: rule whether the live chart gets a first-point state).
- **Stale e2e specs still assert the tour and the example** (Claude, the next session that touches them): `dashFirstVisitV2.measure.ts` and its siblings. They were not run here.
- **Dead CSS for the retired loading skeleton**: `.d2-gs` / `.fv2-gsh` in dash2.css (Claude, opportunistically). Harmless; nothing renders those classes now.
- **At 1280 the live chart's "+N this week" overlaps "N active queries"** (Nick: worth a look). This is Dash2Active as built and was not touched here; see `shots/ready-week-dash-1280.png`.

## Gates

- **Phase 4:** tsc 0. Touched specs: dashboard, todo, shell, lib/dash*, lib/setUp, lib/todo*, lib/firstWin, src/test — 1 failed (the baseline Phase 6 test) / 2993 passed / 3 skipped.
- **Final:** tsc 0, `vite build --mode development` clean, full Vitest 3 failed / 14300 passed / 3 skipped on the first final run. Two of the three were mine: `src/lib/events.test.ts` (FV2-I) wanted every named event recorded somewhere, and `dashboard_first_seen`, `tour_finished`, `tour_skipped` and `example_opened` went with the tour and the example in Phase 1. The touched-spec gates had not covered lib/events. Fixed: the four names stay in `EVENTS`, because `firestore.rules`' isValidEvent list still carries them, and a new `RETIRED_EVENTS` set exempts them; a new test fails if anything records one. It was proven red with a probe file calling `logEvent(…, "tour_skipped")`, then the probe was deleted. events.test.ts then passed 6 of 6 and tsc was 0, which leaves the baseline's one red (Phase 6). The full suite was not run a second time.

## Branch, dev, worktree

- Branch `dashboard-first-days-v1`, pushed.
- Dev: `dev/line-tdv11-atf3-fd1` → `index-ePlY_frN.js` at https://scriptally-dev.web.app (served `release:"b5c206ec9"`, matching the build).
- **Dev moved during this session.** It was serving `dev/line-tdv11-atf3` (`b470ac48f`, After testing fixes v3, seven commits over my base `fe7acb546`). So this branch was merged onto that line as the new branch above. The merge had no file overlap and no conflicts. Gates on the merged line: tsc 0; full Vitest 1 failed (the baseline Phase 6 test) / 14335 passed / 3 skipped. The next dev deploy builds on `dev/line-tdv11-atf3-fd1`.
- Worktree `/Users/nickphysick/ScriptAlly-dfd1`: removed at the end of the session.
