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
7. **Dev has no Storage rules release at all.** (Correction: `firebase.dev.json` did have a `storage` block, pointing at `storage.rules`; see §8.) I deployed no Storage rules,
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

## 8. Follow-up, 4 Dec: dev Storage rules for covers only (commit `195fc1e0b`)

### Outcome: written and tested, NOT deployed. Storage is not set up on the dev project.

`firebase deploy --only storage --config firebase.dev.json --project scriptally-dev`, run from a clean detached checkout
of the pushed tip `195fc1e0b`, stopped before uploading anything:

```
i  storage: ensuring required API firebasestorage.googleapis.com is enabled...
Error: Firebase Storage has not been set up on project 'scriptally-dev'. Go to
https://console.firebase.google.com/project/scriptally-dev/storage and click 'Get Started' to set up Firebase Storage.
```

There is no default bucket on dev, so there is nothing to attach rules to. The Get Started step creates the bucket
(choosing a location, and for a `*.firebasestorage.app` bucket the Blaze plan). That is a console and account setting,
so it is Nick's step and I did not take it. **The dev check below therefore was not run.** Once the bucket exists, the
deploy command above is the whole of it, and the check can be run as written.

- Dev hosting: I deployed none. The Materials overview session is merging `comps-v46` at `195fc1e0b` with
  materials-overview-v1 into `dev/line-…-qrd1-cv46-mov1` and deploying hosting from that, because my earlier
  v46 hosting deploy had replaced its build. The page code in this commit (the `>=` cap and the `pagehide` delete)
  reaches dev through that line.
- Prod: untouched. No rules or hosting deploy to prod.

### What the commit does

- **`storage.dev.rules` (new, dev only).** `firebase.dev.json`'s existing `storage` block now points here, instead of at
  `storage.rules`. Deploying `storage.rules` to dev would have opened attachment uploads there too.
- **Attachments: explicitly denied.** Without this file, the change *would* have opened the attachments path on dev,
  because `storage.rules` carries attachment rules. So the dev file denies that path in so many words
  (`allow read, write: if false`) ahead of the default deny. Opening attachments on dev stays a separate decision.
- **`storage.rules` (the prod file).** One change: the covers size check is now `< 100 * 1024` (under 100 KB), where it
  was "at most". The attachments rules are untouched.
- **The client refuses the same:** `uploadCover` and `CompForm`'s picker now refuse `>= COVER_MAX_BYTES`. A unit test
  asserts both rules files carry `request.resource.size < 100 * 1024`, and that exactly 100 KB is refused before any
  upload.
- **Old cover deleted when the tab closes (the two-small-fixes brief).**
  - What I did: a replaced or removed cover that is still waiting on its Undo is now deleted at once on `pagehide`
    (and on unmount), with its timer cleared. Closing the tab no longer leaves it behind for that reason. A source
    test locks this.
  - Why not "as part of the save": the save's Undo must put the old cover back, so the old file has to exist until
    the Undo has gone. Deleting it during the save would mean keeping its bytes and re-uploading them on Undo. Reading
    those bytes back in the browser from Cloud Storage needs CORS configured on the bucket. That bucket-level change
    would touch prod too, and the brief said to leave a bigger change alone.
  - Best effort, not a guarantee: a browser can cut off the delete request as the tab closes. A failed delete is
    logged with its URL by `deleteCover`, so it never fails silently.

### The rules, as they would be deployed (`storage.dev.rules` at `195fc1e0b`, header comment trimmed)

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /users/{userId}/compCovers/{fileName} {
      allow read: if request.auth != null && request.auth.uid == userId;
      allow create: if request.auth != null && request.auth.uid == userId
        && resource == null
        && request.resource.size < 100 * 1024
        && request.resource.contentType == 'image/jpeg';
      allow delete: if request.auth != null && request.auth.uid == userId;
    }
    match /users/{userId}/manuscripts/{manuscriptId}/attachments/{fileName} {
      allow read, write: if false;
    }
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

