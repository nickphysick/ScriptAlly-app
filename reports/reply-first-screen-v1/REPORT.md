# Reply first screen v1 — report (18 Dec 2026)

1. **False premises.**
   - REPO FACT 2: no "who replied" screen ever shows. A screencast of the door click shows the journey sliding in already on Reply. What appears is the Agent step itself, ticked and named, on the track, while the card slides away underneath.
   - BAKED 6's example words ("Mark your partial sent") are not the card's. The card's button reads "Mark partial sent" / "Mark full sent", and I followed the rule ("reads as the card's send button does").
   - A revise-and-resubmit request stores no ask date, so items 2–6 do not apply to it.
2. **The line.** Cut from the line dev served (`…-crv1-bef11-te1` @ 97d1613bd). It contains Card replies v1 (3f7ddd9ef) and Thread edit v1.
3. **What caused the flash.** The track drew the Agent step for a query the door had already named. It no longer does: four steps, Reply current. This holds only while the named query is the one in play, so "Record and start another" and Quick actions keep five steps.
4. **What changed: the open, unsent request on the desktop.**
   - The headline reads "{first}'s been in touch again." when a first name is saved.
   - The status line is replaced by the card's own settled request bubble (`RfsOpenAsk`: the card's view, thread and Bubble, read-only), with "That was {n} days ago, and you haven't sent it yet." beneath it.
5. **What changed: the options.**
   - The three sub-lines (task title; materials joined with "and"; days since asked).
   - The speech mark on a paper disc for the chase and note rows.
   - "Already sent it? Mark partial sent", which opens Mark sent and saves nothing.
   - Nothing else: what each reply saves, the later steps, the pass step, the phone.
6. **Checks.** `tests/e2e/replyFirstScreen.measure.ts` ran checks a–f at 1288 and 1680 on seeded queries (`seedRfs1.mjs`): 51 readings, 0 red. On the base build, 26 of 49 were red (`red-before-97d1613bd.txt`). The unit test `replyFirstScreen.test.ts` has 12 cases. tsc and the build are clean, and the specs for the touched folders pass (`src/lib/queryActions`, `src/components/queries/centre`).
7. **Not done.** Only the card's line and the card's button were measured. The ··· row and the To-do and Dashboard tasks reach the same `openResponse({ queryId })` path but were not opened in a check.
8. **Commit.** 3c0d5a171 is the one change commit. This report and the decisions entry follow in a docs-only commit.
9. **Dev.** https://scriptally-dev.web.app serves `index-Bi9wd-BJ.js`, built from `dev/line2-…-crv1-bef11-te1-rfs1` @ 3c0d5a171. It is hosting only, the hash was matched after deploying, and no rules changed.
10. **Worktrees.** `/Users/nickphysick/ScriptAlly-rfs1` and the scratch deploy checkout are removed at the end of the session.
