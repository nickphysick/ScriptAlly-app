# Submission packages v70 — Step 0 (9 Dec 2026)

Worktree cut from `dev/line2-vv15-pk69` (0a04abb05; dev serves `index-C1qPcPb0.js`), which contains v69. The ref hash checks: `packages-synopses-v69.html: OK`.

**Baseline:**
- tsc 0, build 0.
- Vitest: 5 failed / 14786 passed / 3 skipped, in 1067 files.
  - Two of the five were v69's own: materialsPageSmoke expected "Nothing extra". They were fixed first (52041dafe).
  - The other three were there before v69 and are not packages code: `marketingTokens` (7 rules against 6), `dates` ("Sept" in 2 files), `todoNudgeClosePhase6`.

## 9 (first). False premises
- **"Log a query" with "the page's hawk" and the two-line typewriter title is LogJourney.tsx.** It is not. LogJourney is phone-only since Log a query v1.2. The desktop journey is QcLogStages in `LogStagesPanel` → `SidePanel className="qsp"`, with `FlowHead` and the app icon as its mark. Reusable as they are: `SidePanel`, `FlowHead`, `useDrawerFocus` and the `.laq` CSS. Versions' exported `Shell` and `useLeave` (versions/v7/V7Journeys.tsx) are reusable too. `Stepper` is exported but hard-wired to the log's stages.
- **"Extras grouped by kind" (B5).** There is no kind. `PackageExtra = { id, name, files? }` (src/types.ts:677). Extras are names on `Manuscript.extras`; `EXTRA_SUGGESTIONS` are just names. → **STOP** (see below).
- **"Only the core locks… enforce it wherever today's lock is enforced" (F).** The rules freeze the extras as well as the core. → **STOP** (see below).
- **"Whether a stored query keeps what it was based on" (7).** Only half true: the phone journey stores it, the desktop journey never does (see 7).

## 1. v68.1
On the line, not reverted: v68.2 was never run. `src/components/packages/v681/Pk681New.tsx`, opened by `Pk62Drawer` for `{ m: "new" }`.

