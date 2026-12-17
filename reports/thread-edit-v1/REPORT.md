# Thread edit v1 — report (17 Dec 2026)

Branch `thread-edit-v1` (cut from 3e21b04f1, the line dev served, which contains 3f7ddd9ef), pushed, NOT merged to main.
Design ref `design-refs/card-replies-v1/card-replies-v1.html` (sha256 e29f334c…adf9, checked).

## False premises (named first)

1. **"The To-do desk card" takes a pencil.** It does not. The desk's card (WsPreview `PreviewQueryCard`) is a scaled,
   inert picture. Pressing it opens the real card in the side drawer, and that drawer card is where the pencil lives.
   So checks a–e "on the To-do desk card" ran on that drawer card (`[data-qp='panel']`), opened from the desk.
2. **"The address, including `?q=`, does not change".** This holds on the Query Centre. On the To-do page the drawer
   card never carried `?q=` (the address is `/todo`). There, check e reads "the address is unchanged".
3. **Notes get a pencil (Phase 3).** Notes already had one, from Controls: entry v1. They could already be edited and
   deleted through `editActivity` / `deleteActivity`. Phase 3 is therefore the in-bubble edit for notes (from Phase 2's
   editor, through the same reply path) plus the note's editing look. The footer's "{first} chased on {date}" line was
   already derived from the stored chase (`qcCardView` `chasedMs`), so it follows a date change and a deletion with no
   new code. Check j proves both.
4. **"Saving a request's materials uses the same writer as the journey's 'Changed what they want'".** That writer
   changes a request in place only while the request is OPEN (request picture rule 2). On a request no longer open,
   such as the partial a full replaced, the journey cannot reach it either. There the pencil keeps the step's own save
   (`planStepEdit`), exactly as before.
5. **The line dev serves at deploy time.** It moved during this work. Dev served `…-crv1` (`index-B4Yj491T.js`) when the
   branch was cut. By deploy time another session (Queries: Birds-eye first v1.1) had deployed `…-crv1-bef11`
   (`index-DzuPdUrj.js`). The deploy guard stopped my first attempt, and Thread edit was merged onto `…-bef11`
   instead. That `DzuPdUrj` came from `…-bef11` is inferred: it is the only newer line, and its session's worktree sits
   at that tip.

None of the three red gates tripped:
- buildThread took a desktop-only option (`stampFrom`) that History and the phone sheet do not pass.
- Deleting a step has writers (`planFix`; `deleteActivity` for notes).
- Editing a note needs no rules change (`editActivity`).

No rules change was made.

## Step 0 — a to g

- **a · The editor on this line:** `QcStepEdit1522`, the v152.2/v168 inline form with CrossTick (cross and tick),
  DiscardAsk, CalendarField, MatChips and WeekSlider. Queries.tsx mounted it as `edit1522` → `card1522.editNode`, and
  the phone's `StepEditSheet` uses it too. Step editor v1 (the takeover tab) is not on this line.
