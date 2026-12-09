# Submission packages v70 — report: STOPPED at Step 0 (9 Dec 2026)

BRIEF-2 stopped at its recon gate. **No phase was built.** Nothing was deployed, and dev still serves v69 (`index-C1qPcPb0.js`). Per the run's instructions, BRIEF-3 was **not started**. Detail: STEP0.md beside this file.

## 1. False premises (first)
- **The journey to reuse.** "Log a query" with the hawk and two-line typewriter title is not LogJourney.tsx, which is phone-only. It is the desktop QcLogStages journey. Its reusable parts are `SidePanel`, `FlowHead`, `useDrawerFocus` and the `.laq` CSS; the stepper markup is re-implemented per journey.
- **"Extras grouped by kind" (B5).** Extras have no kind: `PackageExtra = { id, name, files? }`.
- **"Only the core locks; enforce it wherever today's lock is enforced" (F).** Today's lock, in the Firestore rules, freezes the supplementary materials as well as the core.
- **"Something different" (G).** It is stored only for queries logged on the phone. The desktop journey writes `basedOn: null`.

## Why it stopped
Both of Step 0's stop conditions hold.

1. **F needs a Firestore rules change**, which this brief does not authorise ("STOP and report the exact rule; do not edit rules").
   - **The rule:** `firestore.rules`, `match /packages/{packageId}`, `allow update`, the branch `|| !incoming().diff(existing()).affectedKeys().hasAny(['queryLetterVersionId', 'synopsisVersionId', 'samplePagesVersionId', 'firstSentAt', 'bookVersionId', 'otherMaterials', 'edition', 'editions', 'extraIds'])`.
   - For core-only locking, `'otherMaterials'` and `'extraIds'` must leave that list. The client mirrors it in `LOCKED_PACKAGE_FIELDS` (lib/packageMetrics, used by `db.updatePackage`) and in `isLocked` / `changeContents` (usePk26Model). Its comment ("A SENT PACKAGE'S CONTENTS ARE IMMUTABLE…") records the opposite decision, made in v40.
   - Dev rules would be Claude's to deploy; prod's would be Nick's.
2. **B5 cannot be mapped to existing fields.** "Grouped by kind" needs a stored kind on each extra:
   - a kind with one item arrives ticked;
   - a kind with several says "You have {n}. Choose the one this package sends.";
   - picking one replaces another of the same kind.

   There is none, and guessing one from a name would invent data. Either `PackageExtra` gains a `kind` (a data-model change, not named in this brief), or Nick rules that each extra is its own kind. In that case every extra arrives ticked, and the one-per-kind rule never fires.

## What else Step 0 found (for whoever picks this up)
- **One write is possible:** `db.addPackage` carries the letter, `bookVersionId`, the synopsis and `extraIds` / `otherMaterials`. v68.1's `createWith` already does it.
- **"Add new" in place:** a query letter, a synopsis and an extra can each be made with a name alone. A manuscript version cannot: `saveNewVersion` refuses an empty changes list, and it moves the version in use. So "Add a new version" would open the Versions form (C's fallback).
- **Phase 4 (G)** would be blocked for every query logged on the desktop (`logStages.ts:403`, `basedOn: null`). Only queries logged on the phone store `basedOnPackageId` and `sentChanges`.
- **v68.1's one-drawer New is still on the line** (v68.2 was never run).

## Baseline and the one commit
- **Baseline:** tsc 0, build 0. Vitest: 5 failed / 14786 passed.
  - Two were v69's (materialsPageSmoke still expected "Nothing extra"). They were fixed in **52041dafe** ("v69 — follow-up") on this branch, and 25/25 pass.
  - Three were there before v69: `marketingTokens`, `dates`, `todoNudgeClosePhase6`.
- **Branch:** `submission-packages-v70` (pushed). It holds that fix and this report, and nothing else. **The fix is not on dev**: dev's bundle is unchanged, because the fix is test-only. Merge it with the next dev line.
- main and prod are untouched.

## For Nick
- **F (only the core locks once sent):** may the packages rule and `LOCKED_PACKAGE_FIELDS` drop `extraIds` / `otherMaterials`? The rule text to change is quoted above.
- **B5:** add a `kind` to extras, or treat each extra as its own kind?
- **G:** should desktop Log a query start storing `basedOnPackageId` / `sentChanges` as the phone does (a Log a query change, out of this brief's scope)? Without it, the "went out with changes" box sees phone-logged queries only.
- **BRIEF-3 (Synopses page v1)** was not started, per the stop rule.
