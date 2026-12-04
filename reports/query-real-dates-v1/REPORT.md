# Query real dates v1 — report (4 Dec 2026)

Branch `query-real-dates-v1`, cut from `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11` at 206ae30ab. That was the line dev served (`index-Pk7NET4o.js`), checked before cutting and again before deploying. Not merged to main. Nothing went to prod, and no rules changed.

## False premises

1. **The comment at Queries.tsx (the "Date sent" popover) said `recomputeQuery` derives `dateSent` from the activity log.** It does not. `dateSent` is a stored field, and `recomputeQuery` never writes it. The comment is corrected in Phase 2.
2. **"Update the tests the brief names" assumed some of them assert the seed's time.** None does. Every named test passed unchanged after Phase 1: querySentRung, createUndo, queryStatusWriters, queryCentreMoment, feedLiveStamp, dashFeedDrawer and feedLive. No existing assertion was changed in any phase.
3. **"The dev harness account" is two accounts.** The scripted harness (`harness@scriptally.test`, uid LS4ym…) is the one a script can sign in as. The browser pane is signed in as a different dev account (uid hWShd…, "Bethany Carter"), which holds the Feed live test rows. The shape counter ran on the scripted harness. Reading the pane account from a script with the Firebase CLI's own token was refused by the permission check, so I did not retry it.

## Step 0

- **0.1:** the brief's (a), (b) and (c) still hold on this line:
  - db.tsx:2640 seeded the Queried entry at `nowMs`;
  - the clamps are unchanged (recomputeQuery.ts:39, qc152Write.ts:143);
  - qc152Write had no `dateSent` write;
  - dashFeed.ts:221 rounded the raw gap.

  The prior session landed Dashboard clean-up v1.1 (fa103b8a1, 5b3b2e26c, 55bb2eb84, merged in 206ae30ab). It touches none of these files.
- **0.2 (S5): the drawer moves `dateSent` without the history entry.** `commitQueryEdits` (saveQueryEdits.ts) did only `queryPatch.dateSent = new Date(ops.dateSentMs).toISOString()`. Existing rungs move only through `ops.edits`, and the drawer filters the Queried row out of those (EditQueryDrawer.tsx `displayRows`: `r.status !== QueryStatus.QUERIED`). Three callers share this gap: the Edit Query drawer, the Query Centre's "Date sent" popover and the phone editor (EditQueryPhone.tsx). Phase 2 fixes it.
- **0.3: shape counts** on the scripted harness account (88 queries; reads only, script not committed):

  | Shape | Count |
  |---|---|
  | S1 (same day, logging clock time) | 11 |
  | S2 (entry on a later day than `dateSent`, at a clock time) | 0 |
  | S3/S7 (same day, on the hour: import, fixture, or fixed by hand) | 34 |
  | S4 (entry at a set hour on another day) | 0 |
  | S5 (`dateSent` later than the entry) | 0 |
  | S6 (no Queried entry) | 43 |

  How rows were classified: a time with zero minutes, seconds and milliseconds counts as "set" (an import, a fixture or a fix). S2 and S5 cannot be told apart in data when the drawer moved `dateSent` earlier, so that case counts under S2. The pane account was not counted (false premise 3). On it, S2 is known non-zero from Feed live checks (Feedlive Second), but those agents were deleted.
- **0.4: red before.** src/lib/queryRealDates.test.ts ran against today's code with 9 red:
  - **4a:** the seed sat at 4 Dec 09:10, not noon on 27 Nov.
  - **4b:** both clamps pushed 1 Dec to 4 Dec. The seed is the only later entry, so it is the only cause, and no STOP was needed.
  - **4c:** `dateSent` was null after `planFix`.
  - **4d:** the feed said "886 days after you queried".

  Each test's population is non-empty: the seed log, the written partial and the feed row are each asserted to have length ≥ 1.

## Phases

| Phase | Commit | Files | Red before → green after |
|---|---|---|---|
| 1. The seed carries the real send day | a50884a38 | src/lib/addQueryShape.ts (`seedSentAtMs`), src/lib/db.tsx, src/lib/queryRealDates.test.ts | 4a, 4b: 6 red → green |
| 2. Corrections keep the two dates in step | 636d92966 | src/lib/qc152Write.ts (`planFix` writes `dateSent`), src/lib/saveQueryEdits.ts (`sentEntryMove`, moved in the batch, feed twin follows), src/components/Queries.tsx (comment), test | 4c: red → green; S5 locks added |
| 3. The feed counts calendar days | ebc10e1e2 | src/lib/dashFeed.ts (`calendarDays`, `elapsedClause(ms, fromMs)`, `describeEvent(…, anchorAt)`), src/lib/manuscriptShelf.ts, test | 4d: 2 red → green, including the feed-and-journeys test |
| 4. This report | (this commit) | reports/query-real-dates-v1/REPORT.md, docs/decisions/dashboard.md, docs/decisions/query-centre.md | — |

