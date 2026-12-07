# Submission packages v65 — Step 0 (recon, no edits)

7 Dec 2026. Worktree `../wt-submission-packages-v65`, branch `submission-packages-v65`, cut from
`origin/dev/line-…-pk63-qlv9-pk64-cv57` at **2e8fde30b**.

## False premises, first

1. **The reference was not in `design-refs/`.** Nick's folder was not in the repo or the primary checkout; it arrived as
   `~/Downloads/submission-packages-v65-pack.zip`. Unzipped, `submission-packages-v65.html` hashes to
   `fbc0a946b16ecc23cc341bc8e7dc4f5867dc359c324516b9e9fa8fe8b7f3570c`, the same as the brief and the `SHA256.txt` beside it.
   Copied into the worktree's `design-refs/submission-packages-v65/` and committed in Phase 1.
2. **The reference's retired package still draws the old "What's in it / Results" control.** Choose "1 retired" on Four
   packages and the open package's header carries a two-tab `role="tablist"` beside Bring back — left-over code from v63.
   The brief says one view, no tabs, and M5 asserts no tablist. Built as the brief says: no tabs on a retired package either.
3. **The reference names the first icon button "Rename"; the brief says "Edit".** The button opens the Edit drawer
   (Pk62Drawer), which edits more than the name, so it keeps v63's word, "Edit".
4. **None of the v63.1 follow-ups landed.** No commit on the line mentions v63.1; the column cap is still `minmax(150px, 1fr)`,
   no "{name} synopsis", no "no version recorded". The chart heading already reads "All your packages, side by side".
   Phase 5 draws the columns as the reference does (capped at 240px), which supersedes the 280px cap.
5. **Baseline Vitest is 2 red, not 1.** `todoNudgeClosePhase6` (the known one) and `todoJourneys11 › the waited words`,
   which timed out at 5007ms under load — not this page's.

