# Submission packages v64 — a toolbar above the list, and "In use" as a tab on the tile's corner (7 Dec 2026)

Branch `submission-packages-v64`, cut from c242c8af2, the v63 dev line's tip. Pushed, NOT merged to main. Deployed to dev only.
Reference: `design-refs/submission-packages-v64/submission-packages-v64.html`, SHA256 c19a5635…ca28 (matches). Only `.tb` and `.utab` were built from it.

## False premises, first

1. **The design reference was not in the repo.** It came in `~/Downloads/submission-packages-v64-pack.zip` and is committed now.
2. **There is no Submission packages v63.1.** No branch or commit by that name exists, so there were no v63.1 fixes to build on.
3. **"In use first" on Retired is just the built order.** A retired package is never in use (`inUse` requires `!retired`).
4. **A way to bring a package back already exists.** `model.restorePkg`, whose toast's Undo retires it again, was reachable only from Retire's Undo. Per the brief, the Retired band now has "Bring back".
5. **No package is in use anywhere on the e2e fixture.** seed-ms-1's `activePackageId` is `pkg-h22iuu9vx`, a package that no longer exists, and no other manuscript sets one. Each in-use measurement therefore puts a package in use with "Use for new queries", reads, then undoes it from the toast. It also waits until the emulator holds the old value again (see item 7).
6. **No fixture has the three orders all differing at once.** Only seed-pkg-3, msv12-pkg-1 and msv12-pkg-2 are finished, so only they can be in use, and each is first in Newest or Most successful. So each pair is separated on a real fixture instead:
   - seed-ms-1 separates Newest from Most successful (and In use first from Most successful).
   - msv12-ms, with msv12-pkg-2 in use, separates In use first from both others.

   The unit fixture in `packagesV64.test.ts` (A–E) has all three differ.
7. **An Undo the page shows is not an Undo the database has.** The first full run left msv12-pkg-2 in use: the page closed while the Undo write was still in flight, and the next test found it still set. The helper now polls the emulator's document until the old value is back (commit 22281cd79).
8. **Dev moved during the work.** It now serves Query letters v9 (`…-pk63-qlv9`, `index-C2nmk81E.js`), not v63's `index-7v0px1-s.js`. A clean build of that tip reproduced `C2nmk81E`, and v64 was merged onto it.

## Step 0's answers

See `STEP0.md`. In short:
- Dev served v63 (no v63.1).
- Retired packages were a link plus `.ql6-rt` rows under the list, and `model.restorePkg` brings one back.
- `createdDate` exists.
- The small menu is Query letters' `.ql6-pop`, with Escape through `useEscapeLayer(ESC_LEVEL.page)`.
- Nothing clips in the natural-height desk.

## What was built

**Phase 1 — the toolbar** (86cceeea9)
- **Placement:** a white bar between the explainer card (or the header, once the card is closed) and the workspace.
  - 28px above it and 16px under it (the workspace's 32px gap is now 16px).
  - At least 64px tall (66 measured), 18px radius, the app's card edge and soft shadow, 22px left padding.
- **Left:** "Your packages" in the typewriter face at 26px.
- **Live {n} / Retired {n}:** Query letters' `.ql7-tog`, the selected segment navy with cream type.
  - It replaces the retired link and rows under the list.
  - Retired shows retired packages in the same tiles. Choosing one opens it read-only, with the Retired pill and **Bring back**, which returns to Live with the package open.
  - With none retired, the list reads "No retired packages."
  - Switching to a list that doesn't contain the open package opens that list's first package.
  - `?pkg=` on a retired package switches the toolbar to Retired and opens it.
- **The order button:** an outlined button showing the current order, with a chevron. It opens `.ql6-pop`, titled "Order the list":
  - "In use first" (default): the package in use, then the built order.
  - "Newest first": by `createdDate`; an unreadable date goes last.
  - "Most successful first": v63's `chartOrder("best")`, i.e. asked ÷ sent, ties to more sent, nothing sent last.
  - It applies to whichever list is showing and is not remembered (a manuscript change resets it).
- **Unchanged and left out:** no search; no toolbar on day one; the round plus and "+ New package" stay.
- **Code:**
  - Words and `listOrder` live in `lib/packagesV64`.
  - `components/packages/v64/Pk64Toolbar.tsx` and `pk64.css`.
  - `lib/packagesV63`'s `retiredLink` and pk63.css's `.pk63-rt` are deleted.

**Phase 2 — the corner tab** (cbc14049f)
- On the in-use list tile, the "In use" pill is replaced by "✓ In use" as a tab.
  - 24px tall, 12px radius, 13px semibold serif, 10px sides.
  - 11px above the tile and 14px in from its right.
  - A 2px ring in `--ws-ground-cool`, measured equal to the ground the tiles stand on, #f5f5f3.
  - Navy with cream type on a tile; cream with ink type on the selected navy tile.
  - The name now takes the tile's full width, and v62's 600ms stamp moves onto the tab.
- It is a shared part beside the tile, used only here: `components/materials/InUseTab.tsx` and `inUseTab.css`.
- Unchanged: Query letters' and Versions' tiles, the band's "In use for new queries" pill, and the chart.
- `test/pageSmoke.tsx` now exports `SEED_MANUSCRIPT`, for the in-use smoke case.

**Measurement fix** (22281cd79): see false premise 7.

## Locks, each proven red

`tests/e2e/pk64.measure.ts`, run on the emulator's built bundle:

| Lock | What it checks | Planted break that turns it red |
|---|---|---|
| PK64-G | Gaps of 28 / 16 measured at 1280 and 1512; height ≥ 64; spans the content width; no retired link | `above`, `below` (4 reds) |
| PK64-L | Live = the 3 live packages, Retired = [seed-pkg-2] on seed-ms-1; cv25-ms reads "No retired packages." | `lists` |
| PK64-O | Each order's names match a restatement from the fixture (createdDate from harness.json, figures from the chart's columns, built order from `data-i`), on seed-ms-1, cv25-ms, msv12-ms, and msv12-ms with a package in use; population > 1 | `order` (4 reds) |
| PK64-U | In-use tile shows the tab and no pill. Geometry; no clipping ancestor; nothing covering it (hit-tested); in the viewport; first tile under In use first; colours invert; ring = ground; name full width | `clip`, `invert`, `pill` |
| PK64-P | Query letters and Versions: one in-use pill, no tab | — |
| PK64-K | Menu title, its 3 items, Escape closes it and focus returns to the button | — |
| PK64-D | `?pkg=seed-pkg-2` opens on Retired | — |
| PK64-B | Bring back opens Live with the package; its toast's Undo retires it again | — |

