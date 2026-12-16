# Asked again v1.2 — "how much more", and no "More requested"

Branch `asked-again-v1-2` (pushed, not merged), cut from the dev line …-aa1d-clt2 @ c8a8321f0. Dev serves
`…-aa1d-clt2-aa12` @ 4a11b57c2, bundle **`index-DCskYjW-.js`** — https://scriptally-dev.web.app

## False premises (named before any fix)

1. **A step's sample had no start.** The brief's rules 1–3 save a range ("Pages 11 to 60"), but a step's
   `materials` sample carried only `unit` and `n`. That meant a new stored field, so I stopped at Step 0.
   **Ruled 16 Dec:** optional `from`/`fromUnit` on a step's sample, same shape as the query's v54 fields. No rules change.
2. **The manuscript's length is stored in words only** (`wordCount`), not pages or chapters, so "of 312 pages"
   could not be stated exactly. **Ruled:** pages say "about" (250 words a page), chapters have no total, and with
   no `wordCount` there is no total or line at all.
3. **v1 already worded a request for more inconsistently** ("Next 50 pages" on one surface, "First 3 chapters" on
   another). **Ruled:** it is now "The next 3 chapters", "The next 5,000 words", "Up to chapter 3" and "Pages 11 to 60".
4. Not fixed, noted: `sampleName` still writes a chapter range with a dash ("chapters 4–6"). Page ranges say "to".

## Step 0

- **a)** "More requested" had not landed on main. v1 had it on the dev line only.
- **b)** Every desktop door (the To-do desk, the Query Centre card, the top bar's Quick actions) reaches one journey,
  `QcRespondStages`, at its "asked" step. The older composer's "more" reply (`QcComposer1522`) runs only on the phone
  and on practice queries.
- **c)** Stopped: this needed a new stored field. Lifted by the ruling above.
- **d)** The only stored length is `wordCount`.
- **e)** Typed text saves as `{kind:"other", text}`, which the request keeps as its note (v1 rule 5).
- **f)** The resend path is `QcStepEdit1522`'s "I sent it again" on a send step (Today / Another day).

Baseline at c8a8321f0: tsc 0 (8 GB heap), build 0, vitest 4 failed (the known four) / 15,106 passed / 3 skipped.

## What each part changed

| Commit | What |
|---|---|
| cc7faf7b2 | Enrolled the ref pack design-refs/how-much-more-v1 |
| d612677bc | **Part 1.** No "More requested": `stageWords` is just `stageName(status[, words])`; 87 sites in 49 files go back to the stored stage; v1's id-only params are removed. Lock (red first): no rendered "More requested" in src |
| dc917d4f2 | **Part 3.** `src/lib/howMuchMore.ts`, one pure module. A step's sample keeps `from`/`fromUnit`; `askedMaterials`/`wentMaterials` stop dropping it; the v1 wording is fixed. Locks: rules table, generated threads, readback |
| b493c9fe3 | **Part 2.** `QcHowMuchMore` (one component, desktop only), built from the picker's number field and the app's own menu. "I sent it again" opens the card on that send's correction. On Partial sent: Full first, "asked for more" second |
| d695edea5 | **Part 4.** Thread step: "Pages 11 to 60", "Synopsis, again", "60 of about 368 pages in all". To-do row: "{Agent name} · Pages 11 to 60". Desk: "Once sent, {Agent} will have …", the sample starting on the asked range and saving its start. Census extended, red first |
| dc659a2da | Fix: `.hmm-res` was declared twice (caught by the full suite) |
| 4a11b57c2 | Seed and measurement for the five cases; the shots |

**Red proofs.** Part 3, each mutation restored afterwards:
- table: rule 2 removed, 1 red; pages converting at the end, 1 red; "about" dropped, 2 red; a unit conversion, 4 red;
- readback: the save dropping `from`, 4 red; v1's wording, 5 red;
- generated threads: the request misdated before the send, 199 of 199 red.

Part 4 census: ", again" dropped, red; the row ignoring the request, red; the desk ignoring `from`, red.

**Gates at the end.**
- tsc: 0.
- build: 0, with only the chunk-size note.
- Full vitest: the 4 known baseline reds plus one new one (the duplicate CSS rule). That rule is fixed in dc659a2da and its own spec is green (43/43). I did not rerun the full suite.
- `git diff --name-only HEAD`: empty.

## Part 3 rules not met as written

- **Rule 2's lock cannot tell a duplicate request.** A second same-kind request step saved alongside stays green, correctly: v1's rule 2 folds it into the open request (one request, one task). The generated-threads lock is proved red by a misdated request instead.
- **Rule 3 (reaching the end) is narrowed by the ruling.** It converts to a full request only in words. In pages, at or past the estimate, it stays a range: "That's about the whole manuscript. If {Agent} asked for all of it, choose the full manuscript option." Logging still works. Locked red first.
- **Rule 5 (totals) is replaced by the ruling.** Words are exact; pages are "about" with the line drawn; chapters have no total and no line; with no word count there is no total in any unit.

## Seen: five cases × 1288 and 1680 (emulator, harness account)

`reports/asked-again-v1-2/shots/` has 36 shots, one per case and width for each of: the journey, the card, the To-do list and (where a send task exists) the desk. `ledger.json` has 42 checks; **40 pass**.

| Case | Journey | Card | To-do |
|---|---|---|---|
| The next 50 pages | "{A} will have 60 of about 368 pages"; key "pages 1 to 10" / "pages 11 to 60" | "Pages 11 to 60", "60 of about 368 pages in all", Partial requested | "Send {A} more" · "{Name} · Pages 11 to 60"; desk "Once sent, {A} will have 60 of about 368 pages" |
| Up to page 8 | "{A} already has up to page 10. Pick a later page."; no Carry on | nothing logged | no send row |
| Up to page 400 | "That's about the whole manuscript." plus the advice; not converted; logged | "Pages 11 to 400", still a partial | "{Name} · Pages 11 to 400" |
| Synopsis only | "{A} already has your synopsis"; button "I sent it again" | opens on the send's correction ("I sent it again / It didn't arrive the first time"); no new step | no send row |
| Next 20 pages + Something else | "30 of about 368 pages", "Plus: a series outline" | "Pages 11 to 30", "a series outline" quoted | "{Name} · Pages 11 to 30" (see ruling 1) |

## For Nick to rule

1. **A typed "Something else" on the To-do row.** It is saved as the request's note (v1 rule 5). The card quotes it and the control says "Plus: a series outline", but the row's line and the desk's panel do not name it. These are the 2 failed checks. Should the row say "· Pages 11 to 30, a series outline"?
2. **"Up to" past what was sent in a different unit, and "The next" in a different unit:** saved with no line and never converted, as ruled. The panel says "Pages and chapters can't be added up. 'Up to' gives a single total." Is that wording right?
3. **Reply order on Partial sent:** now Full, "asked for more", Passed, then Revise. The ref draws only the first three. Should Revise move behind "Another kind of reply"?
4. The chapter-range dash in `sampleName` (premise 4).
