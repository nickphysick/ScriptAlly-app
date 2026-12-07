# Comparable titles v57 — the Materials style (7 Dec 2026)

Branch `comps-v57`, cut from the line dev served (…-qlv72-vv111 @ 26c682e43, `index-DAhzt4X7.js`). Reference:
`design-refs/comps-v57/comparable-titles-v57.html` and `assets/comparable_titles.png` (hashes matched the pack).

## 1. False premises found

- **"The page on dev is v51" is true, but v51 is not on main.** It is on the dev line only (comps-v46 → v51, never
  merged). This branch therefore carries v46/v51 too until the line is merged.
- **"Add the explainer drawing at public/…" — no such file existed.** The pack's PNG is 1000×1000 at 1.3 MB. It is
  shipped as a 400×400 WebP (`public/images/comps/comparable-titles-explainer.webp`, 37 KB, `?v=33f892e8`).
- **"Use the shared Materials parts, don't copy" — only some of v7's parts are components.** `MaterialsPageHeader`,
  `ExplainerCard`, `MATERIALS_MARGINS`, `HeroV7` and `ResultsLineV7` are used as they are. The navy band, the
  two-tab segmented control, the banded cards, the queries band and the queries table are LETTER-SPECIFIC
  components in Query letters (`LetterBand`, `LetterSeg`, `QueriesBand`, `QueriesTable`: they take a letter and its
  attach column). Query letters itself treats the band and segmented control as copied markup over shared CSS, so
  this page does the same: v7's classes (`.ql7-band`, `.ql7-tog`, `.ql7-dab > .ql6-pn.ql7-card`, `.ql6-qrow`), never
  a copied stylesheet. No shared part was changed, so no STOP was needed.