- `PK64_BREAK=all`: 12 of 12 breaks red, each on the assertion it targets. The 7 unbroken tests in that run were green.
- Deep links: `pk63.measure` (all of v63's, PK63-D included) passes on the final tree.
- Unit and source locks:
  - `packagesV64.test.ts` (8).
  - `pk64.test.ts` (12, Phase 1 and Phase 2 source locks).
  - `materialsPageSmoke` (22): day one has no toolbar; nothing sent; Live / Retired; the tab, not the pill, on the in-use tile, with the band keeping its pill.

## Gates

| | Baseline (c242c8af2) | Final (22281cd79) |
|---|---|---|
| tsc | 0 | 0 |
| build | clean (chunk-size note only) | clean (chunk-size note only) |
| Vitest | 1 failed / 14606 passed | 1 failed / 14624 passed / 3 skipped |
| e2e (pk64 + pk63) | — | 41 + 1 passed, then PK64-O in use + PK64-U after the fix: green |

- The one Vitest failure is the same in both: `todoNudgeClosePhase6` ("Analytics reads the derived tasks…").
- The final full e2e run had one red, PK64-U, caused by false premise 7. After the fix, the two in-use tests passed back to back, and the break run passed every unbroken test.

## Dev

- **Line:** `dev/line-…-vv111-pk63-qlv9-pk64`, merge commit 19f5c2b3b, over Query letters v9's tip 9a3ad4dfe. Clean merge, with no files shared with v9.
- **Gates on the merged tree:** tsc 0; 218/218 across packages, letters, versions smoke and queryLettersV9; `build:dev` clean.
- **Served:** `index-ClTsCa5E.js`, with the page in `AppRoot-DTlvZ-m6.js` (it carries "Order the list", "No retired packages.", "Most successful first" and `in-use-tab`). The deploy's guard stopped unless dev still served `C2nmk81E` and `dist` held `ClTsCa5E`.
- **⚠️ The next dev deploy must build on `…-qlv9-pk64`.** Query letters v9's session is live in `ScriptAlly-qlv9`; if it deploys again from `…-qlv9`, v64 drops off dev.

## Left out, and why

- No measurement run on the merged tree. v9 touches only Query letters' files and a comment in qlv7.css, and the merged tree passed tsc, unit tests and the build. The rendered toolbar and tab were measured on the branch.
- Nothing from the reference beyond `.tb` and `.utab`.

## Open questions, with recommendations

1. **Make the fixture show a package in use.** seed-ms-1's `activePackageId` points at a deleted package. *Recommendation:* when the harness is next re-made on purpose, set it to seed-pkg-3 so the default page shows the tab without a write.
2. **"Use for new queries", then a quick click on another tile.** The page opens the package only after the write resolves, so a click made in between is overridden and the in-use package reopens. This is v62 behaviour, not v64's. *Recommendation:* set the open package before awaiting the write, a small change in `onChoose`, for a later pass.
3. **Retired shows "In use first"** although nothing there is in use (false premise 3). *Recommendation:* keep it; the menu stays the same on both lists.

## Not verified on deployed dev

- A signed-in look at the page on scriptally-dev.web.app: the toolbar, the menu, Retired / Bring back, and the corner tab against real dev data. Everything above was measured on the emulator. The deployed bundle and chunk were checked by hash and by string.
