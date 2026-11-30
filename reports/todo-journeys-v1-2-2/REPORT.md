# To-do journeys v1.2.2 — the fit, finished

Branch `todo-journeys-v1-2-2`, from what dev served (`3b32ba140`, which contains `298732dbd`) plus v1.2.1's report; later merged with `80bb96e8e`
(Responses v16.1). Not merged to main. Design refs: 17 hashes, all match.

## 1. False premises
1. **The 9px is not a too-early reading of a settling desk.** The hawk's picture arrived after the reading: 480px without it, 508 with, 499px of room,
   and nothing watched the desk's own height. Ten plain fresh opens: 0 of 20 over two kinds of run, because the picture was cached. With the picture
   held back: 9px every time it came (4 of 4), and all ten opens in the lock with the fix removed.
2. **v1.2.1's M3 asserted the opposite of Phase F** (header in view, page unscrolled). Re-pointed.
3. **At 1280 the nudge desk opens compact and returns to full size when step one is answered** (2-when and 3-ready fit in full). That came with
   v1.2.1's extra height: its own fit-after.json has the same 29 and 17px of room. `todoNudgeDesk.measure.ts` at 1280 expects compact throughout and
   is red for it; it was not run for v1.2.1. Not changed.

## 2. What was built
- **D** — the picture's place is held by its shape (`aspect-ratio`), and `useCompact` watches the desk's own size.
- **E** — `useStepInView` (wsGlide.ts): when a step opens or the desk advances, the questions column moves just enough (200ms; instant under reduced
  motion). Not while a text field has focus, not within 400ms of the writer's own scroll, and their scroll stops one in progress. Before: the column never moved.
- **F** — `placePage`: at 1459px and up, opening a task scrolls the page to the workspace (250ms), going back scrolls to the header. Called from the
  one function that opens and closes tasks, so a redraw cannot reach it. Before: the page stayed where it was, 211px of the workspace below the window.

## 3. 1280×800, every desk and step (px)
| step | column can scroll | scrolled to | room under the step | wholly in view |
|---|---|---|---|---|
| send-partial/1-open | 45 | 0 | 93 | yes |
| send-partial/2-when | 15 | 0 | 62 | yes |
| send-partial/3-reply | 99 | 91 | 8 | yes |
| send-partial/4-ready | 79 | 79 | 16 | yes |
| send-full/1-open | 45 | 0 | 93 | yes |
| send-full/2-when | 15 | 0 | 62 | yes |
| send-full/3-reply | 99 | 91 | 8 | yes |
| send-full/4-ready | 79 | 79 | 16 | yes |
| send-revision/1-open | 45 | 0 | 93 | yes |
| send-revision/2-when | 15 | 0 | 62 | yes |
| send-revision/3-reply | 79 | 71 | 8 | yes |
| send-revision/4-ready | 79 | 71 | 8 | yes |
| nudge/1-open | 0 | 0 | 242 | yes |
| nudge/2-when | 0 | 0 | 29 | yes |
| nudge/3-ready | 0 | 0 | 17 | yes |
| offer/1-open | 0 | 0 | 96 | yes |
| offer/2-when | 11 | 0 | 66 | yes |
| offer/3-others | 25 | 17 | 8 | yes |
| offer/4-ready | 25 | 17 | 8 | yes |
| close/1-open | 0 | 0 | 37 | yes |
| close/2-close | 0 | 0 | 37 | yes |
| close/3-longer | 19 | 11 | 8 | yes |
| close/4-longer-set | 32 | 24 | 8 | yes |
| own/1-open | 0 | 0 | 89 | yes |

## 4. Page scroll needed to see the workspace on open
1512×982: 211 before, 0 after. 1920×1080: 211 before, 0 after. (223 is the page's whole range; its last 12 are the foot.)

## 5. Locks, red first
A = the three fixes removed; B = each guard broken; C = the way back removed, movements slowed.
- P1 ten of ten: A, all ten scroll. "The mode does not change": B, all ten.
- P2: A, the ten steps that need a move are red; the other fourteen fit unaided.
- P3 moved at all: A. About 200ms: C. Instant, typing, the writer's scroll, in view already: B.
- P4 bottom in the window, nothing left to scroll, header away, for Start, a group, the list and Next: A. Between tasks, a redraw, instant: B.
  Header back, about 250ms: C.
- P5: B.
- Never shown red on their own: P4 "top in the window" (sticky: it cannot go above), "never backwards", "frames in between".

## 6. Gates
Baseline tsc 0, build clean, Vitest 14129 passed / 4 skipped. Merged: the same. Merged e2e: P1–P5, v1.2.1 M1–M5, v1.2 L2–L7, rs16 all green; rs15's
known A1G, G1, N1 red. Older To-do suites: 49 green, 1 red (§1.3).

The baseline e2e runs of v1.2.1's and v1.2's suites were not repeated on this base: they are v1.2.1's own merged-line readings.

## 7. Not covered
Going straight to a task from another page (the Corkboard) and a remembered task after a remount; widening past 1459 with a task open (the header
returns and the page is not moved: it is not an opening); housekeeping desks; a step taller than the column (none is: 246 of 539).
