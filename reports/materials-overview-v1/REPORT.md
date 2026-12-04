# Materials overview v1 — report (4 Dec 2026)

Ref: `design-refs/materials-overview-v1.html` (SHA256 0f164ea2…690e71d, from materials-overview-v1-pack.zip, verified).
Branch `materials-overview-v1`, cut from the line dev served (`dev/line-…-dcu11-qrd1` @ ebc10e1e2, `index-B4dSP1nB.js`).

## 1. False premises

1. **Bare `/materials` on a computer went to the dashboard.** `desktopV5Redirect` sent it there (it is the Phone v5 Materials tab). Now a computer gets the overview; the phone is unchanged.
2. **The rail panel's labels and counts break two standing rules.** Rail menu v1 says "no headings", and Amendment 1 H5 says the only count in the nav is To-do. The brief asks for both. They are built as plain typography (`ShellChild.group`) and plain figures (`ShellChild.tally`), so To-do keeps the only attention badge. This needs Nick's call (§6).
3. **Material icons v1 has no version, comps or package kind.** The page uses the nav's own lucide icons for those three (⇆, BookCopy, Book).
4. **Some fields the ref shows do not exist:**
   - A version has no "description"; its first `changes` line is shown.
   - A synopsis has no length field; its name is shown ("One-page").
   - A comp has no added date; "most recently added" means the shelf's last two.
5. **No "latest query" selector existed.** It is derived: the counted query with the newest send, with its version, package, letter, synopsis and sample.
6. **Versions and Manuscripts are gated differently.** Versions has its own in-page lock; Manuscripts has none. The Overview takes the Materials mark ("letters"), so a Free writer clicking Materials on the rail still lands on Manuscripts, and opening `/materials` shows the page read-only.
7. **Letters, versions and comps have no "add" deep link.** The Add menu opens those pages; only Packages has `?new=1`.
8. **Two resolvers decide "the book in scope" when nothing is stored.**
   - The shell's tile uses `resolveScopedManuscript`: the newest created book.
   - The pages use `scopedManuscript`: the most recently moved book.
   - The overview and its tallies follow the pages. This split is pre-existing and was not changed.
9. **The ref's Day one shows "First draft · In use" on a brand-new book.** The app stores no version until the writer adds one, so a new book shows a "No versions yet" box.

## 2. Branches, commits and the dev bundle

- Branch `materials-overview-v1` (pushed), on top of ebc10e1e2:
  - f156596db — the design ref;
  - f916f57d8 — Phase 1, the selector;
  - 1ed13ddad — Phase 2, the page;
  - 847eeea1f — Phase 3, the skeleton and the long title;
  - 7012574c2 — Phase 4, the rail, tabs, sidebar and ⌘K;
  - plus this report commit.
- Dev line `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-mov1` (pushed). It is a fast-forward of the qrd1 line, which had not moved.
- Dev hosting was deployed from a clean detached checkout of 7012574c2.
  - It served `index-B4dSP1nB.js` before the deploy and serves **`index-DboQwlyR.js`** after, which matches the build.
  - The bundle carries scriptally-dev and no demo-scriptally.
  - It was a hosting-only deploy; rules and functions were not touched.
- Nothing is merged to main, and nothing went near prod.

## 3. Baseline against final

| Gate | Baseline (ebc10e1e2) | Final |
| --- | --- | --- |
| tsc | 0 errors | 0 errors |
| Build | clean | clean (no error or warning lines) |
| Vitest | 1 failed (todoNudgeClosePhase6 › Analytics reads the derived tasks…), 14,361 passed, 3 skipped | The same single baseline red. The touched specs: 55 files, 706 tests, all pass. |
| e2e (touched specs, emulator) | — | MOV-M ×6, MOV-SELF, MOV-N, SNV3-F1 ×3, SR5 and SR6.1 pass. |

Three sidebarRail reds predate this branch and fail for reasons this diff does not touch:
- **SR1.3:** the phone band title.
- **SR2.4:** the settings rail now reads You / Preferences / Emails.
- **SR2.5:** the counter reads 99 where the test expects 99+.

## 4. Recon answers 4a–4h

