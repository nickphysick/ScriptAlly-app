# To-do desks v1 — report

Branch `todo-desks-v1`, cut from the line dev served (`624b1ca4f`, nudge or close v1 over Where to start v3.2). Deployed to dev; not merged, and nothing went to main or prod.

## 1. False premises

1. **"The third step only appears when no reply time is saved, as now."** It doesn't: the send desk always asks "When might {First} reply?", starting at the agent's saved time when there is one. I left it as built (question 1).
2. **"If the real card already has a Next box, reuse it."** The real card does have a foot: `QcCard152`'s `Foot` (footer1522, with an icon, a lead line, a sub-line and a button). But it reads the saved query, and the To-do preview has always hidden it (`todoWs.css`).
   - It can't follow the writer's answers, which 1.5 asks for. So the Next foot stands in its place, drawn by the desk from its answers (`lib/todoDeskNext.ts`), inside the card's frame at its base.
   - The card's internals are untouched.
3. **The offer desk had a third step.** "Let the other agents know?" appears when other queries are still open, and the mock's Tom has none. I kept it, so an accepted offer with other queries open is three steps (question 2).
4. **Snooze and Dismiss.** The nudge, gone-quiet and offer desks had a Snooze, and the send and offer desks had a Dismiss. Per the baked decisions, Snooze is now only on send, own-task and housekeeping desks. The send desk's Dismiss (with its "I've already sent it" and "Something's wrong with this task" reasons) is replaced by Withdraw it.
5. **The harness account has "what they ask for" switched off** (`dq_materials`), so the asks desk never shows there. The measurement's own account switches it back on.
6. **`tdk-` was taken.** It is a retired pane's class prefix, locked out of `src/` (`taskPanePort.test`), so this work uses `tdx-`.

## 2. Step 0

- **0.1 Dev:** served `index-LNDJeAUB.js`, release `624b1ca4f`, built from `dev/line-tsv32-dbw142-tnc1` (the nudge-or-close v1 line).
- **0.2 Query card v169.1.1** (`query-card-v169-1-1`) is already in that line: navy Offer `#2a3a52`, the nib, "Congratulations!", and no Nudge on a no-reply-means-no gone-quiet card. Nothing was merged.
- **0.3 Other sessions:** none was building on the desk files. The claims listed point at worktrees that no longer exist, and the only recent desk commits were this session's.
- **0.5 Offer colour:** navy in `stageColours`. There is no duck egg, green or star in the desks.
- **0.6 Disk:** 45 GB free.
- **Pack:** all 20 hashes match, committed in `design-refs/todo-desks-v1` with all 19 files enrolled.

**0.4 The desks as they were:**

