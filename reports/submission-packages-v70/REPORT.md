# Submission packages v70 — the New package journey (9 Dec 2026)

Branch `submission-packages-v70`. It was first cut from `dev/line2-vv15-pk69`, where it stopped at Step 0 (STEP0.md, still here). The run then resumed under Nick's rulings, and the branch took in `dev/line2-vv151-cv78` by merge. That was the line dev served then: Versions v15.1 and Comparable titles v78 over v69, `index-BGYv_FRQ.js`.

Nick's rulings of 9 Dec, applied over the brief:
1. The lock stays as it is. No F, no rules change, `LOCKED_PACKAGE_FIELDS` unchanged; N4 and T6 dropped.
2. Extras have no kind. Every extra is its own row and arrives ticked; any can be unticked. N2 and T5 dropped, and the one-per-kind lock with them.
3. No G.
4. "Add a new version" opens the existing Versions form.
5. 52041dafe is kept.
6. Three phases.

## 1. False premises
They are in STEP0.md:
- Desktop "Log a query" is QcLogStages, not LogJourney.
- Extras have no kind.
- The rules freeze the extras as well as the core.
- Only phone-logged queries record what they were based on.

**Desktop Log a query does not record what a query was based on, or what changed** (logStages.ts `planOf` hard-codes `basedOn: null`). Per ruling 3, that is for a separate brief.

## 2. Phases
| Phase | Commit | What |
|---|---|---|
| Step 0 | 52041dafe, c4b524a65 | the v69 smoke fix ("Nothing yet"); the Step 0 report |
| re-base | 6061685b0 | merged `dev/line2-vv151-cv78` into the branch |
| 1 | 222832554 | lib/packagesV70 (words, steps, stops, the extras rule, ADDS_IN_PLACE; newFields / makesActive moved from V681); usePk62Actions `createPackage` (replaces `createWith`) and `addNamed` |
| 2 | 972eef761 | Pk70Journey + pk70.css, every opener; Edit in the new frame; Pk26Drawer hands a new version back; v68.1's drawer, lib and tests deleted |
| 3 | this commit | pk70.measure, one fix it found, docs, this report |

**Measured** with `npm run e2e:emu -- tests/e2e/pk70.measure.ts`, at 1288 and 1512, on the emulator's built bundle. Result: 11 passed.
- **T1:**
  - Every opener opens the journey: heading, the list's card, the slim bar, How it works, day one.
  - Six steps; on open only "Name" is enabled.
  - The title reads "A new package." / "Let's put it together.".
  - Focus lands in the name.
  - Escape, ✕ and the scrim close it. Focus returns to the opener (`new`, `list-new`, `slim-new`, `hero-new`).
- **T2:**
  - The three stops show their words (role=alert). 0 packages were written.
  - On Letter with none picked, the footer shows "Skip for now" and no Continue.
  - On Synopsis, there is no Continue until a row is picked.
- **T3:**
  - The seed's extra arrives ticked. The synopsis is absent from step 5.
  - An extra made in place arrives ticked and marked New.
  - The summary lists the letter, sample, synopsis and both extras.
  - The record is exactly: letter, `bookVersionId`, synopsis, `extraIds: [seed, new]`, `otherMaterials`, icon "box", edition 1.
  - The new package opens on the Live tab:
    - Core materials: Comps-forward / Worldbuilding-first / One-page.
    - Supplementary materials: both extras.
  - The toast reads "{name} saved.".
- **T4:**
  - The add form's note reads "It's added to Query letters, ready for you to write.", and focus is in its field.
  - It makes a Query Letter doc with empty text, picks it (aria-pressed true) and tags it "New".
  - The letter appears on `/materials/letters`.
- **T7:**
  - `?new=1&version=bv-rr` pre-picks that version. The rows read "Version 1/2/3".
  - Edit reads "Edit package", with Name / Who is it for? / Icon (12 icons) / Save, and no steps.
  - Sideways overflow is 0 on the page, the scroller, the document and the drawer:
    - with the journey on Name;
    - with the journey on Sample;
    - with Edit open;
    - with nothing open.
- **The fixture is put back every run:** activePackageId and extras restored; 0 pk70 packages or letters left.

**The measure found two problems, both fixed:**
- **An extra could be left out of the summary.**
  - An extra made in place shows from the local snapshot before its write is confirmed. For that moment its row was unticked and untagged, and pressing Continue then left it out of the summary.
  - Fix: Continue is disabled while an add is in flight, and the measure waits for the tick.
