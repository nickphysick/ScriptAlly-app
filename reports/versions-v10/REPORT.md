# Versions v10 — the wide manuscript card and roomier columns — report

Branch `versions-v10`, cut from the dev line dev was serving (`…-mov31-vv9` @ d0ceb4901). Nothing merged to main;
prod, rules and functions untouched.

## 1. False premises found

1. **"With n more … the rows' counts add up to the version's sent total."** They don't, and can't. "Samples sent"
   lists the opening sample each query went with, **and** the later sends after a request ("First 50 pages",
   "Full manuscript"), each as its own row. So the rows sum to more than sent (Original: 4+4+4+1+2 = 15 rows' worth
   for 14 sent). The identity that holds, and that VV8-9 already locks, is **opening-sample rows + "No sample
   recorded" = sent**. VV10-9 checks that identity after "and n more" is opened.
   - **Done:** nothing in the page changed for this. The lock reads the true identity.
2. **"The manuscript title-page drawing from the Materials overview's step 1 if it is a shared component."** It
   isn't one. Step 1 is an illustration slot (`ArtSlot name="materials-step-manuscript"` with a stand-in image), not
   a drawing component.
   - **Done:** the small tilted title page is drawn in CSS exactly as the ref's `.mw-tp`.
3. **"Between 1281px and 1400px use the ref's tighter header padding."** The ref's rule is `@media (max-width:1400px)`,
   so it also applies at 1280 and below.
   - **Done:** I kept the ref's rule. At 1280 it is what keeps the headers whole (measured).
4. Not a premise, but a trap for the next session: **`npx tsc --noEmit` runs out of heap at the default limit** on
   this line. It needs `NODE_OPTIONS=--max-old-space-size=8192`. Also, plain `vite build` builds the landing bundle
   only; the app bundle is `--mode development`.

## 2. Line, branch, commits, bundle

