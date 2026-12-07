# Versions v11 — the Query letters layout for Versions

Branch `versions-v11`, cut from the dev line `dev/line-…-vv10-qlv6-msf1-qlv7` at `0fa14ed6e` (dev served
`index-DnhE-JqG.js` from that line on 6 Dec). The base contains Versions v10 (`versions-v10` @ `8a2d3f555` is an
ancestor) and Query letters v7 (the big typewriter title, the explainer card, the list on the left, the open letter
under the navy band with "The letter" / "Results").

## Step 0 — recon (written before any code)

### False or partly false premises, and what I did

1. **The pack was not unzipped in the repo.** `design-refs/versions-v11/` did not exist; the pack was
   `~/Downloads/versions-v11-pack.zip`. I unzipped only `design-refs/versions-v11/*` into the worktree, ran
   `shasum -a 256 -c SHA256SUMS` (17/17 OK) and enrolled the HTML and the 15 screens in `design-refs/.refhashes.json`.
   `check-design-refs.mjs --update` also silently dropped the existing `query-letters-v6/SHA256.txt` entry, so I put
   that back and added only the 16 new keys (the diff is the 16 lines plus one comma).
2. **Query letters' tabs have no arrow keys.** `LetterSeg` (`letters/v7/LettersV7.tsx:44-50`) is `role="tablist"` /
   `role="tab"` / `aria-selected`, click only, no roving tabindex, no `aria-controls`. VV11-6 needs arrow keys, so the
   Versions bar uses the same markup and classes with its own keyboard handling. Query letters is not changed.
3. **Query letters' explainer has no "How it works" button**, deliberately: the page passes no `onHow`
   (`QueryLettersPage.tsx:69-74`, locked by `qlv7Letter.test.tsx`). The component supports it
   (`materials/ExplainerCard.tsx:15-38`), so Versions passes `onHow`; Query letters is untouched.
4. **The Query letters list tile's selected state is not the reference's.** Live: navy fill, cream words, cream disc and
   a navy pointer (`qlv6.css:40-46`). Reference and brief: a white tile with a navy ring and a navy disc with a cream
   numeral. The brief states the selected disc explicitly, which only reads on a light tile, so Versions follows the
   brief (overrides scoped under the Versions root); everything else on the tile is `.ql6-vr` as it is.
5. **Query letters' controls are smaller than VV11-16 allows**: band icon buttons 34px, tabs 34px, "Use for new
   queries" 40px, the notice button 40px, the add field 40px. Versions overrides them to 44px under its own root;
   Query letters keeps its sizes.
