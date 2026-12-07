# Submission packages v63 — report (7 Dec 2026)

Branch `submission-packages-v63` (pushed, NOT merged to main). Dev line
`dev/line-…-qlv71-vv11-qlv72-vv111-pk63` @ b6ffb6cec. Dev serves **`index-7v0px1-s.js`**; the page's chunk
`AppRoot-t5J62Mh2.js` served from dev is byte-identical to the build. Prod untouched.

## 1. False premises, first

1. **The design reference was not in the repo.** It came from `~/Downloads/submission-packages-v63-pack.zip`. The hash matches (`c81fcc39…0103`), and it is now committed under `design-refs/submission-packages-v63/`.
2. **The dev line moved during the work.** Step 0 found dev serving `index-DycXWhFz.js` (`…-qlv72`). By deploy time it served `index-DAhzt4X7.js` from `…-qlv72-vv111` (Versions v11.1, 26c682e43). That line contains my base, so I merged onto it as a new line, `…-vv111-pk63`. Versions v11.1 changed the shell's tab-colour rules: `.ql5p` pages take the cool ground. On that line my own tab rule is redundant but harmless.
3. **"Versions' `mostAskedForMore`: highest share, then more sent" is not Versions' rule.** Versions' function is count first, then share; a tie on both crowns nobody. I used Versions' function unchanged (question 1 below).
4. **v62's own "x of y" figures were asked of *replied*.** The page now says asked of *sent* everywhere. Only v62's verdict *heading* is drawn, so no replied-based sentence shows.
5. **CLAUDE.md says direct-to-main, no branches.** This prompt says use a branch and a dev line; I followed the prompt.
6. **"Below 768px nothing may break": below 768 the route shows the phone page** (`PackagesRoute` → `PackagesPhone`), not this page. PK63-S measured this page at 1280, 1100, 900 and 768, with no sideways scroll at any of them.
7. **Fixture.** `cv25-ms` is not a nothing-sent manuscript: three of its four packages are sent. `cv25-pkg-coast` is the only unsent package in the snapshot, and no manuscript has packages with nothing sent. So the chart's all-unsent state is checked only by the source-render smoke test, not measured on a rendered page.
8. **v62 has no separate confirm on Retire.** Retire lived inside the Edit drawer. v63's Retire button calls the same `act.retire`, which shows an Undo toast, on exactly v62's condition (sent, not in use, not retired).

## 2. Step 0 answers

These are in [STEP0.md](STEP0.md) (committed in Phase 1). In short:
- v62's parts are listed there.
- Versions reuses Query letters' parts through the `ql5p ql5s ql6p ql7p` root.
- The groups are `resultGroupOf`; Offers and Revise & Resubmit count as "full".
- `createdDate` exists.
- v62 has no Bring back.
- Neither Versions nor Query letters takes a deep link to one version or letter.
- The copy words come from `changesFrom` and `copiedFromTail`.

## 3. Commits

| Phase | Commit | What |
|---|---|---|
| 1 | 1d6727187 | The plain Materials header, margins and explainer card. Day one unchanged. Pk62Header (navy header, slim bar, founding note, Pro tag) deleted. |
| 2 | a4a797e14 | The list (Query letters' tiles) and the open package (Query letters v7's card: "What's in it" / "Results"). Pk62List, Pk62Open and Pk62Back deleted. The pickers moved unchanged to Pk62Pieces. |
| 3 | f072fe4c2 | "All your packages, side by side" as a stacked column chart. Pk62Table deleted, and 147 dead pk62.css rules removed. Three fixes found by measuring: `?tab=tracking` waits for the chart; `?tab=syn` opens "+ Add"; the active tab takes the page's ground. |
| report | (this commit) | This report, and the docs/decisions section. |
| dev line | b6ffb6cec | The merge onto `…-qlv72-vv111`. |

## 4. What of v62 was deleted and what survives

**Deleted:**
- Pk62Header.tsx (header, slim bar, note, Pro tag, Change picker)
- Pk62List.tsx
- Pk62Open.tsx ("What an agent receives" preview included)
- Pk62Back.tsx (What came back)
- Pk62Table.tsx
- tests/e2e/pk62.measure.ts (its focus and sideways checks were ported to PK63-F and PK63-S)
- The CSS for all of these

**Survives, unchanged:**
- usePk62 (counts, verdicts, compare, whoGot, totals)
- usePk62Actions (useForNew, create, copy, save, remove, put, retire, take, the extras)
- lib/packagesV62 (counts, verdicts, thresholds, words)
- Pk62Drawer (New / Edit, delete, retire)
- Pk62Story (day one, the storyboard, How it works)
- Pk26Drawer (the material drawers)
- Pk62Pieces (`Options`, `AddExtra`), moved out of Pk62Open unchanged