- **4a** Manuscript: `title`, `ageCategory`, `genre` (`mainGenre`), `wordCount`, `logline`.
- **4b** Versions: `readVersions` / `versionsModel` (bookVersions.ts, versionsV2.ts); in use = `inUseId` (the active package's version).
- **4c** Letters: `lettersFor`, `isLiveLetter`, `inUseLetter`, `letterFacts` (queryLetters.ts); a letter's comps are its `compIds`.
- **4d** Synopses: `ManuscriptVersion` with `componentType` Synopsis; the name is `versionName`.
- **4e** Extras: `Manuscript.extras`, ticked per package by `extraIds`.
- **4f** Sample: `Query.materialsWanted`, read through `sampleOfMaterials`, named by `sampleName`.
- **4g** Packages: `SubmissionPackage`; live = not Retired; the in-use package is `activePackageId`; credit comes from `sentRecordOf`.
- **4h** The latest query: derived (`dateSent`, the agent, the sent record).

**Not derivable** (shown as the app's nearest real fact, never invented):
- a version's description (its first `changes` line instead);
- a synopsis's length (its name instead);
- a comp's added date (shelf order instead);
- a version on a brand-new book (a "No versions yet" box instead).

## 5. Measurements and screenshots

`tests/e2e/materialsOverview.measure.ts` ran on the built emulator bundle with reduced motion, so the fade-up does not move the boxes.

| State | Size | Line ends within 1px of box centre (M1) | Sample line touches no package box (M2) | Nothing clipped (M3) | Targets at least 24×24 (M4) |
| --- | --- | --- | --- | --- | --- |
| Day one | 1512×982 | 22 ✓ | ✓ | ✓ | 12 ✓ |
| Day one | 1280×800 | 22 ✓ | ✓ | ✓ | 12 ✓ |
| Everyday | 1512×982 | 30 ✓ | ✓ | ✓ | 15 ✓ |
| Everyday | 1280×800 | 30 ✓ | ✓ | ✓ | 15 ✓ |
| Busy | 1512×982 | 30 ✓ | ✓ | ✓ | 15 ✓ |
| Busy | 1280×800 | 30 ✓ | ✓ | ✓ | 15 ✓ |

- **MOV-SELF:** the probe catches each planted break in the same run (a wire nudged 3px, a package widened across the Sample line, a box made to overflow, a button shrunk).
- **MOV-N:**
  - Tabs read Overview (current), Manuscripts, Versions, Query letters, Comparable titles, Packages.
  - The rail panel reads Overview · "Your book" · Manuscripts 8 · Versions 3 · "What you send" · Query letters 3 · Comparable titles 0 · Submission packages 3.
  - ⌘K "materials" lists "Materials overview" first.
- **Found and fixed while measuring:** an 18px gap above the Sample box. It is in the ref too; a bridge line now closes it.

Screenshots are in `shots/`, all real data from the emulator's harness account:
- 1512: `day-one-1512.png`, `everyday-1512.png`, `busy-1512.png`.
- `everyday-1280.png`, `everyday-900.png` (the stacked layout).
- 1280: `day-one-1280.png`, `busy-1280.png`.
- `long-title-1512.png`: "The Complete Autumn Submission Bundle…" wraps whole words.
- `rail-panel-1512.png`.

## 6. Open decisions for Nick

1. **The rail's headings and counts go against Rail menu v1 ("no headings") and H5 ("only To-do counts").** Keep them as plain labels and plain figures? *Recommend yes*: they carry no badge styling, so To-do's count still reads as the only call to attention.
2. **Day one with no version shows a "No versions yet" box, not the ref's "First draft · In use".** Keep the honest box? *Recommend yes*; we never invent a version.
3. **There are two resolvers for the book in scope when nothing is stored:** the tile takes the newest created book; the pages take the most recently moved one. Unify them on `scopedManuscript`? *Recommend yes, as a separate small pass*, since it changes the tile on other pages.
4. **"Hide this" is kept in localStorage, per device.** Is that fine for v1? *Recommend yes*; a Firestore field would break "no new fields".
5. **A Free writer sees the overview read-only (the READ_ONLY_LINE copy) under the Materials mark,** and the rail still lands Free on Manuscripts. Is that wording right? *Recommend keeping it*, as it is the existing lock copy.
6. **The ref's art slots have no art yet;** `ArtSlot` draws the dashed placeholder. Should the illustrations come with the next art pack? *Recommend yes.*
7. **The shellNavV3 F1 stand-in pill now folds to 38px like the real guide pill.** This is a test change, not an app change. Is that acceptable? *Recommend yes*: the old stand-in measured a pill the planner never sees.

## 7. Deferrals

- **Unify `resolveScopedManuscript` / `scopedManuscript`.** Owner: shell-nav session, after Nick's ruling on §6.3.
- **Illustrations for the art slots.** Owner: Nick (art), then a quick-lane swap.
- **"Add" deep links for letters, versions and comps (only Packages has `?new=1`).** Owner: the owners of those pages.
- **The three pre-existing sidebarRail reds (SR1.3, SR2.4, SR2.5).** Owner: whoever next touches sidebarRail; the specs, not the app, are out of date.
- **Merging to main.** Owner: Nick, with the rest of the dev line.