6. **The pale blue box is not a component and its container is a 3-column grid**: the blue band is "first child of
   `.ql7-dab`" (`qlv7.css:88-101`), siblings are sand. Versions uses `.ql7-dab > .ql6-pn` as it is, with the grid set
   to one column under the Versions root and every box heading given the blue band (the reference's boxes are all blue).
7. **The hawk carrying scrolls already exists**: `public/images/versions/versions-scrolls-hawk.webp` (the same drawing as
   `public/images/tier-pro.png`, Nick's "Pro_plan.png"; already used on Versions by the guide). No new asset added; the
   pack's `assets/hawk-with-scrolls.png` is kept only as reference.
8. **The illustration slot takes a registered name, not a free label.** `ArtSlot` (`todo/ArtSlot.tsx:294`) draws a
   slot from the `ART_SLOTS` registry (locked by `todo/artSlots.test.tsx`). I register `versions-batches` with the
   caption "the Courier with a mailbag".
9. **The two pages sit in different shells.** Query letters is a flow `StagePage` whose root `.ql5p` pays the gutter
   (`qlv5.css:17-35`); Versions sits in `WorkspacePageGrid` (`.wpg-scroll > *` pays the gutter and the 1660 cap,
   `workspacePageGrid.css:489-534`). Same tokens (`--work-max` 1660, `--work-gutter` 32), so the content box is the
   same arithmetic; VV11-1 measures it. Versions keeps its grid (the guide and `scrollerOf` read `.wpg-scroll`) and
   its root takes the Query letters root classes.
10. **The navy header and its slim bar go.** Versions' header today is `WorkspaceNavyHeader` with a slim bar; the
    Query letters header (`materials/MaterialsPageHeader.tsx`) has no slim bar. The slim bar is retired with it.
11. **"Workspace one window tall"** (`letters/v7/workspaceSize.ts`) sizes Query letters' list and letter to the
    window. The reference's Versions card is content height (screens 01–03). Versions does not use the sizing; the
    query list in "Results" scrolls inside its box (five rows and a half in view).
12. **The day-one example's dates are not the reference's.** `v9/versionsExample.ts` already holds "The Glass
    Orchard" with the three versions and figures the brief names (1 of 14, 3 of 12, 3 of 9). Its sent dates are
    re-dated to the reference's batches (Wedding first: 9 sent 6–10 Jul, 3 sent 12–16 Aug; Shorter first chapter:
    3 sent 3–9 Oct, 6 sent 28 Oct – 2 Nov).
13. **Version numbers.** `readVersions` numbers Original 0 and the rest from 1, and the app's `Disc` draws Original as
    a book. The reference numbers Original 1. Versions v11 draws each version's place in number order (Original 1).
14. **The guide.** Versions has a `PageChecklist` the brief does not mention. It stays; its targets are re-pointed
    (header "+ New version", the open version's add field, "Use for new queries", the open version's tile).

### a. Query letters' parts

| Part | Where | Shared? |
|---|---|---|
| Root, gutter, cap | `div.ql5p.ql5s.ql6p.ql7p` (`QueryLettersPage.tsx:486`); `qlv5.css:17-35` (`padding: 0 var(--work-gutter) 64px`; `.ql5p > * { max-width: calc(var(--work-max) - 2*var(--work-gutter)) }`) | page classes, reusable by class |
| Header | `MaterialsPageHeader` (`materials/MaterialsPageHeader.tsx:18-48`; CSS `materialsPageHeader.css:9-27`); `secondary` draws an outline button left of the primary; `.ql7p > .mph { margin-top: 28px }` (`qlv7.css:28`) | component, Query letters only so far |
| Explainer card | `ExplainerCard` (`materials/ExplainerCard.tsx:15-38`; CSS `materialsPageHeader.css:30-52`); close remembered in localStorage `sa.explainer.{card}.{uid}` = "1" via `explainerClosed` / `closeExplainer` (`lib/explainerCard.ts:9-27`) | component |
| Warning band | inline JSX `div.ql7-nq` + `button.ql7-b2` (`QueryLettersPage.tsx:498-503`; `qlv7.css:14-26`) | private markup, classes reusable |
| List tile | `LetterRow` (`letters/v6/LettersV6.tsx:56-65`: `.ql6-vr`, `.ql6-li` disc, `.ql6-vr-n`, `UsePill`, `.ql6-vr-s`); CSS `qlv6.css:28-56` | exported, used only by Query letters; draws a letter icon, so Versions uses the classes with a numeral |
| Open card | `section.ql7-desk.sp-rc` › `div.ql7-in.sp-rc-in` (`QueryLettersPage.tsx:443-479`); `.sp-rc` / `.sp-rc-in` are shared primitives (`shell/primitives.css:155-159, 209-210`) | frame shared; desk classes reusable |
| Navy bar | `LetterBand` (`LettersV7.tsx:52-80`; `qlv7.css:51-77`: `.ql7-band`, `.ql7-name`, `.ql7-b1`, `.ql7-ia`, `.ql7-sp`) | letter-specific props; Versions composes the same classes |
| Tabs | `LetterSeg` (`LettersV7.tsx:44-50`; `.ql7-tog`, `qlv7.css:79-85`) | see premise 2 |
| Round icon buttons + tooltips | `.ql7-ia` with `data-tip`; tooltip is CSS `.ql6p [data-tip]::after` (`qlv6.css:64-65`) | classes |
| Boxed section, blue band | `IncludesBlock` (`LettersV6.tsx:122-146`, `.ql6-pn` › `.ql6-ph` › `h3.ql6-h.ql6-pn-t`); band colour by position (`qlv7.css:96-101`), colours from `STAGE_COLOURS` set inline on the root (`QueryLettersPage.tsx:481-483`) | classes; colours copied the same way |
| Two columns | `.ql6-dk` grid `300px / 1fr`, 260px ≤1400, one column ≤1099 (`qlv6.css:24-26`; `margin-top: 32px`, `qlv7.css:30`) | class |

### b. What `VersionsV2Page.tsx` renders on the base, in order

`WorkspacePageGrid.vv2-wpg` › `div.vv7.ql5s[data-vv2=page]` (:344-345) › `PageChecklist` (:346-353) › `.ms25` ›
`WorkspaceNavyHeader` ("{n} versions", "of {title}", "+ New version", "How it works", slim bar; :355-366) ›
`.v7-lockwrap` (the lock card when locked, :369-391) › `.v7-under` › day one `V9DayOne` (`v9/V9DayOne.tsx:36-54`: the
first card, `V7DayOne` step cards `v7/V7Parts.tsx:39-45`, the inert example drawing `V8Columns` from `exampleModel()`)
or › `V8Columns` (`v8/V8Columns.tsx`: the notice `V8Notice` `v8/V8Parts.tsx:67-72`, the rail = the manuscript card
:154-170, the pager, one `V8Column` per live version :188-363, the ghost column) › "How your versions connect"
(`SectionHead` + `V7Tree`, `v7/V7Tree.tsx`, :415-423) › the timeline (`V7Timeline`, `v7/V7Timeline.tsx`, :424-429) ›
`V7Shelf` (`v7/V7Parts.tsx:24-36`, :431). Overlays: the use, archive and swap popovers (`QlPop`, :438-469), the
journey panels (:471-482), the "How it works" modal (:484-488).

### c. Per-version actions (all in `V8Column`'s tile, `V8Columns.tsx:250-288`; writes through `write()` / `editOne()`)

- Use for new queries: `onUse` (:247-257) → `setInUse`; toast "{name} is now in use for new queries. Queries already
  sent don't change." + Undo. The in-use column's "In use ▾" opens the use popover (:438-446).
- Edit name and word count: in-place fields (`V8Columns.tsx:212-227, 252-272`), `onEdit` → `editOne` (:196-208) →
  `editVersion`; toast "Saved." + Undo; inline errors for a taken or empty name and failures.
- New version from this: `openNew(id)` (:324-330).
- Archive: popover "Archive {name}? …" with Keep it / Archive (:447-455) → `onArchive` (:259-269); toast "{name}
  archived. Its results stay." + Undo (re-selects).
- Bring back: `onBringBack` (:271-279); toast "{name} is back with your versions." + Undo.

### d. The column rows (`V8Columns.tsx`)

Figure + three steps (:291-294, `V9Steps` `v9/V9Steps.tsx:24-38`); What's different (:297-321: `.v10-slips`, remove
only when more than one change, the add field behind "+ Add a change", `addChange` :238-243, limits
`MAX_CHANGES` 8 / `MAX_CHANGE_LEN` 80, `bookVersions.ts:613-615`; **no multi-line paste in the column field** — only
the New version panel has `pastedChanges`, `versionsV8.ts:44`); Samples sent (:324-335, `samplesSent`, three shown and
"and {n} more"); Who it's gone to (:338-359, query rows open the query card, the swap button, "See all {n} in the
Query Centre").

