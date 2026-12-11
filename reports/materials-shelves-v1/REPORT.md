# Materials shelves v1 — report (brief 2, pack materials-four-tabs-v1)

Branch `materials-shelves-v1`, cut from manuscript-v30's tip c51521978. Pushed, NOT merged. Tier FULL, desktop only.
Commits: 952872eca (Phase 1) · 7841a8514 (2) · dca57445e (3) · 50754a4b9 (4) · f650a577c (5) · 0678edf9e (6) ·
24103b5ce (measured: arrival fix, spec, shots, decisions) · 7e80007bc (pk66 hawk list).

Before brief 2, on manuscript-v30 (c51521978, one commit): the synopses strip on The book counts live synopses only.
Full unit suite there: **3 failed | 14830 passed | 3 skipped**. The three are the known dates, todoNudgeClosePhase6
and marketingTokens.

## 1. False premises (Step 0: reports/materials-shelves-v1/STEP0.md)

- **Comparable titles is read-only on Free.** It sits behind `MaterialsLock page="comps"`, not open as the brief
  assumed. Query letters, Synopses and the Overview are read-only on Free too, and `db.addPackage` refused Free.
  Correction 2 superseded this, so it did not block.
- **Links shared with the phone go through `pathFor`.** That covers the Dashboard and To-do links to Query letters
  and Comparable titles. They cannot point at `/materials/library#…`, because the phone has no such page. They keep
  the old addresses and land through the new desktop redirect, which is proven below.
- **"Also sends" appeared on desktop only in the Materials overview.** The New package journey already said
  "Supplementary".
- Everything else in Step 0 held. That includes the extras model, the sent-package freeze on `extraIds`, and
  `extras` being checked only as a list of at most 60, so new optional fields need no rules change.

## 2. What changed

**Tabs (one nav source, `lib/workspaceNav`)**
- The Materials section is now Overview · Manuscript · **Materials** · **Submission packages**.
- One "Materials" row at `/materials/library` replaces Query letters, Synopses and Comparable titles. The tab bar
  says "Submission packages" in full.
- The row's tally is the four shelves together: live letters + comps + live synopses + named extras
  (`materialsTallies().library`, red first).

**The Materials page** (`components/materials/library/`, words in `lib/materialsLibrary`)
- The header reads "Materials" / "Everything you send alongside {book}, by type", with "+ Add material" opening a
  menu of the four add journeys.
- Four folding shelves, in order: Query letters, Comparable titles, Synopses, Supplementary materials. Each has a
  count, a fold button, its own add button and a one-line description.
- Folding is stored per writer in `todoPrefs.materials.shut`.
- Cards sit in a grid of at least 290px per column. Choosing a card opens its open view in place, full width under
  the grid; the chosen card turns navy. Choosing it again, or Close, shuts it.
- The open views are the built ones:
  - Letters: the letter card.
  - Comps: CompPanel57 drawn inline, with its own × hidden in favour of the shelf's Close.
  - Synopses: SynOpen.
  - Supplementary: the new SupOpen, showing kind, text and file, the packages it goes in, and the queries that went
    out with it.
- **Arriving.** `#letters`, `#comps`, `#synopses` or `#supplementary` opens that shelf, even one folded shut, and
  scrolls to it. `?new={shelf}` opens that shelf's add journey.
  - Both wait until the writer, the collections and the pinned manuscript have loaded.
  - A hash-only change is read too.
  - These three fixes came from the measurement; see §7.

**Supplementary materials**
- `PackageExtra` gains optional `kind`, `text` and `updatedAt` (`src/types.ts`; red-first tests in
  `lib/supplementary.test.ts`).
- SupDrawer adds and edits one in the New package journey's frame:
  - kind pills plus "Something else", with a "What is it?" box;
  - a name filled from the kind until you type your own;
  - the text, with a word count;
  - the packages to put it in.
- A sent package shows disabled with "Already sent, so its contents are fixed. Make a copy to add this."
- Saving writes only unsent live packages (`supPackagePlan`), with one Undo, and rolls back on failure.
- Stops: "Choose what it is first." · "Say what it is." · "Give it a name." · "You already have one with that name."
- It appears in the New package journey's Supplementary step (proven, S3).

**Redirects and links**
- On a computer, the three old addresses redirect to their shelf (`libraryRedirectFor`). See §9.
- Repointed links:
  - the synopses strip on The book → `/materials/library#synopses`;
  - the Overview's letters and comps tiles and boxes → their shelves;
  - the search palette: the Materials page row, Query letters / Comparable titles / Synopses each opening their
    shelf, and the "letter" run.
- The three old page components are no longer mounted on a computer; each now draws its shelf, one instance each.
  The phone's Materials tab still mounts as before.