- **b · Who calls buildThread:**
  - `QcCard152`: the Query Centre's card; the To-do desk picture and its drawer; the card opened from Responses.
  - `QcThreadRead` (the agent card's History).
  - `QuerySheet` (the phone).
  - `qcard169`.
  - The landing card has its own markup (HeroCard / trackCard).
- **c · Same day:** switched on by `ThreadCtx.sameDay`, which QcCard152 passed as `sameDay: k169`. It was locked by
  `qcThread152.test.ts` "thread v1.1 C2…". That test is rewritten to the new rule, not deleted.
- **d · The thread's measures before:**
  - seal 40px live, 32px settled;
  - bubbles at most 80% (yours) and 88% (the agent's);
  - rows 38px over a dotted path (`Behind169`);
  - the live step's margin 10/9px;
  - the thread's gap 4px.
- **e · Notes:** they can be edited and deleted already (QcStepEdit1522's `reply` prop → `editActivity` /
  `deleteActivity`). No rules change is needed.
- **f · The editing wash:** QcCard152 sets `data-lean="flat"` while `editingId` is set, and the one-open rule
  (`useHold168`) sets `data-qc168-open`. Both are kept.
- **g · The journey's "Changed what they want":** `planRecord(kind partial_req|full_req|rr_req)` →
  `planRequestWrite` "change" → `changedStepData`. The desktop sample picker is `SampleControl` with `noAmountYet`.

## Phases

| Phase | sha | What |
|---|---|---|
| 1 · thread tidy | a44b48ef9 | BAKED 1–6, desktop card and landing card |
| 1 fix | 0b4e1fa2a | the replaced fade moved onto the row's parts (superseded by e09dbf800) |
| 2 · edit in place | 36d13761e | BAKED 7–15; QcStepEditTe1; `planRequestEdit` |
| 3 · notes | 91b615df7 | BAKED 16: the note's editing look; notes ride Phase 2's editor |
| fixes from the measurement | e09dbf800 | the fade as `!important` (the entry animation held opacity); the edited bubble's top pinned (the spacer) |
| BAKED 8 completed | 0dc0d897f | the reply door above the footer steps back too |

What changed, in short:

- **Phase 1.**
  - One 18px gap between steps.
  - A "{n} days later" row only at 14 days or more (30px, centred); no "Same day", no dotted path
    (QcThread169.tsx deleted).
  - The seal's 40px column is kept on every agent step and note, but the seal is drawn on the agent's latest reply
    only.
  - Every bubble is one width (82% of the thread with the seal's column).
  - A partial a full replaced fades to 0.55, and returns on hover or focus.
  - The landing card: the same gap, widths and seal; its waits under 14 days stay in the markup (the story counts
    them) but are not drawn.
- **Phase 2.**
  - The pencil opens the thread's own `Bubble`, which QcCard152 clones into the editor as `bubbleOf`, through a new
    `edit` slot: settled, straight, full width.
  - Chips with a ×. "+ Add" lists the materials not on the step, then "A sample…" (SampleControl, empty, cannot be
    added without an amount; a sample chip reopens it) and "Something else…" (needs words).
  - The date is a button. Its panel has a slider between the neighbours and a typed date, both clamped. Neighbours on
    one day say so and show no slider.
  - "+ Add {first}'s words".
  - Cancel and Save changes; Escape cancels; the journey's hint shows in place of Save.
  - "Delete this step" (never on the query itself) asks in place.
  - The rest of the thread, the footer and the reply door dim and take no clicks.
- **The save.** An open request whose materials changed goes through `planRequestEdit` (lib/qc1522Write):
  `planStepEdit` for the date and words, then `planRecord`'s change path over that, as one plan with one Undo.
  Everything else is the step's own save, as before.

## Which editor was retired

`QcStepEdit1522` is retired **on the desktop card**. Queries.tsx now mounts `QcStepEditTe1`, and check e finds none of
the old editor's parts on the page. The phone's `StepEditSheet` keeps `QcStepEdit1522`, untouched (nothing below 768px
changed). Its file stays for the phone.

## Checks (tests/e2e/threadEdit.measure.ts, seeds tests/e2e/seedTe1.mjs)

At 1288 and 1680, on seeded states, each seed proved first. Every save was read back from the store after a reload.

- **On the branch:** 5 tests, 116 readings, 0 red (`readings.txt`, `ledger.json`, `shots/`).
- **On the merged dev line:** the same, 5 passed and 116 readings, run from the deploy checkout before deploying.
- **Re-run after 0dc0d897f:** check e with the door reading, all ok.

- a–e on the Query Centre's card (te1-hist, a long history; te1-open, an open request) and on the To-do drawer's
  card.
- a–c on the card opened from Responses and on the landing card.
- f–j saved once, at 1288:
  - f · the picker opens empty; no amount → no Add and no Save, and the hint "Say how much of the sample" shows;
    25 → "25 pages", stored as `n: 25`.
  - g · the pencil and the journey stored the same keys, materials and "Changed 17 Dec 2026." note; neither saved a
    second step. Also locked at the plan level in `src/lib/threadEditWrite.test.ts`.
  - h · the slider runs from the step before to the next step; a typed date outside them is clamped; the typed date
    was stored.
  - i · the ask is in place and no browser dialog opened; "Keep it" changed nothing; "Yes, delete it" removed the
    step, and the stage went back to Queried with the footer following.
  - j · the chase moved to 15 Dec and the footer said so; the chase was deleted and the line went ("No date set").
- **RED-BEFORE, a and e, on a base build of 3e21b04f1** (`red-before-3e21b04f1.txt`):
  - a: the agent's edges were 56/56/64 at 1288 and the notes' edge was 46.
  - e: the pencil opened the old editor (3 of its parts on the page) and no bubble in place.

Gates:
- tsc (8 GB heap): 0 errors.
- Build: clean.
- Vitest: 4 failed / 15183 passed. These are the baseline's 4 (dates, stageColours, todoNudgeClosePhase6,
  marketingTokens); the dates red names no file of this branch.

## Not done, or worth knowing

- **Changing a sent chip's book version (Pro) is not in the in-bubble editor.** It stays on the Materials tab's own
  rows (v168.1), which still edit a send's materials with their versions.
- **The pinned top (e09dbf800) is proved only where the spacer is not in play.** It was written for the case measured
  on one To-do drawer card: a two-step query whose edited bubble rose from 112px to 34px. The final runs opened a
  different drawer card (te1-chase), where the top held at 34px, so the pinned case itself was not re-measured after
  the fix.
- **`tests/e2e/qcThread1.measure.ts` was updated but not run.** Its 38px-row and dotted-path checks now read this
  rule (30px stamps of 14 days or more; no path).
- **Responses' own data rarely has two agent steps on one card.** Check a there measured te1-jour (a request and a
  chase note).
- The report commit is on the branch after the deployed merge, so the deployed bundle does not contain this file.
  That changes nothing served.

## Dev

https://scriptally-dev.web.app serves **`index-mr3Xjr1I.js`**, built from
`dev/line2-…-aa12-clt21-bef1-crv1-bef11-te1` @ **97d1613bd**: the served line `…-crv1-bef11` (21dd365f3, Birds-eye first
v1.1) with thread-edit-v1 merged in at 0ce7cad31.

- First deploy: db88f5f42 → `index-CGNeWkw0.js`, measured green on the merged tree first (5 tests, 116 readings).
- Second deploy, to carry 0dc0d897f (the reply door steps back): the CSS change, the spec and this report. The only
  conflict was the decisions file's current-state head, where both entries were kept, Thread edit first. The merged
  tree passed tsc before the build.
- Both deploys were hosting only, from a clean checkout of the pushed tip, with the served-hash stop in the command.
  The hash was matched after each.
- No rules change.

## Worktrees

- Removed: `/Users/nickphysick/ScriptAlly-cr1`; the scratch base worktree (`te1-base`, 3e21b04f1, for the red-before);
  the scratch deploy checkout (`te1-deploy`).
- `/Users/nickphysick/ScriptAlly-te1` is removed at the end of the session, once everything is pushed.