### e. Panels

`openNew(from)` (:324-330) opens `JourneyPanel` › `V9NewVersion` (:471-477); `from` presses that version under
Started from (`V9NewVersion.tsx:57-58, 139-142`). Openers: header, slim bar, day-one card, "New version from this",
the ghost column, the explainer modal's "Save a version". "Which version went?" (`PickThemPanel`,
`v7/V7Journeys.tsx:63-119`) opens only from the notice's "Pick them" (`openPick`, :331).

### f. Figures

`versionFacts(v, queries, resolved, rows)` (`lib/versionsV2.ts:171-193`) → `factsCounts` (`lib/versionsV6.ts:32-33`):
sent = `qs.length` (Withdrawn excluded), replied = `isReply`, asked for more = `isMore` (`rows.get(id).reachedRequest`),
asked for the full = `full`. A query's sent date: `Query.dateSent` (`types.ts:987`), read as `rows.get(id).sentMs`
first, then `dayOfStored(dateSent)` (`versionsV2.ts:155-160`).

### g. Locks that assert what v11 removes

- `versionsV7.measure.ts`: H1, H2, VV7-1, 2, 3, 4, 5, 6, 8, 10, 11 (header, slim bar, tree, timeline); VV7-12 (archive
  restores the tree link); VV7-14 (Pick them late line — survives).
- `versionsV8.measure.ts`: VV8-1, 2, 3, 9, 10, 12, 14, 15, 16 (columns, tree, timeline, rail, section heads); VV8-8,
  VV8-11 (column add/remove and swap); VV8-5, VV8-13 (panel — survive).
- `versionsV9.measure.ts`: VV9-1 (header button), VV9-6 (rail), VV9-7 (column steps), VV9-8 (tree cards), VV9-4 (new
  column revealed), VV9-9, VV9-10 (v9 day one); VV9-2, 3, 5, 11 (panel — survive).
- `versionsV10.measure.ts`: VV10-1 to 12 (the manuscript card, columns, pager, the add link).
- Unit: `versions/versionsPageSmoke.test.tsx`; `v9/V9Steps.test.tsx` (reads V7Tree/V8Columns sources);
  `v9/versionsExample.test.ts`; `src/test/pageWidth.test.ts` (`.wpg-scroll > .vv7`); `wsHeaders.measure.ts`
  (Versions entry); `todo/artSlots.test.tsx` (slot names).

### h. The hawk

Exists: `public/images/versions/versions-scrolls-hawk.webp` (see premise 7).

### Other callers checked

`V7Tree`, `V7Timeline`, `V9DayOne`, `V8Columns` (outside its own day-one use), `V7Shelf`, `V7DayOne`, `SectionHead`,
`V8Notice`: no caller outside the Versions page. `scrollerOf` (`V8Parts.tsx`) is imported by
`letters/v7/workspaceSize.ts:19` — it stays. `Disc` is used by the panels (`V7Journeys`, `V9NewVersion`) — it stays.
`V9Steps` is used by the column and the tree today and moves to the open version.

---

# The report

## 1. False premises

The 14 in Step 0 above, plus five found while building:

15. **"After the first save, one tile."** The first save writes two versions: the Original (the manuscript as it
    was) and the new one, so the list shows two tiles. VV11-14 locks the state the brief describes, a book with one
    live version: no header row, no batches section, one tile. It makes that state by setting the Original in use and
    archiving the other.
16. **"The Glass Orchard" is drawn by no picture.** The day-one pictures show versions, not the book's title. VV11-13
    asserts the example is the one named through the day one's `data-example` attribute, which is set from
    `EXAMPLE_TITLE`.
17. **Batch columns start at the earliest version's saved month.** That only holds when no query predates its version's
    save. On the fixture book the Original's queries went out in March and it was saved in May, so the columns start
    at the earlier batch's month (March). The months before a version's save are tinted, as the reference tints them.