- **Seed rule:**
  - sent today, or no usable day → the logging moment;
  - an earlier day → local noon;
  - never later than now.

  A date-only string is read as the local day. The advanced-status seed keeps `nowMs + 1`, and imports seed nothing.
- **`sentEntryMove`:**
  - It moves the earliest Queried entry to local noon of the new day.
  - It never moves it past now, or to or past the query's next entry.
  - It moves nothing when the day is unchanged, or when the same save already edits that entry.

  It reads the log once inside `commitQueryEdits`, before the batch. The rules already allow `createdAt` on the log and `date` on the feed, so no rules change was needed.
- **Assertions changed:** none.

## Gates

| | Baseline (206ae30ab) | Final (ebc10e1e2) |
|---|---|---|
| tsc | 0 errors | 0 errors |
| vite build | ok (chunk-size note only) | ok (chunk-size note only) |
| Vitest | 1 failed, 14,346 passed, 3 skipped, 1,033 files | 1 failed, 14,361 passed, 3 skipped, 1,034 files |

In both runs the one failure is `todoNudgeClosePhase6` "Analytics reads the derived tasks before any stance", which was already red.

## Dev checks (browser pane, signed-in account, no reload after the first load of the new bundle)

1. **Logged a query to the new test agent "Realdates Probe", sent Fri 27 Nov.**
   - Feed top row: "You sent your query for Murphy's Day Out to Realdates Probe on Fri 27 Nov · 10:26am".
   - Tracking card: "You sent Realdates your query · 27 Nov" and "With the agent since 27 Nov".
   - Query Centre row: "Waiting 1 week". **Pass.**
2. **Recorded a partial request for Tue 1 Dec.**
   - Tracking: "Realdates asked for a partial · 1 Dec" and "Realdates replied 4 days after your query".
   - Birds-eye row: "Queried 27 Nov · Partial 1 Dec".
   - Feed: "Realdates Probe asked for a partial on Tue 1 Dec · Days to reply 4".
   - Record-a-response picker: "Realdates Probe · Partial requested 1 Dec · 3 days". **Pass.**
3. **Moved the sent step to Wed 25 Nov on the Tracking card (✎ on the sent bubble).**
   - Tracking: "25 Nov · 6 days later", then "Realdates replied 6 days after your query".
   - Birds-eye row: "Queried 25 Nov · Partial 1 Dec".
   - The journeys' bar: "Asked for a partial after 1 week".
   - The feed's send row (its twin) now reads "…to Realdates Probe on Wed 25 Nov".
   - "First queried" renders only in the card's edit mode, which I did not open. It reads `row.sentMs`, the same value the Birds-eye "Queried 25 Nov" shows. **Pass, with that caveat.**
4. **A nudge on an old query.**
   - The 30 Jun 2024 William Tan rows from the brief are no longer in the feed.
   - The old-query nudge in the window is William Tan's 29 Jul query. The feed says "You nudged William Tan, 123 days after you queried". Its Tracking thread says "29 Jul · 123 days later · You nudged William · 29 Nov".
   - The Record-a-response journey counts 128 days to today (4 Dec), which is 123 + 5.
   - The 885 case from the brief is locked in Vitest (4d). **Pass.**

**Clean-up:**
- Deleted Realdates Probe through its card's "Delete this agent". This removed its query, the query's log, its send and partial feed rows, and its to-do (Tasks 17 → 16).
- **Left behind:** two housekeeping rows in the feed, "You added Realdates Probe to your contact list" and "You removed Realdates Probe from your contact list, along with 1 query". These are the same two rows every earlier test agent left.
- Nothing else was written: the package used ("My first package") was already stamped, and no reminder was set.

## Dev

- Dev line `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1` = ebc10e1e2. It was built from a clean checkout of the pushed tip with `npm run build:dev`.
- Served before: `index-Pk7NET4o.js`, guarded with an exit before the deploy.
- Served now: **`index-B4dSP1nB.js`** at https://scriptally-dev.web.app.
- The branch `query-real-dates-v1` adds this report commit on top; the report changes no bundle.