- **"The header has one button" vs. the 100-comp ceiling.** `MaterialsPageHeader`'s button cannot be disabled. At
  the ceiling "+ Add a comp" says so in a toast instead ("You’ve reached the most comps a manuscript can hold.
  Remove one to add another." — new copy, `FULL_LINE57`).
- **"The ranked card's postmark" is not the only percentage on the page.** The podium keeps it, as a large number.
- **"No drawn covers anywhere" cannot hold in the add/edit drawer** (`CompForm`, on the do-not-touch list): its
  preview still draws v51's typed jacket for a book with no photo. The page itself draws none (N3).

## 2. Gates: baseline and final

| Gate | Baseline (before any edit) | Final |
| --- | --- | --- |
| `tsc --noEmit` (8 GB heap) | exit 0 | exit 0 |
| `vite build` | exit 0; no error or warning lines (the chunk-size note only) | exit 0; no error or warning lines (the chunk-size note only) |
| `vitest run` | 1 failed / 1049 passed files (1050); 1 failed / 14583 passed / 3 skipped (14587) | 1 failed / 1050 passed files (1051); 1 failed / 14591 passed / 3 skipped (14595) |

The one red in both is the same, and is not this build's: `src/lib/todoNudgeClosePhase6.test.ts` › "Phase 6 ›
Analytics reads the derived tasks before any stance; the provider sets them unfiltered". No worse than baseline.

## 3. The phases

| Phase | Commit | Paths |
| --- | --- | --- |
| Step 0 — the reference | bb5f28c38 | design-refs/comps-v57/comparable-titles-v57.html, design-refs/comps-v57/assets/comparable_titles.png |
| 1 — header, margins, explainer, notice | c44909e06 | ComparableTitlesPage.tsx; comps57/compsCopy57.ts, comps57/comps57.css (new); public/images/comps/comparable-titles-explainer.webp (new); comps46/CompsDesk46.tsx, comps46/comps46.css, comps46/comps51.test.tsx; materialsPageSmoke.test.tsx; deleted comps46/CompsTop46.tsx, comps28/CompsExplainDialog.tsx |
| 2 — toolbar and cards | aaff3efac | ComparableTitlesPage.tsx; comps57/marks57.tsx, CompCard57.tsx, CompsLibrary57.tsx, comps57.test.tsx (new), comps57.css; comps46/CompCard46.tsx (cut to `Verdict46` and `footOf`), CompsDesk46.tsx, comps46.css, comps51.test.tsx, marks46.tsx |
| 3 — the comp in a slide-in panel | fd3953c4f | ComparableTitlesPage.tsx; comps57/CompPanel57.tsx (new), comps57.css; comps46/comps46.css; deleted comps46/CompDetail46.tsx |
| 4 — podium and Scout | 677834c19 + 0a96142bb | deleted comps46/CompsDesk46.tsx, comps46/CompsPodium46.tsx (677834c19 — see below); ComparableTitlesPage.tsx; comps57/CompsPodium57.tsx, CompsScout57.tsx (new), comps57.css, comps57.test.tsx; comps46/comps46.css, comps51.test.tsx, marks46.tsx; materialsPageSmoke.test.tsx (0a96142bb) |
| 5 — day one | ce64736d7 | comps57/comps57.css |
| 6 — measure | see the branch log | tests/e2e/comps57.measure.ts, comps57Mutate.mjs, RETIRED-comps-v57.md (new); deleted tests/e2e/comps46.measure.ts, comps46Mutate.mjs, comps51.measure.ts, comps51Mutate.mjs; docs/decisions/comps.md; reports/comps-v57/ |

**Phase 4 is two commits.** The `git add` before 677834c19 stopped at the two already-removed paths, so that commit
holds only the two deletions; 0a96142bb is the rest, and says so. The repo forbids `--amend`, so it was not rewritten.

**Phase 5 carries three CSS fixes the measurement found**, all in comps57.css. Query letters' reset
`.ql5p :is(h1, h2, h3, h4, p):not(.qc1531-hd *) { margin: 0 }` ties on specificity with this page's own heading
and paragraph rules and loads later, so it won: the group headings sat 12px under the toolbar (the ref's 34), the
podium's line lost its 10px, and day one's foot line lost its 32. Each is restated at a higher specificity. Also,
Query letters' "See results" link is 16px high; in this page's panel it gets 4px of padding each side (N10).

**Day one (Phase 5) — how it looks:** the plain header ("Comparable titles", "No comparable titles yet for <title>",
"+ Add your first comp") on the new margins, then v46's "How it works" card with its three illustrated steps and the
"Two or three comps…" line. No explainer, notice, toolbar, podium or Scout. Screenshots:
`reports/comps-v57/day-one-<width>.png`.

## 4. The locks

Suite: `tests/e2e/comps57.measure.ts` on the emulator (`npm run e2e:emu -- tests/e2e/comps57.measure.ts`), v46's
fixture `seedComps46.mjs`, at 1680, 1440, 1288 and 1100 wide (900 high). Final run: **260 readings, 0 red, 6 passed
(10.7 min)** (`readings-final.json`). Red-first: `CP57_PROVE=1` runs every lock again under its named break
(`comps57Mutate.mjs`); a lock that stays green fails the run. Proof readings: `readings-prove-N1-N6.json`,
`readings-prove-N5-N7.json` (N5's second break, and N7), `readings-prove-N8-N11.json`; day one after its fix:
`readings-N11-dayone.json` (20 readings, 0 red). `git diff --name-only HEAD` was empty for every run read.

| Lock | What it checks | Break that must redden it | Red-first | Final |
| --- | --- | --- | --- | --- |
| N1 | header top, left and right; explainer, notice and library left and right; page ground — each equal to Query letters' (both pages measured at each width) | the page's side padding set to 56 | red at all 4 (4 readings each) | green at all 4 |
| N2 | the active "Comparable titles" tab is the colour of the page under it (pixels) | `--ink-tab` set back to the warm page | red at all 4 | green |
| N3 | no navy header, slim header, side column, cover, jacket, wash, meter or postmark | a postmark put back on a card | red at all 4 | green |
| N4 | ring = "Shares x of y" for The Tidewater Line (9 of 10, book) and Last Crossing (6 of 8, film); a photo uploaded through the page shows in the icon's place; no-photo comps show their kind's icon | the Tidewater ring drawn as 8 | red at all 4 | green |
| N5 | a card opens the panel; Voice changes the panel's and the card's figure (9→8→9), panel open, store restored; Esc closes it, focus back on the card | focus can no longer be given back | red at all 4 (second break; the first, a timed blur, ran before the drawer's own refocus and stayed green at all 4, so it was replaced) | green |
| N6 | Results: four counts add to 11 (the fixture's queries), hero 4 of 11, 11 rows | one row removed | red at all 4 | green |
| N7 | "Add to my list", "Query now", the arrows and "1 of 5": not focusable, inside aria-hidden, not in the accessibility tree; Tab from the podium reaches only "Tell me when it’s ready"; it works (words, snackbar, back again) | "Add to my list" made a real button | red at all 4 | green at all 4 |
| N8 | the notice names Query letter v1, words as written; Choose its comps opens the picker on it; once chosen it moves to the next letter; once both are recorded it is gone | the notice hidden | red at all 4 | green |
| N9 | no sideways overflow or clipped text: page, cards, podium, Scout, notice, explainer, header; the panel on both tabs | a card's title made one 900px line | red at all 4 | green |
| N10 | every clickable thing ≥ 24 × 24, on the page and in the panel (both tabs) | "Tell me when it’s ready" shrunk to 18 | red at all 4 | green |
| N11 | (v46 L4) groups, headings, card order; the five-checks pop-up from the panel; (v46 L9, at 1440) a 3 MB picture ends a JPEG under 100 KB, 240 wide, under the writer's folder, shown on the card; (Phase 5) day one | a Recommended card moved under Not recommended | red at all 4 | green |

**Unit halves** (Vitest, `comps57/comps57.test.tsx`): N4 (ring = line for a book of 10 and a film of 8; photo vs.
icon; the card one button with none of v46/v51's parts), the podium (places, words, first place navy), N7 (one real
button; the pictures aria-hidden; the fixed example's words), the header line and the notice's words.

**The harness's own faults found and fixed on the way:** a card clicked from script never took focus (N5 read the
heading); every click had no action timeout, so the N8 break (notice hidden) hung the proof run for 40 minutes —
every click now has 8 s; the podium's numbered ring overhangs its card by design (the ref's `.pc-n`, −12/−8) and is
exempt from the per-card overflow check only.

**N11 — the v46/v51 locks:** kept: v46 L4 (groups, headings, order, the five checks), v46 L9 (the upload). Retired,
each with its reason, in `tests/e2e/RETIRED-comps-v57.md`: v46 L3, L5, L10 and v51 M1–M5, M8 (the parts they read
are gone); rewritten as v57 locks: v46 L6 → N5, L7 → N9, L8 → N10; v51 M6 → N7, M7 → N9. The match rules
(`compMatch.test.ts`) and grouping/sorting (`compsLibrary46.test.ts`) unit locks are unchanged and green.

## 5. What was deleted

`comps46/CompsTop46.tsx` (the navy header and banner), `comps28/CompsExplainDialog.tsx` (day one's "What makes a
good comp?"), `comps46/CompDetail46.tsx` (the detail drawer), `comps46/CompsDesk46.tsx` (the Scout side column,
`useScoutPin`, `SCOUT_EXAMPLE`), `comps46/CompsPodium46.tsx` (tilted cards, steps, plinth, postmarks,
`PODIUM_SPARE46`); from `CompCard46.tsx` everything but `Verdict46` and `footOf`; from `marks46.tsx` `Find46`,
`Chevron46`, `NoBox46`, `CheckBox46`, `Postmark46`, `Wash51`, `Meter51`; their CSS in `comps46.css` (header, card,
toolbar, drawer, side column, Scout, podium, postmark, chips, wash, meter); comps51.test M3 and M6; the e2e suites
`comps46.measure.ts`, `comps46Mutate.mjs`, `comps51.measure.ts`, `comps51Mutate.mjs`. Kept for the add/edit
drawer (`CompForm`, not touched): `Cover46`, `Jacket51`, `clothFor` and their unit tests (comps51.test M2).

## 6. Designer calls for Nick (not ruled)

1. **The ring** on each card (and the Scout's example) as the share figure, in place of v51's meter.
2. **The solid blush notice** replaces v46's quiet line, and has **no "Later"**: it stays until the letter's comps
   are recorded.
3. **Plain podium cards** (no tilt, steps or postmark), first place navy — and **both navy when two share first**
   (my reading of "first place navy"). v46's spare-slot line ("No comp here yet…") is gone with the empty slots.
4. **The postmark, the folded pills and "Add details" have left the cards.** "Add it" in the panel opens the edit
   drawer for a missing detail.
5. **The Scout's four lines, "1 of 5" and the example's wording** are the reference's, word for word.
6. **Day one keeps v46's "How it works" content**; its "What makes a good comp?" link went with the dialog.
7. **"How it works" is only on the explainer.** Once the card is closed there is no way back to it (the header
   has one button, per the brief). Versions shows a secondary header button in that case; this page does not.
8. **The group heading "Need a few details before we can check them"** is kept (the app's wording wins over the
   ref's shorter one).
9. **The panel's band wraps** its three round buttons under the title when the title, verdict and tabs fill the
   row. The reference panel is 560 wide and wraps the same way; this one is 760.
10. **Colours where the app and ref differ** (the app's won): band blue `#d3deea` (ref `#d9e0ea`); the drawer's dim
    is HalfDrawer's .28 (ref .45).
11. **The full-library toast** (`FULL_LINE57`) is new copy.

## 7. Deferred, with owner

- **The app footer's mail link is 22px high** (N10 excludes `.af`: the footer is the shell's, on the do-not-touch
  list). Owner: Nick / a shell pass.
- **Query letters' own "See results" link is 16px high** on Query letters (only this page's copy was padded).
  Owner: a Query letters pass.
- **The typed jacket in the add/edit drawer's preview** (CompForm). Owner: Nick, if covers are to go everywhere.
- **v46 L9's "Remove deletes the file" half** was not re-run (the remove path did not change). Owner: the next
  comps pass, if wanted.

## 8. Dev deploy

- **Dev moved twice during this build.** Cut from …-qlv72-vv111 (`index-DAhzt4X7.js`); by the end dev served
  `index-ClTsCa5E.js`, matched by rebuilding `dev/line-…-qlv9-pk64` (Submission packages v64 over Query letters v9,
  deployed by another session while I checked: the served hash changed from `index-C2nmk81E.js`, the …-qlv9 line's,
  between two reads).
- `comps-v57` merged cleanly onto that line as **`dev/line-…-vv111-pk63-qlv9-pk64-cv57` @ 2e8fde30b** (pushed).
  On the merged tree: `tsc` 0; comps, letters and smoke specs 40 files / 576 tests green; **the N1–N11 suite green
  again (260 readings, 0 red)**, so N1 holds against Query letters v9 as well.
- Deployed from a clean scratch checkout of the pushed tip, guarded on dev still serving `index-ClTsCa5E.js`:
  `firebase deploy --only hosting --config firebase.dev.json --project scriptally-dev`. **Dev now serves
  `index-BXI2dLIA.js`**, the hash of the build. https://scriptally-dev.web.app — hosting only; no rules or functions
  changed. Nothing was deployed to prod.
- The next dev deploy builds on the …-pk64-cv57 line.