18. **Archived strips.** The reference's strip for an unsent version says "Not sent". The page uses the reference's
    words (V11 copy), not "Not sent yet".
19. **The hawk.** It already existed (premise 7); no asset was added.

## 2. Changes by phase

| Phase | Commit | What |
|---|---|---|
| 1 | `8edc54576` | The pack in `design-refs/versions-v11` (17/17 hashes), enrolled in `.refhashes.json`; Step 0 |
| 2 | `d24f2d74d` | The page shell is Query letters': root classes, `MaterialsPageHeader`, `ExplainerCard` (own key), `.ql7-nq` band |
| 3 | `3532a2fb2` | The list (`V11List`) and the open version (`V11Open`); the rail, manuscript card and columns leave |
| 4 | `4c9753233` | Batches by month (`V11Batches`); the tree section and timeline deleted |
| 5 | `d38516907` | Archived (`V11Archived`); `V7Shelf` deleted |
| 6 | `aaafe2dfb` | The new day one (`V11DayOne`); v9's day one, `V8Columns`, `lib/versionsV10` deleted |
| 7 | `fae634250` | The locks VV11-1…16, the retired list, screenshots; the list head kept on one line at 1280 |
| dev line | `6af38994e` | Versions takes `MATERIALS_MARGINS` (only on the dev line; see section 7) |

**Query letters parts reused as they are:** `MaterialsPageHeader`; `ExplainerCard` and `lib/explainerCard`; `UsePill`;
the `I6` icons; the root classes `.ql5p.ql5s.ql6p.ql7p` with `STAGE_COLOURS`; the warning band `.ql7-nq` / `.ql7-b2`;
the two-column grid `.ql6-dk`; the tray and tile `.ql6-tray` / `.ql6-vr` / `.ql6-li` / `.ql6-vr-n` / `.ql6-vr-s`; the
card `.ql7-desk.sp-rc` / `.ql7-in`; the band `.ql7-band` / `.ql7-name` / `.ql7-b1` / `.ql7-ia` with `data-tip` tooltips;
the tabs `.ql7-tog`; the boxed sections `.ql7-dab > .ql6-pn` / `.ql6-ph` / `.ql6-h`; the links `.ql6-lnk` / `.ql5-lnk`;
v5's retired shelf `.ql5-shelf` / `.ql5-rt` for the Archived strips.

**Lifted, not shared** (the Query letters component draws a letter, or lacks what the brief needs): the tile markup
(a numeral in the disc instead of a letter icon); the band (`LetterBand` takes letter props, so Versions composes the
same classes); the tabs (`LetterSeg` has no arrow keys, so Versions uses the same markup with its own keyboard
handling). Versions' overrides live under `.vv11` in `versionsV11.css`: the selected tile, 44px controls, the single
column of boxes. Query letters' files are unchanged on this branch (`git diff 0fa14ed6e -- src/components/letters
tests/e2e/queryLetters*` is empty).

## 3. Locks

`tests/e2e/versionsV11.measure.ts`. Each lock was run red under its own named mutation (`VV11_MUTATE=<id>`; the
mutation is injected into the page, `src/` untouched), then green. The red counts come from the ledgers
`reports/versions-v11/ledger/mut-*.json`; the green from the final run.

| Lock | Mutation | Red (first failing check) | Green |
|---|---|---|---|
| VV11-1 edges, no sideways scroll | the old 56px padding | 4/6: 1512 edges 136/1448 vs 112/1472 | 6/6 |
| VV11-2 no rail, card, columns, tree, timeline | render a column | 9/10: `[data-vv8="col"]` present | 10/10 |
| VV11-3 tiles; in-use selected; no write | select the first version | 3/5: selected ≠ in use | 5/5 |
| VV11-4 connect toggle, reload resets | persist it | 5/6: still pressed after reload | 6/6 |
| VV11-5 Use for new queries moves the pill | update the bar only | 5/6: pill left on the old tile | 6/6 |
| VV11-6 tabs kept, arrow keys | reset the tab on selection | 5/6: Results lost on the next version | 6/6 |
| VV11-7 add, paste three, remove; field visible | hide the field | 4/8: field not visible | 8/8 |
| VV11-8 Results = versionFacts | show another version's facts | 12/17: Prologue cut shows 1 of 14 | 17/17 |
| VV11-9 the "most" rule | ties by lowest number | 6/12: tag on the wrong version, three books | 12/12 |
| VV11-10 batches (days 1/3/8/20 → 3 and 1) | a 7-day rule | 7/9: two blocks merged | 9/9 |
| VV11-11 a block selects, Results, scrolls | skip the tab switch | 3/4: stays on The changes | 4/4 |
| VV11-12 Archive rules; archive and Bring back | Archive on the version in use | 7/8: Archive present | 8/8 |
| VV11-13 day one | remove `inert` | 12/13: Tab landed in a picture 23 of 30 times | 13/13 |
| VV11-14 after the first save | show the section with one version | 6/7: the section is there | 7/7 |
| VV11-15 the explainer's own key | share one key | 5/6: Query letters' key set | 6/6 |
| VV11-16 everything ≥ 44px | 32px icon buttons | 1/4: edit and new-from 32px | 4/4 |

VV11-8, 9 and 15 were proved on their own runs. The first versions of VV11-5, 8 and 9's mutations rewrote nodes React
owns and crashed the page; they now hide the node and add a copy, and each is red for the reason it names.

**Retired and re-pointed** (full table: `tests/e2e/RETIRED-versions-v9-v10.md`):
- Retired: H1, H2, VV7-1, 2, 3, 4, 5, 6, 8, 10, 11, 12; VV8-1, 2, 3, 8, 9, 10, 12, 14, 15, 16; VV9-1, 6, 7, 8, 9,
  10; VV10-1 to 12 (`versionsV10.measure.ts` deleted); the `versions` entries in `wsHeaders.measure.ts` and
  `wsHeadersShots.measure.ts`.
- Re-pointed: VV8-11 (the open version), VV9-2 (the bar's "New version from this"), VV9-4 (the new tile selected and
  open), each file's `openBook`, the VV9 header door.
- Kept unchanged: VV7-14, VV8-5, VV8-13, VV9-3, VV9-5, VV9-11. All green: VV7-14 7/7, VV8-13 4/4 at both widths,
  VV8-5 6/6, VV8-11 13/13, VV9-2 5/5, VV9-3 5/5, VV9-4 9/9, VV9-5 6/6, VV9-11 3/3.

## 4. Screenshots and differences from the reference

`reports/versions-v11/shots/` has 13 screens at 1512 and 1280. `reports/versions-v11/beside/` sets each one beside the
reference's screen, and the everyday screens beside Query letters too. These were taken on `versions-v11`; on the dev
line Versions also has the v7.1 margins (section 7).

Differences:
- **The navy band is one row.** Query letters' band has the name, In use, the tabs and the icon buttons on one line.
  The reference puts the tabs and icons on a second row under the name. (Question 1.)
- **Typeface.** The page title, tile names and box headings use Query letters' bold typewriter face. The reference
  draws a lighter monospace. This follows Query letters.
- **The list column** is Query letters' 300px (260px at 1400 and below), narrower than the reference's. At 1280 the head
  "5 versions" and "Show how they connect" wrapped; Phase 7 keeps each on one line (17px and 14px below 1400).
- **Batches** has its section heading and the `versions-batches` art slot above the card. The slot has no art yet, so
  it shows the shared `ArtSlot` placeholder: a cream hatch (`#fdfbf7` / `#faf6ef`), not the hatched pink, and not a new
  container. The fixture's queries differ from the reference's, so the blocks differ; the columns start at March on
  that book (premise 17).
