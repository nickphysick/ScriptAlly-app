# Comparable titles v46 — library cards, match score, covers (4 Dec 2026)

Branch `comps-v46` (pushed), cut from the dev line `ebc10e1e2` (`dev/line-…-dcu11-qrd1`, which contains `main`).
Design reference: `design-refs/comps-v46/comparable-titles-v46.html`, SHA256 `44b8e894…017ced`, verified and committed alone.
Dev: https://scriptally-dev.web.app/manuscripts/comps serves `index-CGzITZhg.js`, built from a clean checkout of
`99c56da28`. Prod: untouched.

## 1. False premises and things the brief did not say

1. **"No migration needed" was not quite true.** The comp fields needed none (the comps list is size-capped only), but the
   manuscript's `period`, `settingCountry` and `settingKind` did. `firestore.rules`' manuscript update allowlist is a
   `hasOnly()`, so an unlisted field is denied silently. Phase 1 adds the three fields to the allowlist and to validation
   (three rules tests). The dev Firestore rules are deployed; **prod needs the same rules change before this code reaches it.**
2. **"Do not seed the sample comps" against the Scout's one "Example" card.** The example is drawn from a constant
   (`SCOUT_EXAMPLE`, "Harbour Lights Out"). It is labelled "Example", it is never stored, and it cannot be added.
3. **A comp with no year.** The reference's comps always have a year, but the app's year is optional. Without a year,
   "last five years" cannot be checked, so the year is treated as a missing detail ("Needs its year"), like genre, age and fame.
   This rule is mine, not the brief's. **Your call.**
4. **The Group and Filter primitives don't fit.** The Contact list's `GroupMenu` is typed to that page's groupings, and
   `FilterPanel` is a rail card. Extending either would change pages this build may not touch, so the toolbar uses native
   selects, as v32's did.
5. **The reference's Scout toast says "won't email you",** but nothing in the code emails anyone. The app's existing
   wording stays: "We'll let you know when the Scout is ready." / "Okay, we won't let you know."
6. **"Only you see it" (covers).** `storage.rules` lets only the owner read the path. But `coverUrl` is a Storage download
   URL, as the app's attachments use, and a download URL works for anyone who holds it. It is stored only in the writer's
   own manuscript document. The copy is true for the app; it is not true of a leaked URL.
7. **Dev has no Storage rules release at all**, and `firebase.dev.json` has no `storage` block. I deployed no Storage rules,
   so **cover upload does not work on dev until that is decided.** Deploying them would also open attachment uploads on dev
   for the first time. The emulator run (L9) is where covers are proved.
8. **A pre-existing oddity, not fixed:** in `storage.rules` the `betaFeedback` match and the terminal deny sit outside
   `match /b/{bucket}/o`, so they may never match. Out of scope; noting it.
9. Baseline `tsc` needs `NODE_OPTIONS=--max-old-space-size=8192`. At the default heap it runs out of memory (exit 134).

## 2. Gates, baseline against final

| Gate | Baseline (before any edit) | Final |
|---|---|---|
| tsc (8 GB heap) | exit 0, 0 errors | exit 0, 0 errors |
| vite build | exit 0 | exit 0, no error or warning lines |
| Vitest (full) | 1 failed / 14361 passed / 3 skipped, 1034 files | 1 failed / 14381 passed / 3 skipped, 1036 files |
| `npm run test:rules` | not run at baseline | 592 passed / 12 skipped |

The one Vitest failure is the same in both runs: `src/lib/todoNudgeClosePhase6.test.ts`, "Analytics reads the derived
tasks…". It was there before this build.

## 3. Commits, per phase

| Commit | Phase |
|---|---|
| `c17497782` | Step 0 — the frozen reference |
| `0792a2eb6` | 1 — the matching details (types, `normalizeComp`, the manuscript's two fields, rules) |
| `645d4eaa4` | 2, 3, 4 and 6 — one commit, because the page wiring is one unit: header, banner, library, cards, match, groups, detail drawer, the add/edit details block, Scout, reminder, podium; comps32/ and the helpers only it used are deleted |
| `0a6248600` | 5 — covers |
| `99c56da28` | 7 — the seed and locks L3–L10, the decisions entry |

## 4. Locks, with red-before proofs

- **L1, L2 (unit, `src/lib/compMatch.test.ts`):**
  - L1: each seeded comp's x of y and outcome, plus the all-empty book.
  - L2: "also fits" genre, length at ±24% and ±26%, setting on country only and on kind only, exactly five years
    against six, films of 8.
  - Seen red while being written (the expectations for "miss wins over needs" were wrong at first). I did not apply a
    deliberate source mutation to them separately.
- **`compsLibrary46.test.ts`:** groups and headings, Recommended by share under Your order, show/find, Shares the most,
  the form's details-as-draft, and the cover constants.
- **Storage rules:** seven cover cases. The 100 KB cap (raised to 101 KB) and the overwrite case (without
  `resource == null`) were each seen red and then reverted. The overwrite case is how I found that the emulator lets
  `create` overwrite.
- **L3–L10 (`tests/e2e/comps46.measure.ts`):**
  - Run with `CP46_PROVE=1 npm run e2e:emu`, at 1366×900 and 1680×1000; L7 also reads 1100.
  - Result: 4 passed, 232 readings, no failures, and **every lock went red under its named mutation at both widths**
    (`comps46Mutate.mjs`; proofs in `readings.json`).
  - The first run found three faults in the checks themselves, not the page. I corrected them and reran:
    - L6: a call switched off is stored as no key, not `false`.
    - L8: the target was measured as the bare input and text box, not the label or the card that takes the click.
    - L9: the emulator answers a deleted object's old URL with 403, so the check now asks the emulator as owner, with
      a "present before" reading.
  - L9: a picture of 3 MB or more became a 21,340-byte JPEG, 240 px wide. It is shown on the card, and deleted (404)
    once the Undo had gone.
  - ⚠️ These ran against committed `src/` and the harness files still uncommitted; the harness was committed straight after.

## 5. What the page was before

v32 (17 Nov):
- the navy header with the current letter's comps in a right-hand block
- a striped band for an unrecorded letter
- "Your shelf" beside one open comp card
- the podium
- the Comp-pendium, closed by a Scout strip

Retired list: `tests/e2e/RETIRED-comps-v46.md`.

## 6. The five un-ruled decisions

1. **The Scout in the right-hand column**, sticky, "Coming soon" only; under the library below 1160px.
2. **The podium below the library**, with a cover and verdict on each card; ties share a place.
3. **Length is compared** for books (within 25%). It counts towards "Shares x of y" but is not a key check.
4. **The manuscript gains period and setting** (country and kind of place) in Edit details. This needed the rules change in §1.1.
5. **The wording** follows the reference, except the Scout toast (§1.5). I added "Needs its year" (§1.3) and
   "Not filled in for your book".

## 7. Deferrals

- Dev Storage rules (§1.7).
- Prod: the Firestore rules change, and a Storage rules release with the cover match. Both are Nick's.
- A cover replaced inside the 6.5 s Undo window, with the tab then closed, leaves an orphaned file (the delete is a
  timer in the page).
- The banner's illustration slot (300×156) is a placeholder panel; no art was supplied.
