# Synopses v1 — Step 0 (9 Dec 2026)

**Branch and base.** Worktree `synopses-v1`, cut from `dev/line2-vv152-cv781-pk70` (0b12197b0). That is the line dev serves (`index-BREeFb4d.js`), and it contains **Submission packages v70**.

**Checks.** The ref hash checks: `packages-synopses-v69.html: OK`. Baseline:
- tsc: 0.
- build: 0.
- Vitest: 3 failed / 14804 passed / 3 skipped. All three failed before v69: marketingTokens, dates, todoNudgeClosePhase6.

## 7 (first). False premises
- **"From version (optional)… as MaterialModal has them today".**
  - MaterialModal is dead code, and its From version field is `showVersionField = false`, permanently.
  - The data contract (src/types.ts, `ManuscriptVersion.bookVersionId`) says the field is "**Sample pages only**: a letter or a synopsis does not excerpt an ordering of the book, so the field is never offered on one", and `bookVersionOf()` enforces it.
  - Offering it on a synopsis would give a stored field a meaning the contract forbids. So the form has no From version, and the header line never says "From {version}".
  - No stop is needed: nothing new is stored, and the rest of the field list maps.
- **"The app's existing keep-it-as-a-file option".**
  - Synopses have no file storage. `fileAttached` is a mock flag, and the `"file"` content type is reserved and disabled.
  - The only existing option is `createPayload`'s `"ref"` mode, which stores a file NAME (`fileName`, `contentType: "ref"`). That is what "a synopsis kept as a file shows its file name" can read.
- **"Which synopsis went" is not fully stored.**
  - Desktop and phone log saves write `sentVersions` (letter id, synopsis id), and package sends resolve through the package slot. `lib/packagesV40.queriesWithPiece(queries, "syn", id, ctx)` is the shared reader (sentVersions first, else the credited package slot). **Not blocked.**
  - It is missing for:
    - CSV, smart and email imports (no `sentHow`);
    - a synopsis ticked with no saved synopsis (`materialsWanted` says Synopsis, no id);
    - partial/full rungs, which record materials by name;
    - Edit corrections, which record the newest live synopsis.
  - Those queries are not counted for any synopsis.
- **"current" synopsis.** No stored in-use synopsis exists. The page shows none.

## 2. Storage
- A synopsis is a `ManuscriptVersion` with `componentType: "Synopsis"`, one doc per synopsis in `users/{uid}/versions`.
- Text: `contentDraft` (+ `wordCount`). Notes: `notes`. A file name: `fileName` with `contentType: "ref"`.
- Several per manuscript are allowed.
- Retire: `archiveVersion` (status "Retired"). Bring back: `restoreVersion`. Wrappers: usePk26Model `putAwayMat` / `bringBack`, each with a toast and Undo.
- `updateVersion` refuses a text change once the synopsis has gone out with a query (`isVersionSent`); the name and notes may always change. This is the Y1 lock, already enforced by the store.

## 3. Writers and readers
- **Create:** usePk26Model `addMaterial`.
- **Edit:** `saveMaterial` ("fix" in place; "new" as a copy, named "{name} (2)").
- **Pk26Drawer MaterialForm:** Name, Summary, text.
- **Readers:**
  - packages (usePk62, Pk68Open, Pk70Journey);
  - desktop Log a query (LogStagesHost / QcLogStages / logStages);
  - LogJourney, QuickLogV4, EditJourney (newest live);
  - Materials overview;
  - the phone (PackagesPhone, MatTabsV5, ManuscriptPhone).

## 4. Query records
See the false premises above. Queries are counted per synopsis by `queriesWithPiece`. Counts, verdict and segments come from `countsOf`, `verdictOf`, `resultGroupOf` and `mostAskedForMore`, the functions Package performance uses; they are generic over a query list.

## 5. Tabs and routes
- One table drives the tab strip and the sidebar: lib/workspaceNav `workspaceSections()`. The materials children are Overview, Manuscripts, Versions, Query letters, Comparable titles, Packages (six). A seventh goes between Query letters and Comparable titles.
- **Routes:**
  - App.tsx renders Query letters for any `/materials/*` path, so `/materials/synopses` needs its own condition.
  - Register the path in `WORKSPACE_PATHS` (routeTiers) and `shellForRoute`.
  - Plan gating: `MaterialsLock` (new key "synopses", mapped to the same feature as letters).
- **Tab strip:** `.ws-fttab` with padding 3px 20px 0 and font 17px; gaps 2px. Its fit at 1288 is measured in Phase 2.
- **Tests that assert the tab list:** tabStrip.test (13 entries; the locked list), workspaceNav.test.

## 6. Day one and How it works
- Query letters has an in-card DayOne ("How it works" heading, three steps) and no How it works page.
- Packages has Pk65Landing (day one and `?how=1`), with copy written for packages.
- A synopses version would need copy and pictures that do not exist. Per G, the populated page is built; day one uses the page's own empty states, and **How it works is left out**.

## STOP?
**No.** Nothing needs a new stored field or a rules change. A synopsis can be listed, opened, edited, copied, retired and brought back through existing paths. Nothing is blocked.