**Correction 2 — everything open: `MATERIALS_ALL_OPEN = true` in `lib/materialsOpen`**
- `MaterialsLock` takes `desktop`. On a computer, the Materials overview, the Materials page and Submission packages
  are usable on every plan, and every add and edit journey works.
- No PRO tag shows on those tabs, rows or rail menus.
- `db.addPackage` saves for every plan. The resolver's line is kept, with the new check nested inside it.
- Unchanged: lib/entitlements, plan rules, Firestore rules and Pricing. Versions keeps its gate, the Scout keeps its
  gate, and the phone keeps its lock.
- `materialsOpenOff.test.tsx` mocks the constant to false. It proves the read-only lines, the PRO marks and the
  package refusal come back exactly as today.

**Correction 3 — "Also sends" → "Supplementary"** (every place changed)
1. `MaterialsOverviewPage.tsx`: the TILES entry (name and short label) → "Supplementary".
2. `MaterialsOverviewPage.tsx`: the extras XBox, empty state → `name="Supplementary"`.
3. `MaterialsOverviewPage.tsx`: the extras XBox, filled state → `name="Supplementary"`.
4. `materialsOverview.css`: a comment.
5. The shelf, its add journey and SupDrawer say "Supplementary materials" from the start. The journey step already
   did.
- Left alone: `PackagesPhone.tsx` (three places, phone). Also not "Also sends" but worth your eye: the Overview's
  "Also sent" (Q5) and Submission packages' open view "Other extras" (do-not-touch).

**Correction 6:** Pk26Drawer now reads "…is on Versions, on the Manuscript page."

## 3. What I could not do

- **Attach a file:** hidden. Dev has no Storage bucket (Nick's 4 Dec ruling; `MaterialFile` is "not yet live").
  SupOpen shows an attached file if one ever exists.
- **The comps shelf has no `N`/`/` keyboard shortcuts.** On the page, those were Workspace69's (Find, Group, Sort),
  and the brief does not show that toolbar on the shelf.
- **Not shown on the shelves, per the brief:** the explainer cards, the Scout, the performance tables (CompsPerf69,
  Syn1Perf, CompareV9) and the slim bars.
- **The synopsis card has no "from {version}".** SynRow carries no book version.

## 4. Decisions the brief left open (my calls — please rule)

1. "You already have one with that name." is new copy. It keeps the existing "never two extras of one name" rule;
   any case counts.
2. Retired packages are not offered in SupDrawer. Sent ones are shown disabled, ticked only if already ticked.
3. "Shares n of {of}" uses `matchComp`'s own denominator: 10 for a book, 8 for a film or show. The reference's
   "of 7" does not match the built model.
4. The comps notice ("went out with … no comps recorded") sits at the shelf top, in the letters notice's form.
5. "Retired letters (n)" and "Retired synopses (n)" are links at the shelf foot, showing the retired cards in place.
6. The rail's Materials row on Free now opens the Overview, because no Materials page is marked any more.
7. The Overview's "synopsis" add still goes to `/manuscripts`, and "extras" still goes to Submission packages, as
   built. Brief 3 reworks the Overview.

## 5. Owed to prod

- **No rules change.** The new extra fields fit `extras is list && size() <= 60`, `todoPrefs.materials` fits the
  todoPrefs leaf, and `firestore.rules` is untouched.
- No functions or Storage changes. Prod's release needs only the branch merged and a hosting deploy (yours).
- `MATERIALS_ALL_OPEN` ships true. Turning it off is one line, proven by test.

## 6. Dev

- https://scriptally-dev.web.app serves **`index-B0z0u9og.js`**. This is hosting only; functions are unchanged.
- Dev was serving `index-B-SEU6RT.js` (`dev/line2-pk70-syn1-cv782-mh1-msv30-tov1` @ 7fd1c17ce: manuscript-v30 plus
  Tasks overview v1), not brief 1's `index-CA45hCeR.js`. Per the deploy rule I merged this branch into that line as
  **`dev/line2-pk70-syn1-cv782-mh1-msv30-tov1-msh1` @ 5f9d8b8f2** (pushed) and deployed that.
- Merge conflicts:
  - MaterialsPageHeader: both props kept.
  - Nav count tests combined: 13 nav paths and 12 tab-strip pages (Tasks overview +1, Materials 3→1).
- Full unit suite on the merged line: **3 failed | 14849 passed | 3 skipped**, the known three.

## 7. Checks (tests/e2e/materialsShelves.measure.ts, emulator, 10/10 green)

- **M1 at 1288, 1680 and 1100:**
  - shelf order and names are right;
  - **each count and card total equals the old page's count** (letters 3, comps 3, synopses 2, supplementary 1 on
    Harbour of Glass);
  - no sideways scroll; narrowest card 328, 341 and 418px;
  - each open view opens in place, full width, with the card navy (rgb 42 58 82), and closes;
  - folding is stored (`["letters"]`), **survives a reload**, and reopens.
