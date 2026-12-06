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