## 1 · Reference and baseline
- Hash verified as above. Rendered at 1512 and 1280 in a local static server (`.claude/launch.json` entry `pk65-ref`, the
  primary checkout's ignored launch file); DOM and full-page screenshots of Day one, One package, Four packages, both How it
  works pages, and the unsent, no-letter and retired open packages saved to the scratchpad.
- Baseline at 2e8fde30b: **tsc 0 errors** (needs `NODE_OPTIONS=--max-old-space-size=4096`; the default heap aborts),
  **build clean** (no error/warning lines), **Vitest 2 failed / 14639 passed / 3 skipped** (1056 files).

## 2 · What is on the line today, part by part
- **MaterialsPageHeader on this page:** yes — title "Submission packages", the header line (`packagesHeaderLine`), primary
  "+ New package" / "+ Create your first package", secondary "How it works" only while the card is closed.
- **ExplainerCard:** on Packages, Query letters, Versions and Comparable titles. Props: `heading, line, art, onHow?, onClose,
  label`; always draws the close cross; "How it works" is a navy button inside it. On Packages it is closable and
  remembered (`lib/explainerCard`, key `packages`).
- **MATERIALS_MARGINS:** `.mat-margins.mat-margins` = clamp(24px, 7.5vw, 96px) from 768 up; used by Packages, Query
  letters and Versions.
- **Pk64Toolbar:** "Your packages", Live {n} / Retired {n} segmented control, the order menu (In use first / Newest first /
  Most successful first). Packages only.
- **Pk63List:** Query letters' tiles (`.ql6-vr`), selected tile navy, the round navy plus under them; v64's corner tab.
- **InUseTab:** used by Pk63List only (Query letters and Versions keep their own pill; pk64.test asserts that).
- **Pk63Open:** navy band (disc, name, In use pill / Use for new queries / Retired + Bring back, the "What's in it /
  Results" tablist, Edit / Make a copy / Retire round buttons); "What's in it": Always sent, Only if an agent asks, Where it
  came from, the lock line, the results line with "See results →"; "Results": hero card, sand band, sortable table. Pickers
  are v62's `Options` / `AddExtra`, opened in place under the piece.
- **Pk63Chart:** "All your packages, side by side", sand strip with the total and Sort by, 240px plot, columns
  `minmax(150px, 1fr)`, STAGE_COLOURS segments with hover/focus detail, no key.
- **Pk62DayOne:** v62's day-one card with the storyboard (Pk62Storyboard). **Pk62How:** the "How packages work" pop-up,
  also the storyboard. Both in `packages/v62/Pk62Story.tsx`; nothing outside this page uses them.
- **Deep links:** `?pkg=`, `?tab=builder`, `?new=1(&version=)`, `?tab=tracking` (scrolls to `data-pk62="table"`),
  `?tab=let|syn|ver`, and the `/manuscripts/packages` redirect (lib/packagesRoute) — all read in SubmissionPackages.

## 3 · v63.1
None landed (see false premise 4).

## 4 · Mounting and scrolling
- Every workspace page stays mounted; SubmissionPackages gates its Escape layers and drawers on `routeActive`.
- The page scrolls in WorkspacePageGrid's `.wpg-scroll` (`data-wpg-scroller`). This page passes `masthead={null}`, so the
  grid draws no sticky bar: the only thing at the top of the scroller is the SheetLip, which takes no space. The sticky list
  and the sticky back button stick at 16px from the scroller's top; their height cap reads `--wpg-port-h` (the scroller's
  published height), never the viewport less a constant.

## 5 · Locks that will go red, and what happens to each
| Lock | Why it goes red | Plan |
|---|---|---|
| `packages/v64/pk64.test.ts` | asserts the toolbar, the order menu, InUseTab on tiles, `<Pk62DayOne />` | **retire**, replaced by `pk65.test.ts` (the toolbar and tab are gone by ruling) |
| `lib/packagesV64.test.ts` | `listOrder`'s three orders | **rewrite**: keep "In use first" (the list's only order); drop the menu words |
| `packages/v63/pk63Chart.test.ts` | reads Pk63Chart's markup and plot height | **rewrite** for the reference's plot height and column cap |
| `lib/packagesV63.test.ts` | header line, explainer words | **rewrite**: header line and old explainer words go with the header |
| `materialsPageSmoke.test.tsx` | renders the page; expects the header | **rewrite** the Packages cases: no header, card is the header, h1 visually hidden |
| `packages/v43/pk43.test.ts` | `<MaterialsPageHeader` on this page; reads Pk63Open | **rewrite** the Packages lines |
| `packages/v42/pk42HowItWorks.test.tsx` | expects `<Pk62How` | **rewrite**: How it works is a page (`?how=1`) |
| `lib/materialsBand.test.ts` | counts `<Pk63Open` once, reads its Change / + Add | **repoint** to Pk65Open |
| `lib/packageLock.test.ts` | reads page declarations | check after Phase 3; repoint if it reads a moved name |
| `shell/workspacePageGrid.test.tsx` | reads the page source | check; expected to stay green (grid usage unchanged) |
| `letters/v5/qlv5Retired.test.ts` | the page imports `queryLetters.css` | stays green (import kept) |
| `tests/e2e/pk63.measure.ts`, `pk64.measure.ts` | measure the toolbar, tabs, corner tab, header | **retire** both, replaced by `pk65.measure.ts`; deep-link cases carried over |
| `tests/e2e/pageWidth.measure.ts` | names MATERIALS_MARGINS pages | check; Packages moves to its own margins |

## 6 · Stop conditions
- Hash: passes. v63 and v64 are on the line (86cceeea9, cbc14049f, 22281cd79 are ancestors of 2e8fde30b).
- ExplainerCard: the changes are additive (an optional `onClose`, an optional actions slot); with the props the other three
  pages pass, the markup can stay byte-for-byte. Locked in Phase 1 against markup captured before the edit.
- No data-model or `firestore.rules` change is needed: everything reads existing fields.
No stop.
