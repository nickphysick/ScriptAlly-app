# Query card thread v1.1 — report (12 Dec 2026)

1. **False premises:**
   - **Fact 4 was wrong.** Your side no longer received `--dc`: v1's Phase 2 had dropped it. I put back v169's own expression, `softBand(status)` (Queried for a nudge), alongside `slipVars` for the stage edge.
   - **"Same day" was not reaching the thread.** `buildThread` dropped same-day rows by design (v53 D9). That was a STOP. Nick ruled "desktop card only": the opt-in `ThreadCtx.sameDay` is passed only by QcCard152, so History and the phone are unchanged.
2. **What changed, on the card** (Query Centre, practice, To-do desk, Responses):
   - **C1:** each bubble is a two-column grid, with the 18px glyph over the date in a right-hand column, centred and 8px clear. `.qc152-tsp` is gone from these bubbles.
   - **C2:** the rows between steps are 38px, with "Same day" between same-day steps.
   - **C3:** the step in focus has 10px above and 9px below.
   - **C4:** your newest bubble is `--dc` with an `--sx` hairline, white chips and a 75% white pill; your earlier bubbles stay white.
   - Unit test added for `sameDay`. Seed cases `same` and `sameask` added; a seed step can now carry an hour, so two steps on one day keep their real order.
3. **The landing card** takes the same four: a meta column, 38px "later" rows, 10/9 focus margins, and your messages carry `sent` (`lightBand` plus the stage edge) from the code's tokens. landingTrackCard.test has a new v1.1 case.
4. **Checks**, on the emulator at 1288 and 1680: qcThread1 passed 200/200. QC: 168, over 11 cases including the proven same-day seeds. DESK: 18, and its own card had a same-day pair. RSP: 8. LAND: 6. qc169 T1–T3 and all of qc1691 are green, after the two v1 facts this pass changes were rewritten (T1 room ≤30px; glyph 18px). tsc 0; build clean; touched folders' Vitest: 1964 pass, 1 fail (the baseline marketingTokens one).
5. **Not done, or not mine:**
   - Two steps where either is undated still get no row. Nick has not ruled on that case.
   - The landing has no dotted path, as in v1, so its rows are just words in a 38px line.
   - Your newest bubble's fill is the code's band, deeper than the ref's 30% mix: the code wins, per the brief.
   - The brief asked for one commit; the branch also carries the merge of `query-card-thread-v1`'s report tip, which the brief required first.
6. **Commit:** `0ff85d052` on `query-card-thread-v1-1`, pushed. Before it is the merge of the v1 report tip, f7424d8c8.
7. **Dev:** https://scriptally-dev.web.app serves `index-BntpNAdq.js`, built from a clean checkout of `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1-tos1-tov11-qct1-mov4-cb17-qct11` @ 0ff85d052. Before the deploy, dev served `…-cb17` (`index-CQUVWg2D.js`), which this line contains. Hosting only, `--project scriptally-dev`; nothing merged to main; no prod. On the deployed landing: no airmail or postmarks, and only the newest step tilted (−1.2deg).
8. **Worktree:** `/Users/nickphysick/ScriptAlly-qct11` is removed after the deploy.
