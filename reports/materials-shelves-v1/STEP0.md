# Materials shelves v1 — Step 0 (11 Dec)

Line: `materials-shelves-v1` cut from `manuscript-v30` @ c51521978 (the live-synopses commit). Pack hashes: all 8 OK.
Baseline on c51521978: tsc clean; vite build clean; Vitest 3 failed | 14830 passed | 3 skipped (dates,
todoNudgeClosePhase6, marketingTokens). Dev serves `index-CA45hCeR.js` (brief 1).

## The three pages, as built
- **QueryLettersPage** `/materials/letters`: MaterialsPageHeader ("+ New letter"); ExplainerCard (closable, per writer);
  "N queries have no letter" notice (`.ql7-nq`, "Pick them" journey); workspace = LetterTray (live list, New,
  "Retired" fold with Bring back) + the open-letter card (LetterBand: The letter / Results; rename, use, retire;
  IncludesBlock, CompsBlockV7, LetterFileBlockV7, ResultsLineV7 / HeroV7, QueriesBand, QueriesTable); CompareV9
  "How your letters compare" (2+ live letters); journeys: New letter, Pick the letters; attach pop.
- **SynopsesPage** `/materials/synopses`: Pk69Slim; heading + "+ New synopsis"; "My synopses" Live/Retired tabs; one
  card (list + SynOpen: text, packages, how it came back, queries table; Edit, Copy, Retire, Bring back); Syn1Perf
  (performance table); Syn1Drawer (New / Edit synopsis slide-in). Hawk art.
- **ComparableTitlesPage** `/manuscripts/comps`: CompsSlim78; CompsHeading69 ("+ Add a comp"); CompsTabs69 (Show tabs +
  "How it works" → CompsHow78 panel); Workspace69 (Find, Group, Sort; notice "Choose its comps" → CompChooseJourney78;
  CompsLibrary57 cards); CompsPerf69; CompsScout67 (the Scout); V15Foot; CompDrawer (edit), CompPanel57 (detail, a
  HalfDrawer), WhyPop46, CompAddJourney78 (add), CompLetterPicker.

## Deep links
- Synopses: `?syn={id}` (opens that synopsis; a retired one on Retired) and `?new=1` (New synopsis). Inbound:
  Submission packages' open package (`onOpenSyn`), the Manuscript page's synopses strip (`/materials/synopses`).
- Letters: none (selection is local state). Inbound: pathFor("Query letters") ← Dashboard, To-do; search palette
  ("letter" run → `/materials/letters`; page row); Submission packages `goPiece("let")`; Overview GO.letters.
- Comps: none live (`?how=1` retired in v69). Inbound: pathFor("Comparable titles") ← Dashboard, To-do,
  AllManuscripts (unrouted); Submission packages `goComps`; Overview GO.comps; search page row.

## Data and rules
- `Manuscript.extras?: PackageExtra[]`, `PackageExtra { id, name, files?: MaterialFile[] }` — TRUE.
- Packages reference extras by `extraIds`; frozen once `firstSentAt` is set (rules ~1207: contents keys, `extraIds`
  among them, cannot change on a sent package) — TRUE.
- `firestore.rules` validates `extras` only as `is list && size() <= 60` (line 139), no per-entry check; `extras` is
  in the manuscript update allowlist — TRUE. New optional fields need no rules change.

## Gating today (FALSE in part)
- `MaterialsLock` page="comps" → `readOnly(e, "comps")`: **Comparable titles is read-only on Free**, not usable as the
  brief expects. Letters and Synopses: read-only on Free (`"letters"`). Overview: `"letters"`. Packages: `"packages"`.
- Nav PRO marks: `pro: "materials"` on Overview, Query letters, Synopses, Comparable titles, Submission packages.
- `db.addPackage` refuses on Free (`packagesUnlocked`).
- Superseded by correction 2 (MATERIALS_ALL_OPEN); not blocking.

## Storage on dev
- None: dev has no Storage bucket (Nick's ruling 4 Dec, comps v46: covers off on dev). `MaterialFile` is "not yet
  live". So "Attach a file" is hidden.

## "Also sends" on desktop
- Only the Materials overview: the tiles list (`MaterialsOverviewPage.tsx:264`) and the extras box (579, 584).
  The New package journey already says "Supplementary" (step) / "Supplementary materials" (SUPP).