- **T3's two widths shared state.** T3 at 1512 saw T3 at 1288's extra. The sweep now also runs before each test.

## 3. Locks
- **lib/packagesV70.test.ts**, 20 cases. Covers:
  - the words, the three stops and `canGo`;
  - extras starting ticked and toggling alone;
  - `newFields`: "None yet" leaves the synopsis empty, and the synopsis never travels as an extra;
  - `makesActive` with an unwritten letter;
  - `createPackage`: exactly one `db.addPackage` of `newFields`' payload, with nothing added;
  - `addNamed` never makes a version.

  3 planted breaks: 3 red.
- **packages/v70/pk70.test.ts**, 17 cases. Covers:
  - the frame, the footer and the stops;
  - ruling 2 in step 5 (no synopsis, no grouping);
  - "Add new" and the hand-back of a new version;
  - the save and the switch;
  - all six openers;
  - v681 gone;
  - Edit's fields and words unchanged.

  4 planted breaks: 4 red.
- **pk70.measure with `PK70_BREAK=all`:** 10 of 10 red, and the fixture was still put back.
- **Older locks:**
  - **Retired with what they tested:** `lib/packagesV681.test.ts`, `packages/v681/pk681.test.ts`, `tests/e2e/pk681.measure.ts`.
  - **pk66.test N8, re-pointed:** the journey and the Edit frame carry the page's hawk (brief A).
  - **pk65.measure, re-pointed:** it reads the drawer's title from `aria-label`, because `#k62-hdrT` is Edit's only now.
  - **Unchanged:** the lock-line locks (pk68 F, materialsPageSmoke, pk65 M5), because the lock is unchanged.

## 4. Gates, baseline against final
- **tsc:** 0, then 0.
- **Build:** 0, then 0. Nothing in the output but the chunk-size note.
- **Vitest:**
  - Baseline: 5 failed. Two were v69's smoke cases, fixed by 52041dafe. The other three failed before v69 and are outside packages: marketingTokens, dates, todoNudgeClosePhase6.
  - Final full run: 3 failed / 14803 passed / 3 skipped. The three are the ones that failed before v69.

## 5. "Add new", kind by kind
- **Query letter:** made in place with the name only, as an empty draft (`addMaterial`).
- **Synopsis:** made in place with the name only, by the same path.
- **Extra ("Add something else"):** made in place as `{ id, name }` on the manuscript, through `updateManuscriptQuiet`, so no "updated a manuscript" feed entry. An existing extra of the same name is reused.
- **Version:** opens the existing Versions form, because a version needs a "what changed".
  - The journey hides and keeps everything picked; when the form saves, it picks the new version and moves on.
  - As always, that form also makes the new version the one in use, and may ask whether packages using the old one should follow.

## 6. Not matched to the reference
- **New rows' second line.** The reference marks a new letter or synopsis row "Not written yet". That phrase is not in the brief's copy, so the row shows the app's own second line, which is empty for an empty draft.
- **Extras grouped by kind.** The reference groups extras by kind; ruling 2 removed that.

## 7. For Nick
- **N1. New no longer asks "Who is it for?" or for an icon.**
  - Built: they are set in Edit; a new package has an empty note and icon "box".
  - Question: keep it?
- **N3. "Add new" makes a name-only item in place.**
  - Built: letters, synopses and extras are made in place; versions open their form.
  - Question: keep it?
- **Unwritten letters.**
  - The brief says a package whose letter has no text cannot be set in use. That is now enforced on both paths:
    - the switch stays off and explains why;
    - the automatic rule that puts the first finished package in use also skips it.
  - v68.1 allowed both.
  - On the harness every seed letter has no text, so no new package there goes in use automatically any more.
  - Question: is that what you want?
- **Ruling 3's separate brief:** desktop Log a query storing `basedOnPackageId` / `sentChanges`.

## 8. Where it is
- Branch `submission-packages-v70`.
- **Deploy note.** When v70 was ready, dev served `index-Dhp575Ld.js`. Building `dev/line2-vv152-cv781` (Versions v15.2 and Comparable titles v78.1 over the line this branch merged) reproduced that hash exactly, so v70 was merged onto it as **`dev/line2-vv152-cv781-pk70`**. The merge was clean, with no file touched by both sides. On the merged line, tsc was 0 and 1035 packages/versions/manuscripts/smoke tests passed.
- Deployed by a clean checkout of the pushed tip, guarded on the served hash. **Dev serves `index-BREeFb4d.js`**, which loads with no console errors.
- main and prod are untouched; no rules were deployed.
