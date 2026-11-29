# To-do journeys v1 — report

Branch `todo-journeys-v1`, from `b214a24d7` (the tip of the line dev served, `…-dbw12-tsv2-dwy11`, index-f6eW-ThX.js, which already holds To-do start v2). Dev only, desktop only. Nothing merged to main; nothing to prod.

**Deployed to dev (hosting only):** `dev/bew33-…-dwy11-dbw13-dhv1-tjv1` @ `e701b522d`. That is the line dev served (`…-dhv1` @ `7c7ac69c2`, index-CO2-3aQ1.js: Desktop Birds-eye v1.3 and Dashboard hover v1 over this branch's base) with this branch merged cleanly. Dev serves **index-CkR6FVFL.js** (`release:"e701b522d"`), matching the build. J1–J9 on the merged tree: 14 of 14.

## False premises (against the code)

1. **There is no path that sets a fresh reminder on a query without logging a nudge.** The only writers of `nudgeDate` are a send, a nudge, an agent-card reply-time move and Log a query. What the app has is the task's own hold: the Gone quiet desk's "Keep waiting" snoozes the task until a day (lib/taskDue names that source "hold — give it longer"). **"Give it longer" is built on that hold** (in weeks, 1–12, capped by the snooze ceiling). It is a task hold, not a reminder on the query. **Needs a ruling:** keep it on the hold, or leave the choice out.
2. **Only one housekeeping job is a batch.** "Say what you sent" is the one batch (`materials-batch`, WsBatch54). Reply times, what agents ask for and wishlists are **one task per agent**, each with its own desk, not batches. So "the batch card with one disc per item" has nothing to draw for them. The brief says to hold Phase 8 if Step 0 contradicts it: **Phase 8 is held back, not built.** Smaller conflicts: the batch's "same for others" is "Did the same go to anyone else?" (one press logs every ticked query), not the mock's "Same as {First}'s"; the one-at-a-time view and the table view are the page's choice (todoPrefs.batchView).
3. **The send and offer desks were doors, not questions.** On the desktop a send, an R&R and an offer opened Card journeys v1 over the page (arrival v1's "steps ahead"). The brief's "saves through the existing Mark sent path" is met by **the journey's own save, moved unchanged into `cardJourneySave.ts`**. CardJourneyHost now calls it too, and the desk calls it with the journey's own state (`SEND_SPEC`, `OFFER_SPEC`). The "steps ahead" branch and its helpers (`aheadSteps`, `asksLine`, `storedAsks`, their CSS) are deleted as replaced.
4. **The agent's bubbles already take their stage colour.** The preview is the real query card, whose agent bubbles are tinted by what the reply was (lib/qcThread152 `tintOf`). The mock's blush is a stand-in. Nothing changed.
5. **The rust the brief means is the app's `--sp-rust` (#7a3f31).** The mock draws #a4502f.
6. **Own tasks have a note** (`detail`), so the slip's note is built. They also have steps, a link to an agent or query, and the held "I've sent it" (Log a query v2.1). All are kept on the slip.

## Standing rules not met

- **One commit per phase.** Every phase changed `TodoWorkspace.tsx` (the list markup, the desk root, the footer, each desk's branch and save) and shares hunks with the others (imports, the save handlers, the footer). Splitting it would have meant five hand-built intermediate versions of the file, each gated, so the code is **one commit** (Phases 1–7) and the report one more.
- The brief's "run the housekeeping suites" ran `groupSweep` only: Phase 8 changed nothing there.

## What landed, by phase

Every lock is in `tests/e2e/todoJourneys.measure.ts` (J1–J9, `TJ_ONLY=J4`, …), run on the emulator harness. **Red first:** one mutation build removed every fix at once (scratchpad `mutate.py`: M1–M10). J1–J7 and J9 at 1280 went red, 11 tests, each on its own lock's assertions (listed below). J9 at 1512 and 1920 stayed green: the M10 mutation only touches the rule below 1400. **Green:** the final run, every lock passing (numbers in readings.json).

| Phase | What | Lock (red with the fix removed → green) |
|---|---|---|
| 1 · the list | Each group a tray in its pile colour, read from shared tokens `--tsv-*` (todoStart.css, values not copied); count in typewriter 22px, name semibold serif, chevron, no rule; folded = band alone, rounded. Figure = 26px chip, whole wording as `title`/`aria-label`. Where to start row a white card. | J1: band colours, 14px corners, chip height and name, a folded group shows no rows, rows = count (red: M1–M3) |
| 2 · one flow | Open row runs to the list's edge, 4px navy left edge; desk flush; list on #f4f0e8 with an inner shadow; questions column white with its shadow on the card column; stage thread (4px line under the navy bar, card ground tint → #f6f2ec; none for own and housekeeping); preview unmarked (the future label and hover caption gone); 300ms/10px ease-in from the list side; room for the turned card's shadow. | J2 at 1280, 1512, 1920: the edge, the join, paper, white sheet, its shadow, the stage line, the ground, unmarked, shadow clear on all four sides (red: M4) |
| 3 · shared parts | `WsDeskParts.tsx`: headline with the emphasis word (typewriter, rust); timeline in stage colours, hatched where waiting, StatusDot glyphs at 26px, rings for plain dates, future reminder at 55%; Today = typing-dots pill until answered; steps (finished fold with Change, except the I've-sent-it step and the last); quiet Snooze/Dismiss; "n steps to go"; WsCorner takes its words. Applied to the nudge desk (its shape, steps and copy unchanged). | J3 on the nudge desk (red: M5) |
| 4 · sending | WsSendDesk: "{First} is waiting for your *partial/full/revision*.", the Courier; Tick what went (tiles from what was asked, material icons, sample Change opens the app's SampleControl, "+ Something else went too" a 40-character line with a counter and two suggestions); When (Today/Yesterday/Another day, the nudge desk's calendar, none before the ask); the reply slider 1–26 with "I don't know", "Remind me then", "That's right"; Log it → the journey's own save → corner card. | J4 (full and revision): every step, the 40-character limit, Log it, corner card words, Undo brings the task back, nothing past the card and no sideways scroll (red: M6) |
| 5 · an offer | WsOfferDesk: the two large choices, When, "Let the other agents know?" only after a yes with others open; Log your answer. Yes → WsSigned full screen (navy wash from the button, illustration slot, stamp, focus trapped, Esc = Back to my list, reduced motion fades). No → corner card. | J5: the yes path, focus, Tab cycles inside, covers the page, navy on white, typewriter line, Undo (red: M7) |
| 6 · close or wait | WsCloseDesk: one decision, three choices; Close it (the flow's own close, no reply, today) / Give it longer (the hold, see premise 1) / {First} replied (Record a response as built). | J6: choices, no numbers, Closed on the line, Record the reply, the reminder at 55%, corner card, Undo (red: M8) |
| 7 · own task | WsOwnTask's desktop `slip`: one column, the slip at −1.4° straight on hover/focus, tick = Mark as done, the note, steps, the link, the date editor; done → strike, Done stamp, corner card "Ticked off". Footer: Snooze, Delete (the own task's "Move it" now reads Snooze). | J7 (red: M9) |
| 8 · housekeeping | **Held back** (premise 2). | — |
| 9 · fit | Page never scrolls; footer always on screen; below 1400 the card column is 380px (start v2's rule, unchanged); where a desk is taller the questions column scrolls inside it. | J9 at the three sizes (red at 1280: M10) |

Fixes found by the measurements on the way:
- the 1920 shadow was cut by 0.6px a side, so the side padding went from 28 to 32px;
- the slider row ran 74px past the card, and focusing "That's right" scrolled the column sideways, so the row now wraps and the column never scrolls sideways;
- the Signed screen sat outside the page's tokens, so its button was white on white, and it moved inside the page;
- `revealRow` read `offsetTop`, which counts from the now-positioned tray, so it now reads boxes;
- at 1280 six short titles wrapped, so a narrow list gives back ~30px.

## Each journey: save path, fields, Undo

- **Send (partial/full/revision):** `saveJourney` with `SEND_SPEC.write.plans`: `planRecord` partial_sent / full_sent / resubmitted with what went (`materials`) and the version; `writerExpectedDate` + `writerExpectedSetAt`, or the Unknown stamp; `nudgeDate` (cleared when no reminder). One batch under one snapshot (`commitMany`); **Undo = `restoreSnapshot`**.
- **Offer:** `OFFER_SPEC`: yes → `planSigned` (Signed step, recomputed; with the task, `offerRefQueryId` + `offerTold:false` on each other open query and the offer step's to-do flag); no → `planRecord` withdrawn, token `offer_declined`. Same snapshot Undo. The refused-mark probe is kept.
- **Close it:** `quietFlow` close → `saveClose` with `noreplyAnswers(today)`, in the drawer's snapshot; Undo restores it.
- **Give it longer:** `quietFlow` wait → `snoozeFor(days)`, the snooze writer and its own Undo.
- **Own task:** `core.ownDoneWrite`, as before; its Undo.
- **Nudge:** unchanged (`saveNudgeSent`).

## Rules size limit

On the emulator (the repo's rules), Mark sent with a reply date and a reminder saved on both harness queries driven (a full and a revision), and "I accepted" saved. **Not reproduced here.** Card journeys v1 recorded the refusal on dev's deployed rules for fuller queries. If it refuses on dev, the desk shows the app's own "Couldn’t save that. Nothing was changed." and keeps every answer (logJourney catches it; nothing worked round). `firestore.rules` untouched.

## Hawk words and tips

- **Courier:** found (lib/dashArt `courier`). Used on the send desks and the corner card.
- **Archivist:** found (`/images/archivist-head.png`, lib/dashArt `archivist`). Not used, because the housekeeping phase is held.
- **Tip wording per batch:** not written, because the phase is held. Of the "say what you sent" claim: the field is `materialsWanted`, which lib/packageMetrics reads among others. Not verified further.

## Went in as proposed (not individually ruled)

- **Words:** the headlines; every step title and summary line; "Tick what went"; the two suggestions (Author bio, Chapter outline).
- **Reply-time starting point:** the agent's saved weeks, else Card journeys v1's stage default (STAGE_RESPONSE_WINDOWS). The line says which.
- **Corner card words:**
  - "{Partial|Full|Revision} sent" with "{First}'s reply is expected by {d Mon}." or "There's no reply date yet."
  - "Answer logged" with "{First}'s query is closed. {n} queries are still with agents." Here {n} is the book's other open queries.
  - "Query closed" with "It's marked as no reply. {n} queries are still with agents." Here {n} is every open query.
  - "Reminder set" with "I'll remind you about {First} on {d Mon}."
  - "Ticked off" with "{n} of your own tasks left."
- **"Next: …":** the next task in the list's order (an own task by its title), or "Where to start".
- **List and figure:** the list wording and group for an offer and a close-or-wait task are unchanged ("Answer {First}'s offer", "{First}'s gone quiet"). The figure's second line is dropped for the chip.
- **The slip:** −1.4°.
- **Courier on the send desks.**
- **The own task's Snooze:** "Move it" renamed "Snooze", as the brief names it.

## Regressions found in older suites, and their state

The older locks were re-run (todoStart, todoNudgeDesk, todoArrival, Card journeys send/offer/close/doors, recordResponse21, groupSweep).

- **Re-pointed as superseded by this brief:**
  - the To-do door test (the desk asks in place now);
  - S8 (an own task raises the corner card);
  - S10's wash (the ground is the stage thread);
  - arrival's tucked figure (now the chip);
  - unit specs: the figure, the corner, the nudge timeline's animation, the steps-ahead spec, "Mark as done".
- **Fixed in code:** S2 and S7 (`revealRow`); arrival's title wrap at 1280.
- **Final run** (J1–J9 plus all of the above, one emulator run): 55 passed, 2 failed, 1 skipped. Neither failure is this branch's: both fail the same way on the untouched base (`b214a24d7`, run from a clean export):
  - `cardJourneysSend` · Mark sent from an R&R card: "no Revise & Resubmit card offers Mark sent". This is a Query Centre population finding.
  - `todoStart` S2: on Where to start's waiting line, an own task's disc (37 days) overlaps Devendra's nudge disc (31 days) and takes its click. The positions follow today's dates, so this is start v2's own collision showing up with today's data. Where to start is untouched here. **Follow-up:** keep discs on the waiting line from overlapping.
- J1–J9 on their own, final tree: 14 of 14 green. Full unit suite: 14,037 passed, 0 failed. The baseline had 14,038 passed and 1 failed: the `.sh` exec-bit check, which fails in a `git archive` export.

## Not done

- Phase 8 (premise 2), and its tips.
- The turned-down offer path was not driven on the page: J5 drives yes. The no path's corner card is code-locked only.
- Esc on the Signed screen was not driven (J5 uses Undo so the run restores). It is the page's escape stack, as the corner card's.
