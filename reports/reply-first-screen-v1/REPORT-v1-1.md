# Reply first screen v1.1 — checks only (18 Dec 2026)

1. **False premise.** Of the three doors, only the card's ··· row opens Record a response for a query with an open, unsent request.
   - **The To-do desk task** for such a query is a send task. It offers "I've sent it", "Withdraw it", "Snooze" and "Log it". The desk has a reply door only on a gone-quiet task (`wsFlows` `quietFlow`).
   - **The Dashboard task** is the same send task, and its button sends. "Record a response" appears only on Expected back rows, which never hold a With you query (`lib/dashList` `ACT`, `lib/withYou`). The Dashboard shows only With you's first few tasks, and "See all" is the To-do list, where Rhea's task is the desk task above.
   - There is no failing door to fix. Adding a reply door to either would be a design change, which this tier rules out.
2. **Which doors passed.** The card's ··· row ("Rhea replied") passed everything at 1288:
   - 192 frames from the click, none holding the Agent step;
   - four steps with Reply current;
   - "Rhea's been in touch again.";
   - the request bubble;
   - "Already sent it? Mark partial sent".

   The desk and Dashboard readings record that neither has a reply door.
3. **Fix.** None, so no dev deploy. The cases are added to `tests/e2e/replyFirstScreen.measure.ts` (test "RFS1.1"): 10 readings, 0 red (`v1-1-readings.txt`). The seed (`rfs1-ask`, an open partial asked 20 days ago) was proved first.
4. **Dev.** Not redeployed. Dev still serves `index-Bi9wd-BJ.js` (3c0d5a171).
5. **Worktree.** `/Users/nickphysick/ScriptAlly-rfs11` is removed at the end of the session.