- **Day one pictures** are the real components, zoomed (.56 / .62, or .45 / .5 at 1320 and below), so they are a
  little smaller than the reference's drawings.
- **Seen, not caused:** in the top bar the "Versions guide" chip overlaps the "Packages" tab at 1512 and 1280. That is
  the shell, which this branch does not touch.

## 5. Deletions, and what was kept

Deleted: `v7/V7Tree.tsx`, `v7/V7Timeline.tsx`, `v8/V8Columns.tsx`, `v9/V9DayOne.tsx`, `lib/versionsV10.ts` and its
test, `V7Shelf` and `V7DayOne` (from `v7/V7Parts.tsx`), `V8Notice` (from `v8/V8Parts.tsx`), the use popover, the art
slots `versions-connect`, `versions-went-out` and `versions-making-changes`, the tree, timeline, shelf and day-one CSS
in `versionsV7/8/9.css`, and `tests/e2e/versionsV10.measure.ts`.

Kept, because something else uses it:
- `SectionHead`: used by `V11Batches`.
- `scrollerOf` in `v8/V8Parts.tsx`: imported by `letters/v7/workspaceSize.ts`.
- `Disc`: used by the panels `V7Journeys` and `V9NewVersion`.
- `V9Steps`: now drawn in the open version's Results.
- `pastedChanges` in `versionsV8.ts`: now also used by the open version's add field.
- The figures in `lib/versionsV2.ts` and the behaviour of `lib/bookVersions.ts`: unchanged.

## 6. Vitest and measure results

- `tsc --noEmit`: clean. `vite build`: no errors or warnings.
- Vitest: 14,574 passed, 1 failed, 3 skipped (1,049 files). The failure is the known
  `todoNudgeClosePhase6.test.ts > Phase 6 > Analytics reads the derived tasks before any stance…`, which is not ours.
- `versionsV11.measure.ts`: 16 locks green, 13 tests passed, 1 skipped (the screenshots test without `VV11_SHOTS`).
  Green on `versions-v11` and again on the dev line.
- The older Versions suites (v7, v8, v9): 10 tests passed.
- Query letters: `queryLettersV6` + `queryLettersV7` 24 passed, 0 failed (35 skipped by their own gates);
  `queryLettersV71` on the dev line 14 passed, 0 failed (10 skipped by their own gates, including QL71-M2, which
  needs `QL71_BASE`).

## 7. Dev bundle and line

