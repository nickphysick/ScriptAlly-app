# Submission packages v65 — the page recomposed, a landing-page day one, and How it works as a page

7 Dec 2026 · branch `submission-packages-v65` (from the dev line at `2e8fde30b`) · reference
`design-refs/submission-packages-v65/submission-packages-v65.html` (SHA256 fbc0a946…f3570c, verified) · Step 0 notes in
`STEP0.md` beside this file.

## 1 · False premises

1. **The reference was not in `design-refs/`.** It came as `~/Downloads/submission-packages-v65-pack.zip`; the html inside
   hashes to the brief's SHA256. Committed in Phase 1.
2. **The reference's retired package still draws the old "What's in it / Results" tablist** (left over from v63). The brief
   says one view and M5 asserts no tablist, so a retired package has no tabs either.
3. **The reference calls the first icon button "Rename"; the brief says "Edit".** It opens the Edit drawer, which edits more
   than the name, so it says Edit.
4. **None of v63.1's follow-ups were on the line** (no column cap, no "{name} synopsis"). Phase 5 draws the reference's
   cap (`minmax(150px, 240px)`), which supersedes the 280px proposal.
5. **Baseline Vitest was 2 red, not 1** (`todoNudgeClosePhase6`, known; `todoJourneys11`, a timeout under load).
6. **The harness has no package in use.** seed-ms-1's `activePackageId` names a deleted package (v64 recorded this too).
   M4 makes msv12-pkg-2 in use and undoes it from the toast, then polls the emulator until the stored value is back.
7. **The reference's 1512 card has 0px to spare** for the words and buttons on one row (544 + 32 + 332 = 908 of 908). With
   a classic scrollbar (8px; the harness forces one) the buttons dropped beneath. See §6.
8. **`.wpg-scroll` is found by class, not by whether it scrolls** (`scrollerOf`/`portOf`). On this route it is the scroller,
   but How it works now walks up to the nearest ancestor that really scrolls, so it cannot save a position from an element
   that never moves.