## 2. The Log a query frame
- **Frame:** `SidePanel` (src/components/shell/SidePanel.tsx, generic). It portals to `document.body`, draws `SideScrim`, traps focus with `useDrawerFocus` and returns focus to the opener.
- **Header:** `FlowHead` (src/components/shared/FlowHead.tsx, generic). Props: `title`, `line`, `onClose`, `mark`. Its two-line title is `{l1}<span class="is-c br">{l2}</span>`, in Special Elite at 22.5px, white, with the second line blush (#e8b9a6).
- **Steps:** `.laq-trk` / `.laq-si` markup. Add agent, Respond and Card each re-implement it; `Stepper` itself only knows the log's six stages.
- **Question:** `h2.laq-qh` and `p.laq-qs`.
- **Rows:** `BigRow` / `.laq-big`.
- **Footer:** `.laq-cf` with `.laq-lnk`, `.laq-sp` and `.laq-btn`, built inline, not a component.
- **CSS:** qcLogStages.css, flowHead.css, sidePanel.css.

## 3. One write
`db.addPackage` (db.tsx:2140) carries everything, as v68.1's `createWith` / `newFields` already do:
- `queryLetterVersionId` (letter);
- `bookVersionId` (the sample's version; absent when unset, because the rules need size ≥ 1);
- `samplePagesVersionId` (`""`);
- `synopsisVersionId`;
- `extraIds` plus `otherMaterials` (the names). An extra must already exist on `Manuscript.extras`.

## 4. Creating each kind
- **Query letter:** a `versions` doc via `db.addVersion` (`componentType` QUERY_LETTER). A name alone is enough. The rules (`isValidVersion`) need `versionName` 1–256 and `fileAttached` as a bool.
- **Synopsis:** the same, with `componentType` SYNOPSIS, through `usePk26Model.addMaterial("syn", …)`. A name alone is enough.
- **Manuscript version:** an entry on `Manuscript.bookVersions[]` via `writeVersionChange` / `saveNewVersion`. **A name alone is not enough:** `changesProblem` refuses an empty changes list. Names are unique, ≤ 40 characters. It also moves `inUseBookVersionId`. → Under C, it opens the existing create form.
- **Extra:** an entry on `Manuscript.extras` (`{ id, name }`). A name alone is enough. Today the only path, `addExtra(p, name)`, needs an existing package. In the journey it would be `updateManuscript({ extras })` alone, which needs no new field.
- **What "live" means:**
  - letters and synopses: `status !== "Retired"`;
  - versions: `!archived`, Original included;
  - extras: all of them (no retired state).

## 5. Extras
- No kind field; stored on the manuscript; referenced by `extraIds`.
- Two with the same name cannot be made through `addExtra` (`extraNamed` reuses a case-insensitive match). `renameExtra` does not check for duplicates.
- **A synopsis is not an extra.** It is only `synopsisVersionId`.

## 6. Today's lock, field by field
- **UI:** `PkInfo.ro = sent || retired` hides every Change, ✕ and "+ Add" (Pk68Open).
- **Actions:** `changeContents` refuses via `isLocked` (`firstSentAt` or Retired). That covers `put`, `toggleExtra`, `addExtra` and `take`; `take("ver")` also checks `firstSentAt`.
- **db:** `updatePackage` refuses any of `LOCKED_PACKAGE_FIELDS` (`queryLetterVersionId`, `synopsisVersionId`, `samplePagesVersionId`, `bookVersionId`, `otherMaterials`, `extraIds`) once `firstSentAt` is set.
- **Rules:** firestore.rules, `match /packages/{packageId}`, `allow update`. Once `existing().keys().hasAny(['firstSentAt'])`, an update may not touch `['queryLetterVersionId','synopsisVersionId','samplePagesVersionId','firstSentAt','bookVersionId','otherMaterials','edition','editions','extraIds']`. The two exceptions are the one-time `extraIds` migration and the stamp lift. **`extraIds` and `otherMaterials` are therefore frozen by the rules.**

## 7. "Something different"
- **Phone (LogJourney):** stores `basedOnPackageId`, `basedOnPackageEdition` and `sentChanges` (logSave.ts:91) when there are changes.
- **Desktop (QcLogStages → `planOf`):** hard-codes `basedOn: null` (logStages.ts:403). A desktop query stores only `sentHow: "individual"`, `sentVersions`, `sentMaterials` and `materialsWanted`: neither the package it started from nor what changed.
- **So the data exists only for queries logged on the phone.** Phase 4 would see none of the desktop ones.

## 8. Locks and measures on today's New drawer and lock
- **Replaced by the journey:** `lib/packagesV681.test.ts`, `packages/v681/pk681.test.ts`, `tests/e2e/pk681.measure.ts` (T1–T6).
- **Lock — would stay, with only the words re-pointed:** pk68.test lock F (the lock-line hook), materialsPageSmoke (lock line), pk65.measure M5 (its position).
- **Lock — would change with F:** `src/lib/packageLock.test.ts` (`LOCKED_PACKAGE_FIELDS`, `updatePackage`, the rule text).
- **Stay:** `packagesJourney.measure.ts` and `stampWiring.measure.ts`, which test the stamp.

## STOP
Both of Step 0's stop conditions hold:
1. **F needs a Firestore rules change.** The brief says to stop and report the exact rule, and not to edit rules. `firestore.rules`, packages `allow update`, the branch `|| !incoming().diff(existing()).affectedKeys().hasAny(['queryLetterVersionId', 'synopsisVersionId', 'samplePagesVersionId', 'firstSentAt', 'bookVersionId', 'otherMaterials', 'edition', 'editions', 'extraIds'])`: `'otherMaterials'` and `'extraIds'` would have to leave that list. The same two would have to leave `LOCKED_PACKAGE_FIELDS` (lib/packageMetrics) and `isLocked` / `changeContents`. Prod rules are Nick's to deploy.
2. **B5 cannot be mapped to existing fields.** "Grouped by kind" (singles pre-ticked; one-per-kind replacement; "You have {n}. Choose the one this package sends.") needs a kind on each extra. There is none, and inferring one from a name would be the fabricated value CLAUDE.md forbids. It needs a stored `kind` on `PackageExtra` (a data-model change) or a ruling that each extra is its own kind.
