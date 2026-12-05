# Versions v8 — the workspace (desktop) — report

Branch `versions-v8` (tip after this report: see `git log`; code complete at efcd81e16, follow-ups at 2b7473ad5,
heading copy at e84fa3638).
Dev line `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1-tw1-vv8-mov3-tw11-vv8f-vv8h`
@ 27589418c (pushed). **Dev serves `index-CnAFTp6L.js`** (hosting only, 5 Dec, after the heading copy change). Earlier
deploys: `index-CZ424p0g.js` (`…-tw1-vv8` @ 1f30c26ca), then `index-Dpbw03jt.js` (`…-tw11-vv8f` @ 4c4c78915). Nothing merged to main; prod untouched.

## False premises (named before any fix)

1. **"Cut from the line dev serves" would carry Versions v7 as built, rounds 2 and 3.** It did not. At Step 0 dev
   served `…-qlh1-cv51-mov2-ncp1` @ c0701d69c (`index-7b4EQl7d.js`), which carried v7 rounds 1–2 only: round 3
   (79455df84 — the Picker's italic line removed, Withdrawn off the timeline) had never been merged onto the dev line.
   Fixed by merging versions-v7 into versions-v8 first (488b7d89d). Round 3 reaches dev with this deploy.
2. **The line dev serves stays put for the session.** It moved: by the end dev served `…-ncp1-tw1` @ cfd35339c
   (`index-CdlKwMEJ.js`, To-do welcome v1, deployed 5 Dec by another session). v8 was merged onto that line, not the
   one recorded at Step 0; the deploy was guarded on `index-CdlKwMEJ.js` still being served.
3. **"Samples sent" needs data the page doesn't have.** It doesn't need new data. The opening sample is each query's
   `materialsWanted` sample item. A partial sent after a request is the Partial Sent rung on the activity log
   (`lib/analytics` `stageMs`). The full is `fullSentMs`. No stored field was added. But v7's fixture had none of
   these, so it was extended (below) before VV8-9 could read anything.

## Step 0

- **0a** `design-refs/versions-v8/` verified against its SHA256SUMS (the HTML and screens 01–13) and enrolled in
  `design-refs/.refhashes.json` (f76b10405).
- **0b** Dev line recorded (premise 1); `versions-v8` cut from it; v7's parts confirmed present (V7Tree, V7Timeline,
  V7Open, V7Journeys, V7Parts, lib/versionsV7, the VV7 spec and fixture).
- **0c** Samples: see premise 3.
- **0d** Component inventory, reused rather than redrawn:
  - from letters/v5: `QlPop`, `Postmark`, `StagePill`, the `I` icons and `JourneyPanel`;
  - from v7: `V7Tree`, `V7Timeline`, `Disc` and `VFunnel`;
  - `chipIcon`, `MaterialIcon`, `materialIconKind`, `ArtSlot`, `openQueryPanel` and `queriesForIds`.
  - New: two icons the app's set lacked ("New version from this" as a branch, Archive as a box).
- **Baselines, before any edit:** tsc 0, build 0, Vitest 1 failed (`todoNudgeClosePhase6`, unrelated, present
  throughout) | 14439 passed, VV7 all green (10 passed). One slip: I wrote the first v8 lib files while the baseline tsc
  was running. They were moved out at once; tsc had already listed its files, and build and Vitest hadn't started.

## What was built

| Phase | Commit | What |
|---|---|---|
| P1 | 020f97b56 | `lib/versionsV8.ts`: change list, paste, column order and words, "1–3 of 5", `samplesSent`; 17 tests, red first (16/17 failed against a stub) |
| P2 | f8e45d2a5 | The Making changes card (`v8/V8Composer.tsx`); v7's New version panel retired; three ArtSlot placeholders |
| P3 | 04c1aed05 | The columns (`v8/V8Columns.tsx`): heading and nav, notice, rail, five rows, in-place edits, swap popover; V7Open and the Picker retired |
| P4 | 8708338c9 | Tree container and timeline head with headings and art; spacing; selection wiring; the founding band removed from this page |
| P5 | efcd81e16 | VV8-1…16, the retired and re-pointed VV7 locks, the extended fixture, docs; the card's fields fixed |

## Locks — red, then green

Breaks are applied in the page (`VV8_MUTATE`); nothing in src/ changes. **Red:** `VV8_MUTATE=ALL`, one run, 8 failed.
VV8-11 hung on a toast its break prevents, so toast reads now time out, and it was proved red alone (`VV8_MUTATE=VV8-11`).
**Green:** a clean run, then again on the merged dev line.

