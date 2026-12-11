# Query card thread v1 — report (11 Dec 2026)

Branch `query-card-thread-v1`, cut from `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1` @ dd363ecda (the line dev served, `index-DjckWQGJ.js`, confirmed by curl and the remote branch before cutting). Nothing merged to main. No prod deploy.

## False premises (first)

1. **"Extend roles169's unit tests"**: roles169 had none. `src/lib/qcard169.test.ts` is new (9 tests).
2. **"STAGE_TRACKING's postmark entries, if nothing else reads them"**: `src/marketing/trackCard.ts` also read `STAGE_TRACKING.postmark` (`requested().mark`). Both readers were removed, and `STAGE_TRACKING` is gone.
3. **"slipVars goes with the slip"**: `slipVars` is also read by QcMaterials158 (the pending group's striped box) and QcNotes158 (`--sb`). It stays, minus `--pmc`.
4. **"Plumage colours v3.1"** (named in the brief as a source): it is not in the repo or the git log. B8 is applied as written.
5. No thread bubble drew "what they asked for" on a sent step before this. It appears only in forms (QcComposer1522, QcRespondStages, ResponseJourney). The pill is new, not a restyle.

The other premises held: every in-scope surface goes through `Bubble`; the stored activity carries the materials of a request and a send (`StepMaterial`); Queries.tsx, WsPreview and Responses' `openQueryPanel` all open QcCard152; qc164Bubble.test and controlsEntry.test pass unchanged.

## Census

**IN SCOPE** (all draw through QcCard152 → QcBubble152 `Bubble`, `.k169`):
- Query Centre slide-in card (Queries.tsx), including the practice card
- To-do desk's card (WsPreview `PreviewQueryCard`, `data-k169-desk`)
- The card opened from Responses (`openQueryPanel`)
- Landing HeroCard desk pile (`src/marketing`, a port with its own CSS)
- QcCard152's draft bubble goes through `Bubble` without q169 and is unchanged.

**OUT OF SCOPE** (old look kept, for Nick to rule on):
- Agent card History (QcThreadRead, AgentCard262): still the pre-169 thread
- Phone: StepEditSheet and the phone query sheets (`src/components/phone/**`, B15)
- QcCard154 / QcCard173 / JourneyQueryCard: no thread
- **Materials tab: the pending group's airmail-striped box (QcMaterials158).** It still uses the stripe via `slipVars`, the one airmail look left on the desktop card, though not in the thread.
- QcNotes158 quote tint; RspCollection's date postmark; letters v5 `Postmark`; contactPrinciples stamp

## Phases

| Phase | sha | What changed |
|---|---|---|
| 1 Roles | 56b7aced6 | `Role169` = now / nudge / past / offer / pass; `inFocus169`; `fullDay`; design ref committed (sha256 OK) |
| 2 Bubble | 3d5849bcb | Speech bubble from the seal (40/32px), stage tint and hairline, 13px glyph after the date in the corner, no disc, no outbound marker; white sends 16 16 5 16; chips via `chipIcon`; 1.2deg focus tilt, hinged on the outer edge; earlier steps flat and quieter; gap label on the path; pencil outside the bubble. Airmail, postmark, `postmark()`, `--pmc` deleted |
| 3 Match | a36677e8e | `src/lib/sendMatch.ts` (`materialsMatch`, `matchingSends`), 12 tests; "Matches what they asked for" pill; seeds `pdiff` and `fdiff` |
| 4 Landing | d484da01c | HeroCard / trackCard / trackCardStory / trackCard.css to thread v1; the story's focus moves to the newest message; pill on the matching send; `STAGE_TRACKING` deleted; landingTrackCard.test updated |
| 5 Measures + docs | (this commit) | qc169 T2/T3 and qc1691 B1/nudge rewritten; `qcThread1.measure.ts` (checks a–e); decisions in docs/decisions/query-centre.md |

### Red-before (the match rule, Phase 3)
Three mutants of `materialsMatch` / `matchingSends`, each run once against `sendMatch.test.ts`:
- A: ignore the sample's amount and unit → 1 failed
- B: accept a subset of kinds → 1 failed
- C: compare with the first request, not the most recent → survived at first; "most recent request wins" case added → 1 failed
The file was restored (cmp-verified) and passes 12/12.

## Readings

Run on the emulator (`npm run e2e:emu`, through the slot), at 1288 and 1680. Ledgers in `ledger/`, captures in `captures/`.

| Spec | Surface | Checks | Result |
|---|---|---|---|
| qcThread1 QC | Query Centre card, 9 seeded cases | a–e (d with seed proof: `psent`/`fsent` match, `pdiff`/`fdiff` differ) | 76/76 |
| qcThread1 DESK | To-do desk's card | a–e | 12/12 |
| qcThread1 RSP | card opened from Responses | a, b | 4/4 |
| qcThread1 LAND | landing desk pile (reduced motion) | a, b | 4/4 |
| qc169 T1, T2, T3, H1, C1, C2, D1, D2, E1b, M1 | Query Centre card | v169 locks, T1–T3 rewritten | green |
| qc1691 (all 8) | Query Centre card | v169.1 locks, B1 and the nudge-reply case rewritten | green |
| qc169 E1, E1c | doors / journeys | | **2 red, both pre-existing** (below) |

**The two reds are not this work's.** I ran E1 on the untouched served line (dd363ecda, a throwaway worktree, since removed) and got the same two failures with identical readings:
- E1 "the To-do desk's card: the newest is at its foot": card 923 vs its box 1022, foot 20. Same numbers before and after; the desk's sizing changed under To-do one screen v1.
- E1c "the review's preview card takes the new header": looks for `[data-qc154='card'][data-k169='preview']`. The journey's preview is now drawn by QcCard152 via JourneyQueryCard → `PreviewQueryCard`, so the selector is stale. The preview is there, in the thread v1 look (`reports/query-card-v169/captures/journey-send-review.png`).
E1c's other two checks (roles after Mark full sent and after Record a response) were rewritten to `now`/`past` and pass.

**Rewrites, not deletions:** T1's bound went from ≤24 to ≤28px, because the step in focus carries 7px extra margin (B9) and the ref has ~27px under it. T3 reads the glyph's own computed width, because a bounding rect includes the 1.2deg tilt (13px reads as 14). The QC d check asks for a pill on the newest send only when it matches, and never on a request. In `fsent`, the earlier partial send matched its request too and rightly shows its own pill.

**Also in scope, found while measuring:** the send journey's review preview (JourneyQueryCard → PreviewQueryCard → QcCard152) draws the thread v1 look with no extra work.

## Calls for Nick

- **B11 "offer and pass never tilt"**: the v169 offer card has its own −1.5deg set. I kept it, since B11 also says "keep their v169 designs exactly", and read "never tilt" as "never takes the focus tilt". T2 excludes the offer's own angle. If you meant the offer to sit flat, say so: that is a one-line change.
- The out-of-scope sites above still show the old look: agent card History, the phone sheets, and the Materials tab's striped pending box.

## Gates

Baseline before edits: tsc 0; build 0; Vitest 3 failed / 14,849 passed (marketingTokens versionsV15.css, dates Sept table, todoNudgeClosePhase6; all three pre-existing). After: tsc 0, build 0 (no errors or warnings in the grep); touched folders' specs: no new failures (the one marketing red is the baseline marketingTokens).

## Deploy

- Between cutting the branch and deploying, dev moved on: it served `index-D_5Sh9Qe.js`. I confirmed that came from `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1-tov11` @ ee80645c4 (Tasks overview v1.1) by building that tip and matching the hash.
- I merged `query-card-thread-v1` into it as **`dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1-tov11-qct1` @ 59a528d84**. The merge was clean. On the merged line, tsc was 0 and Vitest over queries, todo, marketing and the new libs had 1 red: the baseline marketingTokens.
- I pushed that line, built `build:dev` from a clean checkout of the pushed tip and deployed hosting only, `--project scriptally-dev`.
- **https://scriptally-dev.web.app** now serves **`index-DSCIkyx0.js`**, built from that branch.
- I ran checks a and b on the deployed landing at 1680 with reduced motion: 0 airmail, 0 postmarks, rotations `none ×4, −1.2deg` on the newest step.
- Nothing merged to main. No prod deploy of anything.

## Clean-up

The worktree `/Users/nickphysick/ScriptAlly-qct1`, the throwaway baseline worktree and the deploy checkout are all removed after this commit. The branch is pushed.
