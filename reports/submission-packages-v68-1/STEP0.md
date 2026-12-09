# Submission packages v68.1 — Step 0 (recon, no edits)

Worktree /Users/nickphysick/ScriptAlly-pk681, branch `submission-packages-v68-1` from `dev/line2-vv14-pk68` @ cf2bf1ea5, the line dev serves (`index-wX3W9U2k.js`). It contains Submission packages v68 (68c43f01f).

## 8 · False premises (first)
1. **"If the switch is on, `useForNew`."** `useForNew` shows its own toast ("{name} now goes out with new queries.", undo = the previous package back). Calling it unchanged after the save would put a second toast over "{name} saved." and split one act across two undos. Decision: the new action applies useForNew's own guard and writer (`canMakeActive && isFinished`, then `db.setActivePackage`), and the one "{name} saved." toast undoes both. useForNew itself is not changed.
2. **"The same undo `create` offers today."** create's undo only deletes the package. When the save also made it the one in use, deleting alone would leave `activePackageId` naming a deleted package (CLAUDE.md: an undo restores everything). The undo puts the previous package back in use and then deletes.
3. **"What do you send only if an agent asks? — choose any number."** The open package offers each live synopsis plus each of the manuscript's extras. The store holds ONE synopsis (`synopsisVersionId`). Synopsis pills therefore choose at most one (pressing another moves the choice; pressing the chosen one clears it). Extras are any number.
4. **"In the order the Versions page lists them."** The page's `versionRows` sorts in-use first and Original last. The Versions page lists live versions in number order (`lib/versionsV11` `[...live].sort((a, b) => a.num - b.num)`). The pills use number order.
5. **"If no version can exist, the version question is not required."** A manuscript can have no versions (`readVersions` returns `[]` for an empty `bookVersions`), but one can always be saved. Read as: with no live version, the version question is not required (otherwise the drawer could never save).
6. **`bookVersionId` must be ABSENT, never `""`, when unset.** firestore.rules requires `size() >= 1` when the key is present (rules ~l.312). The write leaves it out when no version is chosen.

## 1 · Hash, baseline
- SHA256 70d311bdebab0d11da28169bd0cc709bb8d54ff9b1b3beea93bbc85326401be6 (matches).
- Baseline: tsc clean; Vitest 1063 files: 14745 passed, 1 failed, 3 skipped — the one red is already on the line and unrelated (`src/lib/todoNudgeClosePhase6.test.ts` › "Analytics reads the derived tasks before any stance…"); build clean (no error or warning lines).

## 2 · Pk62Drawer today
- **"new":** Name ("e.g. Agents who want a synopsis", required: "Give it a name."), "Who is it for?" (note), Icon (radiogroup, default `box`); "Create package". Calls `onCreate` → page `onCreate` → `act.create`. Then the page opens the package with the version picker (or, with `withVersion`, writes the version by `putPiece` and opens the letter picker).
- **"edit":** Name, "Who is it for?", Icon; Delete (never sent) / "You can't delete…" (sent) / Retire (sent, not retired, not in use); "Save" → `act.save`.
- **Openers of `{ m: "new" }`** (SubmissionPackages.tsx):
  - the heading's + New package (Pk68Head `onNew`);
  - the list's dashed card (Pk68List `onNew`);
  - day one (Pk65Landing `onNew`);
  - How it works (`newFromHow`: leave How it works, then open);
  - `?tab=builder` and `?new=1` (the deep-link effect, which also sets `withVersion` from `?version=`).
- **`withVersion` today:** after create, if it names a live version, `model.putPiece(made, "ver", v)` (a second write), then open the letter step.

## 3 · usePk62Actions and the store
- `create(d)`: `db.addPackage({ manuscriptId, packageName, queryLetterVersionId: "", synopsisVersionId: "", samplePagesVersionId: "", extraIds: [], icon, note? })`. Toast "{name} created. Pick its pieces." with undo `db.deletePackage(id)`.
- `put(p, kind, id)`: `model.putPiece`, then if no package is in use and the package is now finished, `db.setActivePackage(msId, p.id)`.
- `useForNew(p)`: guard `canMakeActive(p, active?.id) && isFinished(p)`, then `db.setActivePackage`, with its own toast.
- `toggleExtra` / `addExtra` (usePk26Model): write `extraIds` and the `otherMaterials` mirror (`extrasLine`). `addExtra` also creates a new extra on the manuscript.
- `db.addPackage(p: Omit<SubmissionPackage, "id" | "userId" | "status" | "createdDate">)` takes every package field in one write. "Make a copy" already writes letter, version, synopsis, extraIds and otherMaterials through it (`copyFields`).
- **Question → stored field:**

  | Question | Field |
  |---|---|
  | What do you call it? | `packageName` |
  | Which version is the sample from? | `bookVersionId` |
  | Which query letter? | `queryLetterVersionId` |
  | If an agent asks: a synopsis | `synopsisVersionId` |
  | If an agent asks: extras | `extraIds` + `otherMaterials` (names joined) |
  | The switch | the manuscript's `activePackageId` (existing writer `setActivePackage`) |

  Note is absent; icon is `"box"` (today's default); `samplePagesVersionId: ""`.
- **No new stored field, no rules change, no new write path** (addPackage, setActivePackage and deletePackage all exist). Not STOP.

## 4 · "If an agent asks" today
- Pk68Open's "+ Add" panel offers **Synopsis** (Options over `d.synopses`, the live synopses, one choice or "Send no synopsis") and **Other extras** (`model.extras`, the manuscript's named extras, toggled), plus "+ Add one" (a new extra).
- The drawer offers the synopses and the existing extras. It does not offer "+ Add one": that creates an extra, a second write.
- Lists: versions from `model.versionRows` (readVersions, archived out); letters from `d.letters` (`lettersAll` not retired).

## 5 · Rules that must still hold
- `isFinished(p)` = a letter AND a version (`lib/packagesV62`).
- `canMakeActive(p, activeId)` = not already in use, and stage ready or out (`lib/packagesV40`).
- put's rule: when no package is in use and this one is finished, it becomes the one in use.

## 6 · No versions / no letters
- Both are possible.
- Today's open package says "Choose a version" / "Choose a query letter" ("It can't go out without one"). Its pickers then offer only "+ Save a new version" / "+ Write or paste a new query letter" (Pk62Pieces `NEW_LINK`). Those links stand in place of the pills.

## 7 · Locks and measures on the "new" drawer
- **Stay as they are:**
  - pk65.measure "?tab=builder / ?new=1 / ?new=1&version= opens New package" (reads `[data-pk62="drawer"]` and `#k62-hdrT` = "New package");
  - pk65.measure M8 "+ New package from How it works opens the drawer";
  - pk68.measure C4 (the dashed card opens a dialog containing "New package").
- None asserts the old fields.
- No unit test reads Pk62Drawer's new-mode words.
- The help article "Build a submission package" (`draft: true`) says "Press `Create package`". It is already stale (it names a More menu and Duplicate) and is not changed here.