- **Branch** `versions-v11` (Phases 1–7, `fae634250`, and this report). Pushed, not merged.
- **Dev line** `dev/line-…-vv10-qlv6-msf1-qlv7-qlv71-vv11` at `6af38994e`, pushed. It is the Query letters v7.1 line
  (`10085aee6`, which dev was serving as `index-CAhGJh7x.js`) with `versions-v11` merged (`5ba2bb482`, no conflicts)
  and one commit on top: `6af38994e`, Versions takes `MATERIALS_MARGINS`. Without that commit Versions sat 64px wider
  each side than Query letters on this line (112 vs 176 at 1512 and 1280) and VV11-1 was red. It is question 2.
- On the line, before the deploy: `tsc` clean; VV11-1…16 all green; `queryLettersV71` 14 passed; Query letters v6/v7
  24 passed; VV7-14, VV8-5/11/13 green; VV9-2/3/4/5/11 green. The first VV9 run lost its fixture seed to an emulator
  `2 UNKNOWN` error before any check ran; the rerun was green.
- **Dev hosting:** built from a clean checkout of the pushed tip `6af38994e`, deployed to scriptally-dev. Dev serves
  `index-aQO6camF.js`, which matches the build. The served `AppRoot-DBf4e-Uy.js` carries "When they went and where
  they're at" and `mat-margins`. Hosting only: no rules or functions.
- **Main and prod untouched:** no `versions-v11` commit is on `main` or `origin/main`. `release/live-1` was not touched
  (`1558cc7cf`) and nothing was deployed to prod.

## 8. Not done, and questions for Nick

Not done:
- Phone layouts (out of scope by the brief).
- The art for the `versions-batches` slot ("the Courier with a mailbag"): the slot is registered and shows the
  placeholder.
- Signing in to the deployed dev page as the pane account: the locks ran against the emulator build.

Questions:
1. The band: keep Query letters' single row (name, In use, tabs and icons on one line), or put the tabs and icons on a
   second row under the name as in the reference?
2. Versions on the dev line takes Query letters v7.1's wider margins (`MATERIALS_MARGINS`), so VV11-1 holds there. That
   commit sits only on the dev line, not on `versions-v11`. Keep it, and should it move onto `versions-v11`?
3. QL71-M2's `versions` case (`QL71_BASE` only) compares Versions against its pre-v7.1 screenshot, so any Versions
   redesign fails it. Retire that case, or re-point it at v11's look? It was left untouched, as the brief requires.
4. Should the batch columns start at the earliest version's saved month (dropping batches sent before any save), or
   at the earliest batch, as now (premise 17)?
5. The first save makes two tiles (Original plus the new version). Is that what you want, or should the Original stay
   out of the list until it has been sent?
6. Should the selected tile keep the brief's white tile with a navy ring (as now), or take Query letters' navy row?

## 9. Versions v11.1 — follow-ups and rulings (7 Dec)

Branch `versions-v11` and the new dev line
`dev/line-…-qlv71-vv11-qlv72-vv111` both point at `526fcdd1a` (the report commit after this section is added to both).
Dev serves **`index-DAhzt4X7.js`** (built from a clean checkout of `526fcdd1a`; the served hash matches the build, and
the served chunks carry `data-fold="hide"`, "Saved ", `.vv11,.mov` and `.pk39-wpg>.wpg-scroll>.p41`). **main and prod
are untouched**: no commit on `main`, `release/live-1` still `1558cc7cf`, no prod deploy, no rules deploy.

### 9.1 False premises

1. **"Move the wider-margins commit onto `versions-v11`" — the switch it uses does not exist there.** `MATERIALS_MARGINS`
   lives in Query letters v7.1 (`materialsMargins.ts`), which the branch did not have. A cherry-pick would not compile,
   so the dev line tip (`6af38994e`: v7.1's three commits and the margins commit) was merged into the branch.
2. **Dev had moved on.** While v11.1 was being built, dev was redeployed from the Query letters v7.2 line
   (`…-vv11-qlv72`, `index-DycXWhFz.js`). To keep ruling 2's agreement, that line was merged into the branch too, and the
   new dev line is the branch tip. v7.2 starts Query letters' cool page at the tab bar, which made fix A cover Query
   letters as well (premise 5).
3. **Ruling 4 is already how it is built.** `firstMonthDay` takes the earliest of the live save months and the batch
   months. Only VV11-10 changed. The fixture had no case where the save month is strictly earlier: vv7-gap's Original
   was saved 1 June with its first query on 2 June, the same month. It is now saved on 28 May; its query dates are
   unchanged.
4. **No lock asserted the white tile with a navy ring** (ruling 6). VV11-3 gains a check instead: every paint of the
   selected tile equals Query letters' selected row, read in the same run. Taking Query letters' style exactly also
   meant taking its disc rule: the navy disc (`.on`) now marks the version **in use**, as it marks the letter in use;
   v11 had it mark the selected tile.
5. **Fix A: "which element is wrong on Versions" — it is the tab, and Versions is not the only one.** Step 0, on the
   dev line, the active tab's fill against what is painted directly under it (`reports/versions-v11/recon-v11-1.json`,
   six widths; `recon-v11-1-col.json`):

   | Tab | Tab fill | Sheet under it | Equal? |
   |---|---|---|---|
   | Overview | #f2eee8 (`--ws-page`) | #f5f5f3 (`.mov`'s own ground) | no |
   | Manuscripts | #f2eee8 | #f2eee8 (the window) | yes |
   | Versions | #f2eee8 | #f5f5f3 (`.ql5p`'s ground, from the bar down) | **no** |
   | Query letters | #f2eee8 | #f2eee8 for 28px (the window), then #f5f5f3 | yes, by the strip |
   | Comparable titles | #f2eee8 | #f2eee8 | yes |
   | Packages | **#fbf9f5** (`--ws-sheet`) | #f2eee8 (the window) | **no** |

   **The cause** is the shell's list of pages that paint their own ground (`inkShell.css`, shell tabs v2). The tab takes
   `--ws-page` unless the page is on that list:
   - Versions v11 borrows Query letters' `.ql5p` root, which paints `--ws-ground-cool`, and Versions is not on the list.
     The list still names Query letters' retired `.qlp`. Query letters itself escaped only because its page began 28px
     down the sheet.
   - Overview (`.mov`) was never on the list.
   - Packages is on it as `.pk39-wpg`, but its gradient paints only while its scroller holds the old `.p41` layout. v62's
     page doesn't, so the tab was whiter than the sheet.
