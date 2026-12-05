# Versions v9 — slide-in panel, manuscript card on the rail, three steps, day-one example — report

Branch `versions-v9`, cut from `versions-v8` at b48729b76 (the head the brief expected). Nothing merged to main;
prod untouched.

## 1. False premises found at Step 0

1. **"Nick has unzipped the pack into the repo root."** He hadn't. Neither `design-refs/versions-v9/` nor a
   `versions-v9/` folder existed in the repo. The pack was `~/Downloads/versions-v9-pack.zip` (5 Dec 14:43).
   - **Done:** unzipped into an empty scratch folder; all 15 files checked against its own `SHA256SUMS` (15 OK); copied
     to `design-refs/versions-v9/`; enrolled in `design-refs/.refhashes.json` with
     `scripts/check-design-refs.mjs --update <file>` for each file, as v8 was.
   - The check script then reported 1503 refs guarded and unchanged. The brief's stop rule (folder missing or a hash
     failing) did not trigger, because the pack existed and every hash passed.
2. **"`handleSave` (around the `saveNewVersion` call)".** There is no `handleSave`. The save is `onSaveNew`
   (`VersionsV2Page.tsx:202–232`), which calls `saveNewVersion` at :217. Otherwise as described.
3. **"`JourneyPanel` … how it handles close, Esc, the scrim, focus trap and a leave guard".** `JourneyPanel` itself
   handles only the focus trap and the scrim (details at c below). Esc, close and the "Leave without saving?" guard
   live in the Versions page's own copies of letters/v5's `Shell` and `useLeave`. The new panel uses the same pair,
   so it behaves exactly as "Which version went?".
4. **Decision 1: "Started from … one button per live version (number disc + name)".** The ref numbers Original "1".
   The app's version disc (`Disc` → v2Bits `Num`) draws Original as the book mark, and the rest by their number.
   - **Done:** the panel uses the app's disc, as "Which version went?" already does, so Original carries the book
     mark here too. Listed again in section 4.
5. **Decision 1: "Leave it blank to keep {the Started-from version's word count}."** A version can have no word
   count, and then the sentence has nothing to name.
   - **Done:** with no count known it reads "Leave it blank if you don't know it yet." This is the brief's own day-one
     line, and the line v7's panel used in the same case. No placeholder is printed. This is listed for Nick in
     section 7.

## Step 0 — recon (file:line, as at b48729b76)

- **a.** True.
  - `VersionsV2Page.tsx:387–390` renders `V8Composer` above everything in the workspace whenever a manuscript is
    loaded, so it shows in both the day-one and the filled states.
  - The draft lives on the page (:130). `onSaveNew` (:202–232) builds ONE `saveNewVersion` batch from it: name
    (:205), changes with the half-typed one folded in by `addChanges` (:208), the parent via `fromOf` (:210), and the
    word count copied from the parent (:212).
  - The switch is applied with v7's `keepInUse`, and the batch goes through `write` (:220), so Undo is the snapshot.
- **b.** True.
  - In `v8/V8Composer.tsx`: `ComposerDraft` (:25), `EMPTY_DRAFT` (:33), `ComposerErr` (:34), `TIP_FROM` (:37),
    `TIP_CHANGES` (:38), the error words (:39) and `fromOf` (:63).
  - In `lib/versionsV8.ts`: `changesHint` (:33), `pastedChanges` (:39) and `addChanges` (:44).
- **c.** `letters/v5/LetterJourneys.tsx:299` is `JourneyPanel`, a thin wrapper around `shell/SidePanel` (:58–100).
  - **Focus trap:** `useDrawerFocus(ref, true, { modal: true })`. Focus moves in on open and back to the opener on
    close, Tab is held inside, and the page is inert.
  - **Scrim:** `SideScrim` at .45. A press on it dispatches the Escape key.
  - **Close, Esc and the leave guard:** in `versions/v7/V7Journeys.tsx`.
    - `Shell` (:25) holds FlowHead's two-line heading, the hawk (`ARCHIVIST`), the close button, the "Leave without
      saving?" strip with Keep going / Leave it, and the footer.
    - `useLeave` (:50) asks before closing when there is unsaved input, and shakes the panel.
    - `PickThemPanel` (:75) wires Esc with `useEscapeLayer(…, ESC_LEVEL.drawer)`: Esc closes the strip first, then
      tries to close the panel.
