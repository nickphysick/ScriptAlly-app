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
