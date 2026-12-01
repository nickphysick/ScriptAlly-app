# To-do: Where to start v3

Branch `todo-start-v3`, from `aed14ab91` (dev's line at the start, which contains housekeeping v1 `7a89a29f2`). Screens: `side-by-side.html`. Dates: 30 Nov to 1 Dec 2026.

## 1. False premises

1. **"The four groups" are five on an account with Gone quiet.** The rail draws five, and the lock asks for the rail's counts, so the row draws one cell a rail group. With five, or a narrow column, the name sits under its disc and the "Oldest" line wraps. The old overview folded the fifth into "Everything else", which the rail doesn't have.
2. **"At least 20px apart" can't hold for a full line.** The test account has 38 tasks of up to 120 days: 554px at 1512 gives 15px each. `spreadDiscs` gives the widest even gap, as built in v1.1. At 1280 the gap is 9px, so discs draw at 14px there: otherwise one disc's middle was under the next.
3. **The card can't be still on the screen, only in the desk.** Opening a task moves the whole desk (v1.2.2 scrolls it into view; v1.2.1 folds the header below 1459). Read against the desk, the card's place is 0px out at 1512 and 1920 on every frame, under 1px at 1280. Below 1459 the fold makes the desk, and so the card, 60px taller.
4. **"Where the sentence doesn't fit, keep today's second line" could be untrue.** Today's line describes the list's first group and its first task. With the list narrowed or grouped another way Where to start opens on a different task, and it said "Nothing from agents needs you today" over 16 waiting agents. It is kept where that task is the list's own first; otherwise the greeting stands alone.
5. **The ref's hawk is the mentor; a send's desk uses the courier.** The brief says the desk's own headline, so its own picture is used (it carries through Start).
6. **The page-load states are unchanged, so they no longer match.** The outline is still v2's card and tiles. The rail, the page and the desk column don't move when the tasks land, but the card's shape changes.
7. **Not every desk has a headline.** The older question desks (an agent's reply time, say) have a hawk's line, so Where to start uses that line.
8. **The waiting line's population is wider than "agents waiting and nudges"**: it includes Gone quiet and own tasks past their date, as built. The tick discs are therefore real, not sample content.
9. **On the test account a task can have two day counts.** The list says Marcus has waited 164 days; the desk's timeline says 144. Both are as built; v3 puts them one press apart.
10. **No token is the ref's paper.** Nearest is the list's own #f4f0e8, a literal until now; it is a token (`--tj-paper`) read by both.
11. **"Nothing scrolls" holds for Where to start, not the page.** On arrival the page header is above it and the page scrolls by 223px, as it did; the ref shows the page already scrolled.

## 2. Commits and gates

| Commit | |
|---|---|
| `beb4d8ec9` | Phase 1: housekeeping follow-ups (none of the four was on dev) |
| `5d07c4295` | Phase 2: refs |
| `5e656c13c` | Phase 3: plain paper |
| `6630b7b9b` | Phase 4: Where to start v3 |
| `e810fe14c` | Phase 5: Start without a jump |
| `24de399d4` | Phase 6: locks, and three fixes they found |
| `7881f665a` | the slim bar's fallback waits for a header still moving |
| `cd7a8c6e2`, `347cf36d0` | narrow cells; crowded discs |
| merges | Query card v169.1 and v169.1.1 (dev moved twice; no To-do files) |
| `18e5e2b7a` | one load-suite line re-pointed |

| Gate | Baseline `aed14ab91` | After |
|---|---|---|
| tsc (app, functions) | 0, not run | 0, 0 |
| Build | clean | clean |
| Vitest | 14,140 passed, 4 red | 14,144 passed, 1 red |
| todoStart3 V1 to V8 | – | 17 of 17 |
| Start v2 | green | green (see §5) |
| Journeys v1, v1.1, v1.2, v1.2.1, v1.2.2 | green | green |
| Arrival | green | green (see §5) |
| todoHouse H1 to H7 | intermittent | intermittent |
| todoNudgeDesk | green 30 Nov, red 1 Dec | green 30 Nov, red 1 Dec |
| todoLoadV1 | `load=slow` red | `load=slow` red; B6.2 re-pointed |

- **Vitest's reds are 5-second import timeouts under load**, both sides; each passes when run alone.
- **The first baseline run was spoiled by my own type check beside it** (12 red: J4 could not finish its save, then every lock that needed that task failed). Re-run quietly: 66 of 67.
- **todoHouse is intermittent on both sides.** H5 was red once on the baseline and once on the branch, H7 at 1512 once on the baseline and at 1280 once on the branch: after "Save and next" the desk was Where to start, not the next task. Both passed the other times. Not touched (the housekeeping desks are out of scope).
- **todoNudgeDesk's four cases are red on 1 December only**: the spec picks the first of the month as "another day", which is today. Same on the baseline today. Not touched.
- **After the last merge** (v169.1.1) only todoStart3 and B6.2 were re-run; the full set ran on the merge before it.
- **The v52 to v58 suites, todoEdges, todoWs were not completed.** They lock pages since rebuilt; a run was stopped after 75 minutes, mostly red from things retired long before. They were not part of earlier rounds' gates. The Revise & Resubmit test was not touched.

## 3. Done today

Built. It is the app's own count (`clearedToday`, lib/todoCleared, which the Done tab and the phone already read): own tasks ticked, sends, nudges, closes and fills dated today in London. Dismissals are not counted.

## 4. Fit

Left column, nothing scrolling and nothing cut in any state.

| Window | Column | What shows | Free above the line |
|---|---|---|---|
| 1280×800 | 592 × 504 | "Then" dropped | 47px |
| 1512×982 | 798 × 686 | everything | 105px |
| 1920×1080 | 936 × 784 | everything | 203px |

At 1280 wide (five groups): everything at 1000 high; "Then" goes by 900; the line goes by 740; the headline, Start and the groups stay down to 660. The drop answers the column's own height, so it applies above 1459 on a short window too.

## 5. Locks and red proofs

| Lock | Red with |
|---|---|
| V1 bar: height, colour, place, type, no italic | a 50px cream bar; a date added; the stage line left on |
| V1 done today (unit) | one added to the count |
| V2 headline, six kinds and the older desk | another sentence on the nudge desk; the close desk's on an offer; 24px |
| V3 counts, Then, tint, words | one added; the wrong two rows; a tint; Housekeeping's line |
| V4 cap, ticks, discs, pill, count, label, no italic | 150 days; no spread; the newest pill; a wrong count; no label; a note added |
| V5 element, place, dots, fade, size, Enter, reverse, reduced motion | a key per state; the column's width not held; no still; Enter off; dots on Where to start |
| V6 paper, every kind | the gradient back; white |
| V7 fit, drop order | the line dropped first; nothing dropped |
| V8 slim bar | the 240ms timer back |
| V8 send desk | the colour tokens removed; the wrap removed |
| unit: second line, oldest | each condition removed |

The slim-bar lock first passed with its fix removed (it proved nothing). Slowing the CPU alone did not reproduce the fault here; a header whose move starts late does, and that is what the lock now does. It also runs at 6× slower.

Not shown red: V3's cells at 1280, the disc size at 1280 (K6 was red before it), the still never crossing the card, Where to start's one column for an own task.

**Re-pointed:** todoStart S3 to S6 (retired: v2's card, piles and gradient; "one filled button" kept), S10 (plain paper); todoArrival's arrival and load cases; J2 (plain paper); K6 (the capped line); todoLoadV1 B6.2; three unit cases. `lineAxis`, `lineLabels` and the date went with v2's line.

## 6. Dev

Deployed to dev from a clean checkout of this branch's tip (hash in the hand-over). Nothing went to main or prod.

## 7. Questions for Nick

1. The load outline still draws v2's card and tiles. Redraw it in v3's shape?
2. The groups' row has five cells where Gone quiet has tasks. Right, or fold it to four?
3. Two day counts for one task (164 on the list, 144 on the desk). Which is right?
4. todoHouse's intermittent "lands on Where to start after Save and next": look into it?