9. **v63's NOT_READY_HINT says "Choose a query letter for it first" whenever a package isn't ready**, including one that
   has a letter but no version. Kept (v63's words, out of scope); worth a ruling.

## 2 · Survived, replaced, deleted — part by part

| Part | Fate |
|---|---|
| MaterialsPageHeader on this page | **Removed from this page** (the component is untouched; other pages keep it). A visually hidden h1 instead (P2). |
| ExplainerCard | **Survived, extended**: optional `onClose` (the cross draws only when passed) and the page's buttons beside the words. On the branch these are `actions`/`cls`; on the dev line, where Comparable titles v61 had already added its own `actions` (buttons *under* the line), `className` and `onClose: null`, the merge keeps v61's API and names Packages' layout `aside` (§8). Byte-for-byte unchanged for Query letters, Versions and Comps (4 snapshots, written before the edit, proved red). |
| lib/explainerCard `packages` key | **Left stored, unread.** |
| MATERIALS_MARGINS | **Untouched**; this page uses PK65_MARGINS (`clamp(24px, 12.5vw, 160px)`). |
| Pk64Toolbar, pk64.css, the order menu | **Deleted.** "Your packages" + "{n} live" / "{n} retired" links in their place. |
| lib/packagesV64 | **Cut** to `listOrder` (In use first) and the view type. |
| InUseTab, inUseTab.css | **Deleted** (Packages was its only user). The In use pill sits beside the tile's line. |
| Pk63List | **Replaced** by Pk65List (light selected tile with a navy outline and pointer, ghosts to three slots, sticky). |
| Pk63Open | **Replaced** by Pk65Open (sand header, one view, group tips, What came back, the queries table). The pickers (v62 `Options` / `AddExtra`) and every v63 rule and word survive. |
| Pk63Chart | **Survived**; drawn as the reference (plot height follows the data, columns 150–240, the sand strip). |
| Pk62Story (storyboard, Pk62How, Pk62DayOne) and their pk62.css rules | **Deleted.** Day one and How it works are Pk65Landing. |
| Pk42HowItWorks | Kept unmounted, as v62 left it. |
| usePk62, usePk62Actions, usePk26Model, Pk62Drawer, Pk26Drawer, lib/packagesV62 | **Untouched.** |
| Deep links (`?pkg=`, `?tab=builder`, `?new=1(&version=)`, `?tab=tracking`, `?tab=let|syn|ver`, the redirect) | **Survive**, measured (D). The deep-link effect ignores a change of `how` alone. |

New: lib/packagesV65 (words and small rules), Pk65Landing, Pk65Pictures, Pk65List, Pk65Open, Pk65Icons, pk65.css,
pk65Margins.css/.ts.

## 3 · Phases

| Phase | Commit | Measured |
|---|---|---|
| 1 — reference, ExplainerCard, margins class | `06743381a` | explainerCardStable: 4/4 snapshots red with the class changed, green after |
| 2–5 — landing, header card and list, open package, chart | `2b0e8370d` | one commit: SubmissionPackages.tsx and pk65.css carry all four, and no in-between state ever built alone |
| fix — a stray line in pk62.css | `b7e14160d` | ⚠️ `2b0e8370d` went in without a build (tsc and Vitest don't parse CSS); the first e2e build failed on it |
| fixes the measurement found | `0bc2b4f91` | `?tab=tracking` 454px short → 117px; card buttons beside the words at 1512; pictures' overhangs inside at 1280 |
| 6 — locks and measures | `50fb826de` | below |

Measured numbers (tests/e2e/pk65.measure.ts, emulator bundle, 1512×900 and 1280×800 unless stated):

- **M1** card, Your packages, desk and chart: 160.0px left and right at both widths (the chart's right edge is its own).
- **M2** heading 1 line and line 1 line at 1512 and 1280; at 1512 the buttons sit beside the words, at 1280 beneath; at
  1100 the line wraps to 2 (allowed), nothing clipped, no overlap at any width.
- **M3** after scrolling 300px past the desk: the list's box 3.9px under the scroller (16px less its 12px reach), the open
  package moved up 605px, the list 433px tall inside a 786px port; the only sticky element on the page is the list.
- **M4** before: no pill. In use: exactly one pill, on msv12-pkg-2, first, beside its line; one on the header; no corner
  tab. After Undo: none, and the emulator's `activePackageId` back to its value before the run.
- **M5** no tablist; tops goes 521 = then 521 = asks 521 (side by side) < lock 706 < What came back 764 < table 933.
- **M6** seed-pkg-1: full rgb(185, 201, 218) and partial rgb(232, 192, 175) = STAGE_COLOURS' bands; 1 + 1 = 2 sent.
- **M7** day one at both widths: four pictures, each inert and aria-hidden, 0 parts outside the frame, none clipping
  itself, none scaled, none focusable; h1 on 2 lines; one h1; no card, list or chart.
- **M8** How it works, three ways back (Back, Escape, the browser's Back): arrives at 0 with focus on Back; returns to the
  same 60px, seed-pkg-1 still open, focus on How it works. "+ New package" returns with the drawer open; Escape then
  closes the drawer and stays on the page. Escape on an open picker closes the picker. `?how=1` with no packages is day one.
- **M9** sideways overflow 0 for the document and the scroller at 1512, 1280 and 1100 — workspace, How it works, day one.
- **M10** the card's top 28px in all five populated states (in use open, another open, retired list, a second
  manuscript, `?pkg=` an unsent package).
- **D** all eight deep links land as before; `?tab=tracking` puts the chart 117px under the scroller's top.
- pk63.measure (kept part): P (no "%"), S (no sideways at 1280/1100/900/768; list beside the open package from 1100 up,
  above it below), C (the chart; plot height now `plotHeight(max)`) — all green.

## 4 · Locks

- **Unit/source, red before green, same run:** `pk65.test.ts` holds 16 locks; each is run on the real files (green) and on
  an in-memory planted break that must throw (red): **16 of 16 caught**. `packagesV65.test.ts` 9 cases.
  `explainerCardStable` 4/4 red-before.
- **e2e:** `PK65_BREAK=all` — **20 of 20 applicable planted breaks red** (21 break tests; M2's "wrap" plants nothing at
  1100, where the brief lets the words wrap). Two breaks were too weak on the first pass (M9's, M10's) and were
  strengthened until they bit.
- **Retired / re-pointed** (tests/e2e/RETIRED-submission-packages-v63-v64.md has the full table):
  - pk64.test.ts and pk64.measure.ts deleted (toolbar, order menu, corner tab: gone by ruling). PK64-B (Bring back and its
    Undo) is **not carried**: the action is v64's, unchanged; a write-and-undo measure is owed if it changes.
  - pk63.measure.ts cut to P, S, C. H, M, T measured the page header, 96px margins and tab strip (none drawn now); D and F
    moved into pk65.measure (D, M8).
  - Re-pointed unit locks: materialsBand, pk42HowItWorks, pk43, pk63Chart (plot height, tracking wait), packagesV64,
    materialsPageSmoke (the Packages cases rewritten against the rendered v65 page), workspacePageGrid (the root's classes).

## 5 · Baseline against final

| Gate | Baseline (2e8fde30b) | Final |
|---|---|---|
| tsc | 0 errors | 0 errors |
| build | clean | clean (the chunk-size note only) |
| Vitest | 2 failed / 14639 passed / 3 skipped (1056 files) | **1 failed / 14672 passed / 3 skipped (1058 files)** — the one red is `todoNudgeClosePhase6`, the known baseline red; baseline's `todoJourneys11` timeout did not recur |

## 6 · What couldn't be matched; colours and sizes with no token

- **The 1512 card row** has 16px of slack instead of the reference's 0: the gap between words and buttons is 24 (ref 32)
  and each button's sides 18 (ref 22). Otherwise the buttons drop beneath on any Mac showing classic scrollbars.
- **The selected tile's pointer** is clipped in the reference; mine reaches 14px into the gap and is drawn whole.
- **The pictures** are drawn in markup from the reference's own parts; at ≤1300 the hero's back card hides its figure and
  the pictures are capped so their overhangs stay inside their frames.
- **No token** (raw values from the reference; pk65.css): text greys `#5b4f47` (10 uses), `#6b6058` (6), `#3d332d` (3),
  `#3d4a5f` (3); dashed edges `#cfc5b7` (5); navy hover `#1f2c40` (5); sand header `#f1ebe0`, chart strip `#efe6d8`, landing
  band `#efe9dd`, selected tile `#f8f4ec`, picture grounds `#fbf9f5`/`#eef2f7`, outline-button hover `#f1f3f6`; verdict mark
  `#7a3f31`; and about a dozen single-use edges (`#e3dbcf`, `#dfd7ca`, `#b9ad9e` …). Navy, cream and ink use
  `--sp-anthracite`, `--ql6-cream`, `--sp-ink`; the stage colours come from STAGE_COLOURS. Sizes: the card 25px heading /
  17.5px line, list column 300px (260 at ≤1400), tiles 84px min, the hero h1 54px (44 at ≤1300), section h2 46px (38).

## 7 · Questions (built as proposed; each needs your ruling)

- **P1** Margins `clamp(24px, 12.5vw, 160px)` — 160 from 1280 up, easing below. Keep?
- **P2** A visually hidden h1 "Submission packages" on the workspace; the hero is the h1 on day one and How it works. Keep?
- **P3** The example package in the pictures is "Standard submission". Keep?
- **P4** How it works lives at `?how=1` (shareable; Back returns). Keep?
- **P5** The group headings "Goes with every query" / "If the agent asks" and their two tips. Keep the words?
- **P6** No order menu: the list is always In use first. Keep?
- And (§1.9) should the not-ready line name what is actually missing (a version, a letter) rather than always the letter?

## 8 · Branch, dev line, bundle

- Branch `submission-packages-v65` (pushed; tip before this report line `6822f2e7a`). NOT merged to main.
- Dev line `dev/line-vv7-atf31-cfp1-vv7r-atf32-cfp11-dcu1-fl1-fl1f-dcu11-qrd1-cv46-mov1-qlh1-cv51-mov2-ncp1-tw1-vv8-mov3-tw11-vv8f-vv8h-mov31-vv9-vv10-qlv6-msf1-qlv7-qlv71-vv11-qlv72-vv111-pk63-qlv9-pk64-cv57-cv61-pk65` at `21a930787`: `submission-packages-v65` merged over Comparable titles v61's line (`21eac55d2`, which
  dev was serving as `index-gbcCroOv.js`). **One conflict**, ExplainerCard: both branches had added an `actions` prop
  (v61: buttons under the line; v65: buttons beside the words). Resolved by keeping v61's API whole and naming v65's
  layout `aside`; Packages passes `className` and `aside`. explainerCardStable's snapshots and v61's Comps assertions
  still pass. ⚠️ This branch alone still says `actions`/`cls`; the dev line is where the two meet.
- Gates on the merged tree: tsc 0; build clean; Vitest 43 touched files 652/652; **pk65.measure 31/31 on the merged
  bundle** (M2 at 1512: the buttons beside the words).
- **Dev: https://scriptally-dev.web.app serves `index-Bi0ZG1jT.js`**, built with `npm run build:dev` from a clean checkout
  of the pushed tip and checked against the build after the deploy. Hosting only. Not checked signed in on the deployed
  site (measured on the emulator bundle).

main and prod untouched: nothing here was pushed to main or deployed to prod; no `firestore.rules` change.