lib/packagesV62's header words (headerTitle, goingLine, FOUNDING_HAWK, NOTE_*, PRO_*) are left in place, and nothing reads them now.

## 5. Gates: baseline vs final

| | Baseline (b9cd79b5d) | Final (f072fe4c2) | Merged dev line (b6ffb6cec) |
|---|---|---|---|
| tsc | 0 | 0 | 0 |
| build | clean | clean | clean (`build:dev`) |
| Vitest | 3 failed / 14586 | 1 failed / 14605 (todoNudgeClosePhase6, one of the baseline's three) | the 621 touched/shell specs green |
| pk63.measure | — | 30/30 | 30/30 |

**Red proofs.** `PK63_BREAK=all` runs one test per planted break, and all 27 went red. PK63-M's two breaks were then split and each went red on its own check: "header left margin" and "header top against Query letters'". Three caveats:
- **Deep links:** the `?pkg=` case first targeted the package that opens by default, so dropping the link proved nothing. It now targets `seed-pkg-1`.
- **Sort break on `cv25-ms`:** it went red on the "the chart scrolls though its columns fit" check, not on the sort check. On `seed-ms-1` it went red on the sort check itself.
- **Not covered by breaks:** PK63-F and PK63-S plant none. They are ported from v62, which proved them.

## 6. Measured (tests/e2e/pk63.measure.ts, on the emulator's built bundle)

- **PK63-H:** MaterialsPageHeader is drawn; there is no navy header, slim bar, note or Pro tag (everyday, and day one).
- **PK63-M:** the margins are 96px at 1280 and 1512. The header's top (28) and title (40) sit exactly where Query letters' do.
- **PK63-T:** the sheet under the tabs paints what Query letters paints (Δ ≤ 1). The active tab paints the sheet (Δ 1).
- **PK63-P:** no "%" anywhere in the page's text or generated content, on both tabs, on both manuscripts.
- **PK63-D:** all 8 v62 deep links land where they did.
- **PK63-F, PK63-S:** focus behaviour, and no sideways scroll from 1280 down to 768.
- **PK63-C, the chart:**
  - Segment fills equal the STAGE_COLOURS bands, stacked bottom to top: full, partial, waiting, closed.
  - No legend, in text or generated content.
  - Each column's height is sent ÷ the most sent, within 1px.
  - Segments are at least 24px tall and columns at least 150px wide. At 900 the chart scrolls inside its card (756 against 661) and the page does not.
  - The three sorts match a separate restatement of the rule. On `seed-ms-1`, "Most successful" gives a different order from the other two. On `cv25-ms` all three sorts agree, and the unit fixture covers a case where all three differ.
  - Unsent columns come last.
  - The population is non-zero.
  - Hover shows the 2px navy outline and the tip "Asked for the full: 1 of 4 / Marcus Reed".
  - Clicking a column opens its package and scrolls to the desk. `?tab=tracking` lands on the chart.

## 7. Not verified on deployed dev

- I did not sign in to scriptally-dev. What I checked there: the served `index-7v0px1-s.js` and the page's chunk match the build byte for byte, and the chunk carries the chart's words and none of v62's table.
- Nothing was measured against the live dev data. Every layout claim above comes from the emulator.

## 8. Reference items left out

- The mock's horizontal-bars option and its "same length" toggle. The brief asks for columns only.
- The chart legend (`.lgd`). The brief says no legend.
- "Bring back" on retired packages. v62 has none.
- "What an agent receives" and the package's note on the open card. The note is still edited in the Edit drawer.

## 9. Open questions, with recommendations

1. **The leader rule.** Versions' `mostAskedForMore` puts count first; the mock puts share first. With count first, a 1-of-1 can't crown itself. *Recommend: keep count first (Versions' rule, unchanged).*
2. **"no sample chosen yet".** A package with no version needed some words; the brief gives none, so I wrote these. *Recommend: keep, or say what you'd prefer.*
3. **"Open" on a piece goes to the Versions or Query letters page, not to that version or letter.** Neither page takes a deep link. *Recommend: add `?v=` / `?letter=` to those pages in their own briefs, then point "Open" at them.*
4. **Gridlines on a large count.** The brief says "each whole number". Above 12 queries the axis numbers thin to a step of 2, 5, 10 and so on, so they stay at least 20px apart. Above 40, the gridlines thin to the same step. *Recommend: keep the step.*
5. **The tab rule in pk63.css** is now redundant on the v11.1 line (the shell covers `.ql5p`). *Recommend: delete it when v11.1 and v63 merge.*
6. **Dead words in lib/packagesV62** (the header's). *Recommend: delete them in the merge-to-main pass.*