- **The line dev served at Step 0:** `dev/line-vv7-…-vv8h-mov31-vv9` @ d0ceb4901, bundle `index-Ch9EX3xh.js`
  (curl'd).
  - It contains `origin/versions-v9` (merge-base check).
  - A dev build of d0ceb4901 in my worktree reproduced `index-Ch9EX3xh.js` byte-for-byte by name.
- **The branch:** `versions-v10`, pushed. The new line is `dev/line-…-mov31-vv9-vv10`, pushed, the same commits.
- **The commits:**

  | Commit | What |
  |---|---|
  | b4f6cb2e8 | Step 0: the ref in, SHA256 3e3628cf…893bb29 checked, enrolled in `.refhashes.json` |
  | 0cac1b430 | Phase 1: the wide manuscript card |
  | 2265cd7ad | Phase 2: roomier columns |
  | 723581dd5 | Phase 2 fix: day one's example fits at 1280 (found by VV10-4) |
  | 94e05dff0 | the VV10 locks; VV9-6, VV8-8, VV8-9/11, VV9-9 re-pointed; ledgers and screenshots |
  | (this report) | the report |

- **The deploy:**
  - Dev now serves **`index-l4L9r_o_.js`**.
  - It was built from a clean detached checkout of the pushed line tip 94e05dff0.
  - Hosting only, `--project scriptally-dev`.
  - The served-hash check was an `|| exit` before the build, again before the deploy, and after it (served =
    built).

## 3. Baseline against final

| Gate | Baseline (d0ceb4901) | Final (94e05dff0) |
|---|---|---|
| tsc (8 GB heap) | 0 errors | 0 errors |
| build `--mode development` | clean, `index-Ch9EX3xh.js` | clean, `index-l4L9r_o_.js` |
| Vitest | 1 failed · 14482 passed · 3 skipped (1042 files) | 1 failed · 14484 passed · 3 skipped (1043 files) |

- **The one Vitest red is the same before and after:** `todoNudgeClosePhase6.test.ts` (known).
- **+2 tests net:** `versionsV10.test.ts` adds 4, and `columnSub`'s 2 were deleted with the function.

**Locks changed, and why:**

- **`versionsPageSmoke.test.tsx`:** v9's `ms-line` "querying since 10 Sep" became v10's chips (Adult, Thriller)
  and lines ("Querying since 10 Sep", "2 queries across 3 versions").
- **`versionsV8.test.ts`:** the `columnSub` tests were deleted with `columnSub`, because the header line it wrote is
  gone.
- **VV9-6:** the rail is now the wide card.
  - It checks the first line "Querying since {d Mon}" and the second "{sum} queries across 5 versions".
  - It checks that the count is inside the card and that there is **no rail line**.
  - v9's reading "the rail line stops before the count" is retired with the line.
- **VV8-8:** clicks "+ Add a change" before filling the field.
- **VV8-9 / VV8-11:** every samples reading opens "and n more" first (`openMore`).
- **VV9-9:** the example's click sweep presses "+ Add a change" where it pressed the field.
- **VV9-4 is unchanged and green.** After a save the cursor is still in the new column's "Add a change": a focused
  reveal now opens the field first.

On this line VV7 (all), VV8 (all), VV9 (all) and VV10 (all) are green.

- One combined run hit the emulator's seed-time `2 UNKNOWN` in VV8's and VV9's fixture seed, after earlier suites
  had seeded in the same emulator session.
- Re-run alone in a fresh emulator, VV8 and VV9 were 17 passed, 0 failed.

## 4. Recon (Step 0)

1. **The ref:** green. It was not in the repo; I took it from `~/Downloads/versions-v10-pack.zip`.
   - Its SHA256 is 3e3628cfab3d069a72c9cb759caa27976d86cb5cd3d972190bb1551b7893bb29, a match.
   - It is committed at `design-refs/versions-v10.html`.
   - Against `versions-v9.html` it adds only the v9.1 card, the v9.1 columns, the v9.3 slips and the v9.4 room CSS,
     plus their markup and the mock-control handler.
2. **The line:** green. Dev served `…-mov31-vv9` (`index-Ch9EX3xh.js`), and it contains v9.
   - From the code on that line: the manuscript card sits on the rail above the columns, the three result rows are
     in each column (`V9Steps`), and New version is the slide-in `V9NewVersion` panel.
   - The deployed page itself needs a sign-in, which is the one thing left (section 8).
3. **The v9 files:**
   - **Page:** `src/components/versions/VersionsV2Page.tsx`.
   - **Card, rail, pager and columns:** all in `v8/V8Columns.tsx` (`V8Columns` with the rail and pager; `V8Column`
     with its five `data-row` sections).
   - **Icons and pageTo:** `v8/V8Parts.tsx`.
   - **The steps:** `v9/V9Steps.tsx`.
   - **Day one:** `v9/V9DayOne.tsx`, with the example data in `v9/versionsExample.ts`.
   - **CSS:** `v8/versionsV8.css` and `v9/versionsV9.css`.
   - **Locks:** `tests/e2e/versionsV7/V8/V9.measure.ts` and `versionsPageSmoke.test.tsx`, plus
     `V9Steps.test.tsx`, `versionsExample.test.ts` and `lib/versionsV8.test.ts`.
4. **Age category and genre:**
   - Both come from `Manuscript.ageCategory` (shown as stored) and `Manuscript.genre` (an id, labelled by
     `lib/genres` `genreDisplay` with the user's personal genres, as `AllManuscripts.tsx` does).
   - **"Querying since" was already derived on the page:** `railLine`, the earliest `sentDay` of the manuscript's
     queries.
   - **The total was not derived.** It is now the sum of each live column's own listed count (Withdrawn left out,
     exactly as the column's "{n} queries"). The new code is `lib/versionsV10.ts` `msSide`.
5. **False premises:** section 1.

## 5. Measurements

On the rendered page over the emulator (`npm run e2e:emu`, vv7Emu's books), at 1512×982, 1440×900 and 1280×800.
"Five versions" is vv7-ms, "two" is vv7-early, and "day one" is vv7-pre's example.

Ledgers are in `reports/versions-v10/ledger/`.

| Lock | Check | Result |
|---|---|---|
| VV10-1 | card spans first column left → last visible column right, ±1 | 6/6 per width |
| VV10-2 | each connector from the card's bottom edge to the column's top, ±1; ring on the edge; selected navy, others not | 44/44 per width |
| VV10-3 | no second border inside any column | 10/10 per width |
| VV10-4 | card texts, names, words and dates whole (strict clip test); words/date clear of the buttons; every text inside its column | 52/52 per width |
| VV10-5 | all columns in a row the same height ±1 (example: 720) | 4/4 per width |
| VV10-6 | first five query rows whole in every list of a version with ≥ 5 queries | 5/5 per width |
| VV10-7 | three 60-character changes: slips wrap (≥ 2 lines), nothing overflows the slip or the column; the run restores the changes | 8/8 |
| VV10-8 | "+ Add a change" opens the field with the cursor in it; after each of 3 adds the slip appears last and the field stays open, focused | 8/8 |
| VV10-9 | three rows before "and n more"; it shows exactly n more; opening rows + "No sample recorded" = sent | 10/10 |
| VV10-10 | nothing clickable in the card or columns under 24×24 | 2/2 per width |
| VV10-11 | Tab reaches every control in a column, in document and reading order; the list is a Tab stop and scrolls with PageDown | 5/5 |
| VV10-12 | chips, both lines, pager (five: shown; two: hidden; day one: absent), pager is its own target, title underlines and opens Manuscripts; at 1024 the lines drop under the chips in line with the title | 15/15 |

**Every check catches a planted break.**

- Under `VV10_MUTATE=ALL` every lock is red, and each red cites its own break.
- For example: card right 1432 vs 1464 (VV10-1), connector end 392 vs 406 (VV10-2), an inset `.v8-vin` edge
  (VV10-3), a clipped "89,500 words" (VV10-4), heights 730/1093 (VV10-5), the 5th row past the list (VV10-6), a
  slip on 1 line (VV10-7), focus lost (VV10-8), a row gone after "and 2 more" (VV10-9), qswap 20×20 (VV10-10), the
  list no longer a Tab stop (VV10-11), and "40 queries" (VV10-12).
- The ledgers are `ledger/mut-ALL-*.json`.

**VV10-4 found a real defect, now fixed (723581dd5).** At 1280, day one's example clipped its in-use header
("91,600 words · 2 O…"):

- inside the example's 28px frame the three columns hit their 340px minimum and scrolled 6px aside;
- the frame's sides now come in to 8 below 1320, and the example's columns fit the row.

The first pass missed it because a `scrollWidth > clientWidth + 1` tolerance hid a sub-pixel overflow that already
draws an ellipsis. The test is now strict.

**Screenshots** (`reports/versions-v10/shots/`):

- `five-versions-1512.png`, `five-versions-1440.png`, `five-versions-1280.png`
- `two-versions-1512.png` (and 1440, 1280)
- `day-one-1512.png` (and 1440, 1280)
- `column-add-and-more-1512.png`: Prologue cut with three 60-character slips, the field open, and the extra samples
  open in the first column
- `five-versions-1024.png`: the 1100 rule

**Which site was which:**

- Everything above is the **emulator** (`demo-scriptally`).
- The **deployed dev site** with a real dev account is **not yet checked**: the built-in browser is not signed in
  there. That is the one ask at the end.

## 6. Values taken from the ref (no app token)

**Card:**

| Where | Value |
|---|---|
| title page | edge #d8cfc2, rules #d9ccb6, 9.5px title |
| title page, offset sheet | 5px 5px 0 0 #d8cfc2 over 5px 5px 0 −1px #fff |
| title page, shadow and tilt | 0 12px 14px −10px rgba(28,19,15,.4), rotate(−2deg) |
| the pager's hairline | #e6dfd3 |
| title page and card radii | 4px, 18px |

**Columns:**

| Where | Value |
|---|---|
| slip fill | #f6f1e8 |
| slip edge | #e9e1d4 |
| sample icon | #8a5a4c |
| column radius | 18px |
| ring overhang | top −50px |
| list floor | 336px |

The card's shadow and the remaining greys (#5b4f47, #c9c0b2, `--ql5-line2` #ece5da) were already in the app's
Versions sheets.

## 7. Questions for Nick (each with a recommendation)

1. **"{n} queries across {n} versions" counts the live columns' queries only.**
   - Withdrawn queries, queries with no version recorded (4 in the fixture) and queries on archived versions are
     all left out, so it always equals the columns added up.
   - **Recommend: keep.** The alternative is every sent query for the manuscript, which can disagree with the
     columns underneath it.
2. **After saving a new version, its "Add a change" opens with the cursor in it.** That's v9's behaviour (VV9-4),
   kept by opening the now-closed field. **Recommend: keep.**
3. **Esc doesn't close an open "Add a change"** (the brief didn't say). **Recommend:** Esc closes it when the field
   is empty, through the page's escape stack.
4. **After "and n more", focus moves to the samples list,** so keyboard users don't land on the page body when the
   link disappears. **Recommend: keep.**
5. **Day one's example frame has 8px sides below 1320** (28 above) so its in-use header never truncates.
   **Recommend: keep.** The alternative is narrower chips and pills in the example only.
6. **Below about 1240 the real columns sit at their 340px minimum.** Their headers were not measured there (the
   brief's widths are 1280 and up). **Recommend:** a VV10-4 reading at 1024 and 1100 next time. If the in-use
   header clips, raise the column minimum to about 350.

## 8. Deferred, with an owner

- **The deployed-dev check with a real account:** owner **Nick** (sign in to scriptally-dev in the built-in
  browser). Then this session, or the next, reads the Versions page there at the three widths.
- **Merging `versions-v10` (and v9) to main:** owner **Nick**. Nothing here is merged.
