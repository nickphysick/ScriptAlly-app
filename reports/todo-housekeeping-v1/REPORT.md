# To-do housekeeping v1

Branch `todo-housekeeping-v1`, from `325520779`. Dev had not moved at deploy, so nothing was merged. 18 of 18 hashes match.

## 1. False premises
1. **"Nine fewer things under Housekeeping."** "Fill in what you sent" is ONE row however many queries it holds. The screen says "One fewer thing under Housekeeping."
2. **"From their guidelines, saved when you added {first}."** Nothing records when asks were saved, and Phase 4 itself saves them later. Built as written.
3. **The agent card has no "Send them".** Its section is called "What {first} asks for" and is absent while nothing is saved. "Send them" is drawn on the desk's card only, so the screen's "on the agent's card under 'Send them'" names a heading the full card does not have.
4. **The test account has the asks task switched off** (`mutedTaskRules: dq_materials`) and three agents with no asks, none of them all-closed. The locks switch it on and empty some agents' asks, and put both back.
5. **An agent's asks can hold more than the three tiles** (free text, Author bio, Full manuscript). They are listed, pre-filled into "something else", and compared.
6. **Saved to one, the batch used to change task mid-way** (its row is renamed at one query and goes at none; the desk also remounted on every save). The desk now holds the task it opened. The one-query row ("Fill in what you sent {first}") is the same desk.
7. **Saved asks do pre-fill a log** (`guidelineAsk`), when no package is chosen first. The brief's first wording is used.
8. **todoV54 and todoWs are red on the base** (L1 stops v54's serial run; todoWs both sizes). They cover the old batch; todoHouse replaces what they covered. Not repaired. v54's L8 ("Did the same go to anyone else?") has no desk any more: that second screen is gone, as the brief asks.

## 2. Step 0, as built before
The batch: navy band; bubble; "From … guidelines" strip; three large tiles with the sample editor always open; "1 of 2", then a second screen ticking others likely to have got the same, one press for all; a paperclip line under the card. The asks desk: the bubble and one button to the card. Asks: the agent's `materialsWanted`, read by `asksOf`. Asks tasks: one per agent with an empty `materialsWanted`, queried or not, open or closed. Shared parts used unchanged: DeskHead, DeskSteps, the footer, WsSuccess, the send desk's tile classes and SampleControl.

## 3. Fit (px)
| state | 1280×800: scrolls by / free above the tip link / step in view | 1512×982: scrolls by / free above the tip link / step in view | 1920×1080: scrolls by / free above the tip link / step in view |
|---|---|---|---|
| batch-1-prefilled | 0 / 50 / yes | 0 / 134 / yes | 0 / 270 / yes |
| batch-2-differs | 14 / 12 / yes | 0 / 82 / yes | 0 / 238 / yes |
| batch-3-sample-open | 200 / 12 / no | 116 / 12 / no | 0 / 32 / yes |
| batch-5-same-as | 23 / 12 / yes | 0 / 72 / yes | 0 / 209 / yes |
| batch-7-no-asks | 0 / 47 / yes | 0 / 164 / yes | 0 / 267 / yes |
| asks-8-open | 0 / 130 / yes | 0 / 250 / yes | 0 / 350 / yes |
| asks-9-ticked | 0 / 130 / yes | 0 / 250 / yes | 0 / 350 / yes |
| asks-10-same-as | 0 / 125 / yes | 0 / 265 / yes | 0 / 345 / yes |

`batch-3` is the sample editor open, which the brief leaves out of the gate. At 1280 the difference line and Same as make the column scroll by 14 and 23px; the open step stays wholly in view.
Room between the tip link and the footer is 16px wherever the column does not scroll.

## 4. Phase 5
Removes **0** tasks on the test account. Five of its agents have every query closed and all five have asks saved. H6 empties two of them: neither gets a task, and reopening one query brings its task back.

## 5. Locks (tests/e2e/todoHouse.measure.ts), each seen red
- H1: every query pre-filled from the first one's asks. H2: differences always empty; Save made to depend on the answer; the chip's and the line's CSS removed.
- H3: the success screen after every save; the hold removed; Same as saving the query's own asks (on its own). The Undo steps were not broken on their own.
- H4: open by default; not closed on the next query. H5: the wrong value written; no advance; the navy edge removed. H6: the closed rule removed.
- H7: the footer's fit removed; a tall block put in. Phase 1: todoNudgeDesk at 1280 red with the hold removed, green with it.
- Two red runs were thrown away: one restored its files over the next run's breaks, and half of another read a stale bundle. Both were run again alone.
- Not shown red: tip anchoring and Esc/outside closing, the site line, the head and asks words.

## 6. Gates
Baseline: tsc 0, build clean, Vitest 14129. After: tsc 0 (functions too), Vitest 14142 (13 new). The rendered baseline is v1.2.2's deploy-day runs: src, tests and functions are byte-identical to what they ran on.
After: todoHouse 9 of 9; v1.2.2 P1–P5, v1.2 L2–L7, Start, journeys, v1.1, arrival and todoNudgeDesk (red before) green. **v1.2.1 M2 was red once and green on the next run:** back on Where to start, the slim bar was left over the header. The fold re-reads it once, 240ms after going back; on a busy machine that is too early. Not touched.

## 7. Not covered
A batch of one on the page (unit-tested words only); the All at once table beyond typecheck (its code is unchanged, its desk no longer remounts as it logs); widths between the three; dismissing or snoozing mid-batch; the phone (it shares the renamed task and Phase 5, not the desks).
