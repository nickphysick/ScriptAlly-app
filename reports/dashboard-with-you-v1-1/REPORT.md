# Dashboard "With you" + "Expected back" v1.1 — headers, and close the gap between the cards

29 Nov 2026 · branch `dashboard-with-you-v1-1`, cut from the line dev served (`dev/…-dwy1-dbw12-tsv2` @ 0aa6f8ddd, serving cb2bcb60b / `index-DfJHD3RB.js`). Not merged.

## False premises

1. **"The reply-by date is the agent's stated window if there is one, otherwise the writer's own date."** The cards' date (`expectedFor`, lib/qcSummary) works differently:
   - it is the writer's own date or the agent's latest stated date, whichever was said **last**;
   - only when there is neither does it fall back to the agency's window;
   - a partial or full counts from the house 12 weeks, not the agent's window.

   I used the cards' date as it is, which is what "the same reply-by date the cards use" requires.
2. **"The nudge task counts its 14 days from the agent's stated window."** Only partly true:
   - with the agent's own stated date (a reply entry), it fired **on** the date, with no grace;
   - with no agency window it never fired at all, unless the writer had booked a reminder.

   v1.1 makes all of these 14 days after the cards' date.
3. **"Apply the rule everywhere that decides nudge due."** There wasn't one rule, there were four, plus the server's:
   - `replyTask` (To-do, With you): window + 14 days;
   - `nudgePhase` (Query Centre rows, calendar, phone sets): the day after the date;
   - `queryState` (the six states: list, card band, Next box): the day after the date;
   - Birds-eye `isChase` (Needs action): the day after the date;
   - the reminder emails: their own date + the writer's `nudgeAfterWeeks`.

   Measured on the dev build (red-before below): for one account, To-do raised **1** nudge, while the Query Centre said "Nudge" on **5** of 6 queries, including one due today.