- **d.** True.
  - `V8Columns.tsx:256` draws `VFunnel` under the figure, with `base={scaleMax}`.
  - `v7/V7Tree.tsx:172` draws `VFunnel` in every card, with `ghost={!c.sent}`.
  - Repo-wide there are **no other callers** of `VFunnel`. `scaleMax` is made at `VersionsV2Page.tsx:115` and read
    only by those two (:396, :416).
  - `FUNNEL_FILLS` (`V7Parts.tsx:28`) is read only by `VFunnel`. Its source line is also read by
    `src/lib/stageColours.test.ts:349`, a check that the funnel's fills come from `STAGE_COLOURS`.
- **e.** All in `V8Columns.tsx`.
  - "Your versions, side by side", its line and the "1–3 of 5" count with the two arrows are one `SectionHead`
    (:134–141); the count and arrows are its children (`ws-nav`, hidden while every column fits).
  - The notice comes next (:142), then the rail with the navy chip (:143, `v8-bk`, `data-vv8="rail-chip"`), then the
    columns (:144).
- **f.** With no versions (`fresh`, :116) the page renders the header, `V8Composer` in its first-save form (`first`:
  no Started from, no switch, and the earlier-queries note when queries are out), then `V7DayOne` (`V7Parts.tsx:64`),
  the three step cards. There are no columns, tree or timeline.
