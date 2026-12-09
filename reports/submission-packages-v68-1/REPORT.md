# Submission packages v68.1 — New package asks for everything in one drawer

Run unattended overnight, 9 Dec 2026, on top of v68. Branch `submission-packages-v68-1`, cut from `dev/line2-vv14-pk68` @ cf2bf1ea5 (the line dev served, containing v68). Reference: `design-refs/submission-packages-v68/submission-packages-v68.html`, SHA256 70d311bd…401be6 (verified). Its drawer is `drawPanel` and the `.jp` rules; the "Copy of…" variant is not shipped. Recon: `STEP0.md` beside this file.

## 1 · False premises (first)

1. **"If the switch is on, useForNew."** useForNew shows its own toast, which would land on top of "{name} saved." and split one act across two undos.
   - The new action applies useForNew's own guard (`canMakeActive && isFinished`) through the same writer (`db.setActivePackage`).
   - useForNew itself is unchanged.
2. **"The same undo create offers."** create's undo only deletes the package. When the save also made the package the one in use, deleting alone would leave `activePackageId` naming a deleted package.
   - The undo first puts back whatever was in use, then deletes.
3. **"What do you send only if an agent asks? — any number."** The store holds ONE synopsis (`synopsisVersionId`).
   - Synopsis pills choose at most one; pressing another moves the choice and pressing the chosen one clears it.
   - The extras are any number.
4. **"In the order the Versions page lists them."** The packages page's own `versionRows` puts the version in use first. The Versions page lists live versions in number order (`lib/versionsV11`).
   - The pills use number order.
5. **"If no version can exist, the version question is not required."** A manuscript can always exist with no versions.
   - Read as: with no live version, the version question is not required. Otherwise the drawer could never save.
6. **`bookVersionId` must be absent, never `""`.** The rules need size ≥ 1 when the key is present.
   - The write leaves it out when no version is chosen.
7. **The harness has no package in use.** Its `activePackageId` (`pkg-h22iuu9vx`) names a package that does not exist.
   - So the first finished package saved with the switch off becomes the one in use, by put's existing rule. The measure saw exactly that (T4's starting point at 1288). This is today's rule, not a v68.1 change.

## 2 · Phases

| Phase | Commit | What | Numbers |
|---|---|---|---|
| 1 | 608671921 | lib/packagesV681 (words, `stopOf`, `newFields`, `versionOrder`, `makesActive`); usePk62Actions `createWith` beside `create`; STEP0.md | tsc clean, build clean, packagesV681 11/11, packages folders 114/114 |
| 2 | 565c2b73b | packages/v681/Pk681New + pk681.css; Pk62Drawer renders it for "new" (Edit body unchanged); the page saves through createWith and every opener opens it | tsc clean, build clean, 14 files / 191 tests |
| 3 | (this commit) | the locks; tests/e2e/pk681.measure.ts; the `?version=` preselect fix the measure found; docs; this report | below |

**Found by the measure, fixed in Phase 3.** `?new=1&version=` did not preselect the version: the drawer opened before the manuscript's versions had loaded, and its initial state saw no match.

- It now applies the preselect once, when the versions arrive, and never over a version the writer has already picked.
- A lock covers it (red when the effect loses its dependencies).

## 3 · Locks

- **Source locks**, `src/components/packages/v681/pk681.test.ts`: 9 locks, each green on the real files and red on an in-memory planted break in the same run (18/18).
  1. the three stops;
  2. a failed write keeps the drawer filled;
  3. createWith is one addPackage of `newFields`, then only setActivePackage, with one toast and an undo that restores the in-use package;
  4. the in-use rules are the existing ones;
  5. create and copy unchanged;
  6. Edit's fields and words unchanged, and "new" is Pk681New;
  7. every opener, saved through createWith;
  8. pills use aria-pressed with a tick, the letter clears, the switch starts off and the name is focused;
  9. the preselect.
- **Rules**, `src/lib/packagesV681.test.ts`: 11/11. Covers the words word for word, the stop order, the no-version case, the exact payload (no note, `bookVersionId` absent when unset), number order and both in-use rules.
- **Measure**, `tests/e2e/pk681.measure.ts` at 1288 and 1512: **12/12 green** (run 2). With `PK681_BREAK=all`, **12/12 red**, each on its own claim:
  - T1 focus;
  - T2 the stop's words;
  - T3 the card's "{letter} · {version}";
  - T4 the In use mark;
  - T5 the preselected pill;
  - T6 overflow.
  - The fixture was put back after every test (`left: 0`, `activePackageId` as it was).