| Lock | Break | Red (1512 · 1280) | Green |
|---|---|---|---|
| VV8-1 order, no founding band, no hatched pink | hatched pink on the card | 3/4 · 3/4 | 4/4 · 4/4 |
| VV8-2 three in view, no overflow, in-use in view | columns 600 wide | 2/4 · 2/4 | 4/4 · 4/4 |
| VV8-3 five rows in order, tiles ±1 | one tile 190 tall | 5/6 · 5/6 | 6/6 · 6/6 |
| VV8-4 Enter ×2 + paste ×3 = 5; Backspace returns the last | paste blocked | 1/4 | 4/4 |
| VV8-5 inline errors, nothing written | error line hidden | 2/4 | 4/4 |
| VV8-6 saved → column, selected, in view, cursor in its add box | the add box refuses focus | 5/6 | 6/6 |
| VV8-7 typed values survive selecting a column | the click clears Name | 3/4 · 3/4 | 4/4 · 4/4 |
| VV8-8 add / remove write once; Undo; no remove on the last | a remove button on the last | 4/9 | 9/9 |
| VV8-9 opening samples sum to sent; labels are the formatter's | a count +1 | 15/17 · 15/17 | 17/17 · 17/17 |
| VV8-10 "{n} queries" = figure = fixture; no Withdrawn | a row marked Withdrawn | 9/10 · 9/10 | 10/10 · 10/10 |
| VV8-11 the swap moves a query; everything follows; Undo | option clicks blocked | 8/13 | 13/13 |
| VV8-12 icon labels on hover and keyboard focus; no title | labels transparent | 1/9 · 1/9 | 9/9 · 9/9 |
| VV8-13 both "i" texts on hover and keyboard focus | tips not displayed | 0/4 · 0/4 | 4/4 · 4/4 |
| VV8-14 tree and timeline select the same column; navy path | timeline clicks blocked | 5/9 · 5/9 | 9/9 · 9/9 |
| VV8-15 headings 32px Special Elite; gaps ≥ 80 | the tree's gap 24 | 7/8 · 7/8 | 8/8 · 8/8 |
| VV8-16 notice between heading and columns | notice moved under the columns | 2/3 · 2/3 | 3/3 · 3/3 |

Ledgers are in `reports/versions-v8/ledger/` (`mut-*` are the red runs).

**On the merged dev line** (f4b9fc14a + readings): every VV8 and surviving VV7 ledger green, 53 of 53, 15 passed;
tsc 0; build 0; Vitest only the baseline's failure (14458 passed).

## Retired locks

Full table: `tests/e2e/RETIRED-versions-v8.md`.