4. **"Nothing is ever in both or in neither."** This is now true for every query the rule decides. One case remains, outside the 14-day rule (it's pinned in `src/lib/nudgeDueOneRule.test.ts`):
   - a query that has been nudged and is waiting again, more than 14 days past its date and before its Consider-closing date, is in neither card;
   - the To-do generator says "none" (it honours `closePlan`), and Expected back has let it go.
5. **"Birds-eye: only the shared nudge-due rule changes."** Birds-eye's Needs action doesn't use the nudge-due rule; it uses "past the date" (`isChase`). See "Where I stopped".

## Step 0 recon

- **The cards' date:** `expectedFor` (lib/qcSummary) → `QcRow.expectedMs` → Birds-eye's `dueMs` / `due`.
- **The nudge decision:** `replyTask` (lib/taskPrecedence). Before v1.1, its deadline was `replyDeadlineMs`:
  - the agent's stated date (fires on the day, no grace);
  - else the agency window (a stored `responseDeadline`, or sent + weeks), then `NUDGE_GRACE_DAYS` = 14;
  - with no window, "none".
- **In neither card on the dev build**, seeded and measured:
  - week account: `wy1-q-gap` (7 days past);
  - edge account: `wy1-e-p01` (1 day past), `wy1-e-p13` (13 days past) and `wy1-e-w20` (a writer-set date 20 days past, on an agent whose own window was still ahead).

  WY-11 on the baseline: `wy1-e-p01:NEITHER wy1-e-p13:NEITHER wy1-e-w20:NEITHER`.
- **Every place that decides "nudge due":**
  - **To-do / With you** — db.tsx's generator → `replyTask`;
  - **the header count** — livingHeaders `nudgesDue` → `replyTaskFor`;
  - **the query card's Next box and band, and the list's state** — `queryState`, which QcCard152 and `nextBox154` read;
  - **the Query Centre row's next move, the calendar's Next action and the phone's four sets** — `nudgePhase`, read through `leadDoors`, `qcCalView`, `whereItStands` and `queriesPhone`;
  - **To-do's due date** — `taskDue`;
  - **Birds-eye "Needs action"** — `isChase`;
  - **emails / reminders** — functions/src/reminderEmails.ts `nudgeDate`;
  - **packageAnalytics** — its "gone quiet" uses `replyTask` without the cards' date.

## Each place the nudge rule changed (before → after)

There is now one test, `pastGrace(expectedMs, now)` in lib/taskPrecedence: now ≥ the cards' date + 14 days.

| Place | Before | After |
|---|---|---|
| To-do task / With you (`replyTask` via db.tsx) | window + 14 days; the agent's stated date on the day; no window = never | the cards' date + 14 days, whoever set it; needs no window; partials and fulls count from the house 12 weeks |
| Header nudge count (livingHeaders) | as To-do | as To-do (passes `expectedMs`) |
| Query Centre row lead / the card's Next box / calendar / phone sets (`nudgePhase`) | "nudge" from the day after the date | "nudge" from 14 days past; days 1–13 are "wait"; close at 28 days unchanged |
| Six states (`queryState`: list state, card band, Next box) | "nudge" (or a no-reply-means-no "quiet") from the day after | from 14 days past; days 1–13 are "agent" |
| To-do's due date for a nudge or close (`taskDue`) | the agent's stated date, else the agency window | the cards' date first |
| Expected back (`cuEligible`) | today to 42 days ahead | until 14 days past, to 42 ahead; past dates first, hatched, "!" |

## Where I stopped (each left on the old edge, named, not forked)

- **Birds-eye's Needs action** (`isChase`) groups a query under Needs action from the day after its date.
  - Moving it to 14 days would file a past-date query under "Within their window", which is untrue, and the grouping is part of the Birds-eye visuals you said not to touch.
  - On the edge account, Birds-eye puts 1 and 13 days past under Needs action, while With you, To-do and the Query Centre say they are still waiting. WY-14 records this rather than asserting it.
  - **Your call:** rename the group, or give it a third "past the date" group.
- **Reminder emails** (functions/src/reminderEmails.ts):
  - they compute their own reply date (stored deadline, else sent + the agent's weeks, else the writer's clock 8 weeks), then add the writer's `nudgeAfterWeeks` (default 2);
  - they have no writer date and no reply statements;
  - changing them needs a functions deploy, which isn't mine.
- **packageAnalytics' "gone quiet"** still calls `replyTask` without `expectedMs`, so it uses the older arithmetic. It doesn't decide "nudge due".
- **Older than v1.1:** the `replyTaskFor` adapter doesn't pass `closePlan`. So livingHeaders' count can say "nudge" for a nudged query that the generator has already moved on.

## Commits (branch `dashboard-with-you-v1-1`)

- aae6cfb11 — Phase 1: headers.
  - The title alone on the left; "See all N →" on the right (Source Serif 600), with no link when N is 0.
  - The count after the title, the "N more" line, `ebMore`, `.d2-cnt`, `CU_BIRDS` and `WY_SEE_ALL` are removed.
- 4ac59fdb9 — Phase 2: one date, no gap (the rule, the readers, the copy, and 14 test files moved to the new edge).
- Phase 3 — the measurement, its evidence, this report and the decisions note.

The dev URL is https://scriptally-dev.web.app (deploy below).

## Copy

- Footnote: "No reply two weeks after its date? It moves to With you."
- Popover: "Replies you're waiting on, soonest first." (600 ink), then "Two weeks after a reply date passes, the query moves to With you so you can nudge or close it."
- Past-date caption: "**Reply was due** yesterday" / "**Reply was due** N days ago".
- ⚠️ **One empty-state edit, despite "do not touch":** Expected back's empty line said "Anything past its date is in With you.", which v1.1 makes untrue. It now reads "Two weeks past its date, a query moves to With you."

## Gates (baseline → after)

| Gate | Baseline (0aa6f8ddd) | After |
|---|---|---|
| tsc (root) | 0 errors | 0 errors |
| tsc (functions) | 0 | not touched |
| vite build | clean | clean |
| Vitest | 996 files / 14,025 tests, 0 failed | 997 files / 14,038 tests, 0 failed (after Phase 2) |

## Measurement

The spec is `tests/e2e/dashWithYou.measure.ts`. It runs at 1280×800 and 1728×1117 over five emulator accounts: week, you0, back0, both0, and edge. The edge account seeds a query with a reply date tomorrow, today, 1, 13 and 14 days past (each to the minute), plus a writer-set date 20 days past.

**Green on v1.1: 14 of 14 tests, 145 checks, 0 red** (`run-green.txt`).

| Lock | Edge result (1280) |
|---|---|
| WY-11 | tom, today, p01 and p13 are in Expected back; p14 and w20 are in With you; none in neither |
| WY-12 | p13 "Reply was due 13 days ago" and p01 "Reply was due yesterday", each hatched with the "!" inside the track; today and tomorrow are plain |
| WY-13 | p14 leads With you as a nudge; w20 is a Nudge row |
| WY-14 To-do | nudge tasks for exactly p14 and w20 |
| WY-14 Query Centre | "Nudge" in the Next column for exactly p14 and w20; "Nudge due" is 2 |
| WY-14 the card's Next box | p13: state agent, "Waiting on …", Record a response. p14: state nudge, Nudge |
| WY-14 Birds-eye (recorded) | p01, p13, p14 and w20 under Needs action; tom and today under Within their window |
| WY-3, WY-4 | heads right at every state; no "N more" anywhere |

**Red before, on the dev build** (`red-before/`):
- **The dashboard run:** 13 of 14 tests failed.
  - WY-11, "in neither card", failed on week (wy1-q-gap) and on edge (p01, p13 and w20 in neither).
  - WY-2, WY-3, WY-7, WY-10, WY-12 and WY-13 also failed.
  - WY-4 failed with "2 more, from Tue 29 Dec →".
  - WY-6 failed on the popover words.
  - The first WY-14 baseline ran with probes that didn't match today's pages. It was re-run with the final spec (`run-wy14.txt`):
    - To-do had a nudge for p14 only;
    - the Query Centre showed "Nudge" on today, p01, p13, p14 and w20, with "Nudge due" at 5;
    - p13's card read "nudge".
- **Unit lock `src/lib/nudgeDueOneRule.test.ts`:** 7 of 11 cases failed on aae6cfb11 (the 1-day, 13-day and 14-days-less-a-minute edges, the writer-set cases and the agent-stated-date case).
- **WY-8 and WY-9** can't go red on a baseline, so I injected CSS faults instead (`run-mutations.txt`):
  - `WY_MUTATE=clip` turned WY-8 red;
  - `moved` (the chart's margin) turned WY-9 red.

WY-9 has no layout changes to catch: every card stays at its baseline place on all five accounts.

## Deferred, named

- Birds-eye's Needs action grouping (your decision, see above).
- The reminder emails' date (a functions change plus a deploy).
- packageAnalytics' "gone quiet".
- The nudged-and-waiting gap.
- The `replyTaskFor` adapter not passing `closePlan`.
- Older specs that name the old edge and were not run: dashComingUp (CU1_EXPECT was updated), qc1411, and the dashV2/V58 measures.