6. **Fix C: the chip's overlap is the fit's arithmetic, not a fixed width alone.** The chip's slot moved to the left of
   Search in Add an agent v2. The tab fit (`FolderTab` `fit`) still read it as standing to the right of the field, so it
   gave the tabs the chip's room. Step 0, where the chip overlapped a tab on the dev line (rail; only Manuscripts and
   Versions have a guide chip):

   | Width | Manuscripts | Versions |
   |---|---|---|
   | 1512 | Packages by 93px | Packages by 67px |
   | 1440 | Comparable titles 46, Packages 117 | Comparable titles 20, Packages 117 |
   | 1366 | none (chip narrower: 79px) | Packages by 83px |
   | 1280 | Packages by 56px | Comparable titles 50, Packages 117 |
   | 1200 | Packages by 15px (folded 38px square) | Packages by 15px (folded) |
   | 1100 | none | none |

   Overview, Query letters, Comparable titles and Packages have no chip.
7. **The shell's own fold locks were already partly red on the dev tip, before fix C.** ST2.1-F1 cannot hold at 1100:
   six named Materials tabs need 868px against 697px of room even with no chip. ST2.1-F3 was red with the sidebar
   pinned. Re-pointing them (9.3) was forced by fix C, but they were not green to begin with.

### 9.2 Rulings and fixes, with commits