| Desk | Component | Timeline | Footer | Primary |
|---|---|---|---|---|
| Nudge | WsNudgeDesk (its own steps) | DeskTimeline card | Snooze | Log it, in the footer |
| Gone quiet | WsCloseDesk | DeskTimeline card | Snooze | Close the query / Set the reminder / Record the reply, in the footer |
| Send | WsSendDesk (WsJourneyDesks) | DeskTimeline card | Snooze, Dismiss | Log it, in the footer |
| Offer | WsOfferDesk | DeskTimeline card | Snooze, Dismiss (an offer can't be dismissed) | Log your answer, in the footer |
| Own task | WsOwnTask (the slip) | none | Snooze, Delete | Mark as done, in the footer |
| Asks | WsAsksDesk | none | Snooze, I don't know | Save and next |
| Batch | WsBatch54 / FillBody | none | Snooze, I don't know, Skip | Save |

## 3. What changed

**Phase 1 (`77733c1de`), in `todoDesks.css`, `WsDeskParts.tsx`, `WsPreview.tsx`, `TodoWorkspace.tsx` and `lib/todoDeskNext.ts`:**

- **1.1 The slim timeline:**
  - no card and no band (the title is kept for screen readers);
  - indented to the headline's text, with each label and date on one line;
  - the waited note above the hatch, in quiet ink;
  - the policy line under the reply date.
- **1.2 The footer:**
  - the ways out on the left as plain words with their icon (`DeskExits`);
  - "Ready to log" beside the one button;
  - the "Or:" line under the headline removed;
  - S works only where there is a Snooze.
- **1.3 One filled button:**
  - the open step has a navy inset edge and `#f8f9fc`;
  - its own button (I've sent it, That's right, It's done) is filled while open;
  - a picked tile is a navy outline on `#eef2f8`, never filled (it was solid navy).
- **1.4 Folding:** every finished step that can be changed folds to one line with Change. That includes the nudge's two steps (`unpick`) and the send's "Tick what went" and reply time.
- **1.5 The Next foot:** a disc in the stage colour, "Next" over the event, and the when on the right.

**Phase 2 (`8cac07144`):**

- **Nudge:** Close it, Give it longer.
- **Send:** Withdraw it, Snooze.
- **Gone quiet:** the tiles take the mock's words; "Nudge {First} instead" only where the policy isn't no reply means no.
- **Offer, navy:**
  - the bar's underline is `#a9b6c9`;
  - the line runs past Today to "Answer by", hatched in the navy tint;
  - three tiles: I accepted, I turned it down, Still deciding (the desk's own hold, the offer's snooze, back the day before the answer is due);
  - then "When did you answer?";
  - no footer exits, and the button reads Log it;
  - the success screen on accepting is kept.
- **Own task (`WsOwnDesk.tsx`):**
  - one column, with the task as the headline;
  - the line runs Added → You wanted it by → Today;
  - one step, "Is it done?";
  - footer Delete it, Snooze; the button is Tick it off;
  - the bar reads "Your task · Added {date}".
- **Housekeeping:** Snooze and "I don't know" as words with their icon.

**Phase 3 (`63d362497`):** rulings (section 5).

**Phase 4 (`50aaee5cf`):** the measurement, and the fixes it asked for:

- **Label collisions:** the middle points sit at 40. On opening, the nudge's points are placed at 0, 40 and 80 rather than by date. The label spread now measures again after the fonts load and when the line changes width.
- **Next foot size:** it was tiny inside the preview's zoom, so it's now sized for that.
- **Three-tile rows:** they close up in the narrower column.

## 4. Fit (`tests/e2e/todoDesks.measure.ts`, seeded account; `fit.json`)

**The desk** (the questions column's scrollHeight − clientHeight) is **0 at every desk and every step at both sizes**:

- nudge: open, sent, today
- send: open, sent, today, reply
- offer: open, accepted, today, others
- gone quiet ×2: open, close
- own: open, done
- asks and batch: open

No two timeline labels overlap anywhere, and the footer is inside the window throughout.

**The card's thread** (the body inside the preview, which is inert and can't be scrolled):

| | 1512 × 982 | 1280 × 800 |
|---|---|---|
| Query cards | 0 | 185–218px of the thread below the card's visible edge |
| Asks (the agent card) | 155px | 150px |

At 1280 the card is short, so its thread runs out of room below the visible edge (question 3).

**Keyboard:** on every desk with steps, the open step's controls come before the footer in Tab order (folded steps' Change links come before them, being above). Esc returns to Where to start.

**Screens:** opening and Ready to log at 1512 for every desk are in `reports/todo-desks-v1/shots/`.

## 5. Rulings

1. "{First} replied" — kept as worded.
2. SetAsidePanel — left as built.
3. The list's nudge and gone-quiet rows no longer draw the Dismiss icon.
4. A nudge with no check-back date now notes "Comes back on {date}" (the dated hold).
5. Where to start's headline — no change.
6. Analytics was counting queries whose nudge reminders are switched off. It now leaves them out (QueryAnalytics drops `nudge_overdue` when the rule is off).
7. "Cleared this week" — no change.

Locks: `src/lib/todoDesksRulings.test.ts`.

## 6. Branch, commits, dev

**Branch:** `todo-desks-v1`, pushed.

**Commits:**

| Commit | |
|---|---|
| `179e19ed2` | refs |
| `77733c1de` | Phase 1 |
| `8cac07144` | Phase 2 |
| `63d362497` | Phase 3 |
| `50aaee5cf` | Phase 4 |
| (this report) | |

**Dev:** serves `index-BPAmLzq_.js`, release `50aaee5cf`, deployed from a clean checkout of the pushed tip.

Nothing went to main or prod; no Firestore rules, API or eval code was touched.

**Gates:**
- **Typecheck:** clean.
- **To-do unit tests:** 82 files, 1,001 tests, 0 failed.
- **e2e:** only the new desk spec was run, through the slot, as the brief asked; the existing To-do e2e suites were not run.

**Locks:**
- **New:** `todoDeskNext.test.ts`, `todoDesks.test.tsx`, `todoDesksRulings.test.ts`.
- **Re-pointed:** todoNudgeClose (the footer), todoArrivalSteps (the send's footer), todoNudgeDesk (the step button's class), todoArrival and todoWorkspaceSmoke (Tick it off; "Your task").

## 7. Questions for Nick

1. **The send's reply-time step** shows even when the agent's reply time is saved (it starts there). Hide it when one is saved, as the brief described? *Recommendation:* yes, using the saved time and the reminder default, so a known agent is two steps.
2. **The offer's "Let the other agents know?"** stays when other queries are open, so an accepted offer is three steps. *Recommendation:* keep it. It writes the to-do that tells the others, and nothing else does.
3. **At 1280 the preview card's thread is cut off at the bottom by 185–218px**, as before this work (the card is short at that height). *Recommendation:* leave it. The preview is a picture, and the real card opens on a click.
4. **Your own task's desk no longer lets you edit the task's words, date or link.** The mock shows none of that. *Recommendation:* add a quiet "Change it" exit in the footer that opens the old slip, if you want editing on the desk.
5. **The list's rows still offer Snooze on nudge, gone-quiet and offer tasks**, though their desks no longer do. *Recommendation:* remove them too, to match.