How the rules meet the brief:
- **No update rule.** Every cover is a new file under a random name. `resource == null` is there because the emulator
  lets `create` overwrite a file that already exists.
- **Create and delete are separate rules.** On a delete `request.resource` is null, so a size check written on `write`
  would deny every delete.

### Rules-test results, in full

Command: `npm run test:rules`, through the emulator guard. Result: **10 files passed, 1 skipped; 624 tests passed,
12 skipped, 0 failed.** The skipped file and tests were already skipped before this change.

The Storage file, run again with the verbose reporter (Storage emulator only): **47 of 47 passed.**
- The first 15 below are the prod file's cases, already in the file. The two 100 KB cases changed to match "under 100 KB".
- The next 16 are the dev file's cases: 15 cases plus the covers-block equality test.
- The last 16 are the red-first proofs. Each case is re-run with its own fault loaded into the emulator and must fail.
  Each fault's text is asserted to appear exactly once in `storage.dev.rules`, and a test asserts every case has a fault.

- ✓ Storage rules — manuscript attachments > allows the owner to upload a valid file
- ✓ Storage rules — manuscript attachments > denies a file one byte over 25 MB
- ✓ Storage rules — manuscript attachments > denies a content type outside the allowlist
- ✓ Storage rules — manuscript attachments > denies writing into another user's path
- ✓ Storage rules — manuscript attachments > denies an unauthenticated upload
- ✓ Storage rules — manuscript attachments > denies reading another user's file
- ✓ Storage rules — manuscript attachments > allows the owner to delete their own file
- ✓ Storage rules — manuscript attachments > denies a path outside the attachments tree, even for the owner
- ✓ Storage rules — comp covers > allows the owner to upload a JPEG one byte under 100 KB
- ✓ Storage rules — comp covers > denies a cover of exactly 100 KB
- ✓ Storage rules — comp covers > denies anything but a JPEG
- ✓ Storage rules — comp covers > denies writing a cover into another user's folder
- ✓ Storage rules — comp covers > denies reading another user's cover
- ✓ Storage rules — comp covers > allows the owner to delete their cover ("Remove it")
- ✓ Storage rules — comp covers > denies overwriting a cover (every cover is a new file)
- ✓ Storage rules (dev) — comp covers only > the owner can upload a JPEG cover
- ✓ Storage rules (dev) — comp covers only > the owner can read their cover
- ✓ Storage rules (dev) — comp covers only > the owner can delete their cover
- ✓ Storage rules (dev) — comp covers only > another signed-in writer cannot read it
- ✓ Storage rules (dev) — comp covers only > another signed-in writer cannot write into the owner's covers
- ✓ Storage rules (dev) — comp covers only > another signed-in writer cannot delete it
- ✓ Storage rules (dev) — comp covers only > a signed-out request cannot read it
- ✓ Storage rules (dev) — comp covers only > a signed-out request cannot write one
- ✓ Storage rules (dev) — comp covers only > a non-JPEG (PNG) is refused
- ✓ Storage rules (dev) — comp covers only > a 150 KB file is refused
- ✓ Storage rules (dev) — comp covers only > exactly 100 KB is refused; one byte under is allowed
- ✓ Storage rules (dev) — comp covers only > an existing cover cannot be overwritten
- ✓ Storage rules (dev) — comp covers only > a write to the attachments path is refused, even for its owner
- ✓ Storage rules (dev) — comp covers only > the attachments path cannot be read, even by its owner
- ✓ Storage rules (dev) — comp covers only > any other path is refused
- ✓ Storage rules (dev) — comp covers only > the covers block is storage.rules' covers block, character for character
- ✓ Storage rules (dev) — red first: each case fails under its fault > every case has a fault
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: the owner can upload a JPEG cover
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: the owner can read their cover
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: the owner can delete their cover
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: another signed-in writer cannot read it
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: another signed-in writer cannot write into the owner's covers
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: another signed-in writer cannot delete it
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: a signed-out request cannot read it
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: a signed-out request cannot write one
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: a non-JPEG (PNG) is refused
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: a 150 KB file is refused
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: exactly 100 KB is refused; one byte under is allowed
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: an existing cover cannot be overwritten
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: a write to the attachments path is refused, even for its owner
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: the attachments path cannot be read, even by its owner
- ✓ Storage rules (dev) — red first: each case fails under its fault > RED: any other path is refused