- **Retired:**
  - VV7-9 (open sheet) → VV8-14;
  - VV7-13 (panel) → VV8-4, 5, 6;
  - VV7-17 (Picker) → VV8-11;
  - VV7-18 (open sheet's {n}) → VV8-10;
  - v7's screens test → VV8's screenshots.
- **Re-pointed:**
  - VV7-12: Archive is the column's icon button.
  - VV7-14: Pick them is on the v8 notice.
  - VV7-8's first check was briefly re-pointed to allow a 22px sideways scroll at 1280. Follow-up 1 restored it: no
    tree scroll at 1280 or 1512.
- **Kept unchanged:** VV7-1–7, 10, 11, H1 and H2. All are green.

## Deleted components

- `v7/V7Open.tsx`.
- `V7Journeys` `NewVersionPanel`.
- From `V2Overlays.tsx`: `Picker` and `PickRow`.
- From `V7Parts.tsx`: `V7Founding` and `V7Notice`.
- From `v2Bits.tsx`: `Chevron` and `longDay`.
- Their rules in `versionsV7.css`: the open sheet, the founding band (the page's last hatched pink) and `.v7-notice`.

Each was grepped for a remaining user before it went.

## Screenshots

In `reports/versions-v8/shots/`: every ref screen at 1512 (`01-everyday` … `13-day-one`) and `01-everyday-1280`.
They caught one bug the locks didn't: the card's Name and Started from rendered a few pixels tall (the shared input
rule's `flex: 1` in a column flex). It is fixed in P5 and the shots are re-taken. VV8-17 now locks the field heights (follow-up 3).

## For Nick

- **Data gaps:** none stored.
  - Samples are read from what each query already holds.
  - A query logged without a sample item is counted on a last line, "No sample recorded" (follow-up 2), so a
    column's lines always sum to its sent.
- **Copy that differs from the ref, or the ref left open:**
  - The tile edit's empty-name error reuses the card's "Give it a name first." (v7's pencil said "Give it a name.").
  - The tile edit's failures use v2's words ("You already have a version called this." / "That didn't save. Check your
    connection and try again.").
  - The ghost column's "Making changes?" is set at 26px to match the card (the ref's ghost is 20).
- **Behaviour carried from the ref:** "How your versions connect" and "When each version went out" show only when
  more than one version is live.
- **Art:** the three slots (`versions-making-changes`, `versions-connect`, `versions-went-out`) are placeholders until
  the Scribe, hawk and Courier art lands.

## Follow-ups (5 Dec, after the first deploy)

Commit 2b7473ad5 on `versions-v8`. Each lock was proved red before its fix; the readings are in
`reports/versions-v8/ledger/` and `reports/versions-v7/ledger/`.

| # | What | Red | Green |
|---|---|---|---|
| 1 | Tree container side padding 16 below 1320 wide (28 above). V7Tree already lays out against the box's inner width, so the box gains 24px: 1070 → 1094 at 1280, enough for four columns over 216. VV7-8's first check is strict again: card ≥ 216, `data-scroll="false"`, scrollWidth ≤ clientWidth + 1 | VV7-8 at 1280: 4/5 (box 1070, scroll true). 1512 was already green, and nothing is clipped there with the fixture's four generations | 5/5 · 5/5 |
| 2 | Samples sent: when some of a version's queries record no opening sample, a last line "No sample recorded" with that count, in the same row style (an empty icon square, same tint). The fixture now gives every 7th query a Query Letter only. VV8-9 asserts opening lines + this line = sent, the line is last, and the fixture has at least one such version; VV8-11's samples check uses the same sum | VV8-9: 16/22 · 16/22; VV8-11 red on the sums; unit 2 failed | 22/22 · 22/22; unit 19/19 |
| 3 | VV8-17: the Making changes card's Name, Started from and change fields are each at least 44px tall at both widths. Break: the shared `flex: 1` back on the card's fields | 1/3 · 1/3 (Name and Started from 24px) | 3/3 · 3/3 (44.0 each) |

**False premise, named:** "Re-merge onto the line dev serves" named a line that moved twice during this work. At the
start dev served `…-tw1-vv8-mov3` @ 2880f51f4 (`index-CeCA9TYS.js`, Materials overview v3). I merged there
(`…-mov3-vv8f` @ 8abbbdc78, pushed, every lock green). But the guarded deploy found `index-Cce5H1lq.js`: To-do welcome v1
had deployed `…-mov3-tw11` @ 40587a622 meanwhile. The guard stopped the deploy. `…-mov3-vv8f` was never deployed and
is stale. It is now deleted, locally and on origin.

**On the line dev now serves** (`…-mov3-tw11-vv8f`; merge 5b4cb75a7, readings 4c4c78915): tsc 0, build 0, Vitest only
the baseline's failure (14473 passed). Every VV8 and VV7 lock: 15 passed, with the screens test skipped
(`VV8_SHOTS` unset), and all 55 ledgers the run writes are green. Deployed from a clean checkout of 4c4c78915, guarded
on `index-Cce5H1lq.js`. **Dev serves `index-Dpbw03jt.js`.**

## Heading copy change (5 Dec)

Commit e84fa3638 on `versions-v8`. It supersedes the heading in design-refs/versions-v8; the frozen ref is not edited.

- The Making changes card's heading "Making changes?" is now "Create another". On day one (no versions yet, the
  card's first-save form) it reads "Create your first version".
- The dashed placeholder column (fewer than three versions) is headed "Create another".
- The line under the card's heading ("Save a new version of your manuscript here.") is unchanged, and so is the
  section's aria-label ("Save a new version"). The art slot's internal name (`versions-making-changes`) is never shown
  to the writer, so it stays.
- **Tests:** no e2e lock read the old heading. `firstSave.test.tsx` did and is re-pointed. `versionsPageSmoke.test.tsx`
  now asserts all three headings, with a new fewer-than-three case for the placeholder column. Red first: 4 failed;
  green 8/8.

**On the line dev now serves** (`…-tw11-vv8f-vv8h`; merge 194e20cdc, readings and shots 27589418c): tsc 0, build 0,
the Versions unit tests 27/27. Every VV8 and VV7 lock: 16 passed, screenshot test included, and all 55 ledgers the run
writes are green. The shots are re-taken: 12 shows "Create another", 13 shows "Create your first version". The built
bundle carries the new heading and no "Making changes?". Deployed from a clean checkout of 27589418c, guarded on
`index-Dpbw03jt.js`. **Dev serves `index-CnAFTp6L.js`.** The stale `…-mov3-vv8f` branch (8abbbdc78) is deleted.
