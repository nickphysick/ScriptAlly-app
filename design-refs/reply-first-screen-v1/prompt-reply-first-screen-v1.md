REPLY FIRST SCREEN v1 — LIGHT TIER

Tier: LIGHT. It is copy, icons and layout on one screen of the Record a response journey, plus which step the journey opens on. Nothing is stored differently and no rules change. Because the journey is shared by every door, the checks run from each door.

GLOBAL RULES
- New worktree and branch `reply-first-screen-v1`, cut from the line dev serves now. That line must contain Card replies v1 (3f7ddd9ef); if it does not, stop. Say in the report whether it also contains Thread edit v1.
- One commit, with `git commit --only -- <explicit paths>`. Never `git add -A`.
- Deploy to dev only, by merging onto whatever line dev serves at deploy time. Nothing to main or prod. No paid API or AI calls. UK spelling.
- Agents are never "he" or "she" in copy. Copy says only what the code does. Desktop copy never says "tap".
- Run tsc with the 8 GB heap. Do not run tsc, the build and the e2e suite at the same time.
- Name false premises at the top of the report before anything else. If a REPO FACT below is wrong, stop and say which.

DESIGN REF
design-refs/reply-first-screen-v1/reply-first-screen-v1.html
sha256 dbbec7a3fc306e8870be1a1f3de78bee5727d82a718d22fd5d5061e675d2d229
Verify the hash before reading. If the file is missing or the hash differs, stop. Port its structure. Read colours, type and spacing from the app's own tokens and the journey's existing parts, not from the ref's CSS. The hawk's head in the ref is a stand-in: keep the journey's own illustration.
Screens: design-refs/reply-first-screen-v1/screens/.

REPO FACTS (as last reported; stop if one is wrong)
1. Record a response is one journey for every desktop door, with a navy header, a five-step track (Agent, Reply, When, Details, Record) and the headline "You've heard back. / Let's record the details."
2. Opened from a query card's "Log their reply" line, the journey briefly shows something before settling on the Reply step with Agent ticked.
3. On the Reply step for a query with an open, unsent request, the line under the question reads "Partial requested since {date}, {n} days ago." and the options are those Card replies v1 built, each with an icon disc, a title, a sub-line and an arrow.
4. "Chased you for it" and "Sent a note or a question" carry the request glyph. The thread's notes have their own speech mark (ReplyMark).
5. The card's footer already opens a Mark sent journey for the open request.

WHAT TO BUILD
All of it applies when the journey is opened for a query whose agent is already known. Items 2 to 6 apply only when that query has an open, unsent request.

BAKED DECISIONS — do not reopen
1. The flash and the track. When the agent is already known at opening (the card's line, the card's ··· row, the card's "Record a response" button, a To-do or Dashboard task for one query), the journey opens directly on Reply. The Agent step is never rendered, not even for a frame, and the track shows four steps: Reply, When, Details, Record. When the agent is not known (Quick actions, or any door that asks "who replied?"), the journey and its five-step track stay exactly as they are.
2. The headline. For a query with an open, unsent request, the first line reads "{first name}'s been in touch again." With no first name saved, keep "You've heard back." The second line, "Let's record the details.", never changes. Every other state keeps "You've heard back."
3. Under the question, the status line is replaced by the open request itself, drawn with the thread's own settled request bubble (seal, title, material chips, glyph and date), read-only, with no pencil. Beneath it: "That was {n} days ago, and you haven't sent it yet." with the day count in the stronger weight. For today: "{first name} asked today, and you haven't sent it yet." For one day: "That was yesterday, and you haven't sent it yet." A sample chip shows its amount, as on the card.
4. Sub-lines say what the reply does to this query:
   - Full manuscript instead: Replaces "{the open task's own title}" on your list
   - Changed what they want: At the moment: {the open request's materials, joined with commas and "and"}. If the request has no materials stored, keep "You say what {first name} is asking for now".
   - Chased you for it: It's been {n} days since {first name} asked. For today or one day, keep "Sits on the card as a note".
   - Sent a note or a question, and Passed: unchanged.
5. "Chased you for it" and "Sent a note or a question" carry the notes' speech mark on a paper-coloured disc, not the request glyph.
6. A way out, on the same row as "Another kind of reply", at the right: "Already sent it?" followed by a link that reads as the card's send button does for this request ("Mark your partial sent", "Mark your full sent", or "Mark it sent"). It closes this journey and opens the existing Mark sent journey for the same query. Nothing is saved by the link itself.
7. The options, their order and what each one saves are as Card replies v1 built them. "Pick one to carry on" and Cancel stay.
8. No hatched backgrounds, no small uppercase labels, no italic note under the question.

DO NOT TOUCH
- Anything below 768px. The When, Details and Record steps. The pass step. What any reply saves.
- The journey when the agent is not known, and the journey for a query with no open request, beyond BAKED 1.
- The card, its footer and the thread. src/lib/stageColours.ts values. Manuscripts page files.
- The card's `?q=` dropping from the address when the journey opens: known, not part of this.
- Prod, main, rules, any other session's worktree.

CHECKS — run once, on the rendered page, at 1288 and 1680. Seed a query with an open, unsent partial request that has two materials and a date at least 14 days old. Prove the seed exists first.
a. Open from the card's line while recording frames from the click until the list is settled: no frame contains the Agent step or a "who replied" picker. The track has four steps and Reply is current.
b. Open from Quick actions: five steps, Agent first, as before.
c. The headline, the request bubble, the "days ago" line and the three changed sub-lines match BAKED 2 to 4 for the seed, with the seed's own names, materials and day count.
d. The chase and note rows carry the speech mark; the other rows are unchanged.
e. The way-out link opens Mark sent for the same query and nothing was saved before it opened.
f. A query waiting on the agent (no open request): the Reply step is as it was, apart from opening without the Agent step.
Then tsc and the build once, and only the specs for the folders touched.

REPORT — ten lines, in chat and at reports/reply-first-screen-v1/REPORT.md
False premises first. What caused the flash. What changed. Anything you could not do. The commit sha. The dev URL, the served bundle and the line it was built from. Worktree removed.