- **H1:** with all four shut, each hash opens its shelf and brings it on screen.
- **S1:** a supplementary material can be added:
  - every stop fires and focuses its field;
  - the name autofills;
  - the save stores kind, text, a stamp and an `ext-` id, and ticks and mirrors into the package;
  - it **survives a reload**;
  - a duplicate name is refused with nothing written;
  - Edit refills the form; untick then Undo restores it.
- **S2:** **a sent package cannot be ticked** (3 rows, all disabled, nothing written).
- **S3:** it **appears in the New package journey's Supplementary step**.
- **R1/R2:** see §9.
- **Red-first unit tests:** supplementary fields and helpers, `supQueries`, `supPackagePlan`, `supNameTaken`, the
  tallies, and the materialsOpen on/off pair.
- **The measurement found three bugs, now fixed (24103b5ce):**
  - On a fresh load a hash could not open a shut shelf.
  - Removing `?new=` dropped the waiting journey, so `/materials/synopses?new=1` opened nothing.
  - A hash-only change went unread.
- **Gates:** tsc 0 and a clean build each phase. The full suite on this branch ran once: 4 failed | 14859 passed.
  The fourth was mine: pk66's list of files allowed to draw the hawk now names SupDrawer, which uses the same frame
  as Syn1Drawer. Its file was re-run green, leaving the known three.

## 8. Card numbers — how each is derived

- **Letters:**
  - "{n} queries · {m} asked for more" comes from QueryLettersPage's own per-letter facts (the same `sent`/`more`
    as its tray), or "Not sent yet".
  - "Mentions …" comes from the letter's `compIds`.
- **Comps:**
  - "{author} · {year}" uses the panel's byline rule.
  - "Shares n of {of}" comes from `matchComp`.
  - "in {k} letters" comes from compsLibrary `buildRows` letters.
- **Synopses:** "Goes out in {p} packages · sent with {q} queries" comes from synopsesV1 `synRows` (`pkgs`,
  `counts.sent`).
- **Supplementary:**
  - "{kind} · {w} words" or "file attached".
  - "Goes out in {n} packages" counts every package whose `extraIds` hold it: live, sent and retired.
  - The open view's query counts use usePk26Model `wentTo`'s "ext" rule: the query's sent package, else its package.
- **Shelf counts:** live letters, all comps, live synopses, all extras.

## 9. Where each part of the three old pages went

**Query letters**
- Header and "+ New letter" → the shelf's add button and "+ Add material".
- The "no letter recorded" notice and its "Pick it/them" journey → shelf top.
- LetterTray → the cards.
- The open letter card, with all its blocks → the open view.
- Retired letters with Bring back → the "Retired letters (n)" link.
- Explainer and CompareV9 → not shown.

**Synopses**
- Heading and New → the shelf's add button.
- Live/Retired tabs → the cards plus the "Retired synopses (n)" link.
- SynOpen → the open view.
- Syn1Drawer → unchanged.
- Syn1Perf, Pk69Slim and the hawk art → not shown.

**Comparable titles**
- "+ Add a comp" → the shelf's add button (CompAddJourney78, unchanged).
- "How it works" → a link in the shelf heading (CompsHow78).
- The notice and "Choose its comps" → shelf top.
- CompsLibrary57 cards → the cards.
- CompPanel57 → inline open view.
- CompDrawer, WhyPop and the letter picker → unchanged.
- Workspace69's Find/Group/Sort, CompsPerf69, the Scout, CompsSlim78 and V15Foot → not shown.

**Each old link, proven (R1/R2)**

| From | Lands on |
| --- | --- |
| `/materials/letters` | `/materials/library#letters`, shelf on screen |
| `/manuscripts/comps` | `#comps`, on screen |
| `/materials/synopses` | `#synopses`, on screen |
| `?syn=msv12-syn-3` (live) | that synopsis opens |
| `?syn=<retired>` | it opens with the retired ones shown |
| `/materials/synopses?new=1` | New synopsis opens |
| `/materials/library?new=supplementary` | SupDrawer opens |
| The book's synopses strip | `#synopses` |
| The Overview's letters and comps tiles | their shelves |

- Tabs read m-overview, m-ms, m-lib, q-pkg, with Materials current.
- Dashboard and To-do (`pathFor`) and Submission packages' goPiece/goComps/onOpenSyn use the old addresses, so they
  are covered by the redirect rows above.

## 10. Screenshots (reports/materials-shelves-v1/)

- `page-{w}.png`, `shelf-{k}-{w}.png` and `open-{k}-{w}.png` for w = 1288, 1680, 1100.
- `sup-panel-1288.png`, `sup-sent-packages-1288.png`, `sup-in-new-package-1288.png`.