- **g.** The locks that read what v9 changes (what happens to each is in section 3):
  - **The card:** VV8-1 (order and the card's pink break), VV8-4, VV8-5, VV8-6, VV8-7, VV8-12 (its `title` sweep
    covers the card), VV8-13 (the two "i" buttons are the card's), VV8-15 (gaps from the card) and VV8-17.
  - **The heading:** VV8-15 (three 32px headings) and VV8-16 (notice under the heading).
  - **The chip:** none reads it.
  - **The funnel:** VV7-7 (one scale across the tree's funnels) and VV7-2 (card height and containment; the rows
    must still fit).
  - **Unit tests:** `versionsPageSmoke.test.tsx` and `firstSave.test.tsx` render the card.
- **h.** `onSaveNew` (:221–231), after the write:
  1. clears the draft and the error;
  2. `setPicked(id)` selects the new column;
  3. `revealOn(id, true, true)` makes V8Columns' reveal effect (`V8Columns.tsx:115–124`) scroll the columns sideways
     to it, scroll the page to it (`pageTo`) and focus its `add-in` ("Add a change");
  4. `tick("add")` updates the guide;
  5. `stampOn(id, "Saved")` puts the Postmark on that column's tile (:250);
  6. `showToast` shows `firstSaveMessage(…)` or "{name} saved." with Undo = the snapshot.

### The example's fixed data

The ref builds its example from seeded functions (`PRESET.every()` and `gen()`), and I ran those to get the data. I
copied `dt`, `iso` and the data block (lines 683, 686, 717–748) out of the ref into a scratch script and ran it in
node. It reproduces the ref's figures exactly:

| Version | Sent | Asked for more |
|---|---|---|
| Original | 14 | 1 |
| Wedding first | 12 | 3 |
| Shorter first chapter | 9 | 3 |

It also gives every query's agent name, agency, stage, date and sample. Those are written into the code as a
constant (Phase 5). The example never reads the writer's data or Firestore.

## 2. Per phase — what changed, with hashes

All on `versions-v9`.

| Phase | Commit | What changed |
|---|---|---|
| 1 | `2cdd875e8` | The pack enrolled in `design-refs/versions-v9/` (15 files, every hash checked against the pack's `SHA256SUMS`) and in `design-refs/.refhashes.json`; this report's Step 0. |
| 2 | `01357125f` | **The slide-in panel replaces the card.** New `v9/V9NewVersion.tsx`; `v8/V8Composer.tsx` deleted, with its draft type, errors, tips and `fromOf` moved into the panel's file, not forked. The page's `Journey` gains `{kind:"new"}`. Four doors open it: the header's "+ New version", a tile's "New version from this" (Started from preset), the ghost column, and (Phase 5) the day-one card. Save validates, writes one batch, closes the panel, then selects, reveals and stamps the new column and shows the toast with Undo, as v8's save did. |
| 3 | `87f5accee` | **Section opening.** The "Your versions, side by side" heading is gone, and the section is labelled by the manuscript card's title. The navy rail chip is replaced by the manuscript card (`.v9-msc`: title, then "{words} words · querying since {day}"), with the "1–3 of 5" count and arrows on the same row. |
| 4 | `c32014f1a` | **Three steps replace the funnel** in the columns and in every sent tree card: new `v9/V9Steps.tsx` (Replied / Asked for more / Asked for the full; each bar is count ÷ sent). `VFunnel`, `FUNNEL_FILLS`, `GHOST` and `scaleMax` deleted; the funnel CSS deleted. `stageColours.test.ts` now reads the steps' fills. |
| 5 | `d7477084b` | **Day one.** `v9/V9DayOne.tsx`: the first card ("+ New version" opens the panel), the three step cards, then the example. The example is "The Glass Orchard", three versions and 35 queries reproduced from the ref's own generator (`v9/versionsExample.ts`), drawn through the real `buildRows` and `versionsModel` in memory. It is wrapped `inert` and `aria-hidden`, its handlers do nothing, and it never reads the writer's data or Firestore. |
| 6 | `de1501078` | Locks VV9-1…11, the VV7/VV8 locks re-pointed or retired (`tests/e2e/RETIRED-versions-v9.md`), and the screenshots. |
| 6 (follow-up) | `e42de848d` | VV9-9 also shoots the example in view (`09b-day-one-example-*`). Spec and screenshots only. |

## 3. Locks

`tests/e2e/versionsV9.measure.ts`, on the emulator (`npm run e2e:emu`). Each lock's named break is applied in the page
by `VV9_MUTATE`; nothing in `src/` changes. Green = the unmutated run; red = the readings left green under the break.

| Lock | What it asserts | Break | Green | Red |
|---|---|---|---|---|
| VV9-1 | no Making changes card in any state; "+ New version" opens the panel with focus in Name | a card injected into the page | 7/7 at both widths | 4/7 at both |
| VV9-2 | "New version from this" on version N opens the panel with N pressed | the tile's button opens the plain panel | 5/5 | 4/5 |
| VV9-3 | Enter adds a change; a three-line paste adds three; Backspace recalls the last | paste swallowed | 5/5 | 2/5 |
| VV9-4 | Save: panel closes, new column selected and in view, SAVED postmark, cursor in its "Add a change", Undo removes it | scrolling disabled | 9/9 | 8/9 |
| VV9-5 | Esc with a name asks "Leave without saving?"; Keep going keeps it; Esc with nothing typed closes | Esc closes unconditionally | 6/6 | 3/6 |
| VV9-6 | no "side by side" heading; the manuscript card first on the rail with the title; the count on the rail's row | the old heading injected | 7/7 at both | 5/7 at both |
| VV9-7 | step rows equal the fixture's figures; each bar within 1px of count ÷ sent; no funnel svg | bars scaled to the most-sent version | 27/27 at both | 21/27 (1512), 22/27 (1280) |
| VV9-8 | tree cards one height, steps above the foot, one line each; no sideways scroll | one card's steps stacked | 7/7 at both | 6/7 at both |
| VV9-9 | day one: first card, steps, example heading; "The Glass Orchard", not the writer's title; Tab never inside; clicks write nothing | `inert` removed | 13/13 at both | 10/13 (1512), 11/13 (1280) |
| VV9-10 | after the first save the example is gone; Undo brings day one back | the example re-attached | 9/9 | 6/9 |
| VV9-11 | Name, the change field and Word count at least 44px tall | the fields squashed | 3/3 | 1/3 |

VV9-5 and VV9-10 were proved red in their own run (`VV9_MUTATE=VV9-5,VV9-10`); the others under `ALL`. Every ledger is
in `reports/versions-v9/ledger/` (`mut-…` for the red runs).

**Re-pointed** (still in `versionsV8.measure.ts`; red under `VV8_MUTATE=VV8-1,VV8-5,VV8-12,VV8-13,VV8-15,VV8-16`, both widths):

| Lock | Now asserts | Green | Red |
|---|---|---|---|
| VV8-1 | columns → tree → timeline → shelf, no card; no hatched pink (now on the manuscript card) | 4/4 | 4/5 |
| VV8-5 | Save with no name / no change shows the panel's footer error, writes nothing, moves focus | 4/4 | 4/6 |
| VV8-12 | no `title` in the columns | 9/9 | 1/9 |
| VV8-13 | the panel's two "i" buttons show the ref's text | 4/4 | 0/4 |
| VV8-15 | two 32px headings (tree, timeline); gaps from the columns down | 8/8 | 5/6 |
| VV8-16 | notice → manuscript card → columns | 3/3 | 1/4 |

The unmutated locks under the same break list stayed green (VV8-2, 3, 9, 10), so each break touches only its own lock.

**Retired:** VV8-4 → VV9-3; VV8-6 → VV9-4; VV8-7 (the panel is modal, so no column can be picked mid-draft; VV9-5
checks a reopened panel starts clean); VV8-17 → VV9-11; VV7-7 (one funnel scale) → VV9-7; the VV8 screens test → VV9's
screenshots. Their stale ledgers are deleted. VV7-2 is kept and now holds the steps. The full table is
`tests/e2e/RETIRED-versions-v9.md`.

## 4. Screenshots beside the ref

Ours: `reports/versions-v9/shots/`; the ref: `design-refs/versions-v9/screens/`. Same names, 1512 × 900 and 1280 × 800.

| Ours | Ref |
|---|---|
| 01-everyday-1512 / -1280 | 01-everyday-1512 / -1280 |
| 04-tree-steps-1512 | 04-tree-steps-1512 |
| 05-panel-empty-1512 | 05-panel-empty-1512 |
| 06-panel-changes-and-tip-1512 | 06-panel-changes-and-tip-1512 |
| 07-panel-leave-1512 | 07-panel-leave-1512 |
| 08-saved-1512 | 08-saved-1512 |
| 09-day-one-1512 / -1280, 09b-day-one-example-1512 / -1280 | 09-day-one-1512 / -1280 |
| 10-day-one-panel-1512 | 10-day-one-panel-1512 |
| 11-just-started-1512 / -1280 | 11-just-started-1512 |
| 12-new-from-this-1512 | 12-new-from-this-1512 |

The ref's 02 (manuscript card and steps, close up) and 03 (scrolled) are covered by our 01 and by VV9-6/7. There is no
1280 ref for 11; ours is extra.

Differences, each with its reason:

1. **Version discs.** The ref numbers Original "1" and the next ones 2, 3. The app's disc draws Original as the book
   mark and the rest from 1, everywhere (columns, tree, the "Which version went?" panel). The new panel's Started from
   chips use the same disc so the page reads one way. (Section 1, item 4.)
2. **Sample names.** The ref has "First three chapters"; the app has "First 3 chapters". That is
   `formatQueryMaterial`, used on every page; not changed here.
3. **The panel's second heading line** uses the shared FlowHead style that "Which version went?" uses, not the ref's
   slightly lighter grey. One panel style across the page.
4. **After a save (08)** the new column's tile sits just under the sticky slim header, so the top of the SAVED
   postmark is partly covered. This is v8's existing `pageTo` scroll; VV9-4 checks the column is in view and the
   postmark is on it, but not that the postmark is clear of the header.
5. **The word-count hint** with no count known reads "Leave it blank if you don't know it yet." (Section 1, item 5.)
6. **Text in the example's tiles** is the app's own components over the ref's data, so line breaks, word wraps and
   the "Who it's gone to" rows match the live page rather than the ref's mock-up. The figures match the ref exactly.

## 5. Vitest and measures

- **tsc:** 0 errors. **Build:** clean (the chunk-size note only).
- **Vitest (versions-v9):** 1 failed | 14465 passed.
- **Vitest (the dev line):** 1 failed | 14482 passed.
- The one failure is **`todoNudgeClosePhase6`**, the known pre-existing failure; not ours and left alone.
- **New unit tests:** `V9Steps.test.tsx`, `versionsExample.test.ts`. Re-pointed: `firstSave.test.tsx`,
  `versionsPageSmoke.test.tsx`, `stageColours.test.ts`.
- **Measures on the dev line** (VV7 + VV8 + VV9 together): 23 passed, 63 ledgers, all green.

## 6. Dev bundle and dev line

- Before: dev served `index-BKD41oRP.js` (the `…-vv8h-mov31` line at 9229f0bff), checked inside the deploy command.
- Merged `versions-v9` onto that line as
  `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1-tw1-vv8-mov3-tw11-vv8f-vv8h-mov31-vv9`
  (pushed, tip `d0ceb4901`). One conflict: `reports/versions-v8/ledger/VV8-6.json` (v9 deletes it), resolved by
  deleting it.
- Built from a clean detached checkout of that pushed tip (`npm run build:dev`), and deployed to hosting only on
  `scriptally-dev`.
- **Dev now serves `index-Ch9EX3xh.js`**, the same as the build.
- **main and prod are untouched.** Nothing merged to main. No rules or functions deployed.

## 7. Not done, and questions for Nick

Not done:
- No sign-in check by hand on https://scriptally-dev.web.app. The locks ran on the emulator build of the same line.

Questions:
1. **Original's disc in Started from:** keep the book mark (as the rest of the app), or number it 1 as the ref does?
2. **The word-count hint** when no count is known: is "Leave it blank if you don't know it yet." right?
3. **What makes the panel "dirty"** (and so asks "Leave without saving?"): today it's anything typed or added. Choosing
   Started from or the switch doesn't count. Should either?
4. **The SAVED postmark** sits partly under the sticky header after a save (section 4, item 4). Should the reveal
   scroll leave room for the header? That is v8's scroll, so I left it.
5. **`funnelGeometry`** in lib still has its own tests, but nothing draws it now. Delete it?
