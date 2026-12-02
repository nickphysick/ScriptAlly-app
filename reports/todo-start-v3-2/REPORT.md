# To-do Where to start v3.2 — Nick's rulings (2 Dec 2026)

Branch `todo-start-v3-2` (from v3.1's `495489891`). Dev only; nothing on main or prod.

## False premises

1. **"The gap the bar already leaves" is not a gap in the bar.** Each computed date was a 16px white disc painted over the bar, ringed in `--twn-slate`, a token defined nowhere. So the ring never drew, and what showed was a blank white break. Step 0's answer: four computed points drew nothing: "{n} weeks up" (nudge and Gone quiet desks), "Reply expected" (send desk, after "You sent it"), "Answer by" (offer desk, only where a deadline is stored) and "Back on your list" (Gone quiet, after "Give it longer"). No other point kind is affected: statuses, nudges and Today draw their own glyphs. The check step's list of dates is a list, not a bar.
2. **The query card has no "ladder" with a "reply due" marker.** The nearest is the query drawer's plan track, where "Reply due" is a hollow ring (`.qad-track .pt.fut`). The node is that shape, a 14px hollow ring with a 2px line, in the stage colour of the stretch leading to it.
3. **The desk timeline's own count was wrong for one offer.** The offer desk dated an offer from its feed step or stored date, and with neither fell back to *today*. Tom's offer (102 days, by its status change) drew "Tom offered · 2 Dec", and v3.1's one count copied that 0. To-do's offer desk and the count now fall back to when the status moved (`offerCameMs`). The query card's `offerMs` is unchanged.
4. **"No task loses its count" was not only about nudges.** Four sends (Ottoline 958 days, Clara, Marcus, Jonathan) showed no figure on the list, because their tray item had no wait anchor. They now show the desk's count.
5. **"Placed as above 1459" costs 60px of height below 1459.** At 1280×580 and below, Where to start's column is cut 40–60px, even with "Then" and the line both gone. V7 is red there and nowhere else (question 1).
6. **No test is "the headline's task is the oldest" in general.** The lock is per group, as the brief wrote it: the first non-empty group's first task is the headline's, and is that group's "Oldest". Across groups the order stays the groups' order (Ottoline 958 heads "Agents are waiting"; Rosalind's 473 is in Gone quiet).

## The count and the order, test account, before → after

| | Before (v3.1) | After |
|---|---|---|
| Headline task | Marcus's full: list chip 165; Where to start's own count 145 (v3.1) | Ottoline's full, 958 days, the same everywhere |
| Then | Ana's full · David's partial (list order, by due date) | Iris's revision 157 · Marcus's full 146 |
| Agents are waiting, top 4 | Marcus 165 · Ana 105 · David 105 · Tom's offer 102 | Ottoline 958 · Iris 157 · Marcus 146 · Ana 105 |
| Nudges, top 4 | Mira 335 past expected · Sophie 98 · Aisha 98 · Tom 89 since your reminder | Alasdair 105 since you sent it · Sophie 98 · Aisha 98 · Mira 88 since you sent it |
| Gone quiet | Rosalind 472 · Mira 267 · … (already by days) | the same, on the desk's count (e.g. Joan 126 → 103, two others 105 → 133 and 102 → 130) |
| Oldest, Nudges | Sophie, 98 days | Alasdair, 105 days |
| Labels that changed | | 22 of 57; 4 had none |
| Rows out of order | 6 | 0 |
| Line vs list | 14 differ | 0 |
| Pills past 120 | 1 + "and 15 more" | 2 + "and 14 more" (16 past 120) |

Full rows: `locks.json` (X2, after) and `red-before-locks.json` (X2, before).

## Locks and their red proofs

Page (`tests/e2e/todoStart32.measure.ts`, run against the v3.1 build: all six red, `red-before.txt`):

| Lock | Red before |
|---|---|
| X1 · 1280 and 1366: placed (72 / 12, slim bar), header reachable with Quick fill, a task folds, back placed again | folded, no slim bar, 12 from the top, nothing to scroll |
| X2 · one count (list, desk bar, line, Then); no lost count; each group longest-waited first; headline = first group's first = its Oldest; Then the next two | 14 counts differ, 4 sends with no figure, 6 rows out of order, no nudge "since you sent it" |
| X3 · past 120: two pills, "and {n} more"; heading | one pill, "and 15 more", old heading |
| X4 · every node draws its ring, centred on the bar, small; no gap without a node (send, nudge, Gone quiet) | 12 rings with no colour |

Population: 57 rows, 41 discs, 11 nudges (2 "since you sent it"), 16 past 120, 14 desks read, 12 nodes.

Unit (`src/components/todo/ws/todoStart32.test.tsx`, 9 tests). Each mutation turned its own case red (`unit-red-proofs.txt`): the offer counted from today; a nudge with no count; the list in byDue order; one pill and a count; the node's colour dropped; the node reading the first stretch; the old heading.

Not shown red: "Quick fill in view" when scrolled up (part of X1; the baseline has it, since the header was folded only while Where to start showed).

Re-pointed to the rulings: W1 and W2 (todoStart31; W2's "Today" parsed as NaN too), M2 and M5 (todoJourneys121: M5 is now the fold's movement into a task), P5 (todoJourneys122), V4 and V8 (todoStart3), K1 (its calendar now pages back past two years, since the first send is 958 days old), plus three unit cases.

## Gates

- tsc 0; build clean; Vitest 14,163 → 14,176 passed, 0 red (one dynamic-import case times out at 5s when run beside the emulator; it passes alone).
- To-do page set (13 specs, 126 tests). Baseline (v3.1 build): 114 passed, 7 red (H8, W3, load=slow, todoNudgeDesk ×4). Last full run on this branch: 115 passed, 11 red. Since then, re-run green: K1, V4, W2 and H5 (H5's red was a 5-minute timeout; intermittent since v3.1), and X2, W2 and J5 after the offer fix. The full set was not re-run after the offer fix.
- Still red: V7 at 1280×580 and 560 (question 1), load=slow and todoNudgeDesk ×4 (both red in the baseline). W3 and H8 were red in the baseline and green here.
- One earlier full run lost Ottoline's and Iris's tasks partway through (J2–L7 red, finding no revision task). It did not reproduce in three runs, including todoArrival → todoHouse → J2 in order. Not explained.
- The older suites (v52–v58, Edges, Ws, Fit) were not run this time.

## Dev

See the session's closing message for the served hash.
