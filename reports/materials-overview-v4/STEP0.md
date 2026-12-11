# Materials overview v4 — Step 0 (11 Dec)

**Line.** Dev served `index-B0z0u9og.js` at the start, built from `dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1`
@ 5f9d8b8f2. That commit carries brief 1 (c51521978), brief 2 (7e80007bc) and Tasks overview v1 (7fd1c17ce).
`materials-overview-v4` is cut from it.

Another session is building `…-msh1-tos1` (todo-one-screen) on top of this line in its own worktree. Dev may move
before this brief deploys; I will check again then.

**Pack.** All 8 hashes OK.

**Baseline** (on 5f9d8b8f2): tsc 0; vite build clean; Vitest 3 failed | 14849 passed | 3 skipped (the known dates, todoNudgeClosePhase6, marketingTokens).

## The page as built — TRUE
`/materials` on a computer renders `MaterialsOverviewPage` (v3.1). It has:
- the tiles: five, with Comparable titles inside Query letters;
- the "How everything comes together" journey: six panels with stand-in drawings, the trunk and wires, and the
  play-once scroll animation (`is-anim` / `is-in`, IntersectionObserver);
- the step navigator;
- the slim bar once the tiles scroll away;
- the header: `WorkspaceNavyHeader` with the `materials-header` ArtSlot, which has no `src`, so it shows the hatched
  placeholder.

`lib/materialsOverview.ts` holds the fold rules and `selectMaterialsOverview`.

## In-use readers — TRUE, with these fallbacks
- **`resolveActivePackage`** (lib/packageMetrics): `Manuscript.activePackageId` if it names a package on this
  manuscript that is not Retired, else null. No fallback.
  - The Overview already uses `activePackageOf` (lib/queryLetters), the same rule plus `retiredAt`.
- **`versionsV2.inUseId`:**
  1. the stored `inUseBookVersionId`, if live (not archived);
  2. else the active package's version, if live;
  3. else the newest live version (highest `num`);
  4. null only with no live version.
- **`queryLetters.inUseLetter`:**
  1. the stored `inUseLetterId`, if live;
  2. else the active package's letter, if live;
  3. else the first live letter (`lettersFor` order, newest first);
  4. null only with no live letter.

## The two notices' counts — TRUE
- **Query letters' "no letter".** `unpickedQueries(msId, queries, mats, pkgs)` counts queries on the manuscript that
  are:
  - not Withdrawn;
  - recording no letter (no `sentVersions`, and no package naming one);
  - not credited to the first letter by the Original rule.
  The Overview already reads it as `o.letters.unpicked`.
- **Versions' "no version recorded".** `versionsModel(...).unrecorded` counts counted (not Withdrawn) queries whose
  version does not resolve. The Overview already builds `vm` in the selector.

## Does a query record its sample? — YES, in `Query.materialsWanted`
`sampleOfMaterials(q.materialsWanted)` gives the sample, or null. An agent who asked for no sample is stored as
nothing (`sampleToMaterial` returns null for `"none"`), so it looks the same as one never recorded.

There is **no existing "no sample" notice**. "No sample recorded" will be the same reader the Overview's sample step
and latest query already use: a counted query whose `sampleOfMaterials` is null. That is not a second definition.

## Can the New package journey open pre-filled? — PARTLY
`/queries/packages?new=1&version={id}` pre-picks the version (Versions' "Add to a package"; Pk70Journey
`preVersion`). Nothing pre-picks the letter, synopsis or extras.

"Save as a package" will open `?new=1&version={in-use version}`: pre-filled with the version only. Pre-filling the
rest would change Submission packages' journey, which I have not done.

## Does the Query Centre have a "no letter" / "no version" filter? — NO
It has one "Missing materials" switch (`Qc138Filters.missing`, "What you sent isn't recorded",
`nothingRecorded(r)`). That is a different definition from these three counts, and no address sets it: the
Centre's filters live in session memory only. "See these queries" will open the Query Centre unfiltered. Adding a
filter is Query Centre work, which is do-not-touch.

**Corrected in Phase 3: the answer above was wrong about "unfiltered".** The Query Centre already opens on a
given set of queries: `queriesForIds(ids, from)` (lib/queriesFilterParam.ts) builds `/queries?ids=…&from=…`, and
the Centre shows exactly those, with a chip naming where they came from. There is still no "no letter" or "no
version" filter in the Centre. "See these queries" passes the ids the missing card counted, so it opens
filtered, and nothing in the Query Centre changed.

## Doors for the adds
- Versions: no `?new=` today. I will add a `?new=1` reader to VersionsV2Page that opens its own New version panel.
  It stays behind Versions' gate.
- Letters, comps, synopses and supplementary: `/materials/library?new={shelf}` (brief 2).
- Packages: `/queries/packages?new=1`.
- Log a query: `openQueryDrawer({ mode: "log" })`.
- Add your manuscript: the app's "Add a manuscript" door (`onNavigate("manuscripts", "Add a manuscript")`).

## Harness data for the five states
| State | Data |
| --- | --- |
| No manuscript | a fresh emulator account, created and deleted by the spec |
| Manuscript only | `db60-pre`: no versions, materials, packages or queries |
| A few things, no query | `db60-pre` with a version and a letter added by the spec, then removed |
| Running, with a package | `seed-ms-1`, 52 queries. **Corrected in measurement:** its `activePackageId` `pkg-h22iuu9vx` names no package, so as seeded nothing is in use. The spec writes a package, "Autumn agents", sets it in use, and removes it in the same run. |
| Running, without one | `msv12-ms`: no active package, 8 queries |

None of these is false in a way that changes what gets built.