- **Run 1 (before the fix)** was 7/12:
  - T3 expected no `edition`, but `db.addPackage` itself adds `edition: 1` to every new package.
  - T4 picked a retired letter, which the drawer correctly does not offer.
  - T5 found the real preselect bug.
- **Measured readings:**
  - T1: focus is in the name from every opener. After Escape, ✕ and the scrim it returns to + New package; also to the dashed card and to day one's button. How it works leaves first, so it has no opener to return to.
  - T2: the three stops, word for word, with role=alert. Nothing written.
  - T3: the record is exactly `{manuscriptId, packageName, bookVersionId: bv-world, queryLetterVersionId: seed-mat-ql2, synopsisVersionId: seed-mat-syn, samplePagesVersionId: "", extraIds: [ext-qqffe7eah], otherMaterials: "Author bio", icon: box, edition: 1}`. The card reads "Comps-forward · Worldbuilding-first". The Live tab is shown, the new package is open, and the toast reads "pk681 T3 … saved." with Undo.
  - T4: switch on → it is in use, and its card says In use; switch off → the one in use is left alone; the switch is off on open both times.
  - T5: pills in order Prologue-first, Worldbuilding-first, Post-R&R; `bv-rr` is pressed.
  - T6: Edit shows Name, Who is it for?, Icon (12 icons) and Save. 0px sideways overflow on the page, the scroller and the document, and in either drawer.
- **Older locks:** pk65.measure 27/27, including the deep links `?tab=builder`, `?new=1` and `?new=1&version=` (each opens "New package") and M8 (+ New package from How it works). pk68.measure 8/8 (C1–C4 at 1288 and 1680; C4's dashed card opens "New package"). The pk68, pk65, pk66, pk67 and pk43 unit locks are all green in the full suite.

## 4 · Baseline against final

| | Baseline (cf2bf1ea5) | Final |
|---|---|---|
| tsc | clean | clean |
| build | clean | clean |
| Vitest | 1063 files, 14745 passed, 1 failed, 3 skipped | 1065 files, 14774 passed, 1 failed (the same one), 3 skipped |

The baseline's one red is on the line already and unrelated: `src/lib/todoNudgeClosePhase6.test.ts` › "Analytics reads the derived tasks before any stance…".

## 5 · Unmatched

- **Creating a new extra is not in the drawer.** "+ Add one" on the open package creates an extra on the manuscript, which is a second write path. The drawer offers the extras that exist.
- **With no versions or no letters**, the drawer shows the open package's links ("+ Save a new version" / "+ Write or paste a new query letter"). Following one closes the drawer, so what was typed is lost.
- **Help article "Build a submission package"** (`draft: true`) still says "Press `Create package`". It was already stale (it names a More menu and Duplicate) and is not changed here.
- **`create` stays exported and unchanged**, as the brief requires, but nothing on the page calls it now.
- **The day-one and empty-list states were measured only through day one's opener.** The no-versions / no-letters form was not rendered in a measure, because the harness has no such manuscript with packages.

## 6 · Questions (N1–N3, applied as proposed)

- **N1.** "Who is it for?" and the icon are no longer asked when creating; Edit still asks both. Is that right, or should New ask "Who is it for?" too?
- **N2.** The switch is off by default, even when nothing is in use. In that case the first finished package becomes the one in use anyway, by today's rule. Should the switch start on when nothing is in use, so it says what will happen?
- **N3.** The toast reads "{name} saved." (was "{name} created. Pick its pieces."). Keep it?

## 7 · Branch, dev line, bundle

- **Branch** `submission-packages-v68-1`: Phase 1 608671921, Phase 2 565c2b73b, Phase 3 e9a52b00c, plus this docs-only follow-up.
- **Dev line** `dev/line2-pk68-pk681`: a fast-forward of `dev/line2-vv14-pk68` (cf2bf1ea5, `index-wX3W9U2k.js`), so its tree is the branch's and the branch's gates are the line's.
- **Dev serves `index-C-RlOoZZ.js`** (deployed from the clean pushed tip, after checking dev still served `index-wX3W9U2k.js`).
- **Checked signed out only:** https://scriptally-dev.web.app/#/queries/packages?new=1 loads the new bundle (the landing page, no console errors). Not checked signed in on dev; the signed-in behaviour is measured on the emulator (T1–T6).

main and prod untouched; no rules, no data-model change, no new stored field.
