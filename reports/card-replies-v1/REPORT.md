# Card replies v1 — report

Branch `card-replies-v1` (worktree `/Users/nickphysick/ScriptAlly-cr1`, **kept**: the next prompt, Thread edit v1, cuts from it), cut from the branch dev serves: `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1-tov11-qct1-mov4-cb17-qct11-psr1-mfx2-mmg1-msv32-tlc2-mbg1-tw2-mov5-tdl1-mtb1-qss1-mtb11-ttl1-sd-tw-ths1-ths11-aa1b-clt1-aa1c-aa1d-clt2-aa12-clt21` @ 21a0e38e6 (dev served `index-CI2AqALf.js`). Nothing to main or prod.

## False premises (first)

1. **BAKED 6, "Changed what they want adds a new request step", contradicts the request picture's rule 2** (a same-kind request while one is open changes it in place, flagged "Changed {date}"). Ruled by Nick, 16 Dec: keep rule 2. It saves through the existing change path; no new step.
2. **BAKED 9, "use the app's existing pass kinds", assumed one set. The app has several:** the stored triad `rejectionFeedbackType` form / standard / detailed (via `feedbackType` Form / No / Yes); RecordResponseModal "Yes — a note" / "No — standard pass" / "Form rejection"; EditQueryDrawer "Personalised rejection" / "Form rejection" / "No reason given"; the card's "Form rejection" / "Personal rejection"; Responses' "Form reply". Ruled by Nick, 16 Dec: store the triad, under the ref's words "A form reply" / "A personal reply" / "A reply with feedback".
3. **BAKED 7 assumed no ready-made amount. The sample already started at 50 pages** (`fresh()`). On the desktop it now starts empty; the phone keeps 50 (below 768px is out of scope).
4. **BAKED 5, "the earlier request stays, labelled 'Replaced by a later request'": no such label existed.** It is new, set by rule 3 only for a partial a full replaced.
5. **"Log it" is the phone's label.** On the desktop the journey's last button reads "Record reply", and a step that is not ready shows a hint in place of its Carry on button, so the save cannot be reached. Checks d and e measure that (no Carry on, the hint shown).
6. **The phone shares the journey** (RespondStagesHost with `phone`). Every change is gated to the desktop.
7. **Check b says "after 'Mark partial sent'".** The measurement uses a seeded partial-sent query (the state that button leaves) rather than driving the send journey.
8. **Check a's "the URL does not change":** the journey takes the side panel, so the card's `?q=` leaves the address; the path does not change and nothing navigates (the footer's own Record a response behaves the same). Measured as "nothing navigates"; see Measurement.
9. **Dev no longer served the branch this was cut from** by the time of the deploy (see Dev).
10. Tooling: `tsc` needs `NODE_OPTIONS=--max-old-space-size=8192`, because the default heap aborts with exit 134.

## Step 0

- **a — the footer.** `footer1522` (lib/qcFoot1522) drawn by QcCard152 through `Foot`. On an open partial it shows "Send {A} your partial" / "No date set" / "Mark partial sent".
- **b — the first screen.** `likelyKindsFor`: while a request was open it gave [change tile, Passed], with the rest behind "Another kind of reply".
- **c — Controls: entry v1 is on this line** (4ab6ea7cf, 450653f04): nested `Agent reply` / feed `Agent Reply`, kinds chaser / holding / note, writer `recordAgentReply`, builder `buildAgentReplyWrites`. ✅
- **d — Asked again v1.2 is on this line** (b493c9fe3, d695edea5). ✅
- **e — a pass.** Status Rejected via `planResponse`, with the kinds listed in false premise 2. The Close journey's reasons are noreply / withdraw / gone; its "passed" hands over to Record a response. The step already had `openToMore`.
- **f — the sample control.** `SampleControl` with `TypedWhole`; the unit minimum is 1 page, 1 chapter or 500 words.
- **g — the rules.** Only one key is needed, the nested allowlist's `passPoints`. The kind and the words use existing fields, and the query update rule is untouched.
- **Red gates:** none tripped. Every door that records a response calls `openResponse` → RespondStagesPanel → QcRespondStages: the Dashboard (Dash58 header and rows), the To-do desk (`useWsCore` openReply), Quick actions (App.tsx), the palette, the agent cards and the card itself. wsFlows' own pass tile is phone-only.
- **Baseline:** tsc 0 errors · build exit 0 · Vitest 4 failed / 15139 passed / 3 skipped. The four reds are todoNudgeClosePhase6, marketingTokens, stageColours (Plumage Phase 4) and dates (Sept).

## Phases

| Phase | Commit | What |
|---|---|---|
| ref | 5e6a9768a | The pack enrolled; sha256 e29f334c… verified, along with every screen in SHA256SUMS |
| 1 the door | 538cbe168 | "Heard from {first} since? Log their reply" above the footer (desktop, `materials`, not practice), opening the journey in place; the ··· row "{First} replied" in every state but closed |
| 2 replies by state | 5ef967425 | `openRequestKinds` / `openKindWords` (BAKED 3); "Chased you for it" and "Sent a note or a question" saved as the agent-reply entry (`planAgentReply`), with no stage or task change; white text boxes with a soft focus ring (BAKED 13) |
| 3 changed request + sample rule | c822a8b5f | The sample starts empty on the desktop; no Carry on until an amount is given or "Something else" is filled; `planOfResponse` refuses a sample with n < 1 on every route |
| 4 a pass asks how | ccd12056c | Step `how`: kind (required), feedback points (`passPoints`), words, next book (`openToMore`, never on a form reply); rules allow `passPoints` |
| 5 the card shows it | 3f7ddd9ef | The pass bubble (`passBubble`: kind · points above the words, the four-line clamp, the next-book line, still grey); "Replaced by a later request" (rule 3, partial → full only); the footer's "{First} chased on {date}" (`chasedMs`) when there is no send-by date |
| measurement | 5d3707d1e, 62c3b48b8, fb40c11f6 | `tests/e2e/seedCrv1.mjs`, `tests/e2e/cardReplies.measure.ts` (as run; and the base build) |
| docs | a6c5613bb | docs/decisions/query-centre.md, current state |

## Pass kinds used, and their source

The stored triad from `src/lib/recordResponse.ts` (`feedbackType` Yes / No / Form → `rejectionFeedbackType` detailed / standard / form), offered and drawn under the ref's words: A form reply · A personal reply · A reply with feedback. The seven points are the ref's. A pass stored before has no `passPoints` key and keeps its old line ("Personal rejection · open to more work"); nothing is back-filled.

## Rules

Changed. `passPoints` was added to `isValidActivityNested`'s `hasOnly` list, as a list of at most 12. The prod diff is at `reports/card-replies-v1/rules-prod.diff` and is **not deployed**. It does not apply to prod's rules as they stand (`release/live-1`): prod lacks Controls: entry v1's `replyKind` / `replyDate` too, so this hunk follows those.

## Measurement — checks a–g, on the rendered page

Emulator (`npm run e2e:emu`, through the test slot), `tests/e2e/cardReplies.measure.ts` with seed `tests/e2e/seedCrv1.mjs`. Six `crv1-` fixtures, each proved to be on the Query Centre before use: Dana Door (open partial, no send-by date), Sam Sample (open partial), Fen Full (open full), Pia Pass (partial sent), Pat Pass (partial sent, kept for the pass), Quinn Quiet (queried 120 days ago). Sizes 1288 × 800 and 1680 × 1000. The saves (d, e, f) run at the first size; both sizes read them back after a reload, so from the store.

**This branch: 59 of 59.** **The base build (21a0e38e6), same spec: 29 of 59** — the red-before.

| Check | This branch | Base (red-before) |
|---|---|---|
| a · the line "Heard from Dana since? Log their reply" on an open, unsent partial | ✓ both sizes | ✗ no line |
| a · its link opens the journey in place, at "What did Dana say?"; nothing navigates (same path) | ✓ | ✗ no journey |
| b · partial sent: no line; "Record a response" opens the same journey, its options as built (fr, pr, no, rr) | ✓ | ✓ (unchanged, as BAKED 4 asks) |
| c · open partial: full instead · changed · chased · a note · passed, in order; rarer behind "Another kind of reply" | ✓ | ✗ |
| c · open full: no "full instead" | ✓ | ✗ |
| the ··· menu row "Dana replied" | ✓ | ✗ (quiet only there) |
| d · a sample with no amount: the box is empty, no Carry on, hint "Say how much of the sample" | ✓ | ✗ (the journey never reached the step: the base has no "Changed what they want" tile while a request is open; its sample starts at 50 pages) |
| d · with 40 typed it carries on; the saved step reads 40, flagged "Changed" | ✓ | ✗ |
| e · Passed with no kind: no Carry on, hint "Say what kind of reply it was" | ✓ | ✗ (the base goes straight to "words": no How step) |
| e · with a kind (feedback), a point (Pacing), words and the tick: the bubble shows "A reply with feedback · Pacing", the words, "Would like to see your next book"; the bubble stays grey | ✓ both sizes, after a reload | ✗ |
| f · before the chase "Send Dana your partial" / "No date set"; after it the same lead and "Dana chased on 16 Dec"; "Send Dana your partial" still on the To-do list | ✓ | ✗ |
| g · the same pass step ("How did Quinn pass?", form / standard / detailed) from the To-do desk ("Quinn replied" → "Record the reply"), the Dashboard's Record a response, Quick actions, and the card's own door | ✓ all four, both sizes | ✗ (the base's pass goes to "words") |

**Reported, not asserted:** when the journey opens it takes the side panel from the card, so the card's `?q=crv1-door` leaves the address (the path stays `/queries`; nothing navigates). The footer's existing Record a response does the same (`?q=crv1-sent` → none at 1288). The brief's "the URL does not change" is met as "no navigation"; keeping `?q=` while the journey is open would be a change to the panel store, not made here.

Also: tsc 0 errors; build clean (no error or warning lines); rules tests 649 passed / 12 skipped; full Vitest 4 failed / 15166 passed / 3 skipped — the same four baseline reds, none new.

## Dev

- **Dev had moved on.** When this branch was cut dev served `index-CI2AqALf.js` (…-clt21 @ 21a0e38e6); at deploy time it served `index-CfilPS9k.js`, the newest dev line being `…-clt21-bef1` @ ec4fb1735 (Birds-eye first v1, pushed 22:29). The hash bakes in the build date, so the match is by timing, not by rebuild. This branch was merged into a new line from it, clean, and that line was gated (tsc 0, build clean, the Query Centre and lib specs: the three baseline reds only).
- **Served bundle built from:** `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1-tov11-qct1-mov4-cb17-qct11-psr1-mfx2-mmg1-msv32-tlc2-mbg1-tw2-mov5-tdl1-mtb1-qss1-mtb11-ttl1-sd-tw-ths1-ths11-aa1b-clt1-aa1c-aa1d-clt2-aa12-clt21-bef1-crv1` @ 3e21b04f1 (pushed), from a clean checkout of the pushed tip.
- **Dev rules** deployed (release `cloud.firestore` updateTime 2026-12-16T23:22:28Z, ruleset 033757d3…); `rulesProbe.mjs` afterwards: 93 accepted, every denial one the probe expects.
- **Dev hosting:** https://scriptally-dev.web.app serves `index-B4Yj491T.js`, the build's own; the deployed AppRoot chunk carries the new copy ("Log their reply", "would like to see your next book", "Replaced by a later request", "chased on", "Say how much of the sample").
- The worktree `/Users/nickphysick/ScriptAlly-cr1` is **kept** (the next prompt cuts from `card-replies-v1`). The red-before and deploy worktrees were disposable and are removed.

## What was not done

- **The phone** (below 768px) is unchanged by the brief: it keeps its pass (words decide form or not), its 50-page sample and its own first screen.
- **Keeping `?q=` while the journey is open** (see Measurement) — not changed.
- **"Log it":** the desktop journey's last button reads "Record reply"; an unready step hides its Carry on instead of disabling a "Log it". Measured that way.
- **The thread's layout and the step editor** were left for Thread edit v1, as the brief says; the pass bubble uses the Bubble's existing lines (`.oc-sub` above the words, `sub` below).
- **Prod rules** are written as a diff and not deployed; they need Controls: entry v1's fields on prod first.
- The merge commit on the dev line carries git's default message (no attribution line); the rule against `--amend` left it so.
