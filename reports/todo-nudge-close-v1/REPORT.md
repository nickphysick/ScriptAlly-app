# To-do nudge or close v1, and Dismiss made honest — report

Branch `todo-nudge-close-v1`, cut from the line dev served on 2 Dec (`2dfac57d9`, …-tsv31-tsv32) once To-do Where to start v3.2 was on dev, as Nick ruled. Not merged. Dev deploy: see the end.

## False premises

1. **"Wait for v3.2, then branch"**: v3.2 reached dev as `2dfac57d9`. By deploy time dev had moved again, to Birds-eye v1.4.2 (`6d4191461`, `dev/line-tsv32-dbw142`). That line contains my base, so I merged into it.
2. **The bulk "what you sent" flag on the test account** (`materials_unrecorded_bulk__q_materials-unrecorded-all`) points at a query that does not exist. The Set aside list never showed it, because `flagSubject` skips a flag whose subject is missing. It is now converted to per-query records and resolved.
3. **"Reuse v3.2's `nodeStage()` ring; restyle it only if nothing else shares the node."** Every computed date on every desk's timeline shares that node ("weeks up", "Reply expected", "Answer by", "Back on your list"). So it **stays the hollow ring**; only its colour follows the policy (rust for "no reply means no").
4. **"`setAsideItems` has an activities bug."** Confirmed: the Done tab called it without activities, so a dismissed task that had come back on its own was still listed as set aside. Fixed.
5. **How many test-account tasks change kind** under the query-stage ruling: the harness has 4 queries at partial, full or revision stage where no reply means no (cor-pair, seed-pkgq-10, seed-pkgq-4, seed-query-10). All 4 still ask to **close** under the new rule, through the other routes: the 90-day-plus ceiling or an ignored nudge. **0 tasks change kind** on the test account. The seeded fixture shows the rule both ways (below).

## Where the policy lives

- `lib/taskPrecedence.ts`
  - `nrmnSaved(q, agent)` returns `true`, `false` or `null`: the query's `nrmnOverride` first, then the agent's raw `noResponseMeansNo`.
  - `nrmnFor` is `nrmnSaved === true`.
  - `policyCloses(status, nrmn)` is `nrmn && status === Queried`.
- `lib/replyPolicyLine.ts` `policyLine(saved, status)` gives the words:
  - `true` → "No reply means no"
  - `false` → "They reply to every query" (query stage) or "They reply on pages they asked for" (partial, full or revision sent)
  - `null` → no line
- **Drawn** by `WsDeskParts` `DeskTimeline`, under the reply date's label (`TlPoint.policy`), on the nudge desk's due date and the close desk's "weeks up". Nowhere else on the desk: the close step's "{agency} says no reply means no" is gone.
- **Headlines** (`closeHead`):
  - "No reply from {first}, and *no reply means no*."
  - "{First}'s reply is *overdue*."
  - "No reply from {first} *yet*."
  
  The second line is "Close it, or give it longer." The nudge keeps "{First}'s reply is overdue." with "Send a nudge, then log it below."

## Every Dismiss and mute caller, before and after

