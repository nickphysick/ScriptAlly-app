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

(filled at the end)

## 3. Baseline against final

| Gate | Baseline (ebc10e1e2) | Final |
| --- | --- | --- |
| tsc | 0 errors | (filled) |
| Build | clean | (filled) |
| Vitest | 1 failed (todoNudgeClosePhase6 › Analytics reads the derived tasks…), 14,361 passed, 3 skipped | (filled) |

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

(filled after the run)

## 6. Open decisions for Nick

(filled)

## 7. Deferrals

(filled)