Each RED test's fault:

| Case | Fault loaded |
|---|---|
| Owner can upload | the create rule's auth check becomes `if false` |
| Owner can read | the read rule set to `if false` |
| Owner can delete | the delete rule set to `if false` |
| Another writer cannot read | the read rule loses `request.auth.uid == userId` |
| Another writer cannot write | the create rule loses `request.auth.uid == userId` |
| Another writer cannot delete | the delete rule loses `request.auth.uid == userId` |
| Signed out cannot read | the read rule set to `if true` |
| Signed out cannot write | the create rule's auth checks become `if true` (type and size kept) |
| Non-JPEG refused | the type check becomes `image/.*` |
| 150 KB refused | the cap raised to 200 KB |
| Exactly 100 KB refused | `<` becomes `<=` |
| No overwrite | `resource == null` removed |
| Attachments write refused | the attachments deny becomes `if request.auth != null` |
| Attachments read refused | the attachments deny becomes `if request.auth != null` |
| Any other path refused | the default deny becomes `if true` |

Exact find/replace pairs: `FAULTS` in `tests/rules/storage.rules.test.ts`.

Other gates:
- tsc: clean.
- Vitest, 25 touched spec files (the comps specs, plus every spec that reads `firebase.dev.json`): 308 of 308 passed.
- `vite build`: exit 0, with no error or warning lines.

### Dev check: NOT RUN

The check was to upload a cover on dev, see it on the card, in the drawer head and on the podium, then "Remove it" and
confirm the stored file is gone. It needs the dev bucket, which does not exist. Nothing was uploaded. On the emulator,
L9 (`tests/e2e/comps46.measure.ts`) already proves upload, the cover on the card, and the stored file gone after
"Remove it".

### Prod checklist for Nick (nothing here has been done to prod)

- [ ] **Firestore rules:** deploy `firestore.rules` from this line (`npm run deploy:rules`). It adds the manuscript's
      `period`, `settingCountry` and `settingKind`, both to the update `hasOnly()` allowlist and to field validation.
      Without it, saving any of the three is denied silently.
- [ ] **Storage rules:** deploy `storage.rules` (via `firebase.json`, never `storage.dev.rules`). Its new
      `match /users/{userId}/compCovers/{fileName}` block lets only the owner read, create and delete. A create needs
      `resource == null`, `image/jpeg`, and a size `< 100 * 1024`. There is no update rule.
- [ ] **Attachments on prod:** unchanged by this work. `storage.rules`' attachments rules are as they were.
- [ ] **Order:** rules before the hosting that carries comps v46. Otherwise covers and the three manuscript fields
      fail on prod.
- [ ] **Covers have only been proved on the emulator** (L9 and the rules suite), never on a real bucket: dev has no
      Storage and, by Nick's ruling of 4 Dec, will not get it. So the first prod deploy of comps v46 needs the cover
      check run on prod straight after the Storage rules go out: upload a cover, see it on the card, in the drawer head
      and on the podium card, then "Remove it" and confirm the stored file is gone.
- [ ] Unrelated to this work, still noted: `storage.rules`' `betaFeedback` match and its terminal deny sit outside
      `match /b/{bucket}/o` (§1.8).

### Dev covers: off, by ruling (4 Dec)

Nick's ruling: leave dev covers off. Storage is not to be set up on the dev project and no Storage rules go to dev.
`storage.dev.rules` and its tests stay on the branch as they are.