| Caller | Before | After |
|---|---|---|
| To-do desk, nudge task | Dismiss pop → `skippedAt` | No Dismiss, no D key. "Or: Close it · Give it longer"; Snooze stays |
| To-do desk, gone quiet | Dismiss pop → `skippedAt` | No Dismiss, no D key. "Or: Nudge {first} instead"; Snooze stays |
| To-do desk, agent gap (fix) | Dismiss → one flag on the agent, hiding **every** gap | "I don't know" → that one gap settled (`todoPrefs.contacts.settled`); the card shows "Not known"; out of every count |
| To-do desk, "what you sent" (batch / one query) | Dismiss → one bulk flag, hiding every query **and later ones** | "I don't know" → that query's own `materials_unrecorded` flag, set aside |
| To-do desk, send / offer / own | as built | unchanged (send and rr keep their choices; offers can't be dismissed; own keeps Delete) |
| Phone To-do | "Dismissed. You'll find it under Done…" (no Done tab there) | "Set aside." with Undo |
| `db.logNudge` with no check-back date | `MUTED_UNTIL` | dated hold: the agent's reply time from the nudge, else 6 weeks |
| `db.dismissTask("permanent")` | `MUTED_UNTIL` | `"permanent"` removed from `DismissType` |
| Query Centre quick action "Stop nudging me" | `dismissTask(…, "permanent")` | opens the close view (Close it), beside the dial that gives it longer; `commitStopNudging` deleted |
| Tasks pop-up (Query Centre) suggestion tick | `dismissTask(…, "permanent")` | a nudge opens "give it longer", a close opens "close it"; other suggestions: a dot, no mute |
| Old Dashboard `TaskPanelCard`, sidebar widget, slide-in panel | `"permanent"` ×2 (unreachable: the widget was never called) | deleted |
| `TasksDropdown.tsx` | `"permanent"` (imported by nothing) | deleted |
| Unmounted `ToDoPage` mute / fork "never" ×2 | `MUTED_UNTIL` | set aside (`skippedAt`) |
| Unmounted `ToDoPage` `TaskDismissDialog` | dialog | deleted (file and both uses) |
| Legacy `dismissedTasks` migration | permanent → `MUTED_UNTIL` | permanent → set aside, dated when migrated |
| Existing `MUTED_UNTIL` flags | hidden for ever | set aside, dated the day they are read (`oldMuteKeys`, in the provider) |

## Commits

- `a684b5e8c` Phase 1: the refs in. 14 files enrolled in `design-refs/.refhashes.json`; all 15 hashes checked, zip `9d0d507e…`.
- `a69231e0e` Phase 2: the agent's policy on the timeline, at the reply date.
- `12a3709f5` Phase 3: the other way out.
- `846814d74` Phase 4: no more permanent mutes.
- `450542289` Phase 5: housekeeping's "I don't know", per gap; the Set aside list.
- `fc7170342` Phase 6: the phone's words, Analytics' figure, the dead dialog.
- `29806bbe7`: the measurement's fixes.
  - The rust ring now paints; it lost to the node's inline colour.
  - The switch survives compact at 1280, where the "Or:" line had been hidden.
  - The policy line keeps its own line in compact.
- `bcfdacfd4` Phase 7: the gates' fixes and the side-by-side.
  - The batch footer is 12px narrower at 1512.
  - L6 re-pointed.
  - The policy line gets 10px more room.

## Gates, before and after

| | Baseline (`2dfac57d9`) | After (`bcfdacfd4`) |
|---|---|---|
| tsc | clean | clean |
| vite build | clean | clean |
| Vitest | 1013 files / 14,177 tests passed, 0 failed | 1019 files / 14,221 tests passed, 0 failed |
| e2e: todoStart3, 31, 32; todoJourneys, 11, 12, 121, 122; todoHouse; todoNudgeDesk; analyticsV26; qc172 | 115 passed, **19 failed**, 3 skipped | 121 passed, **13 failed**, 3 skipped; the two new reds (H7, L6) were then fixed and re-run green (todoHouse, todoJourneys12, todoNudgeClose: 20 passed) |
| e2e: todoNudgeClose (new) | — | 4 passed (N1–N5) |

The 13 remaining reds were all red on the baseline:

- qc172 L2–L5
- todoJourneys J4 (send), J5
- todoNudgeDesk 1280, 1366, 1512, 1920
- todoStart3 V7
- todoJourneys12 L3 (green on the last re-run)

**Now green that were red on the baseline:**

- J4 (revision), J7, J9
- K3, K7
- L3
- M1
- P2

## Locks, each with its red proof (the fix removed, over a non-zero population)

- **`src/lib/nudgeCloseOneRule.test.ts` / `noNudgeWherePolicy.test.ts`** (re-pointed both ways; a query-stage case was added). Red with v2.1's every-stage rule back: 3 failed.
- **`closeNrmn.test.ts`, `taskPrecedence.test.ts`, `ebv21Fixture.test.ts` + `tests/e2e/ebv21Fixture.mjs`**: re-pointed to the ruling. Partial and full sent with no reply means no are now a nudge.
- **`src/lib/replyPolicyLine.test.ts`**: the tri-state read and the stage words.
- **`src/components/todo/ws/todoNudgeClose.test.tsx`** (Phases 2–3): the policy line, the ring's inline rust, the headlines, the "Or:" lines, no Dismiss, the switch and compact. Red with the line or headline removed: 6 failed. Red with Dismiss back in the footer: 1 failed.
- **`src/lib/tnc1Fixture.test.ts`**: the measurement's fixture dry-run through the real rule. Query stage with no reply means no → close; a full they asked for with no reply means no → nudge.
- **`src/lib/noPermanentMute.test.ts`** (Phase 4): a source scan for any write of the mute, plus the dated hold, `oldMuteKeys` and the set-aside listing. Red against the pre-phase writers: 4 failed, naming Queries, TasksPopover, db ×2 and logNudge.
- **`src/lib/todoHouseUnknown.test.ts`** (Phase 5): per-gap settling through every count, "Not known" on the card, per-query materials and the bulk conversion, the Set aside list and the activities fix. Red with the pre-phase engine, needs, gaps and core: 7 failed.
- **`src/lib/todoNudgeClosePhase6.test.ts`**: the phone's words, Analytics reading the derived tasks, the dialog gone. Red with the old files: 3 failed.
- **`tests/e2e/todoNudgeClose.measure.ts`**, on a seeded account of its own (`tests/e2e/tnc1Fixture.mjs`), run through the slot:
  - N1, every desk at 1512 × 982: headline, policy line, ring paint, the other way out, no Dismiss, and nothing cut off or scrolling.
  - N2, both switches in place: the timeline and card stay, and answers are dropped.
  - N3, 1920 × 1080: every desk and switch fits.
  - N4, 1280 × 800: the open step is inside the questions column, before and after each switch.
  - N5, the rule both ways on the page.
  
  Its first runs were red on real faults: the ring never turned rust, and the switch was hidden in compact. Both are fixed in `29806bbe7`.
- **Re-pointed, not deleted:**
  - `dismissTask.test.ts`: no permanent mute, and one lift undo left in Queries.
  - `taskFlags.test.ts`: the migration sets aside.
  - `paneCommit.test.ts`: ToDoPage's mute sets aside.
  - `respondDesk.test.tsx`: the slice's end anchor.
  - `todoFinishing.test.ts`: 3 un-bumps.
  - `agentCardRetire.test.ts`: the dead door is gone.
  - `todoJourneys.measure.ts` J6: the headline.
  - `todoJourneys12.measure.ts` L6: Snooze alone on the nudge and gone-quiet desks.

## Side by side

`reports/todo-nudge-close-v1/side-by-side.html` shows the ten ref screens beside the built page at 1512 × 982. The layout, headlines, "Or:" lines, policy line and switch match the ref. Where they differ:

- the close desk has **three** choices to the ref's two: it keeps "{First} replied" (question 1)
- the long "no reply means no" headline wraps to two lines in the desk's width
- the nudge's step text still says "the way you sent the query", where the ref says "your full" (no copy added)

## What was deleted

- `src/components/TasksDropdown.tsx`
- `src/components/todo/TaskDismissDialog.tsx` and its two uses in ToDoPage
- In the old `Dashboard.tsx`:
  - `TaskPanelCard`
  - `renderTasksSidebarWidget`
  - the slide-in tasks panel
- `Queries.tsx` `commitStopNudging`

**Held:** `SetAsidePanel.tsx` (question 2).

## What dev serves

The deploy steps and the hash checked are in the closing section below.

## Questions for Nick

1. **The close desk's third choice.** It keeps "{First} replied", which records a reply. The ref shows two (Close it, Give it longer). Keep it, or drop it to match the ref?
2. **`SetAsidePanel.tsx`.** It is imported only by the unmounted ToDoPage, but it is also the host of the tags pane, and `boardSettings.test.tsx` / `tasksTags.test.tsx` lock it as the tags door. Delete it with ToDoPage's tags door, or keep it?
3. **The list's row icons** still offer Dismiss on nudge and gone-quiet rows: the hover icon on the row, outside the desks. The list was out of scope. Should those go too?
4. **The nudge note.** A nudge logged with no check-back date still writes the timeline note "No follow-up reminder — you asked not to be reminded about this one", but the task now comes back after the dated hold. Reword it? (No copy was added.)
5. **Where to start shows the desk's headline word for word**, so the gone-quiet headline there changed with the desk's. Is that what you want, given "do not touch Where to start"?
6. **Analytics' "past nudge date"** now counts queries whose nudge is due even where "Nudge reminders" is switched off for every agent. Count them, or leave switched-off rules out?
7. **The Done tab's "cleared this week"** no longer counts dismissals, which moved to Set aside. So the header figure is lower where things were dismissed this week. Is that right?