| Item | What changed | Commit |
|---|---|---|
| Ruling 1: one-row navy bar | Unchanged. The bar is `flex-wrap`, so it wraps only when its content cannot fit (in the 1280 shots the open card is too narrow and its tabs go to a second row; at 1512 it is one row). | — |
| Ruling 2: margins on the branch | The dev line tip merged into `versions-v11` (premise 1); later the v7.2 line too (premise 2). VV11-1 6/6 on the branch and on the new line. | `135870f5c`, `10bce00b3` |
| Ruling 3: QL71-M2's Versions case | Re-pointed, not retired: a committed baseline of Versions v11 with the wider margins (`tests/e2e/fixtures/ql71-versions-v11`: edges and shots at 1920, 1440 and 1288), read on every run instead of only with `QL71_BASE`. `QL71_VBASE_WRITE=1` re-takes it. | `50fc46312` |
| Ruling 4: first column | No code change (premise 3); VV11-10 asserts one case each way, and the vv7-gap fixture save moved to 28 May. | `50fc46312` |
| Ruling 5: first save | VV11-14 now expects two tiles, the "2 versions" header row and "When they went". | `50fc46312` |
| Ruling 6: selected tile | v11's white-tile override deleted; Query letters' selected row paints it; disc `.on` = in use (premise 4). | `230fdbbcd` |
| Fix A: tab colour | `.vv11` and `.mov` join the cool rule. The Packages rule now names `.pk39-wpg > .wpg-scroll > .p41` (the painted ground). Once v7.2 landed, `.ql5p` joined the cool rule as well. | `330f5c00c`, `5fc77b587` |
| Fix B: "Saved {date}" | No word count: "Saved {date}". With one: "{words} words · saved {date}". | `ac838542e` |
| Fix C: the chip | The fit gives up the slot's width in each fold state. The ladder is: Search folds, the chip drops its label (ring and "{n} of {N}" stay), the chip hides, and only then may a tab lose its name. The folded label and the hidden chip are `position: absolute; visibility: hidden`, so the fit can still read their widths. `PILL_FOLD_W` and the 38px square are deleted. | `330f5c00c` |
| Screenshots | 1512 and 1280, re-taken on `5fc77b587` (the dev line's code). | `526fcdd1a` |

Where the chip now sits (VV11-19's readings):
- **Rail:** at 1512 the chip is named, and Search folds to make room for it. At 1280 and 1100 it is hidden.
- **Pinned:** hidden at all three widths.
- **Widening from 1100 (ST2.1-F4):** the chip comes back as its ring and count at 1364, its label returns at 1478,
  and Search stays folded through 1512.

### 9.3 Locks, red then green

The red counts are from ledgers under `reports/versions-v11/ledger/`: the `mut-v11-1-*` files and
`mut-VV11-17q-VV11-17.json`. Every mutation is injected into the page; `src/` is untouched.

| Lock | Mutation | Red | Green |
|---|---|---|---|
| VV11-3 (+ruling 6, key `VV11-3s`) | v11's white tile and no pointer, put back | 8/11: tile, pointer, name paint differ from Query letters' | 11/11 |
| VV11-10 (ruling 4, `VV11-10a`, `VV11-10b`) | (a) drop the save month's column; (b) drop the two batch-only months | 8/10: (a) opens on June, not May; (b) opens on May, not March | 10/10 |
| VV11-14 (ruling 5, `VV11-14`; `VV11-14b` keeps v11's break) | hide the header row and the section after the first save | 6/9: header row, "When they went" (and 14b's one-version check) | 9/9 |
| VV11-17 (fix A) | Versions' tab back to `--ws-page` (today's colour) | 22/24: Versions at 1512 and 1280 | 24/24 |
| VV11-17 (`VV11-17q`, after v7.2) | Query letters' tab back to `--ws-page` | 22/24: Query letters at 1512 and 1280 | 24/24 |
| VV11-18 (fix B) | lower-case "saved" | 2/4: "saved 7 Dec" | 4/4 |
| VV11-19 (fix C) | the chip forced visible at its fixed 192px | 27/37: overlaps Packages, Comparable titles, Query letters, Versions | 37/37 |
| QL71-M2 versions (ruling 3) | `QL71_BREAK=margins` (no wider margins) | 3/3 widths red: 32px against the baseline's 96px | 3/3, 0 px difference |
| ST2.1-F1 (re-pointed: Search folded, chip hidden, nothing over a tab, at 1100) | the chip drawn whole | red: drawn 191.9px, overlaps three tabs | green |
| ST2.1-F3 (re-pointed: rail named with Search folded; pinned hidden) | rail: label forced off; pinned: drawn whole | red both modes | green |
| ST2.1-F4 (re-pointed: the chip comes back, then its label, then Search) | both folds forced | red: at 1512 not named; the rung never seen | green |

Also changed: `searchFold.test.ts` reads the new fold CSS and a level-3 case.

### 9.4 Results

Each of these runs is on the branch, through the slot.
- **VV11:** all 19 locks green. On the merged code (v7.2 in) they were green again: 15 passed, 1 skipped (the screens).
- **Kept Versions locks:** VV7/VV8/VV9 10 passed. In the first combined run their seed hit the emulator's transient
  `2 UNKNOWN` write error; the rerun was clean.
- **Query letters:** QL7, QL7.1 (with the re-pointed Versions case) and QL7.2 S/E/T all passed. QL6 is retired for
  the whole file (by Query letters v7), so it always skips. That was true in v11 too: v11's "v6/v7: 24 passed" was v7's
  tests. QL72-O and QL72-P need `QL72_BASE`, which is not committed, so they were not run.
- **Shell:**
  - ST2.1: 8 passed.
  - ST2-B4 (one fill under the bar on every route): green.
  - SNV3: all passed.
  - 12 older shell checks are red on surfaces this work does not touch. I did not re-run them on the tip, so the
    following are readings of their errors:
    - S6 on /plans, /help and /dashboard.
    - C1 reads "0 tabs" on one-page places.
    - ST2-B1…B5's proof that its mutation turns red on Letters and the Dashboard (Letters' tab colour is not changed
      by v11.1).
    - C2 at 1100 on Query letters: six named tabs cannot fit there, and that page has no chip.
    - The shellV2 S1–S4, B1 and B2/B3 preconditions find their bands and banners absent.
- **Typecheck and build:** `tsc` clean; build clean (the chunk-size note only).
- **Vitest:** 14,583 passed, 1 failed: the known `todoNudgeClosePhase6`, which is not ours.

### 9.5 Screenshots (dev line code, 1512 and 1280)

`reports/versions-v11/shots/` (re-taken on `5fc77b587`; `526fcdd1a` adds only the shots):
- `everyday-*`, `workspace-*`, `results-*`, `connect-*`, `batches-*`, `archived-*`, `two-*`
- `day-one-*` and its four picture shots
- `query-letters-*`, for beside Query letters

They show the wider margins, the selected tile as Query letters' navy row, the Versions tab in the sheet's colour, and
the chip clear of the tabs. The Query letters v7.1 baseline shots of Versions (`tests/e2e/fixtures/ql71-versions-v11`)
are at 1920, 1440 and 1288. At 1440 the chip shows as its ring and "1 of 4".

### 9.6 Not done

- Fix A changed the tab colour on three Materials tabs beyond Versions: Overview and Query letters are now cool, and
  Packages is now `--ws-page`. VV11-17 requires that, but it is a visible change on pages outside Versions.
- Fix C hides the guide chip at 1280 and below (rail) and at 1512 and below (pinned). Six named tabs leave no room for
  it there, so those pages have no way into the guide at those widths.
- The 12 older shell reds above were not re-run on the dev tip, so "pre-existing" is a reading of their errors, not a
  measurement.
