# To-do: Where to start v3.1

Branch `todo-start-v3-1`, from `191eb5678` (dev's line at the start: Birds-eye v1.4, which contains Where to start v3 `50bb7439a`), with Birds-eye v1.4.1 (`b2549bd87`, no To-do files) merged in. 1 Dec 2026.

## 1. False premises

1. **Greg's record could not be read.** It is in neither the emulator's test account nor dev's harness account (read once, read-only); the pane was not signed in to dev. What the record must hold is worked out from the code in §2.
2. **"Below 1459, use v1.2.1's fold" and "the writer can still scroll up to the full header" cannot both hold.** The fold takes the header out of the page, so below 1459 it cannot be scrolled to while Where to start or a task shows, nor does the slim bar show there. The fold was followed.
3. **Not every task's desk timeline has a count.** Gone quiet says "Nothing since": the days since your nudge, else since it went, are used. A nudge whose agent has no reply time has no expected date on its desk: no count, no disc. A telling task has no timeline: its bar's figure is used.
4. **The send desk's own count could be wrong.** Where the feed has no step for the request, it counted from the day the QUERY went out. The desk now gets the query's own request date first.
5. **"Then" already had the list's chips**; a row had none only where the list had no figure to give. With the desk's count those rows now have one.
6. **The list and the desk's bar still show the list's own figure** (Marcus: 164 on the list and the bar, 145 on the timeline and Where to start). The brief changes Where to start only.
7. **The line's heading says "on your list"**, and its numbers are not days on the list. The words are the ref's, so they stay.
8. **todoHouse H5's reds were only partly the app.** Two agents there are called Imogen and the spec waited on the desk's title, so it could press an earlier save's Undo. It waits on the row now.
9. **The navy header is not all past the scroller's top when pinned**: its last 42px are under the slim bar, as when a task opens.

## 2. Greg's task

- A send task is raised from the query's status alone (`Partial Requested`), and has no created date of its own. Its "13 days" is the request's date (`partialRequestedDate`) to now. 13 days before 1 December is 18 November, the date the ref gives for Greg's request.
- "You sent Greg your partial · 14 Oct" is a step dated BEFORE that request. The status is the latest step's, so the request of 18 November wins and the task is right to be there: Greg is recorded as asking again after a partial went.
- **Can a send task outlive its logged send?** Not by logging one. The desk, the query card and the older drawer all put a send after everything already in the log (`stepTime`, `monotonicEventTime`), so it always moves the status; W3 proves it for today and an earlier day. It can be left by editing a step's date so the request falls after the send (then it is correct), or by a record whose status was put back outside a save. The test account has two of those, left by old tests: Marcus (its first task: three full sends logged in August, status still Full Requested) and `rj-dupe`.
- **Not fixed, because nothing in the app does it**: hiding tasks by the feed was tried on paper and rejected. The feed keeps sends whose steps were undone, so on the test account it would also have hidden real requests.
- **Other kinds:** an older drawer send and a nudge write their step and the query in two goes, so a connection lost between them would leave the task. The desk's send is one batch.

## 3. Arrival

| | Before | After |
|---|---|---|
| 1280×800 | header shown, workspace 295 from the top, page 223px to scroll | header folded, workspace 12 to 12px, nothing to scroll |
| 1512×982 | header shown, workspace 295 from the top, 211px below the window | scrolled 223, slim bar, workspace 72 from the top, 12 from the bottom |
| 1920×1080 | the same | the same |

The 223px is the page header: the workspace is a fixed height (the scroller less the slim bar and two margins), laid out under the header, so the page overflows by the header's height. Instant: one position on every frame from the first. Back from a task: 250ms.

## 4. Save and next

Reproduced on the baseline: **11 of 40 runs red** (H5 6 of 10, H7 5 of 30). The save's own write takes the task off the list at once; the code then waited for the server, and for the activity row after it, before moving on. Until then nothing was selected, so the desk was Where to start. Now the task is held, and the desk moves on as soon as the write shows. Undo waits for the save; a save refused later comes back to its task, its answers on it.

**After: H5, H7 and H8 10 of 10** (50 of 50 tests). One earlier run had 1 red in 10, which is what showed the wait for the server.

## 5. Gates

| | Before | After |
|---|---|---|
| tsc (app, functions) | 0, 0 | 0, 0 |
| Build | clean | clean |
| Vitest | 14,163 passed, 0 red | 14,168 passed, 0 red |
| todoStart31 W1 to W4 | – | 11 of 11 |
| Start v2 and v3, Arrival, Journeys ×5, House | green that run (House intermittent: §4) | green |
| todoNudgeDesk | 4 red (1 December) | 4 red |
| todoLoadV1 | `load=slow` red | `load=slow` red |
| v52 to v58.2, todoEdges, todoWs, todoFit | 31 green, 62 red, 32 not run | 31 green, 62 red, 32 not run |

The older suites' results are the same test for test: `older-suites-baseline.txt`, `older-suites-after.txt`. Every test there was capped at 75 seconds on both sides so the run could finish (44 minutes). Their fit suite is red at 1280 only. The last commit (the outline's card white, decisions) and this report came after the main run; the older suites ran on it.

## 6. Locks and red proofs

| Lock | Red with |
|---|---|
| W1 arrival, three sizes | the page not placed; the fold kept to tasks |
| W1 instant (1459+) | a smooth scroll |
| W1 left where the writer put it | their scroll ignored |
| W1 the bar says nothing while loading | "0 things to do" |
| W1 back from a task | no scroll; four times slower |
| W2 every count is its desk's (15 sends, 8 nudges, 10 quiet, 2 offers, 8 of your own; 14 differ from the list) | the list's figures; a Then row's removed |
| W3 logging a send removes its task | the status not recomputed |
| W4 the line's gap and the room under it | pinned to the bottom |
| W4 Then's chips | none |
| W4 the outline | its rows removed |
| H8 no frame of Where to start | the task not held; the wait for the server back |

Not shown red: W1's instant under reduced motion, W4's five cells (as built in v3), the save refused after moving on.

**Re-pointed:** todoJourneys121 M2 and M5 (Where to start is folded below 1459), todoJourneys122 P4 (stays in view on the way back), todoStart3 V4 (the desk's counts), V7 (shorter windows, as the fold gives more room), V8 (the header comes back for a new task), todoLoadV1 B6.2 (the outline has the bar), todoHouse H5 (by row), three unit cases.

## 7. Questions for Nick

1. Below 1459 the page header, with Quick fill, is now only reachable from a new task or an empty list. Keep the fold there, or scroll as above 1459?
2. Move the list's chip and the desk bar's onto the timeline's count too?
3. The line's heading: keep "How long each has been on your list", or change it?
4. Is Greg's partial of 14 October real? If they did not ask twice, the step's date or the request's is wrong.
